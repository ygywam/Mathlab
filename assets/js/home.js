/* =========================================================
   MathLab v3.0 Home Controller
   - 2022 개정 교육과정 트리 (초등 학년군, 중학, 고등 선택과목 포함)
   - 기존 카테고리 뷰 (교과수학개념 / 수학게임 / 실생활응용)
   - 맥 독(macOS Dock) 캐러셀 + 전체 카드 그리드
   - 메인 대시보드 스포트라이트 포스트잇 가이드
   ========================================================= */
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
    'all': ['창의수학']
  };

  const state = {
    apps: [],
    navMode: 'curriculum', // 'curriculum' | 'legacy'
    layoutMode: 'dock',    // 'dock' | 'grid'
    search: '',
    // curriculum mode state
    currTop: 'curriculum', // 'curriculum' (개념+응용) | 'game'
    currBand: 'high',
    currSubject: '전체',
    currRole: 'all',       // 'all' | 'concept' | 'application'
    // legacy mode state
    legacyCat: 'all',      // 'all' | 'concept' | 'game' | 'application'
    // dock active app id
    selectedAppId: null
  };

  const dom = {
    searchInput: document.getElementById('ml-search-input'),
    searchClear: document.getElementById('ml-search-clear'),
    navModeSwitch: document.getElementById('ml-nav-mode-switch'),
    layoutModeSwitch: document.getElementById('ml-layout-mode-switch'),
    navTiers: document.getElementById('ml-nav-tiers'),
    statusLine: document.getElementById('ml-status-line'),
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

  function matchesSearch(app, query) {
    if (!query) return true;
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const haystack = [
      app.title,
      app.curriculumSchool,
      app.curriculumSubject,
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
      return list.filter(app => matchesSearch(app, state.search));
    }

    if (state.navMode === 'curriculum') {
      if (state.currTop === 'game') {
        return list.filter(app => app.appType === 'game');
      }
      list = list.filter(app => app.appType === 'concept' || app.appType === 'application');
      list = list.filter(app => app.curriculumBand === state.currBand);
      if (state.currSubject !== '전체') {
        list = list.filter(app => app.curriculumSubject === state.currSubject);
      }
      if (state.currRole !== 'all') {
        list = list.filter(app => app.appType === state.currRole);
      }
      return list;
    }

    if (state.legacyCat !== 'all') {
      list = list.filter(app => app.appType === state.legacyCat);
    }
    return list;
  }

  function renderNavTiers() {
    const rows = [];

    if (state.navMode === 'curriculum') {
      const currCount = state.apps.filter(a => a.appType !== 'game').length;
      const gameCount = state.apps.filter(a => a.appType === 'game').length;

      rows.push(`
        <div class="ml-tier-row" id="ml-curr-top-row">
          <span class="ml-tier-label">📂 영역</span>
          <button type="button" class="ml-pill-btn ${state.currTop === 'curriculum' ? 'active' : ''}" data-curr-top="curriculum">📚 교과 개념·응용 (${currCount})</button>
          <button type="button" class="ml-pill-btn ${state.currTop === 'game' ? 'active' : ''}" data-curr-top="game">🎮 수학 게임 (${gameCount})</button>
        </div>
      `);

      if (state.currTop === 'curriculum') {
        const bandBtns = CURRICULUM_BANDS.map(b => {
          const cnt = state.apps.filter(a => a.appType !== 'game' && a.curriculumBand === b.id).length;
          return `<button type="button" class="ml-pill-btn ${state.currBand === b.id ? 'active' : ''}" data-band="${b.id}">${b.label} (${cnt})</button>`;
        }).join('');

        rows.push(`
          <div class="ml-tier-row" id="ml-curr-band-row">
            <span class="ml-tier-label">🏫 학년군</span>
            ${bandBtns}
          </div>
        `);

        const subjects = ['전체', ...(BAND_SUBJECTS[state.currBand] || [])];
        const subjBtns = subjects.map(subj => {
          const cnt = subj === '전체'
            ? state.apps.filter(a => a.appType !== 'game' && a.curriculumBand === state.currBand).length
            : state.apps.filter(a => a.appType !== 'game' && a.curriculumBand === state.currBand && a.curriculumSubject === subj).length;
          return `<button type="button" class="ml-pill-btn ${state.currSubject === subj ? 'active' : ''}" data-subject="${escapeHTML(subj)}">${escapeHTML(subj)} (${cnt})</button>`;
        }).join('');

        rows.push(`
          <div class="ml-tier-row" id="ml-curr-subject-row">
            <span class="ml-tier-label">📘 교과·과목</span>
            ${subjBtns}
          </div>
        `);

        rows.push(`
          <div class="ml-tier-row" id="ml-curr-role-row">
            <span class="ml-tier-label">🎯 학습 구분</span>
            <button type="button" class="ml-pill-btn ${state.currRole === 'all' ? 'active' : ''}" data-role="all">전체 보기</button>
            <button type="button" class="ml-pill-btn role-concept ${state.currRole === 'concept' ? 'active' : ''}" data-role="concept">📊 개념 탐구</button>
            <button type="button" class="ml-pill-btn role-application ${state.currRole === 'application' ? 'active' : ''}" data-role="application">💰 실생활 응용</button>
          </div>
        `);
      }
    } else {
      const cAll = state.apps.length;
      const cConcept = state.apps.filter(a => a.appType === 'concept').length;
      const cGame = state.apps.filter(a => a.appType === 'game').length;
      const cApp = state.apps.filter(a => a.appType === 'application').length;

      rows.push(`
        <div class="ml-tier-row" id="ml-legacy-cat-row">
          <span class="ml-tier-label">🧩 카테고리</span>
          <button type="button" class="ml-pill-btn ${state.legacyCat === 'all' ? 'active' : ''}" data-legacy-cat="all">전체 (${cAll})</button>
          <button type="button" class="ml-pill-btn ${state.legacyCat === 'concept' ? 'active' : ''}" data-legacy-cat="concept">📊 교과 수학 개념 (${cConcept})</button>
          <button type="button" class="ml-pill-btn ${state.legacyCat === 'game' ? 'active' : ''}" data-legacy-cat="game">🎮 수학 게임 (${cGame})</button>
          <button type="button" class="ml-pill-btn ${state.legacyCat === 'application' ? 'active' : ''}" data-legacy-cat="application">💰 실생활 응용 (${cApp})</button>
        </div>
      `);
    }

    dom.navTiers.innerHTML = rows.join('');
    bindTierEvents();
  }

  function bindTierEvents() {
    dom.navTiers.querySelectorAll('[data-curr-top]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currTop = btn.getAttribute('data-curr-top');
        state.search = '';
        dom.searchInput.value = '';
        dom.searchClear.style.display = 'none';
        render();
      });
    });

    dom.navTiers.querySelectorAll('[data-band]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currBand = btn.getAttribute('data-band');
        state.currSubject = '전체';
        state.currRole = 'all';
        render();
      });
    });

    dom.navTiers.querySelectorAll('[data-subject]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currSubject = btn.getAttribute('data-subject');
        render();
      });
    });

    dom.navTiers.querySelectorAll('[data-role]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currRole = btn.getAttribute('data-role');
        render();
      });
    });

    dom.navTiers.querySelectorAll('[data-legacy-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.legacyCat = btn.getAttribute('data-legacy-cat');
        state.search = '';
        dom.searchInput.value = '';
        dom.searchClear.style.display = 'none';
        render();
      });
    });
  }

  function buildEmptyStateHtml() {
    const subjText = state.search
      ? `"${escapeHTML(state.search)}" 검색 결과가 없습니다.`
      : `선택한 교육과정(${escapeHTML(state.currSubject === '전체' ? (CURRICULUM_BANDS.find(b => b.id === state.currBand)?.label || '') : state.currSubject)})에 등록된 앱이 아직 없습니다.`;

    return `
      <div class="ml-empty-card">
        <div style="font-size:2.4rem;">🧪</div>
        <h3>${subjText}</h3>
        <p style="margin:0; font-size:0.9rem;">추후 새로운 탐구 앱을 추가하면 이곳에 자동으로 표시됩니다. 다른 과목이나 전체 보기를 선택해 보세요.</p>
      </div>
    `;
  }

  function renderDockView(apps) {
    if (!apps.length) {
      dom.contentRoot.innerHTML = buildEmptyStateHtml();
      return;
    }

    let activeApp = apps.find(a => a.id === state.selectedAppId) || apps[0];
    state.selectedAppId = activeApp.id;

    const runnerUrl = `frame/app-runner.html?app=${encodeURIComponent(activeApp.id)}`;
    const guideRunnerUrl = `frame/app-runner.html?app=${encodeURIComponent(activeApp.id)}&guide=1`;
    const roleClass = `ml-badge-role-${activeApp.appType}`;
    const conceptsChips = (activeApp.concepts || []).slice(0, 6).map(c => `<span class="ml-chip">#${escapeHTML(c)}</span>`).join('');

    const dockItemsHtml = apps.map(app => {
      const isActive = app.id === activeApp.id;
      const isMulti = app.multiplayer && app.multiplayer !== '1인';
      return `
        <button type="button" class="ml-dock-item ${isActive ? 'active' : ''}" data-dock-id="${escapeHTML(app.id)}" title="${escapeHTML(app.title)}">
          ${isMulti ? `<span class="ml-dock-multi-tag">${escapeHTML(app.multiplayer)}</span>` : ''}
          <div class="ml-dock-tile">${escapeHTML(app.icon || '📐')}</div>
          <span class="ml-dock-label">${escapeHTML(app.title)}</span>
          <span class="ml-dock-dot"></span>
        </button>
      `;
    }).join('');

    dom.contentRoot.innerHTML = `
      <div class="ml-dock-layout">
        <section class="ml-stage-card" id="ml-stage-card">
          <div class="ml-stage-main">
            <div>
              <div class="ml-stage-head">
                <div class="ml-stage-icon">${escapeHTML(activeApp.icon || '📐')}</div>
                <div>
                  <div class="ml-stage-badges">
                    <span class="ml-badge ${roleClass}">${roleLabel(activeApp.appType)}</span>
                    <span class="ml-badge">${escapeHTML(activeApp.curriculumSchool)} · ${escapeHTML(activeApp.curriculumSubject)}</span>
                    ${activeApp.multiplayer && activeApp.multiplayer !== '1인' ? `<span class="ml-badge ml-badge-multi">👥 ${escapeHTML(activeApp.multiplayer)}</span>` : ''}
                  </div>
                  <h2 class="ml-stage-title">${escapeHTML(activeApp.title)}</h2>
                </div>
              </div>
              <p class="ml-stage-desc" style="margin-top:12px;">${escapeHTML(activeApp.description || activeApp.summary || '수학 원리를 직접 조작하며 탐구해 보세요.')}</p>
            </div>

            ${conceptsChips ? `<div class="ml-stage-tags">${conceptsChips}</div>` : ''}

            <div class="ml-stage-actions">
              <a class="ml-btn-launch" href="${runnerUrl}">🚀 실험실 입장하기</a>
              <a class="ml-btn-secondary" href="${guideRunnerUrl}">📌 사용법과 함께 열기</a>
            </div>
          </div>

          <aside class="ml-stage-side">
            <div>
              <h3 class="ml-side-title">🏆 실시간 명예의 전당 TOP 3</h3>
              <div class="ml-top3-list" id="ml-stage-top3">
                <p style="margin:0; font-size:0.85rem; color:#64748b;">기록을 불러오는 중...</p>
              </div>
            </div>
            <p style="margin:12px 0 0; font-size:0.76rem; color:#64748b;">* 독(Dock)의 아이콘을 클릭해 미리보기를 바꾸고, 두 번 클릭하면 바로 실행됩니다.</p>
          </aside>
        </section>

        <section class="ml-dock-shell" id="ml-dock-shell">
          <button type="button" class="ml-dock-nav prev" id="ml-dock-prev" aria-label="이전 앱">◀</button>
          <div class="ml-dock-track" id="ml-dock-track">
            ${dockItemsHtml}
          </div>
          <button type="button" class="ml-dock-nav next" id="ml-dock-next" aria-label="다음 앱">▶</button>
        </section>
      </div>
    `;

    loadStageTop3(activeApp);
    bindDockEvents(apps);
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

  function bindDockEvents(apps) {
    const track = document.getElementById('ml-dock-track');
    const prevBtn = document.getElementById('ml-dock-prev');
    const nextBtn = document.getElementById('ml-dock-next');
    if (!track) return;

    const items = Array.from(track.querySelectorAll('.ml-dock-item'));

    // 활성 아이템 중앙 스크롤
    const activeEl = track.querySelector('.ml-dock-item.active');
    if (activeEl) {
      const offset = activeEl.offsetLeft - track.clientWidth / 2 + activeEl.clientWidth / 2;
      track.scrollLeft = Math.max(0, offset);
    }

    // macOS Dock 마우스 확대 애니메이션
    track.addEventListener('mousemove', e => {
      const mouseX = e.clientX;
      items.forEach(item => {
        const rect = item.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const dist = Math.abs(mouseX - center);
        const maxDist = 150;
        const scale = dist < maxDist ? 1 + 0.42 * Math.cos((dist / maxDist) * (Math.PI / 2)) : 1;
        item.style.transform = `scale(${scale.toFixed(3)})`;
      });
    });

    track.addEventListener('mouseleave', () => {
      items.forEach(item => { item.style.transform = 'scale(1)'; });
    });

    // 가로 휠 스크롤 지원
    track.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        track.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });

    items.forEach(item => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-dock-id');
        if (state.selectedAppId === id) {
          window.location.href = `frame/app-runner.html?app=${encodeURIComponent(id)}`;
          return;
        }
        state.selectedAppId = id;
        renderDockView(apps);
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => { track.scrollLeft -= 320; });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => { track.scrollLeft += 320; });
    }
  }

  function renderCardHtml(app) {
    const href = `frame/app-runner.html?app=${encodeURIComponent(app.id)}`;
    const isMulti = app.multiplayer && app.multiplayer !== '1인';
    return `
      <a class="ml-app-card" href="${href}">
        <div class="ml-card-top">
          <span class="ml-card-icon">${escapeHTML(app.icon || '📐')}</span>
          ${isMulti ? `<span class="ml-card-multi">👥 ${escapeHTML(app.multiplayer)}</span>` : ''}
        </div>
        <h3 class="ml-card-title">${escapeHTML(app.title)}</h3>
        <p class="ml-card-desc">${escapeHTML(app.description || app.summary || '')}</p>
        <div class="ml-card-meta">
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

    // 2022 교육과정 뷰의 교과 영역에서는 개념 / 응용 섹션으로 구분 표시
    if (!state.search && state.navMode === 'curriculum' && state.currTop === 'curriculum' && state.currRole === 'all') {
      const concepts = apps.filter(a => a.appType === 'concept');
      const applications = apps.filter(a => a.appType === 'application');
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
      dom.contentRoot.innerHTML = `<div class="ml-grid-sections">${blocks.join('')}</div>`;
      return;
    }

    dom.contentRoot.innerHTML = `<div class="ml-app-grid">${apps.map(renderCardHtml).join('')}</div>`;
  }

  function render() {
    renderNavTiers();
    const filtered = getFilteredApps();

    dom.statusLine.textContent = state.search
      ? `🔍 "${state.search}" 검색 결과: ${filtered.length}개 앱`
      : `현재 표시 중: ${filtered.length}개 앱`;

    if (state.layoutMode === 'dock') {
      renderDockView(filtered);
    } else {
      renderGridView(filtered);
    }
  }

  function startMainTour() {
    if (!window.SpotlightGuide) return;
    const steps = [
      {
        selector: '.ml-search-box',
        title: '🔍 1. 통합 검색창',
        body: '앱 제목이나 단원명, 수학 개념(예: 미분, 소수, 로또)을 입력하면 128개 앱 중에서 즉시 찾아줍니다.',
        noteColor: 'yellow'
      },
      {
        selector: '#ml-nav-mode-switch',
        title: '📚 2. 화면 보기 기준 선택',
        body: '[2022 교육과정별]로 초·중·고 학년군과 과목을 따라 탐색하거나, [기존 카테고리별]로 한 번에 전환해 볼 수 있습니다.',
        noteColor: 'mint'
      },
      {
        selector: '#ml-layout-mode-switch',
        title: '🍎 3. 맥 독 ↔ 전체 카드 전환',
        body: '아이콘을 확대해 고르는 [맥 독 캐러셀]과, 한 화면에 쭉 펼쳐 보는 [전체 카드 보기] 중 편한 방식을 고르세요.',
        noteColor: 'sky'
      },
      {
        selector: '#ml-stage-card',
        title: '🧪 4. 프리뷰 스테이지 & 명예의 전당',
        body: '선택한 앱의 설명, 핵심 개념, 실시간 TOP 3 순위를 바로 확인하고 [실험실 입장하기]를 눌러 시작할 수 있습니다.',
        noteColor: 'peach'
      },
      {
        selector: '#ml-dock-shell',
        title: '✨ 5. 맥 독 캐러셀',
        body: '마우스를 올리면 아이콘이 커집니다. 한 번 클릭하면 미리보기, 두 번 클릭하면 앱이 바로 열립니다!',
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

    dom.navModeSwitch.querySelectorAll('.ml-seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        dom.navModeSwitch.querySelectorAll('.ml-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.navMode = btn.getAttribute('data-nav-mode');
        render();
      });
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

  async function init() {
    bindGlobalEvents();
    try {
      const res = await fetch('data/apps-manifest.json');
      if (!res.ok) throw new Error('매니페스트 로드 실패');
      const data = await res.json();
      state.apps = Array.isArray(data.apps) ? data.apps : [];
      render();

      if (!localStorage.getItem('ml_v3_seen_tour')) {
        setTimeout(startMainTour, 450);
      }
    } catch (e) {
      console.error('[Home]', e);
      dom.contentRoot.innerHTML = '<div class="ml-empty-card"><h3>앱 목록을 불러오지 못했습니다.</h3><p>로컬 HTTP 서버 또는 배포 환경에서 열어주세요.</p></div>';
    }
  }

  init();
})();
