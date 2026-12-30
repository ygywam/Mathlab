/* =========================================================
   개별 앱 격리 실행기 (App Runner Bridge)
   - 화이트리스트 검증(apps-manifest.json) 후 1개 앱만 iframe.srcdoc 로드
   - 128개 기존 앱 호환 래퍼 자동 주입
   ========================================================= */
(function () {
  const frame = document.getElementById('app-sandbox-frame');
  const statusEl = document.getElementById('runner-status');
  const titleEl = document.getElementById('runner-app-title');
  const iconEl = document.getElementById('runner-app-icon');
  const subjectBadgeEl = document.getElementById('runner-subject-badge');
  const multiBadgeEl = document.getElementById('runner-multi-badge');
  const guideBtn = document.getElementById('runner-guide-btn');
  const qrBtn = document.getElementById('runner-qr-btn');
  const fitBtn = document.getElementById('runner-fit-btn');
  const fullscreenBtn = document.getElementById('runner-fullscreen-btn');
  const resetBtn = document.getElementById('runner-reset-btn');
  const rankBtn = document.getElementById('runner-rank-btn');

  let currentApp = null;
  let currentScore = 0;
  let currentRankOptions = null;
  let fitEnabled = false;
  let appStarted = false;
  let rsgActive = false;
  let rsgTimers = [];
  let pendingGuideAfterStart = false;
  const RSG_STORAGE_KEY = 'mathlab_v3_rsg_countdown';

  function clearRsgTimers() {
    rsgTimers.forEach(id => clearTimeout(id));
    rsgTimers = [];
    rsgActive = false;
  }

  function getDefaultCountdown(app) {
    if (!app || !app.needsReadyGate) return false;
    try {
      const saved = localStorage.getItem(RSG_STORAGE_KEY);
      if (saved === '0') return false;
      if (saved === '1') return true;
    } catch (e) {}
    return true;
  }

  function isCountdownEnabledFor(app) {
    const chk = document.getElementById('runner-rsg-check');
    if (chk) return !!chk.checked;
    return getDefaultCountdown(app);
  }

  function mountAppNow(app, appHtml, customGuides) {
    clearRsgTimers();
    appStarted = true;
    frame.srcdoc = buildSrcDoc(app, appHtml, fitEnabled);
    setTimeout(() => {
      if (statusEl && appStarted) statusEl.classList.add('hidden');
    }, 700);
    if (pendingGuideAfterStart && window.SpotlightGuide) {
      pendingGuideAfterStart = false;
      setTimeout(() => {
        if (appStarted) window.SpotlightGuide.start(buildSmartAppGuideSteps(app, customGuides));
      }, 550);
    }
  }

  function runReadySetGo(app, appHtml, customGuides) {
    clearRsgTimers();
    if (!statusEl) {
      mountAppNow(app, appHtml, customGuides);
      return;
    }
    rsgActive = true;
    appStarted = false;
    statusEl.classList.remove('hidden');

    const steps = [
      { word: 'READY', cls: 'step-ready', sub: '준비하세요!', delay: 0 },
      { word: 'SET', cls: 'step-set', sub: '집중!', delay: 420 },
      { word: 'GO!', cls: 'step-go', sub: '시작!', delay: 840 }
    ];

    function paintStep(s) {
      statusEl.innerHTML = [
        '<div class="runner-rsg-stage">',
        `  <div class="runner-rsg-word ${s.cls}">${s.word}</div>`,
        `  <div class="runner-rsg-sub">${escapeHTML(s.sub)}</div>`,
        '  <button type="button" class="runner-rsg-skip" id="runner-rsg-skip">건너뛰기</button>',
        '</div>'
      ].join('');
      const skipBtn = document.getElementById('runner-rsg-skip');
      if (skipBtn) {
        skipBtn.addEventListener('click', () => mountAppNow(app, appHtml, customGuides));
      }
    }

    steps.forEach(s => {
      if (s.delay === 0) paintStep(s);
      else rsgTimers.push(setTimeout(() => paintStep(s), s.delay));
    });
    rsgTimers.push(setTimeout(() => mountAppNow(app, appHtml, customGuides), 1150));
  }

  function renderReadyGate(app, appHtml, customGuides) {
    clearRsgTimers();
    appStarted = false;
    currentScore = 0;
    frame.srcdoc = '';
    if (!statusEl) {
      mountAppNow(app, appHtml, customGuides);
      return;
    }

    const isGame = app.appType === 'game';
    const typeLabel = isGame ? '수학 게임' : (app.appType === 'application' ? '실생활 응용' : '교과 개념');
    const typeCls = isGame ? 'type-game' : (app.appType === 'application' ? 'type-application' : 'type-concept');
    const defaultRsg = getDefaultCountdown(app);
    const hasRemote = /MathLabRemote\s*\.\s*register/.test(appHtml);
    const subjectLabel = Array.isArray(app.curriculumSubjects) && app.curriculumSubjects.length > 0
      ? app.curriculumSubjects.join(' · ')
      : (app.curriculumSubject || '');
    const metaPills = [
      `<span class="runner-ready-pill ${typeCls}">${typeLabel}</span>`,
      subjectLabel ? `<span class="runner-ready-pill">${escapeHTML((app.curriculumSchool ? app.curriculumSchool + ' · ' : '') + subjectLabel)}</span>` : '',
      `<span class="runner-ready-pill">👥 ${escapeHTML(app.multiplayer || '1인')}</span>`,
      app.difficulty ? `<span class="runner-ready-pill">난이도 ${escapeHTML(app.difficulty)}</span>` : ''
    ].filter(Boolean).join('');

    const conceptChips = (Array.isArray(app.concepts) ? app.concepts.slice(0, 4) : [])
      .map(c => `<span class="runner-concept-chip">#${escapeHTML(c)}</span>`)
      .join('');

    const desc = app.description || app.summary || '준비되면 아래 버튼을 눌러 활동을 시작하세요.';
    const startLabel = (chkOn) => isGame
      ? (chkOn ? '🚀 게임 시작 (Ready · Set · Go!)' : '🚀 게임 시작')
      : (chkOn ? '🔬 탐구 시작 (Ready · Set · Go!)' : '🔬 탐구 시작하기');

    statusEl.classList.remove('hidden');
    statusEl.innerHTML = [
      '<div class="runner-ready-card" role="region" aria-label="활동 시작 대기 화면">',
      `  <div class="runner-ready-icon">${escapeHTML(app.icon || '📐')}</div>`,
      `  <h2 class="runner-ready-title">${escapeHTML(app.title)}</h2>`,
      `  <div class="runner-ready-meta">${metaPills}</div>`,
      `  <p class="runner-ready-desc">${escapeHTML(desc)}</p>`,
      conceptChips ? `  <div class="runner-ready-concepts">${conceptChips}</div>` : '',
      `  <button type="button" class="runner-start-btn" id="runner-start-btn">${startLabel(defaultRsg)}</button>`,
      `  <label class="runner-rsg-toggle"><input type="checkbox" id="runner-rsg-check"${defaultRsg ? ' checked' : ''}><span>Ready · Set · Go! 카운트다운</span></label>`,
      `  <div class="runner-ready-hint">Enter · Space 키로 시작${hasRemote ? ' · 시작 후 상단 [QR 리모컨]으로 학생 참여 가능' : ''}</div>`,
      '</div>'
    ].join('');

    const startBtn = document.getElementById('runner-start-btn');
    const rsgCheck = document.getElementById('runner-rsg-check');
    if (rsgCheck) {
      rsgCheck.addEventListener('change', () => {
        if (isGame) {
          try { localStorage.setItem(RSG_STORAGE_KEY, rsgCheck.checked ? '1' : '0'); } catch (e) {}
        }
        if (startBtn) startBtn.textContent = startLabel(rsgCheck.checked);
      });
    }
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        if (rsgCheck && rsgCheck.checked) runReadySetGo(app, appHtml, customGuides);
        else mountAppNow(app, appHtml, customGuides);
      });
    }
  }

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
  }

  function showError(msg) {
    if (!statusEl) return;
    statusEl.classList.remove('hidden');
    statusEl.innerHTML = [
      '<div style="font-size:2.4rem;">⚠️</div>',
      `<div style="font-size:1.1rem; font-weight:900; color:#0f172a;">${escapeHTML(msg)}</div>`,
      '<a href="../index.html" style="padding:10px 18px; border-radius:10px; background:#4f46e5; color:#ffffff; font-weight:800; text-decoration:none;">🏠 홈으로 돌아가기</a>'
    ].join('');
  }

  function buildSrcDoc(app, appHtml, initialFit) {
    const safeLaunchId = JSON.stringify(app.launchId || app.id);
    const safeAppId = JSON.stringify(app.id);
    const fitClass = initialFit ? ' class="ml-fit-mode"' : '';

    // 기존 128개 앱이 의존하는 공통 CSS + 호환 브릿지 + 자동 마운트 래퍼 + 한 화면 맞춤 엔진
    return `<!DOCTYPE html>
<html lang="ko"${fitClass}>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHTML(app.title)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css" crossorigin="anonymous">
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js" crossorigin="anonymous"><\/script>
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js" crossorigin="anonymous"><\/script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js" crossorigin="anonymous"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js" crossorigin="anonymous"><\/script>
  <style>
    :root {
      --color-bg: #f8fafc;
      --color-surface: #ffffff;
      --color-text: #0f172a;
      --color-primary: #4f46e5;
      --color-accent: #10b981;
      --mathlab-bg: #f8fafc;
      --mathlab-panel: #ffffff;
      --mathlab-text: #0f172a;
      --mathlab-muted: #64748b;
      --mathlab-line: #e2e8f0;
      --mathlab-primary: #4f46e5;
      --mathlab-primary-dark: #4338ca;
      --mathlab-radius: 18px;
      --mathlab-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
      background: #f8fafc;
      color: #0f172a;
      font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Segoe UI', sans-serif;
    }
    button, input, textarea, select { font: inherit; }
    .hidden { display: none !important; }
    #mathlab-view {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 18px 18px 40px;
    }
    .game-shell, .mathlab-game-shell { width: 100%; }
    .game-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 16px; }
    .game-panel {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 20px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
    }
    /* 중복 플로팅 홈버튼·푸터 정리 (공통 상단바에서 제공) */
    #floating-home-btn, #mathlab-floating-home, footer.mathlab-footer, .app-footer {
      display: none !important;
    }
    .ml-range-play-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      margin: 4px 0 4px 6px;
      border-radius: 999px;
      border: 1.5px solid #c7d2fe;
      background: #eef2ff;
      color: #4338ca;
      font-size: 0.72rem;
      font-weight: 900;
      cursor: pointer;
      vertical-align: middle;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(79, 70, 229, 0.14);
    }
    .ml-range-play-btn.playing {
      background: #fef3c7;
      border-color: #f59e0b;
      color: #b45309;
    }
    /* 전자칠판 한 화면 맞춤 모드 (스크롤 최소화) */
    html.ml-fit-mode, html.ml-fit-mode body {
      height: 100%;
    }
    html.ml-fit-mode #mathlab-view {
      max-width: 1460px;
      padding: 6px 12px 6px !important;
    }
    html.ml-fit-mode #mathlab-view > div,
    html.ml-fit-mode #mathlab-view > section {
      padding-top: 8px !important;
      padding-bottom: 8px !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
    }
    @media (max-width: 640px) {
      #mathlab-view { padding: 12px 10px 28px; }
      .game-panel { padding: 14px; }
    }
  </style>
  <script>
    (function() {
      const games = new Map();
      const apps = new Map();
      let current = null;
      let mountedOnce = false;

      window.MathLabApps = {
        register(app) { if (app && app.id) apps.set(app.id, app); },
        get(id) { return apps.get(id); },
        all() { return Array.from(apps.values()); }
      };

      window.MathLabGames = {
        register(game) {
          if (game && game.id) games.set(game.id, game);
        },
        get(id) { return games.get(id); },
        all() { return Array.from(games.values()); },
        mount(id, ctx) {
          const target = games.get(id) || games.get(${safeLaunchId}) || games.get(${safeAppId}) || Array.from(games.values())[0];
          if (!target) throw new Error('등록된 앱을 찾을 수 없습니다: ' + id);
          if (current && current !== target && typeof current.destroy === 'function') {
            try { current.destroy(); } catch(e) {}
          }
          current = target;
          const host = document.getElementById('mathlab-view') || document.body;
          return target.mount(host, ctx || {});
        },
        destroyCurrent() {
          if (current && typeof current.destroy === 'function') {
            try { current.destroy(); } catch(e) {}
          }
          current = null;
        },
        scrollToTop() { window.scrollTo({ top: 0, behavior: 'auto' }); }
      };

      window.MathLabUtils = {
        getMountContainer(container) {
          return document.getElementById('mathlab-view') || container || document.body;
        },
        getRootElement(container, selector) {
          if (container && typeof container.querySelector === 'function') {
            const found = container.querySelector(selector);
            if (found) return found;
          }
          return document.querySelector(selector);
        },
        goHome() {
          if (window.parent && window.parent !== window) {
            window.parent.location.href = '../index.html';
          }
        }
      };

      window.MathLabScoreRules = {
        calculate(opts) {
          const o = opts || {};
          return Math.max(0, (o.correctCount||0)*(o.baseScore||100) - (o.wrongCount||0)*(o.wrongPenalty||30) - (o.hintCount||0)*(o.hintPenalty||20) + (o.timeBonus||0) + (o.streakBonus||0));
        }
      };

      window.MathLabCleanup = {
        clearTimers(t) { if (Array.isArray(t)) t.forEach(id => clearInterval(id)); },
        cancelFrames(f) { if (Array.isArray(f)) f.forEach(id => cancelAnimationFrame(id)); }
      };

      window.LegacyBridge = {
        hideAllLegacySections() {},
        showNewRoot() {},
        backHome() { window.MathLabUtils.goHome(); }
      };

      window.MathLabRenderHome = window.MathLabUtils.goHome;
      window.MathLabRenderLegacyDashboard = window.MathLabUtils.goHome;
      window.goHome = window.MathLabUtils.goHome;
      window.backToHome = window.MathLabUtils.goHome;
      window.returnHome = window.MathLabUtils.goHome;
      window.showHome = window.MathLabUtils.goHome;
      window.openApp = function(id) {
        if (id === 'home') window.MathLabUtils.goHome();
      };

      function resolveSafeId(candidate) {
        const cleaned = String(candidate || '').replace(/[^a-zA-Z0-9_-]/g, '');
        if (!cleaned || cleaned === 'general') return ${safeAppId};
        return cleaned;
      }

      // 부모 창의 Firebase·모달·토스트 브릿지 연결
      window.loadGameLeaderboard = function(gameName, isDesc, containerId) {
        if (window.parent && window.parent.MathLabFirebase) {
          window.parent.MathLabFirebase.loadLeaderboard(resolveSafeId(gameName), containerId, document);
        }
      };
      window.saveGameScore = function(sheetId, gameName, nickname, score) {
        if (window.parent && window.parent.MathLabFirebase) {
          window.parent.MathLabFirebase.submitScore(resolveSafeId(gameName), nickname, score);
        }
      };
      window.setRunnerScore = function(score, options) {
        try {
          if (window.parent && window.parent.__setRunnerScore) {
            window.parent.__setRunnerScore(score, options);
          }
        } catch(e) {}
      };
      window.showRankingModal = function(appId, score, options) {
        try {
          let actualScore = score;
          let actualOpts = options;
          if (score && typeof score === 'object') {
            actualScore = Number(score.score) || 0;
            actualOpts = score;
          }
          const targetId = resolveSafeId(appId);
          const safeOpts = (actualOpts && typeof actualOpts === 'object')
            ? actualOpts
            : { title: '🏆 ' + ${JSON.stringify(app.title || '')} + ' · 명예의 전당' };
          const mergedOpts = Object.assign({ appId: targetId }, safeOpts);
          if (window.parent && window.parent.__setRunnerScore) {
            window.parent.__setRunnerScore(actualScore, mergedOpts);
          }
          if (window.parent && typeof window.parent.showRankingModal === 'function') {
            window.parent.showRankingModal(targetId, actualScore, safeOpts);
          }
        } catch(e) {}
      };
      window.showToast = function(msg, type) {
        if (window.parent && typeof window.parent.showToast === 'function') {
          window.parent.showToast(msg, type);
        }
      };
      window.MathLabRemote = {
        registerAdapter(cfg) {
          try {
            if (window.parent && window.parent.MathLabRoomHost) {
              window.parent.MathLabRoomHost.registerAdapter(cfg);
            }
          } catch(e) {}
        },
        pushState(stateObj, immediate) {
          try {
            if (window.parent && window.parent.MathLabRoomHost) {
              window.parent.MathLabRoomHost.pushState(stateObj, immediate);
            }
          } catch(e) {}
        },
        getRoomId() {
          try {
            return window.parent && window.parent.MathLabRoomHost ? window.parent.MathLabRoomHost.getRoomId() : null;
          } catch(e) { return null; }
        },
        openQRModal() {
          try {
            if (window.parent && window.parent.MathLabRoomHost && typeof window.parent.MathLabRoomHost.openQRModal === 'function') {
              window.parent.MathLabRoomHost.openQRModal();
            }
          } catch(e) {}
        }
      };

      window.__mathlabMountIsolatedApp = function() {
        if (mountedOnce) return;
        const target = games.get(${safeLaunchId}) || games.get(${safeAppId}) || Array.from(games.values())[0];
        if (target && typeof target.mount === 'function') {
          mountedOnce = true;
          current = target;
          const host = document.getElementById('mathlab-view');
          target.mount(host, {});
          if (typeof renderMathInElement === 'function') {
            try {
              renderMathInElement(host, {
                delimiters: [
                  { left: '$$', right: '$$', display: true },
                  { left: '$', right: '$', display: false },
                  { left: '\\\\(', right: '\\\\)', display: false }
                ],
                throwOnError: false
              });
            } catch(e) {}
          }
          if (window.parent && window.parent.__onRunnerMounted) {
            window.parent.__onRunnerMounted();
          }
          setTimeout(() => {
            attachAutoPlayToRanges();
            hideDuplicateHomeButtons();
            hideDuplicateRankUI();
          }, 60);
          setTimeout(() => {
            attachAutoPlayToRanges();
            hideDuplicateHomeButtons();
            hideDuplicateRankUI();
          }, 300);
          setTimeout(() => {
            attachAutoPlayToRanges();
            hideDuplicateHomeButtons();
            hideDuplicateRankUI();
          }, 800);
        }
      };

      function stripLeadingEmoji(str) {
        return String(str || '')
          .replace(/\\s+/g, ' ')
          .trim()
          .replace(/^(?:[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|[\\u2190-\\u27BF\\uFE0F\\s])+/g, '')
          .trim();
      }

      function hideDuplicateRankUI() {
        const rankTexts = new Set([
          '명예의 전당', '명예의전당', '랭킹', '랭킹 보기', '리더보드', '순위표', '명예의 전당 보기'
        ]);
        document.querySelectorAll('button, a').forEach(el => {
          if (el.dataset.mlHiddenDupRank === '1') return;
          if (el.closest('[class*="modal"], [id*="modal"]')) return;
          const cleanTxt = stripLeadingEmoji(el.textContent);
          if (rankTexts.has(cleanTxt)) {
            el.style.setProperty('display', 'none', 'important');
            el.dataset.mlHiddenDupRank = '1';
          }
        });

        const boardSelectors = [
          '.bottom-ranking-card', '.pf-bottom-ranking-card', '.seq-bottom-ranking',
          '.leaderboard-container', '.lb-section', '[class*="bottom-ranking"]',
          '[class*="ranking-card"]', '[class*="ranking-sec"]', '[class*="ranking-board"]',
          '[class*="-leaderboard"]', '[id*="bottom-ranking"]', '[id*="-lb-section"]'
        ].join(',');

        document.querySelectorAll(boardSelectors).forEach(el => {
          if (el.dataset.mlHiddenDupBoard === '1') return;
          if (el.closest('[class*="modal"], [id*="modal"]')) return;
          if (el.id === 'mathlab-view' || el.id === 'new-root') return;
          if (el.querySelector('canvas, input[type="range"]')) return;
          el.style.setProperty('display', 'none', 'important');
          el.dataset.mlHiddenDupBoard = '1';
        });

        // 클래스명이 일반 카드라도 내부 제목에 '실시간 랭킹 보드' 등이 있고 [id^="board-"]를 감싸는 하단 카드 숨김
        document.querySelectorAll('[id^="board-"]').forEach(boardInner => {
          if (boardInner.dataset.mlHiddenDupBoard === '1') return;
          if (boardInner.closest('[class*="modal"], [id*="modal"]')) return;
          if (boardInner.id === 'mathlab-view' || boardInner.id === 'new-root') return;
          if (/-wrapper$/.test(boardInner.id)) {
            if (!boardInner.querySelector('canvas, input[type="range"], table')) {
              boardInner.style.setProperty('display', 'none', 'important');
              boardInner.dataset.mlHiddenDupBoard = '1';
            }
            return;
          }
          const card = boardInner.parentElement
            ? boardInner.parentElement.closest('section, .card, .panel, [class*="ranking"], [class*="leaderboard"], div')
            : null;
          if (!card || card.dataset.mlHiddenDupBoard === '1') return;
          if (card.closest('[class*="modal"], [id*="modal"]')) return;
          if (card.id === 'mathlab-view' || card.id === 'new-root') return;
          if (card.parentElement && (card.parentElement.id === 'mathlab-view' || card.parentElement.id === 'new-root')) return;
          if (/\bgame-/.test(String(card.className || ''))) return;
          if (card.querySelector('canvas, input[type="range"], table')) return;
          const headTxt = (card.textContent || '').slice(0, 120);
          if (/실시간\\s*랭킹|명예의\\s*전당/.test(headTxt)) {
            card.style.setProperty('display', 'none', 'important');
            card.dataset.mlHiddenDupBoard = '1';
          }
        });
      }

      function hideDuplicateHomeButtons() {
        const homeTexts = new Set([
          '홈', '홈으로', '홈으로 이동', '대시보드', '대시보드 홈으로',
          '대시보드로 돌아가기', '메인으로', '목록으로'
        ]);
        const onclickRe = /goHome|goHomeAction|backHome|backToHome|returnHome|showHome|openApp\\(\\s*['"]home['"]/i;
        const classOrIdRe = /(?:^|[-_\\s])(?:home-btn|btn-home|back-home|scl-home|home)(?:$|[-_\\s])/i;
        document.querySelectorAll('button, a').forEach(el => {
          if (el.dataset.mlHiddenDupHome === '1') return;
          const rawTxt = (el.textContent || '').replace(/\\s+/g, ' ').trim();
          const cleanTxt = rawTxt.replace(/^[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|^[\\u2190-\\u27BF\\uFE0F\\s]+/g, '').trim();
          const onclick = el.getAttribute('onclick') || '';
          const cls = typeof el.className === 'string' ? el.className : '';
          const idAttr = el.id || '';
          const isHomeText = homeTexts.has(cleanTxt);
          const isHomeAttr = onclickRe.test(onclick) || classOrIdRe.test(cls) || classOrIdRe.test(idAttr);
          if (isHomeText || (isHomeAttr && rawTxt.length <= 16)) {
            el.style.setProperty('display', 'none', 'important');
            el.dataset.mlHiddenDupHome = '1';
          }
        });
      }

      function attachAutoPlayToRanges() {
        const ranges = document.querySelectorAll('input[type="range"]');
        ranges.forEach(range => {
          if (range.dataset.mlAutoplayBound === '1') return;
          range.dataset.mlAutoplayBound = '1';

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ml-range-play-btn';
          btn.textContent = '▶';
          btn.title = '슬라이더 자동 변화 관찰 (재생/정지)';
          btn.setAttribute('aria-label', '슬라이더 자동 재생');

          let timer = null;
          let dir = 1;

          function stop() {
            if (timer) {
              clearInterval(timer);
              timer = null;
            }
            btn.classList.remove('playing');
            btn.textContent = '▶';
          }

          function tick() {
            if (!document.body.contains(range)) {
              stop();
              return;
            }
            const min = Number.isFinite(parseFloat(range.min)) ? parseFloat(range.min) : 0;
            const max = Number.isFinite(parseFloat(range.max)) ? parseFloat(range.max) : 100;
            const rawStep = parseFloat(range.step);
            const baseStep = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : ((max - min) / 100 || 1);
            const totalSteps = (max - min) / baseStep;
            const mult = totalSteps > 120 ? Math.ceil(totalSteps / 100) : 1;
            const delta = baseStep * mult;

            let cur = parseFloat(range.value);
            if (!Number.isFinite(cur)) cur = min;
            let next = cur + dir * delta;

            if (next >= max) {
              next = max;
              dir = -1;
            } else if (next <= min) {
              next = min;
              dir = 1;
            }
            range.value = String(next);
            range.dispatchEvent(new Event('input', { bubbles: true }));
            range.dispatchEvent(new Event('change', { bubbles: true }));
          }

          btn.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            if (timer) {
              stop();
            } else {
              btn.classList.add('playing');
              btn.textContent = '⏸';
              timer = setInterval(tick, 65);
            }
          });

          range.addEventListener('pointerdown', stop);
          range.insertAdjacentElement('afterend', btn);
        });
      }

      window.__mlFitEnabled = ${initialFit ? 'true' : 'false'};
      let __mlFittingInProgress = false;

      function compressRedundantHeaderSpaces() {
        const view = document.getElementById('mathlab-view');
        if (!view) return;
        const headers = view.querySelectorAll('header, [class*="-header"]');
        headers.forEach(h => {
          if (h.dataset.mlFitCompacted === '1') return;
          h.dataset.mlFitCompacted = '1';
          h.style.marginBottom = '8px';
          h.style.paddingTop = '6px';
          h.style.paddingBottom = '6px';
          h.querySelectorAll('h1, h2').forEach(t => {
            t.style.fontSize = 'clamp(1.15rem, 2.2vw, 1.5rem)';
            t.style.marginBottom = '2px';
          });
          h.querySelectorAll('p').forEach(p => {
            p.style.fontSize = '0.86rem';
            p.style.marginBottom = '0';
          });
        });
      }

      function applySmartViewportFit() {
        if (__mlFittingInProgress) return;
        __mlFittingInProgress = true;
        try {
          const root = document.getElementById('new-root');
          const view = document.getElementById('mathlab-view') || root;
          if (!root || !view) return;

          root.style.zoom = '';
          document.body.style.overflowY = '';

          document.querySelectorAll('[data-ml-fit-canvas-box="1"]').forEach(el => {
            el.style.height = '';
            el.style.minHeight = '';
          });

          if (!window.__mlFitEnabled) return;

          compressRedundantHeaderSpaces();

          const availH = Math.max(320, window.innerHeight - 8);
          const canvases = Array.from(document.querySelectorAll('canvas')).filter(cv => {
            const r = cv.getBoundingClientRect();
            return r.width > 80 && r.height > 80;
          });

          if (canvases.length > 0) {
            // 캔버스 게임은 포인터 좌표 보존을 위해 zoom 대신 캔버스 컨테이너 높이를 가용 높이에 맞춤
            canvases.forEach(cv => {
              const box = cv.closest('[class*="arena-container"], [class*="arena"], [class*="canvas-wrap"]') || cv.parentElement;
              if (!box) return;
              const top = box.getBoundingClientRect().top;
              const targetH = Math.max(300, Math.floor(window.innerHeight - top - 16));
              if (box.getBoundingClientRect().height > targetH) {
                box.style.minHeight = '0';
                box.style.height = targetH + 'px';
                box.dataset.mlFitCanvasBox = '1';
              }
            });
            window.dispatchEvent(new Event('resize'));
            if (document.documentElement.scrollHeight <= window.innerHeight + 6) {
              document.body.style.overflowY = 'hidden';
            }
            return;
          }

          // DOM/키패드 게임: 자연 높이 측정 후 뷰포트 비율로 zoom 맞춤
          root.style.zoom = '1';
          const naturalH = Math.max(view.scrollHeight, document.documentElement.scrollHeight);
          if (naturalH > availH) {
            const scale = Math.max(0.56, Math.min(1, availH / naturalH));
            root.style.zoom = scale.toFixed(4);
          }
          if (document.documentElement.scrollHeight <= window.innerHeight + 6 || root.style.zoom !== '1') {
            document.body.style.overflowY = 'hidden';
          }
        } finally {
          setTimeout(() => { __mlFittingInProgress = false; }, 60);
        }
      }

      window.__mlSetFitMode = function(enabled) {
        window.__mlFitEnabled = !!enabled;
        document.documentElement.classList.toggle('ml-fit-mode', window.__mlFitEnabled);
        applySmartViewportFit();
      };

      function startDomObservers() {
        attachAutoPlayToRanges();
        hideDuplicateHomeButtons();
        hideDuplicateRankUI();
        if (typeof MutationObserver !== 'undefined' && !window.__mlDomObsStarted) {
          const rootTarget = document.body || document.documentElement;
          if (!rootTarget) return;
          window.__mlDomObsStarted = true;
          const obs = new MutationObserver(() => {
            attachAutoPlayToRanges();
            hideDuplicateHomeButtons();
            hideDuplicateRankUI();
          });
          obs.observe(rootTarget, { childList: true, subtree: true });
        }
      }
      startDomObservers();
      window.addEventListener('DOMContentLoaded', () => {
        startDomObservers();
        setTimeout(applySmartViewportFit, 120);
        setTimeout(applySmartViewportFit, 420);
        setTimeout(applySmartViewportFit, 880);
      });
      let __mlResizeTimer = null;
      window.addEventListener('resize', () => {
        if (__mlFittingInProgress || !window.__mlFitEnabled) return;
        clearTimeout(__mlResizeTimer);
        __mlResizeTimer = setTimeout(applySmartViewportFit, 140);
      });
      document.addEventListener('click', (e) => {
        if (!window.__mlFitEnabled) return;
        if (e.target && e.target.closest('button, [role="tab"]')) {
          setTimeout(applySmartViewportFit, 160);
        }
      });
      setTimeout(applySmartViewportFit, 150);
      setTimeout(applySmartViewportFit, 450);
    })();
  <\/script>
</head>
<body>
  <div id="new-root">
    <main id="mathlab-view"></main>
  </div>

  ${appHtml}

  <script>
    (function() {
      window.__mathlabMountIsolatedApp();
      window.addEventListener('DOMContentLoaded', function() {
        window.__mathlabMountIsolatedApp();
        setTimeout(window.__mathlabMountIsolatedApp, 120);
        setTimeout(window.__mathlabMountIsolatedApp, 350);
      });
      setTimeout(window.__mathlabMountIsolatedApp, 120);
      setTimeout(window.__mathlabMountIsolatedApp, 350);
    })();
  <\/script>
</body>
</html>`;
  }

  function isVisibleInFrame(el) {
    if (!el) return false;
    try {
      const win = el.ownerDocument && el.ownerDocument.defaultView;
      const st = win ? win.getComputedStyle(el) : null;
      if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 16 && r.height > 12;
    } catch (e) {
      return false;
    }
  }

  function findFirstVisible(doc, selectorList) {
    if (!doc) return null;
    for (const sel of selectorList) {
      try {
        const list = doc.querySelectorAll(sel);
        for (const el of list) {
          if (isVisibleInFrame(el)) return el;
        }
      } catch (e) {}
    }
    return null;
  }

  function buildSmartAppGuideSteps(app, customGuides) {
    const doc = frame && frame.contentDocument;
    const steps = [];
    const usedEls = new Set();
    const colors = ['yellow', 'sky', 'mint', 'peach'];

    // 1) data/app-guides.json 에 정의된 맞춤형 가이드 우선 적용
    const customList = customGuides && Array.isArray(customGuides[app.id]) ? customGuides[app.id] : null;
    if (doc && customList && customList.length > 0) {
      customList.forEach((item, idx) => {
        const el = findFirstVisible(doc, [item.selector]);
        if (el) {
          usedEls.add(el);
          steps.push({
            targetEl: el,
            targetFrame: frame,
            title: item.title,
            body: item.body,
            noteColor: item.noteColor || colors[idx % colors.length]
          });
        }
      });
    }

    // 2) 커스텀 스텝이 없거나 부족하면 지능형 DOM 분석 엔진이 실제 조작 요소 자동 탐지
    if (doc && steps.length < 2) {
      const conceptsText = (app.concepts && app.concepts.length)
        ? '\n• 핵심 개념: ' + app.concepts.slice(0, 4).join(', ')
        : '';

      // (a) 안내 문구/목표 영역
      const introEl = findFirstVisible(doc, [
        '.highlight-msg', '.poly-msg', '.guide-banner', '.ab-tutor-box',
        '[class*="highlight"]', '[class*="intro"]', '[class*="msg"]', 'h1', 'h2'
      ]);
      if (introEl && !usedEls.has(introEl)) {
        usedEls.add(introEl);
        steps.push({
          targetEl: introEl,
          targetFrame: frame,
          title: `${app.icon || '📐'} 1. ${app.title} 목표`,
          body: (app.description || app.summary || '화면을 직접 조작하며 수학 원리를 실험해 보세요.') + conceptsText,
          noteColor: 'yellow'
        });
      }

      // (b) 모드/탭 버튼 그룹
      const modeEl = findFirstVisible(doc, [
        '.toggle-wrapper', '.poly-tabs', '.tax-elec-tabs', '.ab-mode-bar',
        '.pf-mode-bar', '[role="tablist"]', '[class*="tabs"]', '[class*="mode-bar"]'
      ]);
      if (modeEl && !usedEls.has(modeEl)) {
        const btnNames = Array.from(modeEl.querySelectorAll('button'))
          .filter(b => isVisibleInFrame(b) && b.dataset.mlHiddenDupHome !== '1')
          .map(b => b.textContent.replace(/\s+/g, ' ').trim())
          .filter(Boolean)
          .slice(0, 4);
        if (btnNames.length > 0) {
          usedEls.add(modeEl);
          steps.push({
            targetEl: modeEl,
            targetFrame: frame,
            title: '🎛️ 모드 및 조건 선택하기',
            body: `여기서 [${btnNames.join(' · ')}] 버튼을 눌러 실험 조건이나 게임 모드를 전환할 수 있습니다.`,
            noteColor: 'sky'
          });
        }
      }

      // (c) 핵심 조작 영역 (카드/문/캔버스/SVG/보드)
      const stageEl = findFirstVisible(doc, [
        '.doors-wrapper', '.ab-frame', '[class*="arena"]', 'canvas', 'svg',
        '[class*="board"]', '[class*="grid"]', '[class*="stage"]'
      ]);
      if (stageEl && !usedEls.has(stageEl)) {
        usedEls.add(stageEl);
        const tag = stageEl.tagName.toLowerCase();
        const hint = tag === 'canvas'
          ? '캔버스 위를 직접 클릭하거나 드래그·터치하여 실험이나 플레이를 진행하세요.'
          : tag === 'svg'
            ? '도형과 그래프 요소를 직접 조작하며 실시간 변화를 관찰하세요.'
            : '표시된 카드나 보드 칸을 직접 클릭·선택해 문제를 해결해 보세요.';
        steps.push({
          targetEl: stageEl,
          targetFrame: frame,
          title: '🧪 핵심 조작 영역',
          body: hint,
          noteColor: 'mint'
        });
      }

      // (d) 슬라이더 + [▶] 자동 재생
      const rangeEl = findFirstVisible(doc, ['input[type="range"]']);
      if (rangeEl) {
        const sliderWrap = rangeEl.closest('.sliders-wrapper, .poly-sliders, .slider-group, .poly-slider-group') || rangeEl.parentElement;
        if (sliderWrap && !usedEls.has(sliderWrap)) {
          usedEls.add(sliderWrap);
          steps.push({
            targetEl: sliderWrap,
            targetFrame: frame,
            title: '🎚️ 슬라이더 & ▶ 자동 재생',
            body: '슬라이더를 직접 움직이거나 각 슬라이더 옆의 [▶] 자동 재생 버튼을 눌러 값이 변할 때의 움직임을 자동으로 관찰해 보세요.',
            noteColor: 'peach'
          });
        }
      }

      // (e) 결과/통계/랭킹 보드
      const statEl = findFirstVisible(doc, [
        '.monty-stats', '.calc-board', '.poly-board', '.pf-bottom-ranking-card',
        '[class*="stats"]', '[class*="result"]', '[class*="ranking"]'
      ]);
      if (statEl && !usedEls.has(statEl)) {
        usedEls.add(statEl);
        steps.push({
          targetEl: statEl,
          targetFrame: frame,
          title: '📊 결과 및 기록 확인',
          body: '실험 누적 결과나 수학 공식, 명예의 전당 순위가 이곳에 실시간으로 표시됩니다.',
          noteColor: 'yellow'
        });
      }
    }

    // 3) 만약 iframe 내부에서 아무 요소도 못 찾은 극히 예외적 경우에만 안전한 폴백
    if (steps.length === 0) {
      steps.push({
        selector: '#app-sandbox-frame',
        title: `${app.icon || '📐'} ${app.title}`,
        body: app.description || app.summary || '화면을 직접 클릭하고 조작하며 수학 원리를 탐구해 보세요.',
        noteColor: 'yellow'
      });
    }

    // 마지막 안내로 상단 공통 초기화·명예의 전당(또는 한 화면 맞춤) 1줄 팁 추가
    if (app.hideRanking) {
      steps.push({
        selector: '#runner-reset-btn',
        title: '🔄 초기화 & 📐 한 화면 맞춤',
        body: '언제든 [🔄 다시하기]로 초기 조건으로 되돌리거나 [📐 한 화면 맞춤]으로 전자칠판 화면을 조절할 수 있습니다.',
        noteColor: 'peach'
      });
    } else {
      steps.push({
        selector: '#runner-reset-btn',
        title: '🔄 초기화 & 🏆 명예의 전당',
        body: '언제든 [🔄 다시하기]로 처음 상태로 돌리거나 [🏆 명예의 전당]에 익명 닉네임으로 점수를 등록할 수 있습니다.',
        noteColor: 'peach'
      });
    }

    return steps;
  }

  window.__setRunnerScore = function (s, opts) {
    currentScore = Number(s) || 0;
    if (opts && typeof opts === 'object') {
      currentRankOptions = opts;
    }
  };

  window.__onRunnerMounted = function () {
    if (statusEl) statusEl.classList.add('hidden');
  };

  const MERGED_ALIASES = {
    'monty-hall-show': 'monty-hall',
    'loan-simulator': 'finance-math',
    'cubic-anatomy-2': 'polynomial-anatomy',
    'extrema-coaster': 'polynomial-anatomy',
    'asymptote-escape': 'rational-irrational-functions'
  };

  async function initRunner() {
    const params = new URLSearchParams(window.location.search);
    const rawAppId = params.get('app');
    const appId = MERGED_ALIASES[rawAppId] || rawAppId;
    if (!appId) {
      showError('실행할 앱이 지정되지 않았습니다.');
      return;
    }

    try {
      const res = await fetch('../data/apps-manifest.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('매니페스트 로드 실패');
      const data = await res.json();
      const app = (data.apps || []).find(a => a.id === appId || a.launchId === appId);
      if (!app) {
        showError('등록되지 않은 앱 ID입니다. 화이트리스트 목록에 없습니다.');
        return;
      }

      currentApp = app;
      // 최근 접속 앱 브라우저 저장 (익명 앱 ID만 최대 12개 유지)
      try {
        const key = 'mathlab_v3_recent_apps';
        const prev = JSON.parse(localStorage.getItem(key) || '[]');
        const list = Array.isArray(prev) ? prev.filter(id => typeof id === 'string' && id && id !== app.id) : [];
        localStorage.setItem(key, JSON.stringify([app.id, ...list].slice(0, 12)));
      } catch (e) {}
      document.title = `${app.title} · 수학 실험실 v3.0`;
      iconEl.textContent = app.icon || '📐';
      titleEl.textContent = app.title;
      const subjectLabel = Array.isArray(app.curriculumSubjects) && app.curriculumSubjects.length > 0
        ? app.curriculumSubjects.join(' · ')
        : (app.curriculumSubject || '');
      subjectBadgeEl.textContent = `${app.curriculumSchool || ''} · ${subjectLabel}`.replace(/^\s*·\s*|\s*·\s*$/g, '');
      multiBadgeEl.textContent = `👥 ${app.multiplayer || '1인'}`;

      const [appRes, guidesRes] = await Promise.all([
        fetch('../' + app.path, { cache: 'no-store' }),
        fetch('../data/app-guides.json', { cache: 'no-store' }).catch(() => null)
      ]);
      if (!appRes.ok) throw new Error('앱 파일 로드 실패');
      const appHtml = await appRes.text();
      let customGuides = {};
      if (guidesRes && guidesRes.ok) {
        try { customGuides = await guidesRes.json(); } catch (e) {}
      }

      if (rankBtn) {
        rankBtn.classList.toggle('hidden', !!app.hideRanking);
      }

      fitEnabled = app.appType === 'game';
      if (fitBtn) {
        fitBtn.classList.toggle('active', fitEnabled);
        fitBtn.textContent = fitEnabled ? '📐 한 화면 맞춤 ON' : '📐 한 화면 맞춤';
      }

      if (app.needsReadyGate && params.get('guide') !== '1' && params.get('autostart') !== '1') {
        renderReadyGate(app, appHtml, customGuides);
      } else {
        pendingGuideAfterStart = params.get('guide') === '1';
        mountAppNow(app, appHtml, customGuides);
      }

      window.addEventListener('keydown', (e) => {
        if (appStarted) return;
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const tag = (e.target && e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'a') return;
        if (document.querySelector('.ml-modal-overlay.show, .sg-overlay, [class*="modal"].on')) return;
        e.preventDefault();
        if (rsgActive) {
          mountAppNow(app, appHtml, customGuides);
        } else if (isCountdownEnabledFor(app)) {
          runReadySetGo(app, appHtml, customGuides);
        } else {
          mountAppNow(app, appHtml, customGuides);
        }
      });

      if (fitBtn) {
        fitBtn.addEventListener('click', () => {
          fitEnabled = !fitEnabled;
          fitBtn.classList.toggle('active', fitEnabled);
          fitBtn.textContent = fitEnabled ? '📐 한 화면 맞춤 ON' : '📐 한 화면 맞춤';
          if (!appStarted) return;
          try {
            if (frame.contentWindow && typeof frame.contentWindow.__mlSetFitMode === 'function') {
              frame.contentWindow.__mlSetFitMode(fitEnabled);
            }
          } catch (e) {}
        });
      }

      if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', () => {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          } else {
            document.exitFullscreen().catch(() => {});
          }
        });
        document.addEventListener('fullscreenchange', () => {
          const isFs = !!document.fullscreenElement;
          fullscreenBtn.classList.toggle('active', isFs);
          fullscreenBtn.textContent = isFs ? '⛶ 전체화면 종료' : '⛶ 전체화면';
        });
      }

      guideBtn.addEventListener('click', () => {
        if (!appStarted) {
          pendingGuideAfterStart = true;
          mountAppNow(app, appHtml, customGuides);
          return;
        }
        if (window.SpotlightGuide) {
          window.SpotlightGuide.start(buildSmartAppGuideSteps(app, customGuides));
        }
      });

      if (qrBtn) {
        qrBtn.addEventListener('click', () => {
          if (window.MathLabRoomHost) window.MathLabRoomHost.openQRModal();
        });
      }

      resetBtn.addEventListener('click', () => {
        if (!appStarted) {
          if (window.showToast) window.showToast('시작 버튼을 눌러 활동에 들어가세요.', 'info');
          return;
        }
        currentScore = 0;
        if (app.needsReadyGate && getDefaultCountdown(app)) {
          appStarted = false;
          frame.srcdoc = '';
          runReadySetGo(app, appHtml, customGuides);
          return;
        }
        try {
          const win = frame.contentWindow;
          if (win && win.MathLabGames) {
            const g = win.MathLabGames.get(app.launchId) || win.MathLabGames.get(app.id) || win.MathLabGames.all()[0];
            if (g && typeof g.reset === 'function') {
              g.reset();
              if (window.showToast) window.showToast('실험을 초기 상태로 되돌렸습니다.', 'info');
              return;
            }
          }
        } catch (e) {}
        frame.srcdoc = buildSrcDoc(app, appHtml, fitEnabled);
      });

      rankBtn.addEventListener('click', () => {
        if (typeof window.showRankingModal === 'function') {
          const targetId = (currentRankOptions && currentRankOptions.appId) || app.launchId || app.id;
          const opts = Object.assign({
            title: `🏆 ${app.title} · 명예의 전당`
          }, currentRankOptions || {});
          window.showRankingModal(targetId, currentScore, opts);
        }
      });
    } catch (err) {
      console.error('[AppRunner]', err);
      showError('앱을 불러오는 중 문제가 발생했습니다.');
    }
  }

  initRunner();
})();
