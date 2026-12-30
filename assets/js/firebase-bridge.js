/* =========================================================
   MathLab Firebase Bridge & Light Leaderboard Modal
   - 개인정보 0건 원칙: 익명 닉네임(15자 이내) + 점수만 기록
   - XSS 방어: escapeHTML & textContent 사용
   - 오프라인 폴백: localStorage 자동 보존
   ========================================================= */
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyAt1jZhv7DlxRsKiMPBX0YNAl2iN7P8qFY",
    authDomain: "recordtuner.firebaseapp.com",
    databaseURL: "https://recordtuner-default-rtdb.firebaseio.com",
    projectId: "recordtuner",
    storageBucket: "recordtuner.firebasestorage.app",
    messagingSenderId: "918774534064",
    appId: "1:918774534064:web:612f4b8d79be3762931075",
    measurementId: "G-8KMS0DXTWJ"
  };

  let db = null;

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, function (match) {
      const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return map[match];
    });
  }

  function init() {
    if (typeof firebase !== 'undefined' && !firebase.apps.length) {
      try {
        firebase.initializeApp(firebaseConfig);
        db = firebase.database();
        initVisitorCounter();
      } catch (e) {
        console.warn('[MathLabFirebase] 초기화 실패:', e);
      }
    } else if (typeof firebase !== 'undefined' && firebase.apps.length && !db) {
      try {
        db = firebase.database();
      } catch (e) {}
    }
  }

  function getDb() {
    if (!db && typeof firebase !== 'undefined' && firebase.apps.length) {
      db = firebase.database();
    }
    return db;
  }

  function initVisitorCounter() {
    const _db = getDb();
    if (!_db) return;

    const today = new Date().toISOString().slice(0, 10);
    const hasVisited = sessionStorage.getItem('ml_v3_visited');
    if (!hasVisited) {
      sessionStorage.setItem('ml_v3_visited', 'true');
      try {
        _db.ref('visitors/total').transaction(val => (val || 0) + 1);
        _db.ref('visitors/daily/' + today).transaction(val => (val || 0) + 1);
      } catch (e) {}
    }

    _db.ref('visitors/total').on('value', snap => {
      const val = snap.val() || 0;
      document.querySelectorAll('#visit-total-main, #visit-total-modal').forEach(el => {
        if (el) el.textContent = val.toLocaleString('ko-KR');
      });
    });

    _db.ref('visitors/daily/' + today).on('value', snap => {
      const val = snap.val() || 0;
      document.querySelectorAll('#visit-today-main, #visit-today-modal').forEach(el => {
        if (el) el.textContent = val.toLocaleString('ko-KR');
      });
    });
  }

  function normalizeAppId(appId) {
    return String(appId || 'general').replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
  }

  function getLocalList(cleanAppId) {
    try {
      const list = JSON.parse(localStorage.getItem('mathlab_lb_' + cleanAppId) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function isAscMode(options) {
    return !!(options && (options.sortOrder === 'asc' || options.mode === 'time'));
  }

  function formatScoreDisplay(score, options) {
    if (isAscMode(options)) {
      const s = Number(score) || 0;
      if (s <= 0) return '기록 없음';
      if (s < 60) return `${s.toFixed(1)}초`;
      const min = Math.floor(s / 60);
      const sec = (s - min * 60).toFixed(1).padStart(4, '0');
      return `${min}분 ${sec}초`;
    }
    return `${Number(score || 0).toLocaleString('ko-KR')}점`;
  }

  function submitScore(appId, nickname, score, options) {
    init();
    const _db = getDb();
    const isAsc = isAscMode(options);
    const safeNick = String(nickname || '익명탐험가').trim().slice(0, 15) || '익명탐험가';
    const numScore = Math.max(0, Math.min(1000000000, Number(score) || 0));
    if (isAsc && numScore <= 0) return;

    const cleanAppId = normalizeAppId(appId);
    const entry = {
      nickname: safeNick,
      score: numScore,
      date: new Date().toISOString()
    };

    try {
      let localList = getLocalList(cleanAppId);
      localList.push(entry);
      if (isAsc) {
        localList = localList.filter(item => Number(item.score || 0) > 0);
        localList.sort((a, b) => Number(a.score || 0) - Number(b.score || 0));
      } else {
        localList.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
      }
      localStorage.setItem('mathlab_lb_' + cleanAppId, JSON.stringify(localList.slice(0, 50)));
    } catch (e) {}

    if (_db) {
      try {
        _db.ref('leaderboards/' + cleanAppId).push(entry);
      } catch (e) {
        console.warn('[MathLabFirebase] 기록 저장 오류:', e);
      }
    }
  }

  function renderBoard(el, list, options) {
    if (!el) return;
    if (!list || list.length === 0) {
      el.innerHTML = '<p style="text-align:center; color:#64748b; padding:12px 0; font-size:0.9rem; margin:0;">아직 등록된 기록이 없습니다. 첫 번째 도전을 완료해 보세요!</p>';
      return;
    }
    el.innerHTML = list.slice(0, 5).map((item, idx) => `
      <div style="display:flex; justify-content:space-between; align-items:center; background:#ffffff; padding:10px 14px; border-radius:10px; border:1px solid #e2e8f0; margin-bottom:6px; box-shadow:0 2px 4px rgba(15,23,42,0.03);">
        <span style="font-weight:800; color:${idx === 0 ? '#d97706' : '#334155'};">${idx === 0 ? '👑 1위' : `${idx + 1}위`} · ${escapeHTML(item.nickname)}</span>
        <span style="color:#2563eb; font-weight:900;">${escapeHTML(formatScoreDisplay(item.score, options))}</span>
      </div>
    `).join('');
  }

  function loadLeaderboard(appId, containerOrEl, docRef, options) {
    init();
    const targetDoc = docRef || document;
    const el = typeof containerOrEl === 'string'
      ? targetDoc.getElementById(containerOrEl)
      : containerOrEl;
    if (!el) return;

    const cleanAppId = normalizeAppId(appId);
    const isAsc = isAscMode(options);
    const _db = getDb();

    const getFallbackList = () => {
      let local = getLocalList(cleanAppId);
      if (isAsc) {
        local = local.filter(item => Number(item.score || 0) > 0);
        local.sort((a, b) => Number(a.score || 0) - Number(b.score || 0));
      } else {
        local.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
      }
      return local.slice(0, 10);
    };

    const setCloudBadge = (state) => {
      const badgeEl = el.parentElement && el.parentElement.querySelector('#ml-rk-cloud-status');
      if (!badgeEl) return;
      if (state === 'cloud') {
        badgeEl.textContent = '🟢 클라우드 실시간 연동';
        badgeEl.style.background = '#dcfce7';
        badgeEl.style.color = '#15803d';
        badgeEl.style.borderColor = '#86efac';
        badgeEl.title = 'Firebase Realtime Database(leaderboards)와 실시간 연동 중입니다.';
      } else if (state === 'rules') {
        badgeEl.textContent = '🟡 로컬 저장 (DB 규칙 필요)';
        badgeEl.style.background = '#fef3c7';
        badgeEl.style.color = '#b45309';
        badgeEl.style.borderColor = '#fcd34d';
        badgeEl.title = 'Firebase 콘솔 Realtime Database 규칙에 leaderboards 읽기/쓰기 규칙을 추가·게시하면 클라우드 연동으로 자동 전환됩니다.';
      } else {
        badgeEl.textContent = '🟡 로컬 저장 모드';
        badgeEl.style.background = '#fef3c7';
        badgeEl.style.color = '#b45309';
        badgeEl.style.borderColor = '#fcd34d';
        badgeEl.title = '오프라인 또는 Firebase 연결 실패로 현재 브라우저에 임시 저장됩니다.';
      }
    };

    if (_db) {
      try {
        const ref = _db.ref('leaderboards/' + cleanAppId).orderByChild('score');
        const query = isAsc ? ref.startAt(0.1).limitToFirst(10) : ref.limitToLast(10);
        query.on('value', snap => {
          const data = snap.val();
          let list = [];
          if (data) {
            Object.values(data).forEach(item => list.push(item));
            if (isAsc) {
              list = list.filter(item => Number(item.score || 0) > 0);
              list.sort((a, b) => Number(a.score || 0) - Number(b.score || 0));
            } else {
              list.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
            }
          }
          renderBoard(el, list, options);
          setCloudBadge('cloud');
        }, () => {
          renderBoard(el, getFallbackList(), options);
          setCloudBadge('rules');
        });
      } catch (e) {
        renderBoard(el, getFallbackList(), options);
        setCloudBadge('offline');
      }
    } else {
      renderBoard(el, getFallbackList(), options);
      setCloudBadge('offline');
    }
  }

  function fetchTop3(appId, callback) {
    init();
    const cleanAppId = normalizeAppId(appId);
    const _db = getDb();
    if (_db) {
      try {
        _db.ref('leaderboards/' + cleanAppId).orderByChild('score').limitToLast(3).once('value')
          .then(snap => {
            const data = snap.val();
            const list = data ? Object.values(data) : [];
            list.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
            callback(list.slice(0, 3));
          })
          .catch(() => callback(getLocalList(cleanAppId).slice(0, 3)));
        return;
      } catch (e) {}
    }
    callback(getLocalList(cleanAppId).slice(0, 3));
  }

  function showToast(message, type) {
    let toast = document.getElementById('ml-global-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ml-global-toast';
      toast.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:28px', 'transform:translateX(-50%)',
        'z-index:99998', 'max-width:min(92vw, 460px)', 'padding:12px 20px',
        'border-radius:14px', 'background:#ffffff', 'color:#0f172a',
        'border:2px solid #4f46e5', 'font-weight:800', 'font-size:0.95rem',
        'box-shadow:0 12px 30px rgba(15,23,42,0.18)', 'text-align:center',
        'transition:opacity 0.25s ease'
      ].join(';');
      document.body.appendChild(toast);
    }
    toast.style.borderColor = type === 'error' ? '#ef4444' : (type === 'success' ? '#10b981' : '#4f46e5');
    toast.textContent = String(message || '');
    toast.style.opacity = '1';
    toast.style.display = 'block';
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => { toast.style.display = 'none'; }, 260);
    }, 3200);
  }

  function showRankingModal(appId, score, options) {
    init();
    if (score && typeof score === 'object') {
      options = score;
      score = score.score;
    }
    const cleanAppId = normalizeAppId(appId);
    const isAsc = isAscMode(options);
    const numScore = Math.max(0, Number(score) || 0);
    const titleText = (options && options.title) ? options.title : '🏆 명예의 전당';
    const recordLabel = isAsc ? '현재 완주 기록' : '현재 기록 점수';
    const rankHeading = isAsc ? '최단 완주 순위 TOP 5' : '실시간 순위 TOP 5';
    const formattedScore = formatScoreDisplay(numScore, options);

    const prev = document.getElementById('ml-ranking-modal-overlay');
    if (prev) prev.remove();

    const overlay = document.createElement('div');
    overlay.id = 'ml-ranking-modal-overlay';
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99995',
      'background:rgba(15,23,42,0.45)', 'backdrop-filter:blur(4px)',
      'display:flex', 'align-items:center', 'justify-content:center', 'padding:16px'
    ].join(';');

    const modal = document.createElement('div');
    modal.style.cssText = [
      'width:min(460px, 100%)', 'background:#ffffff', 'color:#0f172a',
      'border-radius:20px', 'border:1px solid #e2e8f0', 'padding:22px',
      'box-shadow:0 24px 50px rgba(15,23,42,0.2)'
    ].join(';');

    const savedNick = localStorage.getItem('mathlab_last_nick') || '';

    modal.innerHTML = [
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">',
      `  <h3 style="margin:0; font-size:1.2rem; font-weight:900;">${escapeHTML(titleText)}</h3>`,
      '  <button type="button" id="ml-rk-close" style="border:1px solid #cbd5e1; background:#f8fafc; color:#334155; border-radius:8px; width:32px; height:32px; font-weight:900; cursor:pointer;">✕</button>',
      '</div>',
      `<div style="background:#eef2ff; border:1px solid #c7d2fe; border-radius:12px; padding:12px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">`,
      `  <span style="font-weight:700; color:#4338ca;">${escapeHTML(recordLabel)}</span>`,
      `  <strong style="font-size:1.25rem; color:#4f46e5;">${escapeHTML(formattedScore)}</strong>`,
      '</div>',
      '<div style="display:flex; gap:8px; margin-bottom:14px;">',
      `  <input type="text" id="ml-rk-nick" maxlength="15" value="${escapeHTML(savedNick)}" placeholder="익명 닉네임 (예: 파이마스터)" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:10px; background:#f8fafc; color:#0f172a; font-weight:700; outline:none;">`,
      '  <button type="button" id="ml-rk-submit" style="padding:10px 16px; border:none; border-radius:10px; background:#4f46e5; color:#ffffff; font-weight:800; cursor:pointer; white-space:nowrap;">등록</button>',
      '</div>',
      '<p style="margin:0 0 10px; font-size:0.78rem; color:#64748b; word-break:keep-all;">* 실명·학번 대신 별명을 사용해 주세요. (비속어는 삭제될 수 있습니다)</p>',
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-bottom:8px; gap:6px 10px;">',
      `  <div style="font-weight:800; font-size:0.92rem; color:#334155; white-space:nowrap; flex-shrink:0;">${escapeHTML(rankHeading)}</div>`,
      '  <div id="ml-rk-cloud-status" style="display:inline-flex; align-items:center; padding:3px 9px; border-radius:999px; font-size:0.74rem; font-weight:800; white-space:nowrap; word-break:keep-all; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;">연결 확인 중...</div>',
      '</div>',
      '<div id="ml-rk-list" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:10px;"></div>'
    ].join('');

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const listEl = modal.querySelector('#ml-rk-list');
    loadLeaderboard(cleanAppId, listEl, document, options);

    function closeModal() {
      document.removeEventListener('keydown', onEscKey);
      overlay.remove();
    }
    function onEscKey(e) {
      if (e.key === 'Escape') closeModal();
    }
    document.addEventListener('keydown', onEscKey);

    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal();
    });
    modal.querySelector('#ml-rk-close').addEventListener('click', closeModal);
    const submitBtn = modal.querySelector('#ml-rk-submit');
    submitBtn.addEventListener('click', () => {
      if (isAsc && numScore <= 0) {
        showToast('퍼즐을 완주한 뒤 기록을 등록할 수 있습니다.', 'error');
        return;
      }
      const nickInput = modal.querySelector('#ml-rk-nick');
      const nick = nickInput.value.trim();
      if (!nick) {
        showToast('닉네임을 1자 이상 입력해 주세요.', 'error');
        nickInput.focus();
        return;
      }
      localStorage.setItem('mathlab_last_nick', nick.slice(0, 15));
      submitScore(cleanAppId, nick, numScore, options);
      submitBtn.disabled = true;
      submitBtn.textContent = '등록 완료';
      submitBtn.style.opacity = '0.6';
      submitBtn.style.cursor = 'not-allowed';
      showToast('명예의 전당에 기록이 등록되었습니다!', 'success');
      loadLeaderboard(cleanAppId, listEl, document, options);
      if (options && typeof options.onSaved === 'function') {
        options.onSaved();
      }
    });
  }

  window.MathLabFirebase = {
    init,
    getDb,
    submitScore,
    loadLeaderboard,
    fetchTop3,
    escapeHTML
  };
  window.saveGameScore = function (sheetId, gameName, nickname, score) {
    submitScore(gameName, nickname, score);
  };
  window.loadGameLeaderboard = function (gameName, isHigherBetter, containerId) {
    loadLeaderboard(gameName, containerId, document);
  };
  window.showRankingModal = showRankingModal;
  window.showToast = showToast;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
