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
  const resetBtn = document.getElementById('runner-reset-btn');
  const rankBtn = document.getElementById('runner-rank-btn');

  let currentApp = null;
  let currentScore = 0;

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

  function buildSrcDoc(app, appHtml) {
    const safeLaunchId = JSON.stringify(app.launchId || app.id);
    const safeAppId = JSON.stringify(app.id);

    // 기존 128개 앱이 의존하는 공통 CSS + 호환 브릿지 + 자동 마운트 래퍼
    return `<!DOCTYPE html>
<html lang="ko">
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

      // 부모 창의 Firebase·모달·토스트 브릿지 연결
      window.loadGameLeaderboard = function(gameName, isDesc, containerId) {
        if (window.parent && window.parent.MathLabFirebase) {
          window.parent.MathLabFirebase.loadLeaderboard(gameName, containerId, document);
        }
      };
      window.saveGameScore = function(sheetId, gameName, nickname, score) {
        if (window.parent && window.parent.MathLabFirebase) {
          window.parent.MathLabFirebase.submitScore(gameName, nickname, score);
        }
      };
      window.showRankingModal = function(appId, score) {
        try {
          if (window.parent && window.parent.__setRunnerScore) {
            window.parent.__setRunnerScore(score);
          }
          if (window.parent && typeof window.parent.showRankingModal === 'function') {
            window.parent.showRankingModal(appId || ${safeLaunchId}, score);
          }
        } catch(e) {}
      };
      window.showToast = function(msg, type) {
        if (window.parent && typeof window.parent.showToast === 'function') {
          window.parent.showToast(msg, type);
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
          const card = boardInner.parentElement
            ? boardInner.parentElement.closest('section, .card, .panel, [class*="ranking"], [class*="leaderboard"], div')
            : null;
          if (!card || card.dataset.mlHiddenDupBoard === '1') return;
          if (card.closest('[class*="modal"], [id*="modal"]')) return;
          if (card.id === 'mathlab-view' || card.id === 'new-root') return;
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
      window.addEventListener('DOMContentLoaded', startDomObservers);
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

    // 마지막 안내로 상단 공통 초기화·명예의 전당 1줄 팁 추가
    steps.push({
      selector: '#runner-reset-btn',
      title: '🔄 초기화 & 🏆 명예의 전당',
      body: '언제든 [🔄 다시하기]로 처음 상태로 돌리거나 [🏆 명예의 전당]에 익명 닉네임으로 점수를 등록할 수 있습니다.',
      noteColor: 'peach'
    });

    return steps;
  }

  window.__setRunnerScore = function (s) {
    currentScore = Number(s) || 0;
  };

  window.__onRunnerMounted = function () {
    if (statusEl) statusEl.classList.add('hidden');
  };

  async function initRunner() {
    const params = new URLSearchParams(window.location.search);
    const appId = params.get('app');
    if (!appId) {
      showError('실행할 앱이 지정되지 않았습니다.');
      return;
    }

    try {
      const res = await fetch('../data/apps-manifest.json');
      if (!res.ok) throw new Error('매니페스트 로드 실패');
      const data = await res.json();
      const app = (data.apps || []).find(a => a.id === appId || a.launchId === appId);
      if (!app) {
        showError('등록되지 않은 앱 ID입니다. 화이트리스트 목록에 없습니다.');
        return;
      }

      currentApp = app;
      document.title = `${app.title} · 수학 실험실 v3.0`;
      iconEl.textContent = app.icon || '📐';
      titleEl.textContent = app.title;
      subjectBadgeEl.textContent = `${app.curriculumSchool || ''} · ${app.curriculumSubject || ''}`.replace(/^\s*·\s*|\s*·\s*$/g, '');
      multiBadgeEl.textContent = `👥 ${app.multiplayer || '1인'}`;

      const [appRes, guidesRes] = await Promise.all([
        fetch('../' + app.path),
        fetch('../data/app-guides.json').catch(() => null)
      ]);
      if (!appRes.ok) throw new Error('앱 파일 로드 실패');
      const appHtml = await appRes.text();
      let customGuides = {};
      if (guidesRes && guidesRes.ok) {
        try { customGuides = await guidesRes.json(); } catch (e) {}
      }

      frame.srcdoc = buildSrcDoc(app, appHtml);
      setTimeout(() => {
        if (statusEl) statusEl.classList.add('hidden');
      }, 900);

      guideBtn.addEventListener('click', () => {
        if (window.SpotlightGuide) {
          window.SpotlightGuide.start(buildSmartAppGuideSteps(app, customGuides));
        }
      });

      resetBtn.addEventListener('click', () => {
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
        frame.srcdoc = buildSrcDoc(app, appHtml);
      });

      rankBtn.addEventListener('click', () => {
        if (typeof window.showRankingModal === 'function') {
          window.showRankingModal(app.launchId || app.id, currentScore, {
            title: `🏆 ${app.title} · 명예의 전당`
          });
        }
      });

      // 첫 진입 시 안내가 필요하면 마운트 완료 후 실제 내부 요소를 비추는 가이드 실행
      if (params.get('guide') === '1' && window.SpotlightGuide) {
        setTimeout(() => window.SpotlightGuide.start(buildSmartAppGuideSteps(app, customGuides)), 650);
      }
    } catch (err) {
      console.error('[AppRunner]', err);
      showError('앱을 불러오는 중 문제가 발생했습니다.');
    }
  }

  initRunner();
})();
