/* =========================================================
   MathLab Student QR Remote Controller (remote.js)
   - 지원 앱: sequence-racing, vector-racing, kkomantle, function-mbti, yahtzee, galton-board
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
    if (isCrowd || appId === 'kkomantle' || appId === 'function-mbti' || appId === 'galton-board') {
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
        '    <div id="rm-mb-res-emoji" style="font-size:3rem; line-height:1.1;"></div>',
        '    <div id="rm-mb-res-mbti" style="font-size:1.25rem; font-weight:900; color:#2563eb; letter-spacing:0.08em;"></div>',
        '    <div id="rm-mb-res-title" style="font-size:1.55rem; font-weight:900; color:#0f172a;"></div>',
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
      document.getElementById('rm-mb-res-desc').textContent = r.desc || '';
      document.getElementById('rm-mb-res-reason').textContent = r.reason || '';
      return;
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

  function renderCurrent() {
    const appId = (currentMeta && currentMeta.appId) || (currentState && currentState.appId) || '';
    appTitleEl.textContent = (currentMeta ? `${currentMeta.icon || '🎮'} ${currentMeta.title}` : '연결 대기 중');
    const st = currentState || {};
    if (appId === 'sequence-racing') renderSeqUI(st);
    else if (appId === 'vector-racing') renderVectorUI(st);
    else if (appId === 'kkomantle') renderKkomantleUI(st);
    else if (appId === 'function-mbti') renderMbtiUI(st);
    else if (appId === 'yahtzee') renderYahtzeeUI(st);
    else if (appId === 'galton-board') renderGaltonUI(st);
    else {
      renderedAppId = appId;
      ctrlBody.innerHTML = '<div class="rm-status">전자칠판에서 지원 앱(수열 규칙 레이싱 · 벡터 레이싱 · 꼬맨틀 · 나와 닮은 함수는 · 야추 다이스 · 갈톤 보드 구슬 드롭)이 열리면 자동으로 표시됩니다.</div>';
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
          alert('전자칠판에서 방이 종료되었습니다.');
          leaveRoom();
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
