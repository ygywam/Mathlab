/* =========================================================
   MathLab QR 리모컨 호스트 브릿지 (전자칠판 메인 화면용)
   - 기존 Firebase RTDB(rooms/ML-XXXX) 네임스페이스 사용 (타 앱 방과 분리)
   - sessionStorage에 활성 방 유지 → 앱 전환 시 학생 QR 재스캔 불필요
   - 액션 수신 즉시 중복 방지 후 삭제해 무료 한도/트래픽 최적화
   ========================================================= */
(function () {
  'use strict';

  const SESSION_KEY = 'ml_active_room_v3';
  const ROOM_PREFIX = 'ML-';

  let roomId = null;
  let adapter = null;
  let db = null;
  let playersRef = null;
  let actionsRef = null;
  let stateTimer = null;
  let pendingState = null;
  let playersCache = {};
  let seenActionIds = new Set();
  let statusListeners = new Set();

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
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

  function makeRoomId() {
    const n = Math.floor(1000 + Math.random() * 9000);
    return ROOM_PREFIX + n;
  }

  function getRemoteUrl(id) {
    const target = id || roomId;
    try {
      const url = new URL('../remote.html', window.location.href);
      if (target) url.searchParams.set('r', target);
      return url.toString();
    } catch (e) {
      return window.location.origin + '/remote.html?r=' + encodeURIComponent(target || '');
    }
  }

  function getPlayerCount() {
    return Object.keys(playersCache || {}).length;
  }

  function notifyStatus() {
    const count = getPlayerCount();
    const btn = document.getElementById('runner-qr-btn');
    if (btn) {
      if (adapter) {
        btn.classList.remove('hidden');
        btn.style.display = '';
      } else {
        btn.classList.add('hidden');
        btn.style.display = 'none';
      }
      if (roomId) {
        btn.classList.add('active');
        btn.textContent = count > 0 ? `📱 QR 연결됨 (${count}명)` : `📱 QR 방 ${roomId}`;
      } else {
        btn.classList.remove('active');
        btn.textContent = '📱 QR 리모컨';
      }
    }
    renderModalPlayers();
    statusListeners.forEach((cb) => {
      try { cb({ roomId, count, players: playersCache }); } catch (e) {}
    });
  }

  function detachListeners() {
    if (playersRef) {
      try { playersRef.off(); } catch (e) {}
      playersRef = null;
    }
    if (actionsRef) {
      try { actionsRef.off(); } catch (e) {}
      actionsRef = null;
    }
  }

  function attachListeners() {
    const _db = ensureDb();
    if (!_db || !roomId) return;
    detachListeners();
    seenActionIds = new Set();

    playersRef = _db.ref('rooms/' + roomId + '/players');
    playersRef.on('value', (snap) => {
      playersCache = snap.val() || {};
      notifyStatus();
      if (adapter && typeof adapter.onPlayers === 'function') {
        try { adapter.onPlayers(playersCache); } catch (e) {}
      }
    });

    actionsRef = _db.ref('rooms/' + roomId + '/actions');
    actionsRef.on('child_added', (snap) => {
      const key = snap.key;
      const val = snap.val();
      if (!key || seenActionIds.has(key)) return;
      seenActionIds.add(key);
      if (seenActionIds.size > 300) {
        const first = seenActionIds.values().next().value;
        seenActionIds.delete(first);
      }
      // 즉시 소비 후 삭제 (저장량·중복 실행 방지)
      try { _db.ref('rooms/' + roomId + '/actions/' + key).remove(); } catch (e) {}
      if (val && adapter && typeof adapter.onAction === 'function') {
        // 다른 앱에서 넘어온 오래된 액션 무시
        if (val.appId && adapter.appId && val.appId !== adapter.appId) return;
        try { adapter.onAction(val); } catch (e) {}
      }
    });
  }

  function syncMeta() {
    const _db = ensureDb();
    if (!_db || !roomId || !adapter) return;
    const meta = {
      appId: adapter.appId || '',
      title: adapter.title || '',
      icon: adapter.icon || '🎮',
      slots: Array.isArray(adapter.slots) ? adapter.slots : [],
      controller: adapter.controller || null,
      updatedAt: Date.now()
    };
    try {
      _db.ref('rooms/' + roomId + '/meta').set(meta);
    } catch (e) {}
  }

  function createOrResumeRoom() {
    const _db = ensureDb();
    if (!_db) {
      if (window.showToast) window.showToast('Firebase 연결을 확인할 수 없습니다.', 'error');
      return null;
    }
    if (!roomId) {
      let saved = null;
      try { saved = sessionStorage.getItem(SESSION_KEY); } catch (e) {}
      roomId = saved && /^ML-\d{4}$/.test(saved) ? saved : makeRoomId();
      try { sessionStorage.setItem(SESSION_KEY, roomId); } catch (e) {}
    }
    syncMeta();
    attachListeners();
    if (adapter && typeof adapter.getState === 'function') {
      try { pushState(adapter.getState(), true); } catch (e) {}
    }
    notifyStatus();
    return roomId;
  }

  function pushState(stateObj, immediate) {
    if (!roomId || !stateObj) return;
    pendingState = stateObj;
    const flush = () => {
      stateTimer = null;
      const _db = ensureDb();
      if (!_db || !roomId || !pendingState) return;
      const payload = Object.assign({
        appId: adapter ? adapter.appId : '',
        updatedAt: Date.now()
      }, pendingState);
      pendingState = null;
      try {
        _db.ref('rooms/' + roomId + '/state').set(payload);
      } catch (e) {}
    };
    if (immediate) {
      if (stateTimer) { clearTimeout(stateTimer); stateTimer = null; }
      flush();
    } else if (!stateTimer) {
      stateTimer = setTimeout(flush, 80);
    }
  }

  function closeRoom() {
    const _db = ensureDb();
    const closingId = roomId;
    if (stateTimer) { clearTimeout(stateTimer); stateTimer = null; }
    detachListeners();
    roomId = null;
    playersCache = {};
    if (adapter && (adapter.appId === 'multiplication-countdown' || adapter.controller?.type==='contest') && adapter.onPlayers) adapter.onPlayers(playersCache);
    pendingState = null;
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
    if (_db && closingId) {
      try { _db.ref('rooms/' + closingId).remove(); } catch (e) {}
    }
    const overlay = document.getElementById('ml-qr-modal-overlay');
    if (overlay) overlay.remove();
    notifyStatus();
    if (window.showToast) window.showToast('QR 참여 방을 종료했습니다.', 'info');
  }

  function registerAdapter(cfg) {
    adapter = cfg || null;
    // 이미 열린 방이 있으면 학생 재스캔 없이 자동 이어서 연결
    let saved = null;
    try { saved = sessionStorage.getItem(SESSION_KEY); } catch (e) {}
    if (adapter && saved && /^ML-\d{4}$/.test(saved)) {
      roomId = saved;
      syncMeta();
      attachListeners();
      if (typeof adapter.getState === 'function') {
        try { pushState(adapter.getState(), true); } catch (e) {}
      }
    }
    notifyStatus();
  }

  function renderModalPlayers() {
    const box = document.getElementById('ml-qr-player-list');
    if (!box) return;
    const entries = Object.values(playersCache || {});
    if (entries.length === 0) {
      box.innerHTML = '<div style="text-align:center; color:#64748b; font-size:0.86rem; padding:10px 0;">아직 접속한 학생이 없습니다. QR을 스캔해 입장해 보세요!</div>';
      return;
    }
    box.innerHTML = entries.map((p) => {
      const slotLabel = p.slot === 'p1' ? '🐢/🏎️ P1'
        : p.slot === 'p2' ? '🐇/🚙 P2'
        : '🧭 학급 참여';
      return [
        '<div style="display:flex; justify-content:space-between; align-items:center; background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:7px 11px; margin-bottom:5px;">',
        `  <span style="font-weight:800; color:#0f172a;">${escapeHTML(p.nick || '익명')}</span>`,
        `  <span style="font-size:0.78rem; font-weight:800; color:#2563eb; background:#eff6ff; padding:2px 8px; border-radius:999px;">${escapeHTML(slotLabel)}</span>`,
        '</div>'
      ].join('');
    }).join('');
  }

  function openQRModal() {
    if (!adapter) {
      if (window.showToast) window.showToast('이 앱은 QR 리모컨을 아직 지원하지 않습니다.', 'info');
      return;
    }
    const id = createOrResumeRoom();
    if (!id) return;
    const url = getRemoteUrl(id);

    const prev = document.getElementById('ml-qr-modal-overlay');
    if (prev) prev.remove();

    const overlay = document.createElement('div');
    overlay.id = 'ml-qr-modal-overlay';
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99994',
      'background:rgba(15,23,42,0.48)', 'backdrop-filter:blur(4px)',
      'display:flex', 'align-items:center', 'justify-content:center', 'padding:16px'
    ].join(';');

    const modal = document.createElement('div');
    modal.style.cssText = [
      'width:min(460px, 100%)', 'background:#ffffff', 'color:#0f172a',
      'border:1px solid #e2e8f0', 'border-radius:22px', 'padding:22px',
      'box-shadow:0 24px 50px rgba(15,23,42,0.22)', 'text-align:center'
    ].join(';');

    modal.innerHTML = [
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">',
      `  <h3 style="margin:0; font-size:1.15rem; font-weight:900;">📱 ${escapeHTML(adapter.title || 'QR 리모컨')} · 모바일 연결</h3>`,
      '  <button type="button" id="ml-qr-close" style="border:1px solid #cbd5e1; background:#f8fafc; color:#334155; border-radius:8px; width:32px; height:32px; font-weight:900; cursor:pointer;">✕</button>',
      '</div>',
      '<p style="margin:0 0 12px; font-size:0.85rem; color:#475569; line-height:1.45;">학생이 스마트폰으로 QR을 스캔하면 <strong>자기 자리에서 무선 조이스틱/입력기</strong>로 참여할 수 있습니다. (앱을 바꿔도 연결 유지)</p>',
      '<div style="display:inline-flex; padding:12px; background:#ffffff; border:2px solid #e2e8f0; border-radius:16px; box-shadow:0 6px 18px rgba(15,23,42,0.06); margin-bottom:10px;">',
      '  <canvas id="ml-qr-canvas" aria-label="QR 참여 코드"></canvas>',
      '</div>',
      `<div style="font-size:1.6rem; font-weight:900; letter-spacing:0.08em; color:#2563eb; margin-bottom:4px;" id="ml-qr-room-code">${escapeHTML(id)}</div>`,
      `<div style="font-size:0.74rem; color:#64748b; word-break:break-all; margin-bottom:10px;">${escapeHTML(url)}</div>`,
      '<div style="display:flex; gap:8px; justify-content:center; margin-bottom:12px;">',
      '  <button type="button" id="ml-qr-copy" style="padding:8px 14px; border:1px solid #c7d2fe; background:#eef2ff; color:#3730a3; border-radius:10px; font-weight:800; cursor:pointer; font-size:0.85rem;">🔗 참여 링크 복사</button>',
      '  <a href="' + escapeHTML(url) + '" target="_blank" rel="noopener" style="padding:8px 14px; border:1px solid #cbd5e1; background:#f8fafc; color:#334155; border-radius:10px; font-weight:800; text-decoration:none; font-size:0.85rem;">↗ 새 탭으로 미리보기</a>',
      '</div>',
      '<div style="text-align:left; font-size:0.82rem; font-weight:800; color:#334155; margin-bottom:5px;">실시간 접속자</div>',
      '<div id="ml-qr-player-list" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:8px; max-height:130px; overflow-y:auto; text-align:left; margin-bottom:14px;"></div>',
      '<div style="display:flex; gap:8px;">',
      '  <button type="button" id="ml-qr-keep" style="flex:1; padding:10px; border:0; border-radius:12px; background:#2563eb; color:#ffffff; font-weight:800; cursor:pointer;">닫기 (연결 유지)</button>',
      '  <button type="button" id="ml-qr-end" style="padding:10px 14px; border:1px solid #fca5a5; border-radius:12px; background:#fee2e2; color:#b91c1c; font-weight:800; cursor:pointer;">방 종료</button>',
      '</div>'
    ].join('');

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const qrCanvas = modal.querySelector('#ml-qr-canvas');
    if (window.MathLabQR && qrCanvas) {
      try {
        window.MathLabQR.drawToCanvas(qrCanvas, url, 200);
      } catch (e) {
        qrCanvas.parentElement.innerHTML = '<div style="padding:16px; color:#b91c1c; font-weight:800;">QR 생성 실패 (링크로 접속해 주세요)</div>';
      }
    }
    renderModalPlayers();

    const closeModalOnly = () => overlay.remove();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModalOnly(); });
    modal.querySelector('#ml-qr-close').addEventListener('click', closeModalOnly);
    modal.querySelector('#ml-qr-keep').addEventListener('click', closeModalOnly);
    modal.querySelector('#ml-qr-end').addEventListener('click', closeRoom);
    modal.querySelector('#ml-qr-copy').addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          if (window.showToast) window.showToast('QR 참여 링크를 복사했습니다!', 'success');
        }).catch(() => {});
      } else if (window.showToast) {
        window.showToast('주소를 직접 선택해 복사해 주세요: ' + url, 'info');
      }
    });
  }

  window.MathLabRoomHost = {
    registerAdapter,
    pushState,
    createOrResumeRoom,
    closeRoom,
    openQRModal,
    getRoomId: () => roomId,
    getPlayerCount,
    getRemoteUrl,
    onStatus(cb) { statusListeners.add(cb); return () => statusListeners.delete(cb); }
  };
})();
