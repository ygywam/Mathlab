/* =========================================================
   MathLab Student QR Remote Controller (remote.js)
   - 지원 앱: sequence-racing, vector-racing, kkomantle, function-mbti, yahtzee, galton-board, quadratic-cannon, abacus-master
   - 교사가 전자칠판에서 앱을 바꾸면 화면이 자동 전환됨
   ========================================================= */
(function () {
  'use strict';

  const joinView = document.getElementById('rm-join-view');
  const ctrlView = document.getElementById('rm-ctrl-view');
  const ctrlBody = document.getElementById('rm-ctrl-body');
  const roomPill = document.getElementById('rm-room-pill');
  const appTitleEl = document.getElementById('rm-app-title');
  const roomInput = document.getElementById('rm-room-input');
  const nickInput = document.getElementById('rm-nick-input');
  const errorEl = document.getElementById('rm-error');
  const joinBtn = document.getElementById('rm-join-btn');
  const leaveBtn = document.getElementById('rm-leave-btn');
  const slotWrap = document.getElementById('rm-slot-wrap');
  const slotButtons = document.querySelectorAll('.rm-slot-btn');

  const params = new URLSearchParams(window.location.search);
  let roomId = (params.get('r') || '').trim().toUpperCase();
  if (roomId) roomInput.value = roomId;

  const savedNick = localStorage.getItem('mathlab_last_nick') || '';
  if (savedNick) nickInput.value = savedNick.slice(0, 12);

  let selectedSlot = 'p1';
  let playerId = sessionStorage.getItem('ml_rm_pid') || ('u_' + Math.random().toString(36).slice(2, 9));
  sessionStorage.setItem('ml_rm_pid', playerId);
  let playerNick = '';
  let db = null;
  let currentMeta = null;
  let currentState = null;
  let renderedAppId = null;
  let seqInput = '';
  let mbtiState = {
    level: 'high',
    idx: 0,
    scores: { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 },
    sentResult: null,
    resetToken: null
  };

  function resetMbtiProgress(level, resetToken) {
    mbtiState.level = level || mbtiState.level || 'high';
    mbtiState.idx = 0;
    mbtiState.scores = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
    mbtiState.sentResult = null;
    if (resetToken !== undefined) mbtiState.resetToken = resetToken;
  }

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
  }

  function showErr(msg) {
    errorEl.textContent = msg;
    errorEl.style.display = msg ? 'block' : 'none';
  }

  function ensureDb() {
    if (window.MathLabFirebase && typeof window.MathLabFirebase.init === 'function') {
      window.MathLabFirebase.init();
    }
    if (window.MathLabFirebase && typeof window.MathLabFirebase.getDb === 'function') {
      db = window.MathLabFirebase.getDb();
    }
    if (!db && typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length) {
      try { db = firebase.database(); } catch (e) {}
    }
    return db;
  }

  function sendAction(payload) {
    const _db = ensureDb();
    if (!_db || !roomId) return;
    const action = Object.assign({
      appId: (currentMeta && currentMeta.appId) || (currentState && currentState.appId) || '',
      playerId,
      nick: playerNick,
      slot: selectedSlot,
      ts: Date.now()
    }, payload);
    try {
      _db.ref('rooms/' + roomId + '/actions').push(action);
    } catch (e) {}
  }

  function effectiveSlot(meta) {
    const slots = (meta && Array.isArray(meta.slots)) ? meta.slots : [];
    if (slots.length === 1 && slots[0] === 'crowd') return 'crowd';
    return selectedSlot === 'p2' ? 'p2' : 'p1';
  }

  function updateSlotButtonsFromMeta(meta) {
    const appId = meta && meta.appId;
    const isCrowd = meta && Array.isArray(meta.slots) && meta.slots.length === 1 && meta.slots[0] === 'crowd';
    if (isCrowd || appId === 'kkomantle' || appId === 'function-mbti' || appId === 'galton-board' || appId === 'abacus-master') {
      slotWrap.classList.add('hidden');
      return;
    }
    slotWrap.classList.remove('hidden');
    if (appId === 'sequence-racing') {
      slotButtons[0].textContent = '🐢 P1 거북이';
      slotButtons[1].textContent = '🐇 P2 토끼';
    } else if (appId === 'vector-racing') {
      slotButtons[0].textContent = '🏎️ P1 레드';
      slotButtons[1].textContent = '🚙 P2 블루';
    } else if (appId === 'yahtzee') {
      slotButtons[0].textContent = '🔵 P1 (1팀)';
      slotButtons[1].textContent = '🔴 P2 (2팀)';
    } else if (appId === 'quadratic-cannon') {
      slotButtons[0].textContent = '🔵 P1 탱크';
      slotButtons[1].textContent = '🔴 P2 탱크';
    } else {
      slotButtons[0].textContent = 'P1 (1번)';
      slotButtons[1].textContent = 'P2 (2번)';
    }
  }

  slotButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSlot = btn.getAttribute('data-slot');
      slotButtons.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // URL로 들어왔을 때 방 메타 사전 확인
  if (roomId) {
    const _db = ensureDb();
    if (_db) {
      _db.ref('rooms/' + roomId + '/meta').once('value').then((snap) => {
        const meta = snap.val();
        if (meta) updateSlotButtonsFromMeta(meta);
      }).catch(() => {});
    }
  }

  function renderSeqUI(st) {
    const slot = effectiveSlot(currentMeta);
    const pData = slot === 'p2' ? st.p2 : st.p1;
    const isMyAi = st.mode === '1p' && slot === 'p2';
    const label = slot === 'p2' ? '🐇 P2 토끼' : '🐢 P1 거북이';
    if (renderedAppId !== 'sequence-racing') {
      renderedAppId = 'sequence-racing';
      seqInput = '';
      ctrlBody.innerHTML = [
        `<div class="rm-status" id="rm-sr-status">${label} · 준비 완료</div>`,
        '<div style="display:flex; justify-content:space-between; font-size:0.86rem; font-weight:800; color:#475569;">',
        '  <span id="rm-sr-type"></span>',
        '  <span id="rm-sr-score">0점</span>',
        '</div>',
        '<div class="rm-seq-box" id="rm-sr-seq">대기 중...</div>',
        '<div class="rm-ans-box" id="rm-sr-ans">&nbsp;</div>',
        '<div class="rm-numpad" id="rm-sr-pad">',
        [1,2,3,4,5,6,7,8,9].map((n) => `<button type="button" class="rm-key" data-k="${n}">${n}</button>`).join(''),
        '  <button type="button" class="rm-key bs" data-k="B">⌫</button>',
        '  <button type="button" class="rm-key" data-k="0">0</button>',
        '  <button type="button" class="rm-key go" data-k="E">🚀</button>',
        '</div>',
        '<button type="button" class="rm-btn warn" id="rm-sr-hint">💡 힌트 보기</button>'
      ].join('');

      ctrlBody.querySelectorAll('.rm-key').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const k = btn.getAttribute('data-k');
          if (k === 'B') seqInput = seqInput.slice(0, -1);
          else if (k === 'E') {
            if (!seqInput) return;
            sendAction({ type: 'submit', value: Number(seqInput) });
            seqInput = '';
          } else if (seqInput.length < 5) {
            seqInput += k;
          }
          const ansEl = document.getElementById('rm-sr-ans');
          if (ansEl) ansEl.textContent = seqInput || '\u00A0';
        });
      });
      ctrlBody.querySelector('#rm-sr-hint').addEventListener('click', () => {
        sendAction({ type: 'hint' });
      });
    }
    const statusEl = document.getElementById('rm-sr-status');
    const typeEl = document.getElementById('rm-sr-type');
    const scoreEl = document.getElementById('rm-sr-score');
    const seqEl = document.getElementById('rm-sr-seq');
    const hintBtn = document.getElementById('rm-sr-hint');
    if (st.gameOver) {
      statusEl.textContent = '🏁 경기가 종료되었습니다!';
      statusEl.className = 'rm-status ok';
    } else if (isMyAi) {
      statusEl.textContent = 'AI 토끼 자리입니다. 칠판이 2인 모드로 전환됩니다!';
      statusEl.className = 'rm-status';
    } else if (pData) {
      statusEl.textContent = `${label} · ${pData.msg || '정답을 입력하세요!'}`;
      statusEl.className = 'rm-status' + (pData.msgType === 'ok' ? ' ok' : (pData.msgType === 'err' ? ' err' : ''));
    }
    if (pData) {
      if (typeEl) typeEl.textContent = `[${pData.type || '수열'}] · ${(Number(pData.dist || 0)).toFixed(1)}m`;
      if (scoreEl) scoreEl.textContent = `${pData.score || 0}점`;
      if (seqEl) seqEl.textContent = pData.seq ? `${pData.seq.join(', ')}, ?` : '대기 중...';
      if (hintBtn) hintBtn.disabled = !!pData.hint || !!st.gameOver;
    }
  }

  function renderVectorUI(st) {
    const slot = effectiveSlot(currentMeta);
    const isMyTurn = st.mode === 'solo' ? slot === 'p1' : (st.activeSlot === slot);
    const dirBtns = [
      { lx: -1, ly: 1, sym: '↖' }, { lx: 0, ly: 1, sym: '↑' }, { lx: 1, ly: 1, sym: '↗' },
      { lx: -1, ly: 0, sym: '←' }, { lx: 0, ly: 0, sym: '•' }, { lx: 1, ly: 0, sym: '→' },
      { lx: -1, ly: -1, sym: '↙' }, { lx: 0, ly: -1, sym: '↓' }, { lx: 1, ly: -1, sym: '↘' }
    ];
    if (renderedAppId !== 'vector-racing') {
      renderedAppId = 'vector-racing';
      ctrlBody.innerHTML = [
        '<div class="rm-status" id="rm-vr-turn">대기 중...</div>',
        '<div class="rm-seq-box" id="rm-vr-formula" style="font-size:1.05rem;"></div>',
        '<div class="rm-toggle">',
        '  <button type="button" class="rm-tbtn active" data-vcm="relative">🧭 차량 시점</button>',
        '  <button type="button" class="rm-tbtn" data-vcm="world">🗺️ 지도 기준</button>',
        '</div>',
        '<div class="rm-vec-pad" id="rm-vr-pad">',
        dirBtns.map((b) => `<button type="button" class="rm-vbtn" data-lx="${b.lx}" data-ly="${b.ly}">${b.sym}<span>(${b.lx > 0 ? '+' + b.lx : b.lx},${b.ly > 0 ? '+' + b.ly : b.ly})</span></button>`).join(''),
        '</div>',
        '<div style="display:grid; grid-template-columns:2fr 1fr; gap:8px;">',
        '  <button type="button" class="rm-btn green" id="rm-vr-exec">🚀 이동 확정</button>',
        '  <button type="button" class="rm-btn warn" id="rm-vr-undo">↩ 취소</button>',
        '</div>'
      ].join('');

      ctrlBody.querySelectorAll('[data-vcm]').forEach((b) => {
        b.addEventListener('click', () => sendAction({ type: 'coord_mode', mode: b.getAttribute('data-vcm') }));
      });
      ctrlBody.querySelectorAll('.rm-vbtn').forEach((b) => {
        b.addEventListener('click', () => {
          sendAction({
            type: 'select_local',
            lx: Number(b.getAttribute('data-lx')),
            ly: Number(b.getAttribute('data-ly'))
          });
        });
      });
      ctrlBody.querySelector('#rm-vr-exec').addEventListener('click', () => sendAction({ type: 'exec' }));
      ctrlBody.querySelector('#rm-vr-undo').addEventListener('click', () => sendAction({ type: 'undo' }));
    }

    const turnEl = document.getElementById('rm-vr-turn');
    const formEl = document.getElementById('rm-vr-formula');
    const execBtn = document.getElementById('rm-vr-exec');
    const undoBtn = document.getElementById('rm-vr-undo');
    if (st.gameOver) {
      turnEl.textContent = '🏁 레이스 완주!';
      turnEl.className = 'rm-status ok';
    } else if (isMyTurn) {
      turnEl.textContent = `🟢 내 차례! (턴 ${st.turn || 1} · ${st.cp || '0/0'})`;
      turnEl.className = 'rm-status ok';
    } else {
      turnEl.textContent = `⏳ 상대 차례입니다... (턴 ${st.turn || 1})`;
      turnEl.className = 'rm-status';
    }
    if (formEl) {
      formEl.textContent = st.formula || '수식 동기화 중...';
    }
    ctrlBody.querySelectorAll('[data-vcm]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-vcm') === (st.coordMode || 'relative'));
    });
    const hazardMap = st.hazards || {};
    const sel = st.selectedLocal || { x: 0, y: 0 };
    ctrlBody.querySelectorAll('.rm-vbtn').forEach((b) => {
      const lx = Number(b.getAttribute('data-lx'));
      const ly = Number(b.getAttribute('data-ly'));
      const isHaz = !!hazardMap[lx + ',' + ly];
      b.classList.toggle('selected', lx === sel.x && ly === sel.y);
      b.classList.toggle('hazard', isHaz);
      b.classList.toggle('safe', !isHaz && !(lx === 0 && ly === 0));
      b.disabled = !isMyTurn || !!st.gameOver;
    });
    if (execBtn) execBtn.disabled = !isMyTurn || !!st.gameOver;
    if (undoBtn) undoBtn.disabled = !isMyTurn || !!st.gameOver || (st.undoLeft || 0) <= 0;
  }

  function renderKkomantleUI(st) {
    if (renderedAppId !== 'kkomantle') {
      renderedAppId = 'kkomantle';
      ctrlBody.innerHTML = [
        '<div class="rm-status" id="rm-km-status">학급 전체가 단어를 보내 함께 추리해 보세요!</div>',
        '<form id="rm-km-form" style="display:flex; gap:8px;">',
        '  <input id="rm-km-input" class="rm-input" type="text" placeholder="한국어 명사 (예: 사랑, 바다)" autocomplete="off">',
        '  <button type="submit" class="rm-btn green" style="white-space:nowrap; padding:0 16px;">보내기</button>',
        '</form>',
        '<div style="font-size:0.84rem; font-weight:800; color:#475569;" id="rm-km-meta"></div>',
        '<div id="rm-km-hints" style="font-size:0.84rem; color:#92400e; background:#fef3c7; border-radius:10px; padding:8px 10px; display:none;"></div>',
        '<div style="font-size:0.82rem; font-weight:800; color:#334155;">가장 가까운 단어 TOP 5</div>',
        '<div class="rm-top-list" id="rm-km-top"></div>'
      ].join('');

      ctrlBody.querySelector('#rm-km-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('rm-km-input');
        const word = (inp.value || '').trim();
        if (!word) return;
        sendAction({ type: 'guess', word });
        inp.value = '';
        const stEl = document.getElementById('rm-km-status');
        if (stEl) {
          stEl.textContent = `📤 "${word}" 전송 완료! 전자칠판을 확인하세요.`;
          stEl.className = 'rm-status ok';
        }
      });
    }
    const metaEl = document.getElementById('rm-km-meta');
    const hintsEl = document.getElementById('rm-km-hints');
    const topEl = document.getElementById('rm-km-top');
    if (metaEl) {
      metaEl.textContent = st.isFinished
        ? `🎉 정답 발견! 총 ${st.attempts || 0}회 시도`
        : `누적 시도: ${st.attempts || 0}회 · 힌트: ${st.hintsRevealed || 0}/3`;
    }
    if (hintsEl) {
      if (st.hintText) {
        hintsEl.textContent = '💡 ' + st.hintText;
        hintsEl.style.display = 'block';
      } else {
        hintsEl.style.display = 'none';
      }
    }
    if (topEl) {
      const tops = Array.isArray(st.topGuesses) ? st.topGuesses : [];
      topEl.innerHTML = tops.length
        ? tops.map((g) => `<span class="rm-chip">${escapeHTML(g.word)} · ${Number(g.score || 0).toFixed(1)} (${g.rank}위)</span>`).join('')
        : '<span style="font-size:0.8rem; color:#94a3b8;">아직 추측한 단어가 없습니다.</span>';
    }
  }

  function renderMbtiUI(st) {
    const levelLabels = { high: '고등학생용', mid: '중학생용', elem: '초등학생용' };
    const questions = Array.isArray(st.questions) ? st.questions : [];
    const resultsMap = st.results || {};
    const stLevel = st.level || 'high';
    const stResetToken = st.resetToken !== undefined ? st.resetToken : 0;

    if (renderedAppId !== 'function-mbti') {
      renderedAppId = 'function-mbti';
      if (mbtiState.resetToken === null) {
        resetMbtiProgress(stLevel, stResetToken);
      }
      ctrlBody.innerHTML = [
        '<div class="rm-status" id="rm-mb-status">질문에 답해 나와 닮은 함수를 찾아보세요!</div>',
        '<div id="rm-mb-quiz" style="display:flex; flex-direction:column; gap:10px;">',
        '  <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:800; color:#475569;">',
        '    <span id="rm-mb-level-pill"></span>',
        '    <span id="rm-mb-count">1 / 12</span>',
        '  </div>',
        '  <div class="rm-progress-wrap"><div class="rm-progress-bar" id="rm-mb-bar"></div></div>',
        '  <div class="rm-mbti-q" id="rm-mb-q">문항을 불러오는 중...</div>',
        '  <button type="button" class="rm-mbti-opt" id="rm-mb-opt-a"></button>',
        '  <button type="button" class="rm-mbti-opt" id="rm-mb-opt-b"></button>',
        '</div>',
        '<div id="rm-mb-done" class="hidden" style="display:flex; flex-direction:column; gap:10px;">',
        '  <div class="rm-mbti-result">',
        '    <div id="rm-mb-res-emoji" style="font-size:2.4rem; line-height:1.1;"></div>',
        '    <div id="rm-mb-res-mbti" style="font-size:1.15rem; font-weight:900; color:#2563eb; letter-spacing:0.08em;"></div>',
        '    <div id="rm-mb-res-title" style="font-size:1.4rem; font-weight:900; color:#0f172a;"></div>',
        '    <div id="rm-mb-res-graph" style="margin:8px 0 6px;"></div>',
        '    <p id="rm-mb-res-desc" style="margin:4px 0 0; font-size:0.9rem; font-weight:700; color:#475569; line-height:1.45; word-break:keep-all;"></p>',
        '    <p id="rm-mb-res-reason" style="margin:6px 0 0; font-size:0.84rem; color:#334155; background:#f8fafc; border-radius:10px; padding:10px; line-height:1.45; word-break:keep-all;"></p>',
        '  </div>',
        '  <button type="button" class="rm-btn gray" id="rm-mb-retry">🔄 다시 검사하기</button>',
        '</div>'
      ].join('');

      const handlePick = (optIdx) => {
        const curQs = Array.isArray((currentState || {}).questions) ? currentState.questions : [];
        const q = curQs[mbtiState.idx];
        if (!q || !q.options || !q.options[optIdx]) return;
        const t = q.options[optIdx].type;
        if (mbtiState.scores[t] !== undefined) mbtiState.scores[t]++;
        mbtiState.idx++;
        if (mbtiState.idx >= curQs.length && curQs.length > 0) {
          const s = mbtiState.scores;
          const mbti = (s.E > s.I ? 'E' : 'I')
            + (s.S > s.N ? 'S' : 'N')
            + (s.T > s.F ? 'T' : 'F')
            + (s.J > s.P ? 'J' : 'P');
          mbtiState.sentResult = mbti;
          sendAction({ type: 'mbti_result', mbti, level: (currentState && currentState.level) || mbtiState.level || 'high' });
        }
        renderMbtiUI(currentState || {});
      };

      ctrlBody.querySelector('#rm-mb-opt-a').addEventListener('click', () => handlePick(0));
      ctrlBody.querySelector('#rm-mb-opt-b').addEventListener('click', () => handlePick(1));
      ctrlBody.querySelector('#rm-mb-retry').addEventListener('click', () => {
        const curSt = currentState || {};
        resetMbtiProgress(curSt.level || 'high', curSt.resetToken !== undefined ? curSt.resetToken : 0);
        renderMbtiUI(curSt);
      });
    }

    if (mbtiState.resetToken !== null && stResetToken !== mbtiState.resetToken) {
      resetMbtiProgress(stLevel, stResetToken);
    } else if (!mbtiState.sentResult && stLevel !== mbtiState.level) {
      mbtiState.level = stLevel;
      if (mbtiState.idx >= questions.length) mbtiState.idx = 0;
    }

    const statusEl = document.getElementById('rm-mb-status');
    const quizEl = document.getElementById('rm-mb-quiz');
    const doneEl = document.getElementById('rm-mb-done');
    const levelPill = document.getElementById('rm-mb-level-pill');
    const countEl = document.getElementById('rm-mb-count');
    const barEl = document.getElementById('rm-mb-bar');
    const qEl = document.getElementById('rm-mb-q');
    const optA = document.getElementById('rm-mb-opt-a');
    const optB = document.getElementById('rm-mb-opt-b');

    if (levelPill) levelPill.textContent = `학년 눈높이: ${levelLabels[stLevel] || '고등학생용'}`;

    if (mbtiState.sentResult) {
      const r = resultsMap[mbtiState.sentResult] || { mbti: mbtiState.sentResult, title: mbtiState.sentResult, emoji: '✨', desc: '', reason: '' };
      if (quizEl) quizEl.classList.add('hidden');
      if (doneEl) doneEl.classList.remove('hidden');
      if (statusEl) {
        statusEl.textContent = `📤 전자칠판 워드클라우드에 전송 완료! (전체 ${st.totalCount || 0}명 참여)`;
        statusEl.className = 'rm-status ok';
      }
      document.getElementById('rm-mb-res-emoji').textContent = r.emoji || '✨';
      document.getElementById('rm-mb-res-mbti').textContent = r.mbti || mbtiState.sentResult;
      document.getElementById('rm-mb-res-title').textContent = r.title || mbtiState.sentResult;
      const gWrap = document.getElementById('rm-mb-res-graph');
      if (gWrap && window.MbtiConceptApp && typeof window.MbtiConceptApp.buildFunctionGraphSVG === 'function') {
        gWrap.innerHTML = window.MbtiConceptApp.buildFunctionGraphSVG(mbtiState.sentResult);
      } else if (gWrap) {
        gWrap.innerHTML = buildMbtiGraphSVG(mbtiState.sentResult);
      }
      document.getElementById('rm-mb-res-desc').textContent = r.desc || '';
      document.getElementById('rm-mb-res-reason').textContent = r.reason || '';
      return;
    }

    function buildMbtiGraphSVG(mbti) {
      const W = 260, H = 140, cx = W / 2, cy = H / 2 + 2, sx = 22, sy = 21;
      const f = (n) => Number(n).toFixed(1);
      const colors = {
        ISTJ: '#2563eb', ISFJ: '#0d9488', ESTJ: '#d97706', ESFJ: '#4f46e5',
        ISTP: '#475569', ISFP: '#0284c7', ESTP: '#e11d48', ESFP: '#9333ea',
        INFJ: '#0891b2', INFP: '#059669', ENFJ: '#16a34a', ENFP: '#ea580c',
        INTJ: '#4338ca', INTP: '#6d28d9', ENTJ: '#0369a1', ENTP: '#dc2626'
      };
      const col = colors[mbti] || '#2563eb';
      const sample = (fn, x0, x1, steps, mx, my, cap) => {
        let d = '', pen = false;
        for (let i = 0; i <= steps; i++) {
          const x = x0 + (x1 - x0) * i / steps;
          const y = fn(x);
          if (!Number.isFinite(y) || Math.abs(y) > cap) { pen = false; continue; }
          d += (pen ? 'L' : 'M') + f(mx(x)) + ',' + f(my(y));
          pen = true;
        }
        return d;
      };
      let body = '';
      if (mbti === 'ISTJ') body = `<line x1="${f(cx - 3.2 * sx)}" y1="${f(cy + 2.2 * sy)}" x2="${f(cx + 2.2 * sx)}" y2="${f(cy - 3.2 * sy)}" stroke="${col}" stroke-width="2.6"/>`;
      else if (mbti === 'ISFJ') body = `<line x1="14" y1="${f(cy - 1.2 * sy)}" x2="${W - 14}" y2="${f(cy - 1.2 * sy)}" stroke="${col}" stroke-width="2.8"/>`;
      else if (mbti === 'ESTJ') body = [[-3,-1],[-1.5,0],[0,1],[1.5,2]].map(([a,b]) => `<line x1="${f(cx+a*24)}" y1="${f(cy-b*20)}" x2="${f(cx+(a+1.5)*24)}" y2="${f(cy-b*20)}" stroke="${col}" stroke-width="2.6"/><circle cx="${f(cx+a*24)}" cy="${f(cy-b*20)}" r="3" fill="${col}"/>`).join('');
      else if (mbti === 'ESFJ') body = `<path d="${sample((x)=>Math.exp(-0.5*x*x),-3.2,3.2,70,(x)=>cx+x*32,(y)=>H-18-y*92,2)}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      else if (mbti === 'ISTP') body = [-2,-1,0,1,2].map((k) => `<line x1="${f(cx+k*24)}" y1="${f(cy-k*19)}" x2="${f(cx+(k+1)*24)}" y2="${f(cy-k*19)}" stroke="${col}" stroke-width="2.4"/><circle cx="${f(cx+k*24)}" cy="${f(cy-k*19)}" r="2.8" fill="${col}"/>`).join('');
      else if (mbti === 'ISFP') body = `<path d="${sample((x)=>Math.sin(x),-6,6,90,(x)=>cx+x*18,(y)=>cy-y*40,2)}" fill="none" stroke="${col}" stroke-width="2.5"/>`;
      else if (mbti === 'ESTP') body = [-1.3,Math.PI-1.3,-Math.PI-1.3].map((s)=>`<path d="${sample((x)=>Math.tan(x),s,s+2.6,50,(x)=>cx+x*22,(y)=>cy-y*17,3)}" fill="none" stroke="${col}" stroke-width="2.2"/>`).join('');
      else if (mbti === 'ESFP') { let d=''; for(let i=0;i<=120;i++){const t=i/120*5*Math.PI,r=t*3.3;d+=(i?'L':'M')+f(cx+r*Math.cos(t))+','+f(cy-r*Math.sin(t));} body = `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.3"/>`; }
      else if (mbti === 'INFJ') body = `<path d="${sample((x)=>1/x,0.35,4,50,(x)=>cx+x*24,(y)=>cy-y*20,3)}" fill="none" stroke="${col}" stroke-width="2.4"/><path d="${sample((x)=>1/x,-4,-0.35,50,(x)=>cx+x*24,(y)=>cy-y*20,3)}" fill="none" stroke="${col}" stroke-width="2.4"/>`;
      else if (mbti === 'INFP') body = `<path d="${sample((x)=>Math.log2(x),0.15,7.2,80,(x)=>66+x*24,(y)=>cy+14-y*21,3)}" fill="none" stroke="${col}" stroke-width="2.5"/>`;
      else if (mbti === 'ENFJ') body = `<path d="${sample((x)=>1/(1+Math.exp(-x)),-5,5,70,(x)=>cx+x*20,(y)=>H-20-y*92,2)}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      else if (mbti === 'ENFP') body = `<path d="${sample((x)=>Math.pow(2,x),-4,2.2,70,(x)=>cx+x*25,(y)=>H-22-y*18,5.2)}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      else if (mbti === 'INTJ') body = `<path d="${sample((x)=>Math.sin(x),-3.5,3.5,70,(x)=>cx+x*27,(y)=>cy-y*32,2)}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="3,2"/><path d="${sample((x)=>x-x*x*x/6+Math.pow(x,5)/120,-3.2,3.2,70,(x)=>cx+x*27,(y)=>cy-y*32,2)}" fill="none" stroke="${col}" stroke-width="2.4"/>`;
      else if (mbti === 'INTP') body = `<path d="${sample((v)=>0.64-v*v,-2,2,40,(u)=>cx+u*24,(v)=>cy-1.6*v*14,3)}" fill="none" stroke="#a78bfa" stroke-width="1.6"/><line x1="${f(cx)}" y1="${f(cy)}" x2="${f(cx+44)}" y2="${f(cy-30)}" stroke="${col}" stroke-width="2.4"/><circle cx="${f(cx+44)}" cy="${f(cy-30)}" r="3.5" fill="${col}"/>`;
      else if (mbti === 'ENTJ') { const P=(x,y,z)=>({x:cx+(x-y)*20,y:102+(x+y)*8-z*36}); let s=''; for(let x=-2;x<=2.01;x+=0.66){let d='';for(let i=0;i<=18;i++){const y=-2+4*i/18,p=P(x,y,1.6*Math.exp(-(x*x+y*y)/2.2));d+=(i?'L':'M')+f(p.x)+','+f(p.y);}s+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="1.2"/>`;} body=s; }
      else body = `<path d="${sample((x)=>{let s=0,a=1,b=1;for(let k=0;k<5;k++){s+=a*Math.cos(b*Math.PI*x);a*=0.52;b*=3;}return s;},-1.5,1.5,180,(x)=>cx+x*70,(y)=>cy-y*22,3)}" fill="none" stroke="${col}" stroke-width="1.8"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${mbti} 그래프" style="display:block;border-radius:10px;border:1px solid #e2e8f0;background:#fff;"><rect width="${W}" height="${H}" rx="10" fill="#fff"/><line x1="10" y1="${f(cy)}" x2="${W-10}" y2="${f(cy)}" stroke="#94a3b8" stroke-width="1"/><line x1="${f(cx)}" y1="10" x2="${f(cx)}" y2="${H-10}" stroke="#94a3b8" stroke-width="1"/>${body}</svg>`;
    }

    if (quizEl) quizEl.classList.remove('hidden');
    if (doneEl) doneEl.classList.add('hidden');
    if (statusEl) {
      statusEl.textContent = `현재 ${st.totalCount || 0}명 제출 완료 · 나의 함수를 찾아보세요!`;
      statusEl.className = 'rm-status';
    }
    if (!questions.length) {
      if (qEl) qEl.textContent = '전자칠판에서 문항을 동기화하는 중입니다...';
      if (optA) optA.disabled = true;
      if (optB) optB.disabled = true;
      return;
    }
    const safeIdx = Math.min(mbtiState.idx, questions.length - 1);
    const q = questions[safeIdx];
    if (countEl) countEl.textContent = `${safeIdx + 1} / ${questions.length}`;
    if (barEl) barEl.style.width = `${Math.round((safeIdx / questions.length) * 100)}%`;
    if (qEl) qEl.textContent = `Q${safeIdx + 1}. ${q.text}`;
    if (optA) { optA.textContent = 'A. ' + q.options[0].text; optA.disabled = false; }
    if (optB) { optB.textContent = 'B. ' + q.options[1].text; optB.disabled = false; }
  }

  function renderYahtzeeUI(st) {
    const slot = effectiveSlot(currentMeta);
    const slotIdx = slot === 'p2' ? 1 : 0;
    const faces = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    const players = Array.isArray(st.players) ? st.players : ['1팀', '2팀'];
    const totals = Array.isArray(st.totals) ? st.totals : [0, 0];
    const dice = Array.isArray(st.dice) ? st.dice : [1, 2, 3, 4, 5];
    const held = Array.isArray(st.held) ? st.held : [false, false, false, false, false];
    const isAiMySlot = st.mode === 'ai' && slotIdx === 1;
    const isMyTurn = !st.gameOver && !isAiMySlot && st.currentPlayer === slotIdx;
    const canInteract = isMyTurn && !st.isRolling;
    const rollCount = Number(st.rollCount || 0);
    const left = Math.max(0, 3 - rollCount);

    if (renderedAppId !== 'yahtzee') {
      renderedAppId = 'yahtzee';
      ctrlBody.innerHTML = [
        '<div class="rm-status" id="rm-yz-status">대기 중...</div>',
        '<div style="display:flex; justify-content:space-between; font-size:0.86rem; font-weight:900; color:#334155;" id="rm-yz-scores"></div>',
        '<div class="rm-yz-dice" id="rm-yz-dice"></div>',
        '<button type="button" class="rm-btn" id="rm-yz-roll">🎲 주사위 굴리기</button>',
        '<div style="font-size:0.8rem; font-weight:800; color:#475569;">점수 칸 선택 (초록색 ★ 추천)</div>',
        '<div class="rm-yz-cats" id="rm-yz-cats"></div>'
      ].join('');
      ctrlBody.querySelector('#rm-yz-roll').addEventListener('click', () => sendAction({ type: 'roll' }));
    }

    const statusEl = document.getElementById('rm-yz-status');
    if (st.gameOver) {
      statusEl.textContent = `🏁 경기 종료! (${totals[0]} vs ${totals[1]})`;
      statusEl.className = 'rm-status ok';
    } else if (isAiMySlot) {
      statusEl.textContent = 'AI 대결 모드입니다. P1(1팀)으로 입장해 주세요!';
      statusEl.className = 'rm-status err';
    } else if (isMyTurn) {
      statusEl.textContent = st.isRolling ? '🎲 주사위가 굴러갑니다...' : `🟢 내 차례! (${players[slotIdx]} · 굴림 ${rollCount}/3)`;
      statusEl.className = 'rm-status ok';
    } else {
      statusEl.textContent = `⏳ 상대 차례입니다... (${players[st.currentPlayer || 0]})`;
      statusEl.className = 'rm-status';
    }
    const scEl = document.getElementById('rm-yz-scores');
    if (scEl) scEl.textContent = `🔵 ${players[0]} ${totals[0]}점  VS  ${st.mode === 'ai' ? '' : '🔴 '}${players[1]} ${totals[1]}점`;

    const diceBox = document.getElementById('rm-yz-dice');
    if (diceBox) {
      diceBox.innerHTML = dice.map((v, i) =>
        `<button type="button" class="rm-yz-die${held[i] ? ' held' : ''}" data-hi="${i}" ${(!canInteract || rollCount === 0) ? 'disabled' : ''}>${faces[v] || v}<small>${held[i] ? '🔒고정' : '유지'}</small></button>`
      ).join('');
      diceBox.querySelectorAll('[data-hi]').forEach((b) => {
        b.addEventListener('click', () => sendAction({ type: 'hold', index: Number(b.getAttribute('data-hi')) }));
      });
    }

    const rollBtn = document.getElementById('rm-yz-roll');
    if (rollBtn) {
      rollBtn.disabled = !canInteract || left === 0;
      rollBtn.textContent = left === 0 ? '점수 칸을 선택하세요' : `🎲 주사위 굴리기 (${left}회 남음)`;
    }

    const catsBox = document.getElementById('rm-yz-cats');
    if (catsBox) {
      const avail = Array.isArray(st.available) ? st.available : [];
      if (!canInteract || rollCount === 0 || !avail.length) {
        catsBox.innerHTML = '<div style="grid-column:1/-1; text-align:center; font-size:0.8rem; color:#94a3b8; padding:8px 0;">내 차례에 주사위를 굴리면 선택 가능한 점수가 표시됩니다.</div>';
      } else {
        const sorted = avail.slice().sort((a, b) => (b.isRec ? 1 : 0) - (a.isRec ? 1 : 0) || b.score - a.score);
        catsBox.innerHTML = sorted.map((c) =>
          `<button type="button" class="rm-yz-cat${c.isRec ? ' rec' : (c.score === 0 ? ' zero' : '')}" data-cid="${escapeHTML(c.id)}"><span>${c.isRec ? '★ ' : ''}${escapeHTML(c.name)}</span><span>${c.score}</span></button>`
        ).join('');
        catsBox.querySelectorAll('[data-cid]').forEach((b) => {
          b.addEventListener('click', () => sendAction({ type: 'score', categoryId: b.getAttribute('data-cid') }));
        });
      }
    }
  }

  function renderGaltonUI(st) {
    const bins = Array.isArray(st.bins) ? st.bins : [];
    const selBin = Number.isFinite(Number(st.predictedBin)) ? Number(st.predictedBin) : 0;
    const asset = Number(st.asset || 0);
    const bet = Number(st.betAmount || 100);
    const sim = !!st.isSimulating;

    if (renderedAppId !== 'galton-board') {
      renderedAppId = 'galton-board';
      ctrlBody.innerHTML = [
        '<div class="rm-status" id="rm-gb-status">예측 칸을 골라 3D 구슬을 떨어뜨려 보세요!</div>',
        '<div style="display:flex; justify-content:space-between; font-size:0.84rem; font-weight:900; color:#334155;" id="rm-gb-info"></div>',
        '<div class="rm-toggle">',
        '  <button type="button" class="rm-tbtn active" data-gcam="fpv">🎢 1인칭</button>',
        '  <button type="button" class="rm-tbtn" data-gcam="overview">🔭 전체 보드</button>',
        '</div>',
        '<div style="font-size:0.8rem; font-weight:800; color:#475569;">도착 칸 선택 (확률이 낮을수록 고배당)</div>',
        '<div class="rm-gb-bins" id="rm-gb-bins"></div>',
        '<div class="rm-gb-chips">',
        '  <button type="button" class="rm-gb-chip" data-gamt="50">50 P</button>',
        '  <button type="button" class="rm-gb-chip" data-gamt="100">100 P</button>',
        '  <button type="button" class="rm-gb-chip" data-gamt="250">250 P</button>',
        '  <button type="button" class="rm-gb-chip" data-gamt="all">올인</button>',
        '</div>',
        '<button type="button" class="rm-btn green" id="rm-gb-drop">🚀 1인칭 3D 드롭</button>',
        '<button type="button" class="rm-btn warn" id="rm-gb-obs">📈 1000개 관찰 (무료)</button>'
      ].join('');

      ctrlBody.querySelectorAll('[data-gcam]').forEach((b) => {
        b.addEventListener('click', () => sendAction({ type: 'set_cam', cam: b.getAttribute('data-gcam') }));
      });
      ctrlBody.querySelectorAll('[data-gamt]').forEach((b) => {
        b.addEventListener('click', () => {
          const curA = Number((currentState && currentState.asset) || 0);
          const v = b.getAttribute('data-gamt');
          sendAction({ type: 'set_bet', amount: v === 'all' ? Math.max(1, curA) : Number(v) });
        });
      });
      ctrlBody.querySelector('#rm-gb-drop').addEventListener('click', () => {
        const s = currentState || {};
        sendAction({ type: 'drop_bet', bin: s.predictedBin, amount: s.betAmount });
      });
      ctrlBody.querySelector('#rm-gb-obs').addEventListener('click', () => sendAction({ type: 'drop_obs' }));
    }

    const stEl = document.getElementById('rm-gb-status');
    stEl.textContent = sim ? '🎢 구슬이 굴러 내려가고 있습니다...' : `예측 #${selBin} 칸 · 베팅 ${bet.toLocaleString()} P`;
    stEl.className = sim ? 'rm-status ok' : 'rm-status';
    const infoEl = document.getElementById('rm-gb-info');
    if (infoEl) infoEl.textContent = `💰 ${asset.toLocaleString()} P · ${st.rows || 8}단 (p=${Number(st.probRight || 0.5).toFixed(2)})`;
    ctrlBody.querySelectorAll('[data-gcam]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-gcam') === (st.camMode || 'fpv'));
    });

    const binBox = document.getElementById('rm-gb-bins');
    if (binBox) {
      binBox.innerHTML = bins.map((b) =>
        `<button type="button" class="rm-gb-bin${b.k === selBin ? ' selected' : ''}" data-gb="${b.k}" ${sim ? 'disabled' : ''}><span>#${b.k}</span><span>${b.prob}%</span><small>×${Number(b.mult).toFixed(1)}</small></button>`
      ).join('');
      binBox.querySelectorAll('[data-gb]').forEach((btn) => {
        btn.addEventListener('click', () => sendAction({ type: 'select_bin', bin: Number(btn.getAttribute('data-gb')) }));
      });
    }
    const dropBtn = document.getElementById('rm-gb-drop');
    if (dropBtn) dropBtn.disabled = sim || asset <= 0;
    const obsBtn = document.getElementById('rm-gb-obs');
    if (obsBtn) obsBtn.disabled = sim;
  }

  function renderCannonUI(st) {
    const slot = effectiveSlot(currentMeta);
    const isAiMySlot = st.mode === 'ai' && slot === 'p2';
    const isMyTurn = !st.gameOver && !isAiMySlot && st.phase === 'aim' && st.activeSlot === slot;
    const hpList = Array.isArray(st.hp) ? st.hp : [{ label: 'P1', icon: '🐢', hp: 100, maxHp: 100 }, { label: 'P2', icon: '🚀', hp: 85, maxHp: 85 }];
    const wind = st.wind || { mag: 0, headTail: 0, cross: 0 };
    const thVal = Number.isFinite(Number(st.theta)) ? Number(st.theta) : 0;
    const aVal = Number.isFinite(Number(st.a)) ? Number(st.a) : -0.05;
    const bVal = Number.isFinite(Number(st.b)) ? Number(st.b) : 1.4;
    const cVal = Number.isFinite(Number(st.c)) ? Number(st.c) : 1.65;

    if (renderedAppId !== 'quadratic-cannon') {
      renderedAppId = 'quadratic-cannon';
      let aimTimer = null;
      const sendAimThrottled = () => {
        if (aimTimer) return;
        aimTimer = setTimeout(() => {
          aimTimer = null;
          const thEl = document.getElementById('rm-qc-th');
          const aEl = document.getElementById('rm-qc-a');
          const bEl = document.getElementById('rm-qc-b');
          if (!thEl || !aEl || !bEl) return;
          sendAction({ type: 'aim', theta: Number(thEl.value), a: Number(aEl.value), b: Number(bEl.value) });
        }, 70);
      };

      ctrlBody.innerHTML = [
        '<div class="rm-status" id="rm-qc-status">연결 중...</div>',
        '<div class="rm-qc-meta">',
        '  <div class="rm-qc-pill" id="rm-qc-hp">HP -</div>',
        '  <div class="rm-qc-pill" id="rm-qc-wind">💨 바람 -</div>',
        '</div>',
        '<div class="rm-qc-move-wrap">',
        '  <div class="rm-qc-move-head"><span>탱크 이동 (턴당 5초)</span><span id="rm-qc-move-t">5.0초</span></div>',
        '  <div class="rm-qc-dpad">',
        '    <button type="button" class="rm-qc-move-btn" data-qcm="-1,0">◀ 좌</button>',
        '    <button type="button" class="rm-qc-move-btn" data-qcm="0,1">▲ 앞</button>',
        '    <button type="button" class="rm-qc-move-btn" data-qcm="0,-1">▼ 뒤</button>',
        '    <button type="button" class="rm-qc-move-btn" data-qcm="1,0">▶ 우</button>',
        '  </div>',
        '</div>',
        '<div class="rm-qc-formula" id="rm-qc-formula">y = -0.050x² + 1.40x + 2.50</div>',
        '<div class="rm-qc-dmg hidden" id="rm-qc-dmg"></div>',
        '<div class="rm-qc-meta">',
        '  <div class="rm-qc-pill" id="rm-qc-peak">대칭축 -</div>',
        '  <div class="rm-qc-pill" id="rm-qc-ymax">최고점 -</div>',
        '</div>',
        '<div class="rm-qc-slider-box">',
        '  <div class="rm-qc-slider-head"><span>방위각 θ (3D 방향)</span><span id="rm-qc-th-v" style="color:#0284c7;">0°</span></div>',
        '  <input type="range" id="rm-qc-th" min="-45" max="45" step="1" value="0" style="accent-color:#0ea5e9;">',
        '</div>',
        '<div class="rm-qc-slider-box">',
        '  <div class="rm-qc-slider-head"><span>계수 a (곡률)</span><span id="rm-qc-a-v" style="color:#7c3aed;">-0.050</span></div>',
        '  <input type="range" id="rm-qc-a" min="-0.140" max="-0.020" step="0.002" value="-0.050" style="accent-color:#7c3aed;">',
        '</div>',
        '<div class="rm-qc-slider-box">',
        '  <div class="rm-qc-slider-head"><span>계수 b (발사 기울기)</span><span id="rm-qc-b-v" style="color:#059669;">1.40</span></div>',
        '  <input type="range" id="rm-qc-b" min="0.45" max="2.40" step="0.05" value="1.40" style="accent-color:#059669;">',
        '</div>',
        '<div class="rm-toggle">',
        '  <button type="button" class="rm-tbtn active" data-qccam="aim">🎯 조준 시점</button>',
        '  <button type="button" class="rm-tbtn" data-qccam="overview">🚁 3D 조감</button>',
        '</div>',
        '<div style="display:grid; grid-template-columns:1.6fr 1fr; gap:8px;">',
        '  <button type="button" class="rm-btn" id="rm-qc-fire">🚀 미사일 발사!</button>',
        '  <button type="button" class="rm-btn warn" id="rm-qc-hint">💡 힌트</button>',
        '</div>'
      ].join('');

      const syncLocalLabels = () => {
        const th = Number(document.getElementById('rm-qc-th').value);
        const a = Number(document.getElementById('rm-qc-a').value);
        const b = Number(document.getElementById('rm-qc-b').value);
        const c = Number((currentState && currentState.c) || 1.65);
        document.getElementById('rm-qc-th-v').textContent = `${th >= 0 ? '+' : ''}${th}°`;
        document.getElementById('rm-qc-a-v').textContent = a.toFixed(3);
        document.getElementById('rm-qc-b-v').textContent = b.toFixed(2);
        document.getElementById('rm-qc-formula').textContent = `y = ${a.toFixed(3)}x² ${b >= 0 ? '+' : '−'} ${Math.abs(b).toFixed(2)}x + ${c.toFixed(2)}`;
        const dp = Math.max(0, -b / (2 * a));
        const yp = c - (b * b) / (4 * a);
        document.getElementById('rm-qc-peak').textContent = `대칭축 ${dp.toFixed(1)}m`;
        document.getElementById('rm-qc-ymax').textContent = `최고점 ${yp.toFixed(1)}m`;
      };

      ['rm-qc-th', 'rm-qc-a', 'rm-qc-b'].forEach((id) => {
        document.getElementById(id).addEventListener('input', () => {
          syncLocalLabels();
          sendAimThrottled();
        });
      });
      ctrlBody.querySelectorAll('[data-qccam]').forEach((btn) => {
        btn.addEventListener('click', () => sendAction({ type: 'cam', cam: btn.getAttribute('data-qccam') }));
      });
      ctrlBody.querySelectorAll('[data-qcm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const parts = btn.getAttribute('data-qcm').split(',').map(Number);
          sendAction({ type: 'move', dx: parts[0], dz: parts[1] });
        });
      });
      ctrlBody.querySelector('#rm-qc-hint').addEventListener('click', () => sendAction({ type: 'hint' }));
      ctrlBody.querySelector('#rm-qc-fire').addEventListener('click', () => sendAction({ type: 'fire' }));
    }

    const statusEl = document.getElementById('rm-qc-status');
    if (st.gameOver) {
      statusEl.textContent = `🏁 전투 종료! (${st.winnerSlot === slot ? '🏆 승리!' : '패배'})`;
      statusEl.className = 'rm-status ok';
    } else if (isAiMySlot) {
      statusEl.textContent = 'AI 대결 모드입니다. P1 탱크로 입장해 주세요!';
      statusEl.className = 'rm-status err';
    } else if (st.phase === 'firing') {
      statusEl.textContent = '🎥 전자칠판 1인칭 미사일 비행 중!';
      statusEl.className = 'rm-status ok';
    } else if (isMyTurn) {
      statusEl.textContent = `🟢 내 차례! (턴 ${st.turnNum || 1} · 목표 거리 ${st.dist || '-'}m)`;
      statusEl.className = 'rm-status ok';
    } else {
      statusEl.textContent = `⏳ 상대 차례입니다... (턴 ${st.turnNum || 1})`;
      statusEl.className = 'rm-status';
    }

    const hpEl = document.getElementById('rm-qc-hp');
    if (hpEl && hpList.length >= 2) {
      hpEl.textContent = `${hpList[0].icon}${hpList[0].hp} vs ${hpList[1].icon}${hpList[1].hp}`;
    }
    const windEl = document.getElementById('rm-qc-wind');
    if (windEl) {
      const ht = Math.abs(wind.headTail) < 0.2 ? '무풍' : (wind.headTail > 0 ? `뒷${wind.headTail.toFixed(1)}` : `앞${Math.abs(wind.headTail).toFixed(1)}`);
      const cr = Math.abs(wind.cross) < 0.2 ? '' : (wind.cross > 0 ? `·우${wind.cross.toFixed(1)}` : `·좌${Math.abs(wind.cross).toFixed(1)}`);
      const wTurns = Number.isFinite(Number(st.windTurnsLeft)) ? Number(st.windTurnsLeft) : 0;
      const wTag = wTurns > 0 ? (wTurns === 1 ? ' · 다음턴 변경' : ` · ${wTurns}턴 유지`) : '';
      windEl.textContent = `💨 ${Number(wind.mag || 0).toFixed(1)} (${ht}${cr})${wTag}`;
    }

    const activeEl = document.activeElement;
    const thEl = document.getElementById('rm-qc-th');
    const aEl = document.getElementById('rm-qc-a');
    const bEl = document.getElementById('rm-qc-b');
    const lim = st.limits || { thMin: -45, thMax: 45, aMin: -0.14, aMax: -0.02, bMin: 0.45, bMax: 2.4, dmgTag: '' };
    if (thEl) { thEl.min = String(lim.thMin); thEl.max = String(lim.thMax); if (activeEl !== thEl) thEl.value = String(thVal); thEl.disabled = !isMyTurn; }
    if (aEl) { aEl.min = String(lim.aMin); aEl.max = String(lim.aMax); if (activeEl !== aEl) aEl.value = String(aVal); aEl.disabled = !isMyTurn; }
    if (bEl) { bEl.min = String(lim.bMin); bEl.max = String(lim.bMax); if (activeEl !== bEl) bEl.value = String(bVal); bEl.disabled = !isMyTurn; }

    const dmgEl = document.getElementById('rm-qc-dmg');
    if (dmgEl) {
      const msgs = [];
      if (lim.dmgTag) msgs.push('⚠️ ' + lim.dmgTag);
      if ((st.atkBonusPct || 0) > 0) msgs.push(`🔥 위기 각성 +${st.atkBonusPct}%`);
      if (msgs.length) { dmgEl.textContent = msgs.join(' · '); dmgEl.classList.remove('hidden'); }
      else dmgEl.classList.add('hidden');
    }

    document.getElementById('rm-qc-th-v').textContent = `${thVal >= 0 ? '+' : ''}${thVal}°`;
    document.getElementById('rm-qc-a-v').textContent = aVal.toFixed(3);
    document.getElementById('rm-qc-b-v').textContent = bVal.toFixed(2);
    document.getElementById('rm-qc-formula').textContent = `y = ${aVal.toFixed(3)}x² ${bVal >= 0 ? '+' : '−'} ${Math.abs(bVal).toFixed(2)}x + ${cVal.toFixed(2)}`;
    document.getElementById('rm-qc-peak').textContent = `대칭축 ${st.dPeak !== undefined ? st.dPeak : '-'}m`;
    const predTxt = (st.predictAcc !== undefined && st.spreadR !== undefined) ? ` · 예측 ${st.predictAcc}%` : '';
    document.getElementById('rm-qc-ymax').textContent = `최고점 ${st.yPeak !== undefined ? st.yPeak : '-'}m${predTxt}`;

    ctrlBody.querySelectorAll('[data-qccam]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-qccam') === (st.camMode || 'aim'));
    });
    const fireBtn = document.getElementById('rm-qc-fire');
    if (fireBtn) fireBtn.disabled = !isMyTurn;
    const mTime = Number.isFinite(Number(st.moveTimeLeft)) ? Number(st.moveTimeLeft) : 5.0;
    const mLocked = !!st.moveLocked;
    const moveTEl = document.getElementById('rm-qc-move-t');
    if (moveTEl) moveTEl.textContent = mLocked ? '🔒 이동 종료' : `⏱️ ${mTime.toFixed(1)}초`;
    ctrlBody.querySelectorAll('[data-qcm]').forEach((btn) => {
      btn.disabled = !isMyTurn || mLocked;
    });
    const hintBtn = document.getElementById('rm-qc-hint');
    if (hintBtn) {
      hintBtn.disabled = !isMyTurn || (st.hintLeft || 0) <= 0;
      hintBtn.textContent = `💡 힌트 (${st.hintLeft || 0})`;
    }
  }

  // 모바일 7자리 터치 주판 상태
  const abState = {
    problemId: '',
    upper: [0, 0, 0, 0, 0, 0, 0],
    lower: [0, 0, 0, 0, 0, 0, 0],
    submitted: false,
    feedback: ''
  };
  function abFormatCents(cents) {
    const abs = Math.abs(Math.round(cents));
    const w = Math.floor(abs / 100), f = abs % 100;
    return f === 0 ? w.toLocaleString('ko-KR') : w.toLocaleString('ko-KR') + '.' + String(f).padStart(2, '0').replace(/0+$/, '');
  }
  function renderAbacusUI(st) {
    const decMode = st.decimalMode !== false;
    const weights = decMode ? [1000000, 100000, 10000, 1000, 100, 10, 1] : [100000000, 10000000, 1000000, 100000, 10000, 1000, 100];
    const labels = decMode ? ['만', '천', '백', '십', '일●', '.1', '.01'] : ['백만', '십만', '만', '천', '백', '십', '일●'];
    const unitIdx = decMode ? 4 : 6;

    const getVal = () => abState.upper.reduce((acc, u, i) => acc + (u * 5 + abState.lower[i]) * weights[i], 0);
    const updateBeadsDOM = () => {
      const val = getVal();
      const rd = document.getElementById('rm-ab-readout');
      if (rd) rd.textContent = abFormatCents(val);
      const dv = document.getElementById('rm-ab-div');
      if (dv) dv.classList.toggle('hidden', !decMode);
      const pl = document.getElementById('rm-ab-places');
      if (pl) pl.innerHTML = labels.map((lb, i) => `<span class="${i === unitIdx ? 'unit' : (decMode && i > 4 ? 'dec' : '')}">${lb}</span>`).join('');
      const dg = document.getElementById('rm-ab-digits');
      if (dg) dg.innerHTML = abState.upper.map((u, i) => `<span>${u * 5 + abState.lower[i]}</span>`).join('');
      for (let i = 0; i < 7; i++) {
        const rod = document.getElementById('rm-ab-rod-' + i);
        if (!rod) continue;
        rod.classList.toggle('dec', decMode && i > 4);
        const ub = rod.querySelector('[data-rmabu="' + i + '"]');
        if (ub) ub.style.top = abState.upper[i] ? '67%' : '28%';
        for (let b = 0; b < 4; b++) {
          const lb = rod.querySelector('[data-rmabl="' + i + ',' + b + '"]');
          if (lb) lb.style.top = (b < abState.lower[i]) ? `${13 + b * 17}%` : `${35 + b * 17}%`;
        }
      }
    };

    if (renderedAppId !== 'abacus-master') {
      renderedAppId = 'abacus-master';
      abState.problemId = st.problemId || '';
      abState.upper = [0, 0, 0, 0, 0, 0, 0];
      abState.lower = [0, 0, 0, 0, 0, 0, 0];
      abState.submitted = false;
      abState.feedback = '';

      const rods = Array.from({ length: 7 }, (_, i) => `
        <div class="rm-ab-rod" id="rm-ab-rod-${i}">
          <div class="rm-ab-rod-line"></div>
          <div class="rm-ab-uz"><button type="button" class="rm-ab-bead up" data-rmabu="${i}" aria-label="윗알 5"><span></span></button></div>
          <div class="rm-ab-lz">${[0, 1, 2, 3].map((b) => `<button type="button" class="rm-ab-bead lo" data-rmabl="${i},${b}" aria-label="아래알"><span></span></button>`).join('')}</div>
        </div>
      `).join('');

      ctrlBody.innerHTML = [
        '<div class="rm-status" id="rm-ab-status">문제를 기다리는 중...</div>',
        '<div class="rm-seq-box" id="rm-ab-expr" style="font-size:1.3rem;">자유 주판 연습</div>',
        '<div id="rm-ab-tip" style="font-size:0.78rem; color:#78350f; background:#fffbeb; border:1px solid #fcd34d; border-radius:10px; padding:6px 9px; line-height:1.4;"></div>',
        '<div class="rm-ab-readout" id="rm-ab-readout">0</div>',
        '<div class="rm-ab-frame-out">',
        '  <div class="rm-ab-places" id="rm-ab-places"></div>',
        `  <div class="rm-ab-frame"><div class="rm-ab-beam"></div><div class="rm-ab-div" id="rm-ab-div"></div>${rods}</div>`,
        '  <div class="rm-ab-digits" id="rm-ab-digits"></div>',
        '</div>',
        '<div style="display:grid; grid-template-columns:1.6fr 1fr; gap:8px;">',
        '  <button type="button" class="rm-btn green" id="rm-ab-submit">🚀 정답 제출!</button>',
        '  <button type="button" class="rm-btn warn" id="rm-ab-clear">🧹 털기</button>',
        '</div>',
        '<div id="rm-ab-fb" style="font-size:0.84rem; font-weight:900; text-align:center;"></div>'
      ].join('');

      ctrlBody.querySelectorAll('[data-rmabu]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const i = Number(btn.getAttribute('data-rmabu'));
          abState.upper[i] = abState.upper[i] ? 0 : 1;
          updateBeadsDOM();
        });
      });
      ctrlBody.querySelectorAll('[data-rmabl]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const [ri, bi] = btn.getAttribute('data-rmabl').split(',').map(Number);
          abState.lower[ri] = bi < abState.lower[ri] ? bi : bi + 1;
          updateBeadsDOM();
        });
      });
      ctrlBody.querySelector('#rm-ab-clear').addEventListener('click', () => {
        abState.upper = [0, 0, 0, 0, 0, 0, 0];
        abState.lower = [0, 0, 0, 0, 0, 0, 0];
        updateBeadsDOM();
      });
      ctrlBody.querySelector('#rm-ab-submit').addEventListener('click', () => {
        const cs = currentState || {};
        if (!cs.hasProblem) return;
        const val = getVal();
        sendAction({ type: 'submit_abacus', valueCents: val, problemId: cs.problemId });
        const fb = document.getElementById('rm-ab-fb');
        if (val === cs.answerCents) {
          abState.submitted = true;
          abState.feedback = cs.firstSolver ? `✅ 정답 제출 완료! (${abFormatCents(val)})` : `🥇 정답! 칠판에서 1등 여부를 확인하세요!`;
          if (fb) { fb.textContent = abState.feedback; fb.style.color = '#059669'; }
        } else {
          abState.feedback = `❌ 현재 ${abFormatCents(val)} · 다시 놓아 보세요!`;
          if (fb) { fb.textContent = abState.feedback; fb.style.color = '#dc2626'; }
        }
      });
    }

    // 새 문제가 나오면 주판과 피드백 자동 초기화
    if (st.problemId && st.problemId !== abState.problemId) {
      abState.problemId = st.problemId;
      abState.upper = [0, 0, 0, 0, 0, 0, 0];
      abState.lower = [0, 0, 0, 0, 0, 0, 0];
      abState.submitted = false;
      abState.feedback = '';
    }

    const stEl = document.getElementById('rm-ab-status');
    if (stEl) {
      if (st.firstSolver) {
        stEl.textContent = `🥇 1등 정답: ${st.firstSolver.nick} (${st.firstSolver.elapsedSec}초) · 총 ${st.totalSolved || 0}명`;
        stEl.className = 'rm-status ok';
      } else if (st.hasProblem) {
        stEl.textContent = '주판알을 놓아 먼저 정답을 맞혀 보세요!';
        stEl.className = 'rm-status';
      } else {
        stEl.textContent = '자유 주판 모드 (선생님 출제 대기 중)';
        stEl.className = 'rm-status';
      }
    }
    const exEl = document.getElementById('rm-ab-expr');
    if (exEl) exEl.textContent = st.expr || '자유 주판 연습';
    const tipEl = document.getElementById('rm-ab-tip');
    if (tipEl) tipEl.textContent = st.tip ? '⚠️ ' + st.tip : '';
    const subBtn = document.getElementById('rm-ab-submit');
    if (subBtn) subBtn.disabled = !st.hasProblem;
    const fbEl = document.getElementById('rm-ab-fb');
    if (fbEl) fbEl.textContent = abState.feedback;
    updateBeadsDOM();
  }

  /* ---------------- 범용 QR 리모컨 허브 v2 (6종 아키타입) ---------------- */
  let uState = {
    key: '',
    input: '',
    round: null,
    picked: null,
    lastSliderSent: 0,
    sliderVals: {}
  };

  function getCtrlKey(appId, ctrl) {
    return appId + '::' + (ctrl && ctrl.type || '') + '::' + (ctrl && ctrl.version || '1');
  }

  function renderUniversalActions(actions) {
    if (!Array.isArray(actions) || !actions.length) return '';
    return '<div class="rm-u-actions">' + actions.map((a) => {
      const cls = a.variant === 'green' ? 'green' : (a.variant === 'warn' ? 'warn' : (a.variant === 'gray' ? 'gray' : ''));
      return `<button type="button" class="rm-btn ${cls}" data-uact="${escapeHTML(a.id || a.label || '')}">${escapeHTML(a.label || a.id || '')}</button>`;
    }).join('') + '</div>';
  }

  function bindUniversalActions(wrap) {
    wrap.querySelectorAll('[data-uact]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sendAction({ type: 'action', action: btn.dataset.uact });
      });
    });
  }

  function renderUniversalUI(ctrl, st) {
    const appId = (currentMeta && currentMeta.appId) || st.appId || '';
    const kind = ctrl.type || 'choice';
    const round = st.round !== undefined ? st.round : (ctrl.round !== undefined ? ctrl.round : 0);
    const key = getCtrlKey(appId, ctrl);
    if (uState.key !== key) {
      uState = { key, input: '', round, picked: null, lastSliderSent: 0, sliderVals: {} };
    } else if (uState.round !== round) {
      uState.round = round;
      uState.picked = null;
      if (kind === 'keypad' || kind === 'duel-buzzer') uState.input = '';
    }

    const promptText = st.prompt || ctrl.prompt || '';
    const statusText = st.statusText || '';
    const winnerHTML = st.winner
      ? `<div class="rm-u-winner">🥇 1등: ${escapeHTML(st.winner.nick || st.winner)}${st.winner.time ? ' (' + escapeHTML(st.winner.time) + ')' : ''}</div>`
      : '';
    const topHTML = (Array.isArray(st.top) && st.top.length)
      ? '<div class="rm-top-list">' + st.top.slice(0, 5).map((t, i) => `<span class="rm-chip">${i + 1}. ${escapeHTML(t.nick || t)} ${t.score !== undefined ? escapeHTML(t.score) : ''}</span>`).join('') + '</div>'
      : '';

    if (kind === 'choice' || (kind === 'duel-buzzer' && Array.isArray(st.options || ctrl.options) && (st.options || ctrl.options).length > 0)) {
      const opts = Array.isArray(st.options) ? st.options : (Array.isArray(ctrl.options) ? ctrl.options : []);
      const once = st.oncePerRound !== undefined ? !!st.oncePerRound : !!ctrl.oncePerRound;
      const locked = once && uState.picked !== null;
      const cols = ctrl.cols || (opts.length <= 2 ? 2 : (opts.length === 3 ? 3 : 2));
      const colsCls = cols === 1 ? 'cols-1' : (cols === 3 ? 'cols-3' : '');
      ctrlBody.innerHTML =
        (promptText ? `<div class="rm-u-prompt">${escapeHTML(promptText)}</div>` : '') +
        winnerHTML +
        `<div class="rm-u-choices ${colsCls}">` +
        opts.map((o) => {
          const val = typeof o === 'object' ? (o.value !== undefined ? o.value : o.label) : o;
          const lbl = typeof o === 'object' ? (o.label || o.value) : o;
          const isSel = uState.picked !== null && String(uState.picked) === String(val);
          return `<button type="button" class="rm-u-cbtn${isSel ? ' selected' : ''}" data-uval="${escapeHTML(val)}"${locked ? ' disabled' : ''}>${escapeHTML(lbl)}</button>`;
        }).join('') +
        '</div>' +
        renderUniversalActions(st.actions || ctrl.actions) +
        (statusText ? `<div class="rm-status">${escapeHTML(statusText)}</div>` : '') +
        topHTML;

      ctrlBody.querySelectorAll('[data-uval]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (once && uState.picked !== null) return;
          uState.picked = btn.dataset.uval;
          sendAction({ type: 'choice', value: btn.dataset.uval, round });
          renderUniversalUI(ctrl, st);
        });
      });
      bindUniversalActions(ctrlBody);
      return;
    }

    if (kind === 'keypad' || kind === 'duel-buzzer') {
      const allowNeg = ctrl.allowNeg !== false;
      const allowDot = !!ctrl.allowDot;
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', allowNeg ? '-' : (allowDot ? '.' : ''), '0', 'BS'];
      ctrlBody.innerHTML =
        (promptText ? `<div class="rm-u-prompt">${escapeHTML(promptText)}</div>` : '') +
        winnerHTML +
        `<div class="rm-ans-box" id="rm-u-ans">${escapeHTML(uState.input || '입력')}</div>` +
        '<div class="rm-numpad">' +
        keys.map((k) => {
          if (!k) return '<span></span>';
          if (k === 'BS') return '<button type="button" class="rm-key bs" data-ukey="BS">⌫</button>';
          return `<button type="button" class="rm-key" data-ukey="${k}">${k}</button>`;
        }).join('') +
        '</div>' +
        `<button type="button" class="rm-btn green" id="rm-u-submit">제출</button>` +
        renderUniversalActions(st.actions || ctrl.actions) +
        (statusText ? `<div class="rm-status">${escapeHTML(statusText)}</div>` : '') +
        topHTML;

      const ansEl = document.getElementById('rm-u-ans');
      ctrlBody.querySelectorAll('[data-ukey]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.ukey;
          if (k === 'BS') uState.input = uState.input.slice(0, -1);
          else if (k === '-') uState.input = uState.input.startsWith('-') ? uState.input.slice(1) : ('-' + uState.input);
          else if (k === '.' && !uState.input.includes('.')) uState.input += (uState.input ? '.' : '0.');
          else if (uState.input.length < (ctrl.maxDigits || 10)) uState.input += k;
          if (ansEl) ansEl.textContent = uState.input || '입력';
        });
      });
      const sub = document.getElementById('rm-u-submit');
      if (sub) {
        sub.addEventListener('click', () => {
          if (!uState.input) return;
          sendAction({ type: 'answer', value: uState.input, round });
          uState.input = '';
          if (ansEl) ansEl.textContent = '전송됨';
        });
      }
      bindUniversalActions(ctrlBody);
      return;
    }

    if (kind === 'slider') {
      const sliders = Array.isArray(st.sliders) ? st.sliders : (Array.isArray(ctrl.sliders) ? ctrl.sliders : []);
      if (renderedAppId !== key) {
        renderedAppId = key;
        ctrlBody.innerHTML =
          (promptText ? `<div class="rm-u-prompt" id="rm-u-prompt">${escapeHTML(promptText)}</div>` : '') +
          '<div class="rm-u-sliders">' +
          sliders.map((s, idx) => {
            const sid = s.id || ('s' + idx);
            const val = uState.sliderVals[sid] !== undefined ? uState.sliderVals[sid] : (s.value !== undefined ? s.value : s.min || 0);
            uState.sliderVals[sid] = val;
            return `<div class="rm-u-sbox">
              <div class="rm-u-shead"><span>${escapeHTML(s.label || sid)}</span><span id="rm-u-sv-${escapeHTML(sid)}">${escapeHTML(val)}</span></div>
              <input type="range" data-usid="${escapeHTML(sid)}" min="${s.min !== undefined ? s.min : 0}" max="${s.max !== undefined ? s.max : 100}" step="${s.step || 1}" value="${val}">
            </div>`;
          }).join('') +
          '</div>' +
          renderUniversalActions(st.actions || ctrl.actions) +
          `<div class="rm-status" id="rm-u-status">${escapeHTML(statusText || '슬라이더를 움직여 조작하세요')}</div>`;

        ctrlBody.querySelectorAll('[data-usid]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const sid = inp.dataset.usid;
            const v = Number(inp.value);
            uState.sliderVals[sid] = v;
            const sv = document.getElementById('rm-u-sv-' + sid);
            if (sv) sv.textContent = String(v);
            const now = Date.now();
            if (now - uState.lastSliderSent >= 80) {
              uState.lastSliderSent = now;
              sendAction({ type: 'slider', id: sid, value: v, values: Object.assign({}, uState.sliderVals) });
            }
          });
          inp.addEventListener('change', () => {
            const sid = inp.dataset.usid;
            const v = Number(inp.value);
            uState.sliderVals[sid] = v;
            sendAction({ type: 'slider', id: sid, value: v, values: Object.assign({}, uState.sliderVals) });
          });
        });
        bindUniversalActions(ctrlBody);
      } else {
        const pEl = document.getElementById('rm-u-prompt');
        if (pEl && promptText) pEl.textContent = promptText;
        const stEl = document.getElementById('rm-u-status');
        if (stEl && statusText) stEl.textContent = statusText;
      }
      return;
    }

    if (kind === 'grid-pad') {
      const rows = Number(ctrl.rows || st.rows || 0);
      const cols = Number(ctrl.cols || st.cols || 0);
      if (rows > 0 && cols > 0) {
        const cells = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const lbl = (Array.isArray(st.labels) && st.labels[r * cols + c] !== undefined) ? st.labels[r * cols + c] : (r * cols + c + 1);
            cells.push(`<button type="button" class="rm-u-gcell" data-ug="${r},${c}">${escapeHTML(lbl)}</button>`);
          }
        }
        ctrlBody.innerHTML =
          (promptText ? `<div class="rm-u-prompt">${escapeHTML(promptText)}</div>` : '') +
          `<div class="rm-u-grid" style="grid-template-columns:repeat(${cols},1fr);">${cells.join('')}</div>` +
          renderUniversalActions(st.actions || ctrl.actions) +
          (statusText ? `<div class="rm-status">${escapeHTML(statusText)}</div>` : '');
        ctrlBody.querySelectorAll('[data-ug]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const parts = btn.dataset.ug.split(',');
            sendAction({ type: 'grid', r: Number(parts[0]), c: Number(parts[1]), round });
          });
        });
        bindUniversalActions(ctrlBody);
      } else {
        ctrlBody.innerHTML =
          (promptText ? `<div class="rm-u-prompt">${escapeHTML(promptText)}</div>` : '') +
          '<div class="rm-u-dpad">' +
            '<span></span><button type="button" class="rm-u-dbtn" data-udir="up">▲</button><span></span>' +
            '<button type="button" class="rm-u-dbtn" data-udir="left">◀</button>' +
            '<button type="button" class="rm-u-dbtn" data-udir="ok">●</button>' +
            '<button type="button" class="rm-u-dbtn" data-udir="right">▶</button>' +
            '<span></span><button type="button" class="rm-u-dbtn" data-udir="down">▼</button><span></span>' +
          '</div>' +
          renderUniversalActions(st.actions || ctrl.actions) +
          (statusText ? `<div class="rm-status">${escapeHTML(statusText)}</div>` : '');
        ctrlBody.querySelectorAll('[data-udir]').forEach((btn) => {
          btn.addEventListener('click', () => sendAction({ type: 'dir', dir: btn.dataset.udir, round }));
        });
        bindUniversalActions(ctrlBody);
      }
      return;
    }

    // crowd-poll (학급 동시 번호 선택·수치 투표)
    const min = ctrl.min !== undefined ? Number(ctrl.min) : 1;
    const max = ctrl.max !== undefined ? Number(ctrl.max) : 6;
    const opts = Array.isArray(st.options) ? st.options : [];
    const pollItems = opts.length ? opts : Array.from({ length: Math.min(45, max - min + 1) }, (_, i) => String(min + i));
    ctrlBody.innerHTML =
      (promptText ? `<div class="rm-u-prompt">${escapeHTML(promptText)}</div>` : '') +
      '<div class="rm-u-poll-list">' +
      pollItems.map((it) => {
        const val = typeof it === 'object' ? (it.value !== undefined ? it.value : it.label) : it;
        const lbl = typeof it === 'object' ? (it.label || it.value) : it;
        const isSel = uState.picked !== null && String(uState.picked) === String(val);
        return `<button type="button" class="rm-u-cbtn${isSel ? ' selected' : ''}" style="padding:8px 12px;font-size:0.86rem;" data-upoll="${escapeHTML(val)}">${escapeHTML(lbl)}</button>`;
      }).join('') +
      '</div>' +
      renderUniversalActions(st.actions || ctrl.actions) +
      `<div class="rm-status">${escapeHTML(statusText || (uState.picked !== null ? '선택 완료: ' + uState.picked : '항목을 선택하세요'))}</div>` +
      topHTML;
    ctrlBody.querySelectorAll('[data-upoll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uState.picked = btn.dataset.upoll;
        sendAction({ type: 'poll', value: btn.dataset.upoll, round });
        renderUniversalUI(ctrl, st);
      });
    });
    bindUniversalActions(ctrlBody);
  }

  // Each device sees only its own lane. Other players' updates must not
  // replace the keypad while a student is entering a multi-digit answer.
  let raceView = '';
  function renderMultiplication(st) {
    const racer = st.racers && st.racers[playerId];
    const key = JSON.stringify([st.phase, racer && racer.number, racer && racer.turn,
      racer && racer.feedback, racer && racer.points, st.phase === 'done' && racer && racer.rank]);
    if (raceView === key && renderedAppId === 'multiplication-countdown') return;
    raceView = key;
    if (!racer || st.phase !== 'running') {
      renderedAppId = 'multiplication-countdown';
      const text = st.phase === 'solo' ? '전자칠판이 혼자 연습 중입니다.' :
        !racer ? '대기 중 · 다음 경기의 빈자리를 기다려 주세요.' :
        st.phase === 'done' ? racer.number+'번 · '+racer.rank+'위 · '+racer.points+'점' :
        racer.number+'번 준비 완료 · 선생님이 대결을 시작하면 키패드가 열려요.';
      ctrlBody.innerHTML = '<div class="rm-u-prompt">'+escapeHTML(text)+'</div>';
      return;
    }
    const label = racer.number+'번 · '+racer.problem+' = ?';
    const status = racer.points+'점 · '+racer.feedback;
    renderUniversalUI({type:'keypad',allowNeg:false,maxDigits:3}, {
      round:racer.turn,prompt:label,statusText:status
    });
    renderedAppId = 'multiplication-countdown';
  }

  let contestSnapshot='';
  function renderContest(appId, st) {
    const raw=st.seats?.[playerId];
    const signature=JSON.stringify([appId,st.phase,raw]);
    if (renderedAppId===appId && signature===contestSnapshot) return;
    renderedAppId=appId;
    contestSnapshot=signature;
    let seat;
    try { seat=raw && JSON.parse(raw); } catch { seat=null; }
    const box=document.createElement('div');
    box.className='contest phone '+contestKinds[appId];
    const note=document.createElement('div');
    note.className='phoneNote';
    const body=document.createElement('div');
    box.append(note,body);
    ctrlBody.replaceChildren(box);
    if (st.phase==='solo') note.textContent='전자칠판에서 QR 대결을 선택해 주세요.';
    else if (!seat) note.textContent='다음 경기의 빈자리를 기다려 주세요.';
    else {
      const who=seat.number+'번 · ';
      if (st.phase==='lobby') note.textContent=who+'준비 완료 · 대결 시작을 기다려 주세요.';
      else if (st.phase==='done') note.textContent=who+seat.rank+'위 · '+seat.points+'점'+(appId==='fake-coin-detective'?' · '+seat.note:'');
      else if (seat.done) note.textContent=who+seat.points+'점 · 제출 완료';
      else if (seat.view) {
        note.textContent=who+seat.points+'점 · '+seat.note;
        ContestView.render(body,seat.view);
        body.onclick=e=>{
          const button=e.target.closest('[data-key]');
          if (button && !button.disabled) sendAction({type:'answer',round:seat.turn,value:button.dataset.key});
        };
      }
    }
  }
  const contestKinds={
    'matrix-distortion':'atlas','limit-shooting':'atlas','sequence-pop':'atlas','complex-orienteering':'atlas',
    'symmetry-matching':'arena','angle-artillery':'arena','area-conquest':'arena','dice-rect-connect':'arena','ready-set-match':'arena',
    'triangulation-gps':'geo','triangle-centers':'geo','pythagoras-blocks':'geo','coordinate-treasure':'geo','circle-shooter':'geo',
    'implicit-laser':'laser','quadratic-fortress':'fort','exponential-zombies':'defense','fruit-drop-2048':'orchard',
    'absolute-value-runner':'distance','zero-trip':'escape','factor-breaker':'breaker',
    'make-10':'tens','eratosthenes-sieve':'sieve',
    'prime-factorization-hunter':'hunter', 'equation-seesaw':'seesaw',
    'fake-coin-detective':'detective', 'comparison-scale-battle':'compare',
    'change-tycoon':'change', 'fraction-pizza-tycoon':'pizza',
    'factor-multiple-chain':'chain', 'number-countdown':'count'
  };

  function renderCurrent() {
    const appId = (currentMeta && currentMeta.appId) || (currentState && currentState.appId) || '';
    appTitleEl.textContent = (currentMeta ? `${currentMeta.icon || '🎮'} ${currentMeta.title}` : '연결 대기 중');
    const st = currentState || {};
    if (Object.hasOwn(contestKinds,appId)) renderContest(appId,st);
    else if (appId === 'multiplication-countdown') renderMultiplication(st);
    else if (appId === 'sequence-racing') renderSeqUI(st);
    else if (appId === 'vector-racing') renderVectorUI(st);
    else if (appId === 'kkomantle') renderKkomantleUI(st);
    else if (appId === 'function-mbti') renderMbtiUI(st);
    else if (appId === 'yahtzee') renderYahtzeeUI(st);
    else if (appId === 'galton-board') renderGaltonUI(st);
    else if (appId === 'quadratic-cannon') renderCannonUI(st);
    else if (appId === 'abacus-master') renderAbacusUI(st);
    else {
      const ctrl = (st && st.controller) || (currentMeta && currentMeta.controller);
      if (ctrl && typeof ctrl === 'object') {
        renderUniversalUI(ctrl, st);
      } else {
        renderedAppId = appId;
        ctrlBody.innerHTML = '<div class="rm-status">전자칠판에서 QR 참여 지원 앱을 열면 리모컨이 자동 표시됩니다.</div>';
      }
    }
  }

  function connectRoom() {
    const _db = ensureDb();
    if (!_db) {
      showErr('Firebase 연결에 실패했습니다. 잠시 후 다시 시도하세요.');
      return;
    }
    const code = (roomInput.value || '').trim().toUpperCase();
    const nick = (nickInput.value || '').trim().slice(0, 12);
    if (!/^ML-\d{4}$/.test(code)) {
      showErr('방 코드 형식은 ML-1234 입니다.');
      return;
    }
    if (!nick) {
      showErr('별명을 1자 이상 입력해 주세요.');
      nickInput.focus();
      return;
    }
    showErr('');
    joinBtn.disabled = true;
    joinBtn.textContent = '연결 중...';

    _db.ref('rooms/' + code + '/meta').once('value').then((snap) => {
      const meta = snap.val();
      if (!meta) {
        joinBtn.disabled = false;
        joinBtn.textContent = '🚀 입장하기';
        showErr('해당 방을 찾을 수 없습니다. 전자칠판의 QR 코드를 다시 확인하세요.');
        return;
      }
      roomId = code;
      playerNick = nick;
      currentMeta = meta;
      localStorage.setItem('mathlab_last_nick', nick);

      const slot = effectiveSlot(meta);
      _db.ref('rooms/' + roomId + '/players/' + playerId).set({
        nick: playerNick,
        slot,
        joinedAt: Date.now()
      });
      try {
        _db.ref('rooms/' + roomId + '/players/' + playerId).onDisconnect().remove();
      } catch (e) {}

      roomPill.textContent = `${roomId} · ${playerNick}`;
      joinView.classList.add('hidden');
      ctrlView.classList.remove('hidden');

      _db.ref('rooms/' + roomId + '/meta').on('value', (ms) => {
        const mv = ms.val();
        if (!mv) {
          leaveRoom();
          showErr('전자칠판에서 방이 종료되었습니다.');
          return;
        }
        currentMeta = mv;
        renderCurrent();
      });
      _db.ref('rooms/' + roomId + '/state').on('value', (ss) => {
        currentState = ss.val() || {};
        renderCurrent();
      });
    }).catch(() => {
      joinBtn.disabled = false;
      joinBtn.textContent = '🚀 입장하기';
      showErr('네트워크 오류로 입장하지 못했습니다.');
    });
  }

  function leaveRoom() {
    const _db = ensureDb();
    if (_db && roomId) {
      try {
        _db.ref('rooms/' + roomId + '/players/' + playerId).remove();
        _db.ref('rooms/' + roomId + '/meta').off();
        _db.ref('rooms/' + roomId + '/state').off();
      } catch (e) {}
    }
    renderedAppId = null;
    currentState = null;
    raceView = '';
    resetMbtiProgress('high', null);
    joinBtn.disabled = false;
    joinBtn.textContent = '🚀 입장하기';
    roomPill.textContent = '연결 전';
    ctrlView.classList.add('hidden');
    joinView.classList.remove('hidden');
  }

  joinBtn.addEventListener('click', connectRoom);
  leaveBtn.addEventListener('click', leaveRoom);
})();
