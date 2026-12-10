/* =========================================================
   스포트라이트 포스트잇 가이드 엔진 (SpotlightGuide)
   - 메인 대시보드 및 개별 앱 실행기 공용
   ========================================================= */
(function () {
  let state = {
    active: false,
    steps: [],
    index: 0,
    onClose: null,
    overlayEl: null,
    ringEl: null,
    cardEl: null
  };

  function resolveTargetRect(selector) {
    if (!selector) return null;
    try {
      if (selector.startsWith('iframe:')) {
        const parts = selector.split(':');
        const iframeSel = parts[1] || 'iframe';
        const innerSel = parts.slice(2).join(':');
        const iframe = document.querySelector(iframeSel);
        if (!iframe) return null;
        const iframeRect = iframe.getBoundingClientRect();
        if (!innerSel || !iframe.contentDocument) return iframeRect;
        const innerEl = iframe.contentDocument.querySelector(innerSel);
        if (!innerEl) return iframeRect;
        const r = innerEl.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return iframeRect;
        return {
          left: iframeRect.left + r.left,
          top: iframeRect.top + r.top,
          right: iframeRect.left + r.right,
          bottom: iframeRect.top + r.bottom,
          width: r.width,
          height: r.height
        };
      }
      const el = document.querySelector(selector);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return rect;
    } catch (e) {
      return null;
    }
  }

  function ensureScrolledIntoView(selector) {
    if (!selector || selector.startsWith('iframe:')) return;
    try {
      const el = document.querySelector(selector);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < 16 || rect.bottom > window.innerHeight - 16) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (e) {}
  }

  function buildDom() {
    if (state.overlayEl) state.overlayEl.remove();

    const overlay = document.createElement('div');
    overlay.className = 'sg-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const ring = document.createElement('div');
    ring.className = 'sg-spotlight-ring';

    const card = document.createElement('div');
    card.className = 'sg-postit';
    card.innerHTML = [
      '<div class="sg-tape"></div>',
      '<div class="sg-head">',
      '  <span class="sg-step-badge" id="sg-step-badge"></span>',
      '  <button type="button" class="sg-close-x" id="sg-close-x" aria-label="가이드 닫기">✕</button>',
      '</div>',
      '<h3 class="sg-title" id="sg-title"></h3>',
      '<p class="sg-body" id="sg-body"></p>',
      '<div class="sg-actions">',
      '  <button type="button" class="sg-btn" id="sg-prev">◀ 이전</button>',
      '  <div class="sg-dots" id="sg-dots"></div>',
      '  <button type="button" class="sg-btn sg-btn-primary" id="sg-next">다음 ▶</button>',
      '</div>'
    ].join('');

    overlay.appendChild(ring);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
    card.querySelector('#sg-close-x').addEventListener('click', close);
    card.querySelector('#sg-prev').addEventListener('click', () => go(state.index - 1));
    card.querySelector('#sg-next').addEventListener('click', () => {
      if (state.index >= state.steps.length - 1) close();
      else go(state.index + 1);
    });

    state.overlayEl = overlay;
    state.ringEl = ring;
    state.cardEl = card;
  }

  function positionStep() {
    if (!state.active || !state.ringEl || !state.cardEl) return;
    const step = state.steps[state.index];
    const pad = typeof step.padding === 'number' ? step.padding : 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let rect = resolveTargetRect(step.selector);
    if (!rect) {
      // 타겟이 화면에 없으면 중앙 영역을 부드럽게 표시
      rect = {
        left: Math.max(16, vw / 2 - 140),
        top: Math.max(80, vh / 2 - 70),
        width: Math.min(280, vw - 32),
        height: 120
      };
      rect.right = rect.left + rect.width;
      rect.bottom = rect.top + rect.height;
    }

    const rLeft = Math.max(6, rect.left - pad);
    const rTop = Math.max(6, rect.top - pad);
    const rWidth = Math.min(vw - rLeft - 6, rect.width + pad * 2);
    const rHeight = Math.min(vh - rTop - 6, rect.height + pad * 2);

    state.ringEl.style.left = rLeft + 'px';
    state.ringEl.style.top = rTop + 'px';
    state.ringEl.style.width = Math.max(36, rWidth) + 'px';
    state.ringEl.style.height = Math.max(36, rHeight) + 'px';

    // 포스트잇 카드 배치 계산 (아래 -> 위 -> 우측 -> 중앙 하단 순으로 공간 확인)
    const cardRect = state.cardEl.getBoundingClientRect();
    const cw = cardRect.width || Math.min(330, vw - 24);
    const ch = cardRect.height || 210;
    const gap = 16;

    let top;
    if (rTop + rHeight + gap + ch <= vh - 12) {
      top = rTop + rHeight + gap;
    } else if (rTop - gap - ch >= 12) {
      top = rTop - gap - ch;
    } else {
      top = Math.max(12, Math.min(vh - ch - 12, vh / 2 - ch / 2));
    }

    let left = rLeft + rWidth / 2 - cw / 2;
    left = Math.max(12, Math.min(vw - cw - 12, left));

    state.cardEl.style.top = Math.round(top) + 'px';
    state.cardEl.style.left = Math.round(left) + 'px';
  }

  function renderStep() {
    const step = state.steps[state.index];
    const colors = ['yellow', 'mint', 'sky', 'peach'];
    const color = step.noteColor || colors[state.index % colors.length];

    state.cardEl.setAttribute('data-color', color);
    state.cardEl.querySelector('#sg-step-badge').textContent = `📌 포스트잇 가이드 ${state.index + 1} / ${state.steps.length}`;
    state.cardEl.querySelector('#sg-title').textContent = step.title || '';
    state.cardEl.querySelector('#sg-body').textContent = step.body || '';

    const prevBtn = state.cardEl.querySelector('#sg-prev');
    const nextBtn = state.cardEl.querySelector('#sg-next');
    prevBtn.disabled = state.index === 0;
    nextBtn.textContent = state.index >= state.steps.length - 1 ? '완료 ✔' : '다음 ▶';

    const dotsEl = state.cardEl.querySelector('#sg-dots');
    dotsEl.innerHTML = '';
    state.steps.forEach((_, idx) => {
      const dot = document.createElement('span');
      dot.className = 'sg-dot' + (idx === state.index ? ' active' : '');
      dotsEl.appendChild(dot);
    });

    ensureScrolledIntoView(step.selector);
    positionStep();
    setTimeout(positionStep, 260);
  }

  function go(nextIdx) {
    if (nextIdx < 0 || nextIdx >= state.steps.length) return;
    state.index = nextIdx;
    renderStep();
  }

  function onKeyDown(e) {
    if (!state.active) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      if (state.index >= state.steps.length - 1) close();
      else go(state.index + 1);
    } else if (e.key === 'ArrowLeft') {
      go(state.index - 1);
    }
  }

  function start(steps, options) {
    if (!Array.isArray(steps) || steps.length === 0) return;
    state.active = true;
    state.steps = steps;
    state.index = 0;
    state.onClose = options && typeof options.onClose === 'function' ? options.onClose : null;
    buildDom();
    renderStep();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', positionStep);
  }

  function close() {
    state.active = false;
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', positionStep);
    if (state.overlayEl) {
      state.overlayEl.remove();
      state.overlayEl = null;
    }
    if (state.onClose) {
      try { state.onClose(); } catch (e) {}
    }
  }

  window.SpotlightGuide = { start, close };
})();
