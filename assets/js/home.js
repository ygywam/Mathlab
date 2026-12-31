// Motion Prompt #067 · MIT License (c) 2026 Shohei Ohtaki · https://showheyohtaki.github.io/motion-prompt/#067
// Motion Prompt #247 · MIT License (c) 2026 Shohei Ohtaki · https://showheyohtaki.github.io/motion-prompt/#247
// Motion Prompt #255 · MIT License (c) 2026 Shohei Ohtaki · https://showheyohtaki.github.io/motion-prompt/#255

(function () {
  const CURRICULUM_BANDS = [
    { id: 'elem-1-2', label: '초등 1~2학년군' },
    { id: 'elem-3-4', label: '초등 3~4학년군' },
    { id: 'elem-5-6', label: '초등 5~6학년군' },
    { id: 'middle', label: '중학교' },
    { id: 'high', label: '고등학교' },
    { id: 'all', label: '전연령·창의' }
  ];

  const BAND_SUBJECTS = {
    'elem-1-2': ['수와 연산', '변화와 관계', '도형과 측정', '자료와 가능성'],
    'elem-3-4': ['수와 연산', '변화와 관계', '도형과 측정', '자료와 가능성'],
    'elem-5-6': ['수와 연산', '변화와 관계', '도형과 측정', '자료와 가능성'],
    'middle': ['수학1', '수학2', '수학3'],
    'high': [
      '공통수학1', '공통수학2',
      '대수', '미적분1', '확률과 통계',
      '기하', '미적분2', '경제수학', '인공지능수학',
      '수학과 문화', '수학과제 탐구'
    ],
    'all': ['창의수학', '논리퍼즐']
  };

  const OVERRIDES_KEY = 'mathlab_v3_admin_overrides';
  const RECENT_APPS_KEY = 'mathlab_v3_recent_apps';
  const MAX_RECENT_APPS = 12;

  function loadRecentIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_APPS_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(id => typeof id === 'string' && id) : [];
    } catch (e) {
      return [];
    }
  }

  function recordRecentApp(appId) {
    if (!appId) return;
    const prev = loadRecentIds().filter(id => id !== appId);
    const next = [appId, ...prev].slice(0, MAX_RECENT_APPS);
    state.recentIds = next;
    try { localStorage.setItem(RECENT_APPS_KEY, JSON.stringify(next)); } catch (e) {}
  }

  function sortWithRecentFirst(list) {
    const rec = state.recentIds || [];
    if (!rec.length) return list;
    const rank = new Map();
    rec.forEach((id, i) => rank.set(id, i));
    return list.slice().sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : Infinity;
      const rb = rank.has(b.id) ? rank.get(b.id) : Infinity;
      return ra - rb;
    });
  }

  const state = {
    rawApps: [],
    apps: [],
    recentIds: loadRecentIds(),
    navMode: 'legacy', // 기본값: 전체 앱 보기 ('legacy' | 'curriculum')
    layoutMode: 'coverflow', // 'coverflow' | 'grid'
    search: '',
    currTop: 'curriculum', // 'curriculum' (학년군/과목 전체) | 'game' (전체 수학 게임)
    currBand: 'high',
    currSubject: '전체',
    currRole: 'all',       // 'all' | 'concept' | 'application' | 'game'
    legacyCat: 'all',      // 'all' | 'concept' | 'game' | 'application'
    selectedAppId: null,
    openMega: null,        // null | 'curriculum' | 'legacy'
    megaCloseTimer: null
  };

  const dom = {
    splitFlapTitle: document.getElementById('ml-splitflap-title'),
    searchInput: document.getElementById('ml-search-input'),
    searchClear: document.getElementById('ml-search-clear'),
    controlsCard: document.getElementById('ml-controls-card'),
    megaCurrBtn: document.getElementById('ml-mega-curr-btn'),
    megaCatBtn: document.getElementById('ml-mega-cat-btn'),
    megaPanel: document.getElementById('ml-mega-panel'),
    layoutModeSwitch: document.getElementById('ml-layout-mode-switch'),
    statusLine: document.getElementById('ml-status-line'),
    quickRoles: document.getElementById('ml-quick-roles'),
    contentRoot: document.getElementById('ml-content-root'),
    tourBtn: document.getElementById('ml-tour-btn')
  };

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
  }

  function roleLabel(role) {
    if (role === 'concept') return '📊 개념 탐구';
    if (role === 'application') return '💰 실생활 응용';
    return '🎮 수학 게임';
  }

  /* =========================================================
     #255 Split-flap Display 타이틀 애니메이션
     ========================================================= */
  function initSplitFlapTitle() {
    const el = dom.splitFlapTitle;
    if (!el) return;
    const text = '수학 실험실 v3.0';
    const flipPool = ['수', '학', '실', '험', '탐', '구', 'M', 'A', 'T', 'H', '0', '1', '2', '3', 'π', '∑'];
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function play() {
      el.innerHTML = '';
      let tileIdx = 0;
      const versionStart = text.indexOf('v3.0');
      Array.from(text).forEach((ch, charIdx) => {
        if (ch === ' ') {
          const sp = document.createElement('span');
          sp.className = 'sf-space';
          el.appendChild(sp);
          return;
        }
        const tile = document.createElement('span');
        tile.className = 'sf-tile' + (charIdx >= versionStart ? ' is-version' : '');
        tile.textContent = reduced ? ch : flipPool[charIdx % flipPool.length];
        el.appendChild(tile);

        if (!reduced) {
          const delay = tileIdx * 45; // #255 스펙: i * 0.045 s
          const steps = 3;
          for (let s = 0; s <= steps; s++) {
            setTimeout(() => {
              tile.classList.remove('flipping');
              void tile.offsetWidth;
              tile.classList.add('flipping');
              if (s === steps) {
                tile.textContent = ch;
              } else {
                tile.textContent = flipPool[(charIdx + s * 3) % flipPool.length];
              }
            }, delay + s * 90); // #255 스펙: 플립당 0.09 s
          }
        }
        tileIdx++;
      });
    }

    play();
    el.addEventListener('click', play);
  }

  /* =========================================================
     관리자 로컬 오버라이드 병합
     ========================================================= */
  function loadOverrides() {
    try {
      return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function applyOverrides() {
    const ov = loadOverrides();
    state.apps = state.rawApps.map(orig => {
      const o = ov[orig.id];
      if (!o) return { ...orig };
      return {
        ...orig,
        curriculumBand: o.curriculumBand || orig.curriculumBand,
        curriculumSchool: o.curriculumSchool || orig.curriculumSchool,
        curriculumSubject: o.curriculumSubject || orig.curriculumSubject,
        appType: o.appType || orig.appType,
        curriculumRole: o.appType || orig.curriculumRole
      };
    });
  }

  function getAppSubjects(app) {
    const list = [];
    if (Array.isArray(app.curriculumSubjects)) {
      app.curriculumSubjects.forEach(s => { if (s && !list.includes(s)) list.push(s); });
    }
    if (app.curriculumSubject && !list.includes(app.curriculumSubject)) {
      list.unshift(app.curriculumSubject);
    }
    return list;
  }

  function matchesSubject(app, subj) {
    if (!subj || subj === '전체') return true;
    return getAppSubjects(app).includes(subj);
  }

  function matchesSearch(app, query) {
    if (!query) return true;
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const haystack = [
      app.title,
      app.curriculumSchool,
      ...getAppSubjects(app),
      app.curriculumUnit,
      app.summary,
      app.description,
      ...(app.concepts || []),
      ...(app.tags || []),
      ...(app.keywords || [])
    ].join(' ').toLowerCase();

    return tokens.every(t => haystack.includes(t));
  }

  function getFilteredApps() {
    let list = state.apps.slice();

    if (state.search) {
      return sortWithRecentFirst(list.filter(app => matchesSearch(app, state.search)));
    }

    if (state.navMode === 'curriculum') {
      if (state.currTop === 'game') {
        return sortWithRecentFirst(list.filter(app => app.appType === 'game'));
      }
      list = list.filter(app => app.curriculumBand === state.currBand);
      if (state.currSubject !== '전체') {
        list = list.filter(app => matchesSubject(app, state.currSubject));
      }
      if (state.currRole !== 'all') {
        list = list.filter(app => app.appType === state.currRole);
      }
      return sortWithRecentFirst(list);
    }

    if (state.legacyCat !== 'all') {
      list = list.filter(app => app.appType === state.legacyCat);
    }
    return sortWithRecentFirst(list);
  }

  function countBand(bandId, subj) {
    return state.apps.filter(a => {
      if (a.curriculumBand !== bandId) return false;
      if (subj && subj !== '전체' && !matchesSubject(a, subj)) return false;
      return true;
    }).length;
  }

  /* =========================================================
     #067 Mega Menu 렌더링 및 제어
     ========================================================= */
  function renderMegaPanelContent(kind) {
    if (kind === 'legacy') {
      const cAll = state.apps.length;
      const cConcept = state.apps.filter(a => a.appType === 'concept').length;
      const cGame = state.apps.filter(a => a.appType === 'game').length;
      const cApp = state.apps.filter(a => a.appType === 'application').length;

      dom.megaPanel.innerHTML = `
        <div class="ml-mega-cat-grid">
          <button type="button" class="ml-mega-cat-card ${state.navMode === 'legacy' && state.legacyCat === 'all' ? 'active' : ''}" data-legacy-cat="all">
            <div style="font-size:1.5rem; margin-bottom:4px;">🧩</div>
            <div style="font-weight:900; color:#0f172a;">전체 앱 (${cAll})</div>
            <div style="font-size:0.8rem; color:#64748b; margin-top:4px;">모든 수학 실험·게임·응용</div>
          </button>
          <button type="button" class="ml-mega-cat-card ${state.navMode === 'legacy' && state.legacyCat === 'concept' ? 'active' : ''}" data-legacy-cat="concept">
            <div style="font-size:1.5rem; margin-bottom:4px;">📊</div>
            <div style="font-weight:900; color:#0f172a;">교과 수학 개념 (${cConcept})</div>
            <div style="font-size:0.8rem; color:#64748b; margin-top:4px;">그래프·도형·원리 탐구</div>
          </button>
          <button type="button" class="ml-mega-cat-card ${state.navMode === 'legacy' && state.legacyCat === 'game' ? 'active' : ''}" data-legacy-cat="game">
            <div style="font-size:1.5rem; margin-bottom:4px;">🎮</div>
            <div style="font-weight:900; color:#0f172a;">수학 게임 (${cGame})</div>
            <div style="font-size:0.8rem; color:#64748b; margin-top:4px;">액션·퍼즐·2인 대결</div>
          </button>
          <button type="button" class="ml-mega-cat-card ${state.navMode === 'legacy' && state.legacyCat === 'application' ? 'active' : ''}" data-legacy-cat="application">
            <div style="font-size:1.5rem; margin-bottom:4px;">💰</div>
            <div style="font-weight:900; color:#0f172a;">실생활 응용 (${cApp})</div>
            <div style="font-size:0.8rem; color:#64748b; margin-top:4px;">경제·금융·확률 모델링</div>
          </button>
        </div>
      `;

      dom.megaPanel.querySelectorAll('[data-legacy-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.navMode = 'legacy';
          state.legacyCat = btn.getAttribute('data-legacy-cat');
          state.search = '';
          dom.searchInput.value = '';
          dom.searchClear.style.display = 'none';
          closeMegaMenu();
          render();
        });
      });
      return;
    }

    // 2022 개정 교육과정 3열 + 우측 요약 카드 (#067 스펙)
    const elemLinks = [
      { band: 'elem-1-2', subj: '전체', label: `초등 1~2학년군 (${countBand('elem-1-2')})` },
      { band: 'elem-3-4', subj: '전체', label: `초등 3~4학년군 (${countBand('elem-3-4')})` },
      { band: 'elem-5-6', subj: '전체', label: `초등 5~6학년군 (${countBand('elem-5-6')})` }
    ];
    const allLinks = [
      { band: 'all', subj: '전체', label: `전연령·창의 전체 (${countBand('all')})` },
      { band: 'all', subj: '창의수학', label: `창의수학 (${countBand('all', '창의수학')})` },
      { band: 'all', subj: '논리퍼즐', label: `논리퍼즐 (${countBand('all', '논리퍼즐')})` }
    ];
    const midLinks = ['전체', ...BAND_SUBJECTS.middle].map(s => ({
      band: 'middle',
      subj: s,
      label: s === '전체' ? `중학교 전체 (${countBand('middle')})` : `${s} (${countBand('middle', s)})`
    }));
    const highLinks = ['전체', ...BAND_SUBJECTS.high].map(s => ({
      band: 'high',
      subj: s,
      label: s === '전체' ? `고등학교 전체 (${countBand('high')})` : `${s} (${countBand('high', s)})`
    }));

    function makeLinksHtml(arr) {
      return arr.map(item => {
        const isAct = state.navMode === 'curriculum' && state.currTop === 'curriculum'
          && state.currBand === item.band && state.currSubject === item.subj;
        return `<button type="button" class="ml-mega-link ${isAct ? 'active' : ''}" data-mega-band="${item.band}" data-mega-subj="${escapeHTML(item.subj)}">${escapeHTML(item.label)}</button>`;
      }).join('');
    }

    const totalGames = state.apps.filter(a => a.appType === 'game').length;

    dom.megaPanel.innerHTML = `
      <div class="ml-mega-grid">
        <div class="ml-mega-col">
          <h3>🌱 초등학교 & 전연령</h3>
          <div class="ml-mega-links" style="margin-bottom:12px;">${makeLinksHtml(elemLinks)}</div>
          <div class="ml-mega-links">${makeLinksHtml(allLinks)}</div>
        </div>
        <div class="ml-mega-col">
          <h3>🏫 중학교</h3>
          <div class="ml-mega-links">${makeLinksHtml(midLinks)}</div>
        </div>
        <div class="ml-mega-col">
          <h3>🎓 고등학교 (선택과목 포함)</h3>
          <div class="ml-mega-links">${makeLinksHtml(highLinks)}</div>
        </div>
        <div class="ml-mega-feature">
          <div>
            <h4>🎯 빠른 탐색</h4>
            <p style="margin:6px 0 10px; font-size:0.8rem; color:#475569; line-height:1.45;">원하는 과목을 고르면 개념 탐구·실생활 응용·연계 게임을 한눈에 볼 수 있습니다.</p>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <button type="button" class="ml-mega-link ${state.currTop === 'game' ? 'active' : ''}" id="ml-mega-all-games">🎮 전체 수학 게임 (${totalGames})</button>
              <button type="button" class="ml-mega-link" id="ml-mega-all-apps">✨ 전체 ${state.apps.length}개 앱 보기</button>
            </div>
          </div>
          <div style="font-size:0.76rem; color:#4338ca; font-weight:800;">2022 개정 교육과정 기준</div>
        </div>
      </div>
    `;

    dom.megaPanel.querySelectorAll('[data-mega-band]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.navMode = 'curriculum';
        state.currTop = 'curriculum';
        state.currBand = btn.getAttribute('data-mega-band');
        state.currSubject = btn.getAttribute('data-mega-subj');
        state.search = '';
        dom.searchInput.value = '';
        dom.searchClear.style.display = 'none';
        closeMegaMenu();
        render();
      });
    });

    dom.megaPanel.querySelector('#ml-mega-all-games').addEventListener('click', () => {
      state.navMode = 'curriculum';
      state.currTop = 'game';
      state.search = '';
      dom.searchInput.value = '';
      dom.searchClear.style.display = 'none';
      closeMegaMenu();
      render();
    });

    dom.megaPanel.querySelector('#ml-mega-all-apps').addEventListener('click', () => {
      state.navMode = 'legacy';
      state.legacyCat = 'all';
      state.search = '';
      dom.searchInput.value = '';
      dom.searchClear.style.display = 'none';
      closeMegaMenu();
      render();
    });
  }

  function openMegaMenu(kind) {
    clearTimeout(state.megaCloseTimer);
    state.openMega = kind;
    renderMegaPanelContent(kind);
    dom.megaPanel.classList.add('open');
    dom.megaCurrBtn.classList.toggle('open', kind === 'curriculum');
    dom.megaCatBtn.classList.toggle('open', kind === 'legacy');
    dom.megaCurrBtn.setAttribute('aria-expanded', String(kind === 'curriculum'));
    dom.megaCatBtn.setAttribute('aria-expanded', String(kind === 'legacy'));
  }

  function closeMegaMenu() {
    clearTimeout(state.megaCloseTimer);
    state.openMega = null;
    dom.megaPanel.classList.remove('open');
    dom.megaCurrBtn.classList.remove('open');
    dom.megaCatBtn.classList.remove('open');
    dom.megaCurrBtn.setAttribute('aria-expanded', 'false');
    dom.megaCatBtn.setAttribute('aria-expanded', 'false');
  }

  function scheduleCloseMega() {
    clearTimeout(state.megaCloseTimer);
    state.megaCloseTimer = setTimeout(closeMegaMenu, 240);
  }

  function renderBreadcrumb(filteredCount) {
    dom.megaCurrBtn.classList.toggle('active', state.navMode === 'curriculum');
    dom.megaCatBtn.classList.toggle('active', state.navMode === 'legacy');

    if (state.search) {
      dom.statusLine.innerHTML = `🔍 "<strong>${escapeHTML(state.search)}</strong>" 검색 결과 · <strong>${filteredCount}개</strong> 앱`;
      dom.quickRoles.innerHTML = '';
      return;
    }

    if (state.navMode === 'legacy') {
      const catNames = { all: '전체 앱', concept: '교과 수학 개념', game: '수학 게임', application: '실생활 응용' };
      const recentCount = (state.recentIds || []).filter(id => state.apps.some(a => a.id === id)).length;
      const recentNote = recentCount > 0 ? ` · 🕒 최근 사용 ${recentCount}개 우선` : '';
      dom.statusLine.innerHTML = `🧩 카테고리 › <strong>${catNames[state.legacyCat] || '전체'}</strong> · <strong>${filteredCount}개</strong> 앱${recentNote}`;
      const cats = [
        { id: 'all', label: '전체' },
        { id: 'concept', label: '📊 개념' },
        { id: 'application', label: '💰 응용' },
        { id: 'game', label: '🎮 게임' }
      ];
      dom.quickRoles.innerHTML = cats.map(c =>
        `<button type="button" class="ml-role-chip ${state.legacyCat === c.id ? 'active' : ''}" data-quick-cat="${c.id}">${c.label}</button>`
      ).join('');
      dom.quickRoles.querySelectorAll('[data-quick-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.legacyCat = btn.getAttribute('data-quick-cat');
          render();
        });
      });
      return;
    }

    if (state.currTop === 'game') {
      dom.statusLine.innerHTML = `📚 2022 교육과정 › <strong>🎮 전체 수학 게임</strong> · <strong>${filteredCount}개</strong> 앱`;
      dom.quickRoles.innerHTML = `<button type="button" class="ml-role-chip" id="ml-back-to-curr">📚 학년군 탐색으로 돌아가기</button>`;
      dom.quickRoles.querySelector('#ml-back-to-curr').addEventListener('click', () => {
        state.currTop = 'curriculum';
        render();
      });
      return;
    }

    const bandName = (CURRICULUM_BANDS.find(b => b.id === state.currBand) || {}).label || '';
    dom.statusLine.innerHTML = `📚 2022 교육과정 › <strong>${escapeHTML(bandName)}</strong> › <strong>${escapeHTML(state.currSubject)}</strong> · <strong>${filteredCount}개</strong> 앱`;

    const roles = [
      { id: 'all', label: '전체' },
      { id: 'concept', label: '📊 개념' },
      { id: 'application', label: '💰 응용' },
      { id: 'game', label: '🎮 게임' }
    ];
    dom.quickRoles.innerHTML = roles.map(r =>
      `<button type="button" class="ml-role-chip ${state.currRole === r.id ? 'active' : ''}" data-quick-role="${r.id}">${r.label}</button>`
    ).join('');

    dom.quickRoles.querySelectorAll('[data-quick-role]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currRole = btn.getAttribute('data-quick-role');
        render();
      });
    });
  }

  function buildEmptyStateHtml() {
    const subjText = state.search
      ? `"${escapeHTML(state.search)}" 검색 결과가 없습니다.`
      : `선택한 분류에 등록된 앱이 아직 없습니다.`;

    return `
      <div class="ml-empty-card">
        <div style="font-size:2.4rem;">🧪</div>
        <h3>${subjText}</h3>
        <p style="margin:0; font-size:0.9rem;">상단 메가 메뉴에서 다른 학년군이나 전체 앱을 선택해 보세요.</p>
      </div>
    `;
  }

  /* =========================================================
     #247 Cover Flow 캐러셀 + 프리뷰 스테이지
     ========================================================= */
  function renderCoverFlowView(apps) {
    if (!apps.length) {
      dom.contentRoot.innerHTML = buildEmptyStateHtml();
      return;
    }

    let activeIdx = apps.findIndex(a => a.id === state.selectedAppId);
    if (activeIdx < 0) activeIdx = 0;
    let activeApp = apps[activeIdx];
    state.selectedAppId = activeApp.id;
    const isRecentActive = (state.recentIds || []).includes(activeApp.id);

    const runnerUrl = `frame/app-runner.html?app=${encodeURIComponent(activeApp.id)}`;
    const guideRunnerUrl = `frame/app-runner.html?app=${encodeURIComponent(activeApp.id)}&guide=1`;
    const roleClass = `ml-badge-role-${activeApp.appType}`;
    const conceptsChips = (activeApp.concepts || []).slice(0, 6).map(c => `<span class="ml-chip">#${escapeHTML(c)}</span>`).join('');

    dom.contentRoot.innerHTML = `
      <div class="ml-dock-layout">
        <section class="ml-stage-card" id="ml-stage-card">
          <div class="ml-stage-main">
            <div>
              <div class="ml-stage-head">
                <div class="ml-stage-icon" id="ml-stage-icon">${escapeHTML(activeApp.icon || '📐')}</div>
                <div>
                  <div class="ml-stage-badges" id="ml-stage-badges">
                    ${isRecentActive ? '<span class="ml-badge ml-badge-recent">🕒 최근</span>' : ''}
                    <span class="ml-badge ${roleClass}">${roleLabel(activeApp.appType)}</span>
                    <span class="ml-badge">${escapeHTML(activeApp.curriculumSchool)} · ${escapeHTML(activeApp.curriculumSubject)}</span>
                    ${activeApp.multiplayer && activeApp.multiplayer !== '1인' ? `<span class="ml-badge ml-badge-multi">👥 ${escapeHTML(activeApp.multiplayer)}</span>` : ''}
                  </div>
                  <h2 class="ml-stage-title" id="ml-stage-title">${escapeHTML(activeApp.title)}</h2>
                </div>
              </div>
              <p class="ml-stage-desc" id="ml-stage-desc" style="margin-top:12px;">${escapeHTML(activeApp.description || activeApp.summary || '수학 원리를 직접 조작하며 탐구해 보세요.')}</p>
            </div>

            <div class="ml-stage-tags" id="ml-stage-tags">${conceptsChips}</div>

            <div class="ml-stage-actions">
              <a class="ml-btn-launch" id="ml-stage-launch" href="${runnerUrl}">🚀 실험실 입장하기</a>
              <a class="ml-btn-secondary" id="ml-stage-guide" href="${guideRunnerUrl}">📌 사용법과 함께 열기</a>
            </div>
          </div>

          <aside class="ml-stage-side">
            <div>
              <h3 class="ml-side-title">🏆 실시간 명예의 전당 TOP 3</h3>
              <div class="ml-top3-list" id="ml-stage-top3">
                <p style="margin:0; font-size:0.85rem; color:#64748b;">기록을 불러오는 중...</p>
              </div>
            </div>
            <p style="margin:12px 0 0; font-size:0.76rem; color:#64748b;">* 커버 플로우 좌우 카드를 클릭하거나 휠을 굴려 탐색하고, 정면 카드를 누르면 바로 실행됩니다.</p>
          </aside>
        </section>

        <section class="ml-coverflow-shell" id="ml-dock-shell" aria-label="커버 플로우 앱 캐러셀">
          <button type="button" class="ml-dock-nav prev" id="ml-cf-prev" aria-label="이전 앱">◀</button>
          <div class="ml-cf-viewport" id="ml-cf-viewport"></div>
          <div class="ml-cf-caption" id="ml-cf-caption"></div>
          <button type="button" class="ml-dock-nav next" id="ml-cf-next" aria-label="다음 앱">▶</button>
        </section>
      </div>
    `;

    const viewport = document.getElementById('ml-cf-viewport');
    const captionEl = document.getElementById('ml-cf-caption');

    // #247 Cover Flow 3D 카드 생성 및 위치 계산
    const cardMap = new Map();

    function syncStageAndCards() {
      activeApp = apps[activeIdx];
      state.selectedAppId = activeApp.id;

      document.getElementById('ml-stage-icon').textContent = activeApp.icon || '📐';
      document.getElementById('ml-stage-title').textContent = activeApp.title;
      document.getElementById('ml-stage-desc').textContent = activeApp.description || activeApp.summary || '수학 원리를 직접 조작하며 탐구해 보세요.';
      document.getElementById('ml-stage-badges').innerHTML = `
        ${(state.recentIds || []).includes(activeApp.id) ? '<span class="ml-badge ml-badge-recent">🕒 최근</span>' : ''}
        <span class="ml-badge ml-badge-role-${activeApp.appType}">${roleLabel(activeApp.appType)}</span>
        <span class="ml-badge">${escapeHTML(activeApp.curriculumSchool)} · ${escapeHTML(activeApp.curriculumSubject)}</span>
        ${activeApp.multiplayer && activeApp.multiplayer !== '1인' ? `<span class="ml-badge ml-badge-multi">👥 ${escapeHTML(activeApp.multiplayer)}</span>` : ''}
      `;
      document.getElementById('ml-stage-tags').innerHTML = (activeApp.concepts || []).slice(0, 6).map(c => `<span class="ml-chip">#${escapeHTML(c)}</span>`).join('');
      const launchEl = document.getElementById('ml-stage-launch');
      const guideEl = document.getElementById('ml-stage-guide');
      launchEl.href = `frame/app-runner.html?app=${encodeURIComponent(activeApp.id)}`;
      guideEl.href = `frame/app-runner.html?app=${encodeURIComponent(activeApp.id)}&guide=1`;
      launchEl.onclick = () => recordRecentApp(activeApp.id);
      guideEl.onclick = () => recordRecentApp(activeApp.id);

      captionEl.innerHTML = `${escapeHTML(activeApp.title)} <span>${activeIdx + 1} / ${apps.length}</span>`;
      loadStageTop3(activeApp);

      const maxVisible = 7;
      apps.forEach((app, i) => {
        const rel = i - activeIdx;
        let card = cardMap.get(i);

        if (Math.abs(rel) > maxVisible) {
          if (card) {
            card.remove();
            cardMap.delete(i);
          }
          return;
        }

        if (!card) {
          card = document.createElement('button');
          card.type = 'button';
          card.className = 'ml-cf-card';
          const isMulti = app.multiplayer && app.multiplayer !== '1인';
          const isRecent = (state.recentIds || []).includes(app.id);
          card.innerHTML = `
            ${isRecent ? `<span class="ml-cf-recent">최근</span>` : ''}
            ${isMulti ? `<span class="ml-cf-multi">${escapeHTML(app.multiplayer)}</span>` : ''}
            <div class="ml-cf-wash"></div>
            <div class="ml-cf-icon">${escapeHTML(app.icon || '📐')}</div>
            <div class="ml-cf-title">${escapeHTML(app.title)}</div>
            <div class="ml-cf-reflection" aria-hidden="true"><span>${escapeHTML(app.icon || '📐')}</span></div>
          `;
          card.addEventListener('click', () => {
            if (activeIdx === i) {
              recordRecentApp(app.id);
              window.location.href = `frame/app-runner.html?app=${encodeURIComponent(app.id)}`;
            } else {
              activeIdx = i;
              syncStageAndCards();
            }
          });
          viewport.appendChild(card);
          cardMap.set(i, card);
        }

        // #247 스펙 수치 반영 (rel*118 / 118 + (|rel|-1)*58, rotateY 최대 60deg, 워시아웃 최대 45%)
        // 음수 translateZ는 Chromium 3D hit-test를 가릴 수 있으므로 양수 Z만 사용
        const absRel = Math.abs(rel);
        const sign = rel < 0 ? -1 : 1;
        const offsetX = absRel < 1
          ? rel * 118
          : sign * (118 + (absRel - 1) * 58);
        const clamped = Math.max(-1, Math.min(1, rel));
        const rotY = -clamped * 60;
        const scale = rel === 0 ? 1.06 : Math.max(0.72, 0.94 - (absRel - 1) * 0.06);
        const zIndex = 100 - Math.round(absRel * 10);
        const posZ = Math.max(0, (maxVisible - absRel) * 14);
        const washOpacity = rel === 0 ? 0 : Math.min(0.45, 0.16 + (absRel - 1) * 0.1);

        card.classList.toggle('active', rel === 0);
        card.style.zIndex = String(zIndex);
        card.style.opacity = absRel > maxVisible - 1 ? '0' : '1';
        card.style.transform = `translate3d(${offsetX.toFixed(1)}px, 0, ${posZ.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        const wash = card.querySelector('.ml-cf-wash');
        if (wash) wash.style.opacity = String(washOpacity.toFixed(2));
      });
    }

    syncStageAndCards();

    document.getElementById('ml-cf-prev').addEventListener('click', () => {
      if (activeIdx > 0) { activeIdx--; syncStageAndCards(); }
    });
    document.getElementById('ml-cf-next').addEventListener('click', () => {
      if (activeIdx < apps.length - 1) { activeIdx++; syncStageAndCards(); }
    });

    let wheelLock = false;
    viewport.addEventListener('wheel', e => {
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 4) return;
      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      if (delta > 0 && activeIdx < apps.length - 1) activeIdx++;
      else if (delta < 0 && activeIdx > 0) activeIdx--;
      syncStageAndCards();
      setTimeout(() => { wheelLock = false; }, 90);
    }, { passive: false });
  }

  function loadStageTop3(app) {
    const box = document.getElementById('ml-stage-top3');
    if (!box) return;
    if (!window.MathLabFirebase || typeof window.MathLabFirebase.fetchTop3 !== 'function') {
      box.innerHTML = '<p style="margin:0; font-size:0.84rem; color:#64748b;">명예의 전당 데이터를 준비 중입니다.</p>';
      return;
    }
    window.MathLabFirebase.fetchTop3(app.launchId || app.id, list => {
      if (!document.getElementById('ml-stage-top3')) return;
      if (!list || list.length === 0) {
        box.innerHTML = '<p style="margin:0; font-size:0.84rem; color:#64748b;">아직 등록된 기록이 없습니다. 첫 1위에 도전해 보세요!</p>';
        return;
      }
      box.innerHTML = list.map((item, idx) => `
        <div class="ml-top3-item">
          <span>${idx === 0 ? '👑 1위' : `${idx + 1}위`} · ${escapeHTML(item.nickname)}</span>
          <strong style="color:#4f46e5;">${Number(item.score || 0).toLocaleString('ko-KR')}점</strong>
        </div>
      `).join('');
    });
  }

  function renderCardHtml(app) {
    const href = `frame/app-runner.html?app=${encodeURIComponent(app.id)}`;
    const isMulti = app.multiplayer && app.multiplayer !== '1인';
    const isRecent = (state.recentIds || []).includes(app.id);
    return `
      <a class="ml-app-card" href="${href}" data-recent-app="${escapeHTML(app.id)}">
        <div class="ml-card-top">
          <span class="ml-card-icon">${escapeHTML(app.icon || '📐')}</span>
          ${isMulti ? `<span class="ml-card-multi">👥 ${escapeHTML(app.multiplayer)}</span>` : ''}
        </div>
        <h3 class="ml-card-title">${escapeHTML(app.title)}</h3>
        <p class="ml-card-desc">${escapeHTML(app.description || app.summary || '')}</p>
        <div class="ml-card-meta">
          ${isRecent ? `<span class="ml-badge ml-badge-recent">🕒 최근</span>` : ''}
          <span class="ml-badge ml-badge-role-${app.appType}">${roleLabel(app.appType)}</span>
          <span class="ml-badge">${escapeHTML(app.curriculumSubject)}</span>
        </div>
      </a>
    `;
  }

  function renderGridView(apps) {
    if (!apps.length) {
      dom.contentRoot.innerHTML = buildEmptyStateHtml();
      return;
    }

    if (!state.search && state.navMode === 'curriculum' && state.currTop === 'curriculum' && state.currRole === 'all') {
      const concepts = apps.filter(a => a.appType === 'concept');
      const applications = apps.filter(a => a.appType === 'application');
      const games = apps.filter(a => a.appType === 'game');
      const blocks = [];
      if (concepts.length) {
        blocks.push(`
          <section>
            <div class="ml-section-head"><h2>📊 개념 탐구 (${concepts.length})</h2></div>
            <div class="ml-app-grid">${concepts.map(renderCardHtml).join('')}</div>
          </section>
        `);
      }
      if (applications.length) {
        blocks.push(`
          <section>
            <div class="ml-section-head"><h2>💰 실생활 응용 (${applications.length})</h2></div>
            <div class="ml-app-grid">${applications.map(renderCardHtml).join('')}</div>
          </section>
        `);
      }
      if (games.length) {
        blocks.push(`
          <section>
            <div class="ml-section-head"><h2>🎮 교과 연계 수학 게임 (${games.length})</h2></div>
            <div class="ml-app-grid">${games.map(renderCardHtml).join('')}</div>
          </section>
        `);
      }
      dom.contentRoot.innerHTML = `<div class="ml-grid-sections">${blocks.join('')}</div>`;
      return;
    }

    dom.contentRoot.innerHTML = `<div class="ml-app-grid">${apps.map(renderCardHtml).join('')}</div>`;
  }

  function render() {
    const filtered = getFilteredApps();
    renderBreadcrumb(filtered.length);
    if (state.openMega) {
      renderMegaPanelContent(state.openMega);
    }

    if (state.layoutMode === 'coverflow') {
      renderCoverFlowView(filtered);
    } else {
      renderGridView(filtered);
      dom.contentRoot.querySelectorAll('[data-recent-app]').forEach(el => {
        el.addEventListener('click', () => recordRecentApp(el.getAttribute('data-recent-app')));
      });
    }
  }

  function startMainTour() {
    if (!window.SpotlightGuide) return;
    closeMegaMenu();
    const steps = [
      {
        selector: '.ml-search-box',
        title: '🔍 1. 통합 검색창',
        body: '앱 제목이나 단원명, 수학 개념(예: 미분, 소수, 분수)을 입력하면 ' + state.apps.length + '개 앱 중에서 즉시 찾아줍니다.',
        noteColor: 'yellow'
      },
      {
        selector: '#ml-mega-curr-btn',
        title: '📚 2. 교육과정 & 카테고리 메가 메뉴',
        body: '마우스를 올리거나 클릭하면 초등 1~6학년군, 중학교, 고등학교 선택과목까지 한 번에 펼쳐지는 메가 메뉴가 열립니다.',
        noteColor: 'mint'
      },
      {
        selector: '#ml-layout-mode-switch',
        title: '🎛️ 3. 커버플로우 ↔ 전체 카드 보기',
        body: '3D 책장처럼 넘기는 [커버플로우]와 한 화면에 쭉 펼쳐 보는 [전체 카드 보기] 중 편한 방식을 선택하세요.',
        noteColor: 'sky'
      },
      {
        selector: '#ml-stage-card',
        title: '🧪 4. 프리뷰 스테이지 & 명예의 전당',
        body: '선택한 앱의 설명과 실시간 TOP 3 순위를 확인하고 [실험실 입장하기]를 눌러 바로 시작할 수 있습니다.',
        noteColor: 'peach'
      },
      {
        selector: '#ml-dock-shell',
        title: '✨ 5. 커버플로우 캐러셀',
        body: '좌우 카드나 휠로 앱을 넘겨보고, 중앙 정면 카드를 클릭하면 실험실이 열립니다!',
        noteColor: 'yellow'
      }
    ];
    window.SpotlightGuide.start(steps, {
      onClose: () => localStorage.setItem('ml_v3_seen_tour', '1')
    });
  }

  function bindGlobalEvents() {
    dom.searchInput.addEventListener('input', e => {
      state.search = e.target.value.trim();
      dom.searchClear.style.display = state.search ? 'block' : 'none';
      render();
    });

    dom.searchClear.addEventListener('click', () => {
      dom.searchInput.value = '';
      state.search = '';
      dom.searchClear.style.display = 'none';
      render();
    });

    // #067 Mega menu 클릭 토글 + 열린 상태에서 다른 트리거 호버 시 전환
    dom.megaCurrBtn.addEventListener('mouseenter', () => {
      if (state.openMega && state.openMega !== 'curriculum') openMegaMenu('curriculum');
    });
    dom.megaCatBtn.addEventListener('mouseenter', () => {
      if (state.openMega && state.openMega !== 'legacy') openMegaMenu('legacy');
    });

    dom.megaCurrBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (state.openMega === 'curriculum') closeMegaMenu();
      else openMegaMenu('curriculum');
    });

    dom.megaCatBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (state.openMega === 'legacy') closeMegaMenu();
      else openMegaMenu('legacy');
    });

    document.addEventListener('click', e => {
      if (state.openMega && !dom.controlsCard.contains(e.target)) {
        closeMegaMenu();
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && state.openMega) {
        closeMegaMenu();
      }
    });

    dom.layoutModeSwitch.querySelectorAll('.ml-seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        dom.layoutModeSwitch.querySelectorAll('.ml-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.layoutMode = btn.getAttribute('data-layout-mode');
        render();
      });
    });

    dom.tourBtn.addEventListener('click', startMainTour);
  }

  window.MathLabHome = {
    getApps() { return state.apps.slice(); },
    getRawManifestTemplate() {
      return { version: '3.0.0', total: state.apps.length, totalCount: state.apps.length, apps: state.apps };
    },
    refreshOverrides() {
      applyOverrides();
      render();
    }
  };

  async function init() {
    initSplitFlapTitle();
    bindGlobalEvents();
    try {
      const res = await fetch('data/apps-manifest.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('매니페스트 로드 실패');
      const data = await res.json();
      state.rawApps = Array.isArray(data.apps) ? data.apps : [];
      applyOverrides();
      render();

      if (!localStorage.getItem('ml_v3_seen_tour')) {
        setTimeout(startMainTour, 650);
      }
    } catch (e) {
      console.error('[Home]', e);
      dom.contentRoot.innerHTML = '<div class="ml-empty-card"><h3>앱 목록을 불러오지 못했습니다.</h3><p>로컬 HTTP 서버 또는 배포 환경에서 열어주세요.</p></div>';
    }
  }

  init();
})();
