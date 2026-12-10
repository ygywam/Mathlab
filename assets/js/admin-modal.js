/* =========================================================
   MathLab v3.0 Admin Category Editor
   - 평문 PIN 미포함 (솔트 기반 SHA-256 해시 검증)
   - 브라우저 즉시 반영(localStorage) + apps-manifest.json 내보내기
   ========================================================= */
(function () {
  const PIN_SALT = 'mlv3-pin-salt-2026:';
  const PIN_HASH_HEX = 'a0444ff870e9d3c5af7a84da95bc70871c946efbf5b878e48f463deea4a4d461';
  const OVERRIDES_KEY = 'mathlab_v3_admin_overrides';
  const SESSION_AUTH_KEY = 'mlv3_admin_authed';

  const BAND_META = {
    'elem-1-2': { label: '초등 1~2학년군', school: '초등학교', subjects: ['수와 연산', '변화와 관계', '도형과 측정', '자료와 가능성'] },
    'elem-3-4': { label: '초등 3~4학년군', school: '초등학교', subjects: ['수와 연산', '변화와 관계', '도형과 측정', '자료와 가능성'] },
    'elem-5-6': { label: '초등 5~6학년군', school: '초등학교', subjects: ['수와 연산', '변화와 관계', '도형과 측정', '자료와 가능성'] },
    'middle': { label: '중학교', school: '중학교', subjects: ['수학1', '수학2', '수학3'] },
    'high': {
      label: '고등학교',
      school: '고등학교',
      subjects: [
        '공통수학1', '공통수학2',
        '대수', '미적분1', '확률과 통계',
        '기하', '미적분2', '경제수학', '인공지능수학',
        '수학과 문화', '수학과제 탐구'
      ]
    },
    'all': { label: '전연령·창의', school: '전연령', subjects: ['창의수학', '논리퍼즐'] }
  };

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
  }

  async function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      const bytes = new TextEncoder().encode(text);
      const buf = await window.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    // WebCrypto 미지원 환경용 순수 JS SHA-256
    const utf8 = unescape(encodeURIComponent(text));
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const words = [];
    for (let i = 0; i < utf8.length; i++) words[i >> 2] |= utf8.charCodeAt(i) << (24 - (i % 4) * 8);
    const bitLen = utf8.length * 8;
    words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
    words[((bitLen + 64 >> 9) << 4) + 15] = bitLen;
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));
    for (let i = 0; i < words.length; i += 16) {
      const W = new Array(64);
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        if (t < 16) W[t] = words[i + t] | 0;
        else {
          const s0 = rotr(7, W[t-15]) ^ rotr(18, W[t-15]) ^ (W[t-15] >>> 3);
          const s1 = rotr(17, W[t-2]) ^ rotr(19, W[t-2]) ^ (W[t-2] >>> 10);
          W[t] = (W[t-16] + s0 + W[t-7] + s1) | 0;
        }
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H = [(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  function loadOverrides() {
    try {
      return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function saveOverrides(map) {
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map));
    if (window.MathLabHome && typeof window.MathLabHome.refreshOverrides === 'function') {
      window.MathLabHome.refreshOverrides();
    }
  }

  function openPinPrompt() {
    if (sessionStorage.getItem(SESSION_AUTH_KEY) === '1') {
      openEditorModal();
      return;
    }

    const prev = document.getElementById('ml-admin-pin-overlay');
    if (prev) prev.remove();

    const overlay = document.createElement('div');
    overlay.id = 'ml-admin-pin-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99996;background:rgba(15,23,42,0.45);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

    const box = document.createElement('div');
    box.style.cssText = 'width:min(380px,100%);background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;border-radius:20px;padding:22px;box-shadow:0 24px 50px rgba(15,23,42,0.2);';
    box.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">',
      '  <h3 style="margin:0;font-size:1.15rem;font-weight:900;">⚙️ 관리자 인증</h3>',
      '  <button type="button" id="ml-pin-close" style="border:1px solid #cbd5e1;background:#f8fafc;color:#334155;border-radius:8px;width:30px;height:30px;font-weight:900;cursor:pointer;">✕</button>',
      '</div>',
      '<p style="margin:0 0 12px;font-size:0.88rem;color:#475569;font-weight:600;">앱별 교육과정 카테고리를 편집하려면 관리자 PIN 번호를 입력하세요.</p>',
      '<div style="display:flex;gap:8px;">',
      '  <input type="password" id="ml-pin-input" inputmode="numeric" maxlength="12" placeholder="관리자 PIN 입력" style="flex:1;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#0f172a;font-weight:800;letter-spacing:3px;outline:none;">',
      '  <button type="button" id="ml-pin-submit" style="padding:10px 16px;border:none;border-radius:10px;background:#4f46e5;color:#ffffff;font-weight:800;cursor:pointer;">확인</button>',
      '</div>',
      '<p id="ml-pin-err" style="margin:8px 0 0;font-size:0.82rem;color:#dc2626;font-weight:800;min-height:18px;"></p>'
    ].join('');

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const input = box.querySelector('#ml-pin-input');
    const errEl = box.querySelector('#ml-pin-err');
    setTimeout(() => input.focus(), 50);

    async function verify() {
      const val = input.value.trim();
      if (!val) {
        errEl.textContent = 'PIN 번호를 입력해 주세요.';
        return;
      }
      const digest = await sha256Hex(PIN_SALT + val);
      if (digest === PIN_HASH_HEX) {
        sessionStorage.setItem(SESSION_AUTH_KEY, '1');
        overlay.remove();
        openEditorModal();
      } else {
        errEl.textContent = 'PIN 번호가 올바르지 않습니다.';
        input.value = '';
        input.focus();
      }
    }

    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    box.querySelector('#ml-pin-close').addEventListener('click', () => overlay.remove());
    box.querySelector('#ml-pin-submit').addEventListener('click', verify);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') verify(); });
  }

  function openEditorModal() {
    const prev = document.getElementById('ml-admin-editor-overlay');
    if (prev) prev.remove();

    const overlay = document.createElement('div');
    overlay.id = 'ml-admin-editor-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99996;background:rgba(15,23,42,0.5);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

    const modal = document.createElement('div');
    modal.style.cssText = 'width:min(1040px,100%);max-height:90vh;display:flex;flex-direction:column;background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;border-radius:22px;padding:20px;box-shadow:0 24px 60px rgba(15,23,42,0.25);';

    modal.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid #e2e8f0;">',
      '  <div>',
      '    <h3 style="margin:0;font-size:1.25rem;font-weight:900;">⚙️ 관리자 · 앱별 교육과정 카테고리 편집</h3>',
      '    <p style="margin:4px 0 0;font-size:0.82rem;color:#64748b;font-weight:600;">변경 즉시 화면에 반영됩니다. 영구 적용 시 JSON 내려받기 후 data/apps-manifest.json에 덮어쓰세요.</p>',
      '  </div>',
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;">',
      '    <button type="button" id="ml-adm-download" style="padding:8px 13px;border:none;border-radius:10px;background:#059669;color:#ffffff;font-weight:800;font-size:0.84rem;cursor:pointer;">📥 apps-manifest.json 다운로드</button>',
      '    <button type="button" id="ml-adm-reset" style="padding:8px 13px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#334155;font-weight:800;font-size:0.84rem;cursor:pointer;">↩️ 로컬 변경 초기화</button>',
      '    <button type="button" id="ml-adm-close" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;color:#0f172a;font-weight:900;cursor:pointer;">닫기 ✕</button>',
      '  </div>',
      '</div>',
      '<div style="padding:12px 0;">',
      '  <input type="text" id="ml-adm-search" placeholder="앱 이름 또는 ID로 필터링..." style="width:100%;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#0f172a;font-weight:700;outline:none;">',
      '</div>',
      '<div id="ml-adm-list" style="flex:1;overflow-y:auto;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc;padding:10px;display:flex;flex-direction:column;gap:8px;"></div>'
    ].join('');

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const listEl = modal.querySelector('#ml-adm-list');
    const searchEl = modal.querySelector('#ml-adm-search');

    function renderRows() {
      const q = searchEl.value.trim().toLowerCase();
      const apps = (window.MathLabHome ? window.MathLabHome.getApps() : []).filter(a => {
        if (!q) return true;
        return a.title.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || (a.curriculumSubject || '').toLowerCase().includes(q);
      });

      listEl.innerHTML = apps.map(app => {
        const bandOptions = Object.entries(BAND_META).map(([k, v]) =>
          `<option value="${k}" ${app.curriculumBand === k ? 'selected' : ''}>${v.label}</option>`
        ).join('');

        const subjects = (BAND_META[app.curriculumBand] || BAND_META.all).subjects;
        const subjOptions = subjects.map(s =>
          `<option value="${escapeHTML(s)}" ${app.curriculumSubject === s ? 'selected' : ''}>${escapeHTML(s)}</option>`
        ).join('');

        return `
          <div data-adm-id="${escapeHTML(app.id)}" style="display:grid;grid-template-columns:minmax(180px,1.4fr) repeat(3,minmax(130px,1fr));gap:8px;align-items:center;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;">
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:0.9rem;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(app.icon || '📐')} ${escapeHTML(app.title)}</div>
              <div style="font-size:0.74rem;color:#64748b;">${escapeHTML(app.id)}</div>
            </div>
            <select class="adm-band" style="padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:700;font-size:0.82rem;">${bandOptions}</select>
            <select class="adm-subject" style="padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:700;font-size:0.82rem;">${subjOptions}</select>
            <select class="adm-role" style="padding:7px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:700;font-size:0.82rem;">
              <option value="concept" ${app.appType === 'concept' ? 'selected' : ''}>📊 개념 탐구</option>
              <option value="application" ${app.appType === 'application' ? 'selected' : ''}>💰 실생활 응용</option>
              <option value="game" ${app.appType === 'game' ? 'selected' : ''}>🎮 수학 게임</option>
            </select>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('[data-adm-id]').forEach(row => {
        const id = row.getAttribute('data-adm-id');
        const bandSel = row.querySelector('.adm-band');
        const subjSel = row.querySelector('.adm-subject');
        const roleSel = row.querySelector('.adm-role');

        function persistRow() {
          const ov = loadOverrides();
          const b = bandSel.value;
          ov[id] = {
            curriculumBand: b,
            curriculumSchool: (BAND_META[b] || BAND_META.all).school,
            curriculumSubject: subjSel.value,
            appType: roleSel.value
          };
          saveOverrides(ov);
          if (window.showToast) window.showToast('카테고리가 반영되었습니다.', 'success');
        }

        bandSel.addEventListener('change', () => {
          const nextSubjects = (BAND_META[bandSel.value] || BAND_META.all).subjects;
          subjSel.innerHTML = nextSubjects.map(s => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`).join('');
          persistRow();
        });
        subjSel.addEventListener('change', persistRow);
        roleSel.addEventListener('change', persistRow);
      });
    }

    renderRows();
    searchEl.addEventListener('input', renderRows);

    modal.querySelector('#ml-adm-download').addEventListener('click', () => {
      if (!window.MathLabHome) return;
      const payload = window.MathLabHome.getRawManifestTemplate();
      const counts = { concept: 0, game: 0, application: 0 };
      payload.apps.forEach(a => { if (counts[a.appType] !== undefined) counts[a.appType]++; });
      payload.counts = counts;

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'apps-manifest.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      if (window.showToast) window.showToast('apps-manifest.json 파일을 다운로드했습니다.', 'success');
    });

    modal.querySelector('#ml-adm-reset').addEventListener('click', () => {
      localStorage.removeItem(OVERRIDES_KEY);
      if (window.MathLabHome) window.MathLabHome.refreshOverrides();
      renderRows();
      if (window.showToast) window.showToast('로컬 수정 내역을 초기화했습니다.', 'info');
    });

    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    modal.querySelector('#ml-adm-close').addEventListener('click', () => overlay.remove());
  }

  const adminBtn = document.getElementById('ml-admin-btn');
  if (adminBtn) {
    adminBtn.addEventListener('click', openPinPrompt);
  }
})();
