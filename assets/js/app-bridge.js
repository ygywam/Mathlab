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
          setTimeout(attachAutoPlayToRanges, 60);
        }
      };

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

      window.addEventListener('DOMContentLoaded', () => {
        attachAutoPlayToRanges();
        if (typeof MutationObserver !== 'undefined') {
          const obs = new MutationObserver(() => attachAutoPlayToRanges());
          obs.observe(document.body, { childList: true, subtree: true });
        }
      });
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

  function buildAppGuideSteps(app) {
    const conceptsText = (app.concepts && app.concepts.length)
      ? '\n• 핵심 개념: ' + app.concepts.slice(0, 5).join(', ')
      : '';
    const descText = (app.description || app.summary || '직접 수치를 조절하거나 도형을 움직이며 수학 원리를 탐구해 보세요.') + conceptsText;

    return [
      {
        selector: '#runner-app-title',
        title: `${app.icon || '📐'} ${app.title}`,
        body: descText,
        noteColor: 'yellow'
      },
      {
        selector: '#app-sandbox-frame',
        title: '🧪 실험 및 플레이 영역',
        body: '가운데 화면에서 슬라이더, 버튼, 캔버스를 마우스나 터치로 직접 조작해 보세요. 1~2인용 게임은 상단 모드 버튼으로 2인 전자칠판 대결도 가능합니다.',
        noteColor: 'sky',
        padding: 4
      },
      {
        selector: '#runner-reset-btn',
        title: '🔄 처음 상태로 다시하기',
        body: '실험을 초기화하거나 새 게임을 바로 시작하고 싶을 때 누르세요.',
        noteColor: 'mint'
      },
      {
        selector: '#runner-rank-btn',
        title: '🏆 명예의 전당 & 홈 이동',
        body: '점수 기록이 있는 활동은 명예의 전당에 익명 닉네임으로 순위를 남길 수 있습니다. 다른 앱으로 가려면 왼쪽 [🏠 홈]을 누르세요.',
        noteColor: 'peach'
      }
    ];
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

      const appRes = await fetch('../' + app.path);
      if (!appRes.ok) throw new Error('앱 파일 로드 실패');
      const appHtml = await appRes.text();

      frame.srcdoc = buildSrcDoc(app, appHtml);
      setTimeout(() => {
        if (statusEl) statusEl.classList.add('hidden');
      }, 900);

      guideBtn.addEventListener('click', () => {
        if (window.SpotlightGuide) {
          window.SpotlightGuide.start(buildAppGuideSteps(app));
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

      // 첫 진입 시 안내가 필요하면 사용자가 언제든 사용법 버튼으로 확인 가능
      if (params.get('guide') === '1' && window.SpotlightGuide) {
        setTimeout(() => window.SpotlightGuide.start(buildAppGuideSteps(app)), 450);
      }
    } catch (err) {
      console.error('[AppRunner]', err);
      showError('앱을 불러오는 중 문제가 발생했습니다.');
    }
  }

  initRunner();
})();
