/* =========================================================
   MathLab Mini QR Code Generator (ISO/IEC 18004, EC-L, Byte Mode)
   - 외부 CDN/API 없이 브라우저 내부에서 순수 Canvas QR 렌더링
   - 지원 버전: Version 1 ~ 6 (UTF-8 최대 134 bytes)
   ========================================================= */
(function () {
  'use strict';

  // 버전별 [총 데이터 코드워드, EC 코드워드 수, 정렬 패턴 중심 좌표 목록] (Level L, 단일 블록 V1~V5, 2블록 V6)
  const VERSIONS = {
    1: { dataBytes: 19, ecBytes: 7, blocks: 1, align: [], maxBytes: 17 },
    2: { dataBytes: 34, ecBytes: 10, blocks: 1, align: [6, 18], maxBytes: 32 },
    3: { dataBytes: 55, ecBytes: 15, blocks: 1, align: [6, 22], maxBytes: 53 },
    4: { dataBytes: 80, ecBytes: 20, blocks: 1, align: [6, 26], maxBytes: 78 },
    5: { dataBytes: 108, ecBytes: 26, blocks: 1, align: [6, 30], maxBytes: 106 },
    6: { dataBytes: 136, ecBytes: 18, blocks: 2, align: [6, 34], maxBytes: 134 }
  };

  // GF(256) 로그/지수 테이블 (원시 다항식 0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      for (let j = 0; j < ecLen - 1; j++) res[j] = res[j + 1];
      res[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return Array.from(res);
  }

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function encodeData(bytes, verInfo) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    // Byte mode (0100) + 8-bit length (V1~V9)
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const totalBits = verInfo.dataBytes * 8;
    const term = Math.min(4, totalBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }
    const pads = [0xec, 0x11];
    let pi = 0;
    while (data.length < verInfo.dataBytes) {
      data.push(pads[pi & 1]);
      pi++;
    }

    if (verInfo.blocks === 1) {
      return data.concat(rsEncode(data, verInfo.ecBytes));
    }
    // Version 6 EC-L: 2 균등 블록 (각 68 data + 18 ec)
    const blockSize = verInfo.dataBytes / verInfo.blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < verInfo.blocks; b++) {
      const slice = data.slice(b * blockSize, (b + 1) * blockSize);
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, verInfo.ecBytes));
    }
    const out = [];
    for (let i = 0; i < blockSize; i++) {
      for (let b = 0; b < verInfo.blocks; b++) out.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < verInfo.ecBytes; i++) {
      for (let b = 0; b < verInfo.blocks; b++) out.push(ecBlocks[b][i]);
    }
    return out;
  }

  // BCH(15, 5) 포맷 정보 계산 (EC-L = 01)
  function getFormatBits(mask) {
    const data = (0b01 << 3) | mask;
    let d = data << 10;
    const poly = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((d >> i) & 1) d ^= poly << (i - 10);
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function buildMatrix(version, bytes) {
    const verInfo = VERSIONS[version];
    const size = version * 4 + 17;
    const mat = Array.from({ length: size }, () => new Int8Array(size)); // 0=미배치, 1=검정, -1=흰색
    const reserved = Array.from({ length: size }, () => new Uint8Array(size));

    const setMod = (r, c, dark, isFunc) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mat[r][c] = dark ? 1 : -1;
      if (isFunc) reserved[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setMod(r, c, inBox && (onOuter || inCenter), true);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // 타이밍 패턴
    for (let i = 8; i < size - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // 정렬 패턴
    const al = verInfo.align;
    for (let i = 0; i < al.length; i++) {
      for (let j = 0; j < al.length; j++) {
        const cr = al[i], cc = al[j];
        if (reserved[cr][cc]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setMod(cr + dr, cc + dc, dark, true);
          }
        }
      }
    }

    // 고정 다크 모듈 & 포맷 영역 예약
    setMod(4 * version + 9, 8, true, true);
    for (let i = 0; i < 9; i++) {
      if (!reserved[8][i]) setMod(8, i, false, true);
      if (!reserved[i][8]) setMod(i, 8, false, true);
    }
    for (let i = 0; i < 8; i++) {
      setMod(8, size - 1 - i, false, true);
      if (i < 7) setMod(size - 1 - i, 8, false, true);
    }

    // 코드워드 배치
    const codewords = encodeData(bytes, verInfo);
    const dataBits = [];
    for (let i = 0; i < codewords.length; i++) {
      for (let b = 7; b >= 0; b--) dataBits.push((codewords[i] >> b) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const row = upward ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (reserved[row][c]) continue;
          const bit = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0;
          mat[row][c] = bit ? 1 : -1;
        }
      }
      upward = !upward;
    }

    // 최적 마스크 선택 (0~7 중 패널티 최소)
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    const writeFormat = (grid, mask) => {
      const fmt = getFormatBits(mask);
      for (let i = 0; i <= 5; i++) grid[8][i] = ((fmt >> i) & 1) ? 1 : -1;
      grid[8][7] = ((fmt >> 6) & 1) ? 1 : -1;
      grid[8][8] = ((fmt >> 7) & 1) ? 1 : -1;
      grid[7][8] = ((fmt >> 8) & 1) ? 1 : -1;
      for (let i = 9; i < 15; i++) grid[14 - i][8] = ((fmt >> i) & 1) ? 1 : -1;
      for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = ((fmt >> i) & 1) ? 1 : -1;
      for (let i = 8; i < 15; i++) grid[size - 15 + i][8] = ((fmt >> i) & 1) ? 1 : -1;
      grid[4 * version + 9][8] = 1;
    };

    const scorePenalty = (grid) => {
      let pen = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      let darks = 0;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) if (grid[r][c] === 1) darks++;
      }
      const pct = Math.abs((darks * 100) / (size * size) - 50);
      pen += Math.floor(pct / 5) * 10;
      return pen;
    };

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = mat.map((row) => new Int8Array(row));
      const fn = maskFn[m];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!reserved[r][c] && fn(r, c)) g[r][c] = -g[r][c];
        }
      }
      writeFormat(g, m);
      const sc = scorePenalty(g);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = g;
      }
    }
    return { size, version, modules: bestGrid };
  }

  function create(text) {
    const bytes = toUtf8Bytes(String(text || ''));
    let version = 0;
    for (let v = 1; v <= 6; v++) {
      if (bytes.length <= VERSIONS[v].maxBytes) {
        version = v;
        break;
      }
    }
    if (!version) throw new Error('QR 코드 최대 길이(134 bytes)를 초과했습니다.');
    return buildMatrix(version, bytes);
  }

  function drawToCanvas(canvas, text, pixelSize) {
    if (!canvas) return null;
    const qr = create(text);
    const size = pixelSize || 220;
    const quiet = 4;
    const total = qr.size + quiet * 2;
    const scale = Math.max(2, Math.floor(size / total));
    const canvasPx = total * scale;
    canvas.width = canvasPx;
    canvas.height = canvasPx;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasPx, canvasPx);
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c] === 1) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return qr;
  }

  window.MathLabQR = { create, drawToCanvas };
})();
