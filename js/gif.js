/* 의존성 없는 GIF89a 인코더 (픽셀아트용: 디더링 없음, 전역 팔레트) */
(function (global) {
  'use strict';

  function medianCut(colors, max) {
    let boxes = [colors];
    while (boxes.length < max) {
      let bi = -1, best = 0, ch = 0;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.length < 2) continue;
        for (let c = 0; c < 3; c++) {
          let mn = 255, mx = 0;
          for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; }
          if (mx - mn > best) { best = mx - mn; bi = i; ch = c; }
        }
      }
      if (bi < 0) break;
      const b = boxes[bi].slice().sort((a, z) => a[ch] - z[ch]);
      const total = b.reduce((s, p) => s + p[3], 0);
      let acc = 0, k = 0;
      for (; k < b.length - 2; k++) { acc += b[k][3]; if (acc >= total / 2) break; }
      boxes.splice(bi, 1, b.slice(0, k + 1), b.slice(k + 1));
    }
    return boxes.map(b => {
      let r = 0, g = 0, bb = 0, n = 0;
      for (const p of b) { r += p[0] * p[3]; g += p[1] * p[3]; bb += p[2] * p[3]; n += p[3]; }
      return [Math.round(r / n), Math.round(g / n), Math.round(bb / n)];
    });
  }

  function nearest(pal, r, g, b) {
    let bi = 0, bd = Infinity;
    for (let i = 0; i < pal.length; i++) {
      const p = pal[i];
      const d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2;
      if (d < bd) { bd = d; bi = i; }
    }
    return bi;
  }

  function lzw(indices, minCodeSize) {
    const clear = 1 << minCodeSize, eoi = clear + 1;
    let codeSize = minCodeSize + 1, next = eoi + 1;
    let dict = new Map();
    const out = [];
    let cur = 0, bits = 0;
    const emit = code => {
      cur |= code << bits; bits += codeSize;
      while (bits >= 8) { out.push(cur & 255); cur >>>= 8; bits -= 8; }
    };
    emit(clear);
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = (prefix << 8) | k;
      const hit = dict.get(key);
      if (hit !== undefined) { prefix = hit; continue; }
      emit(prefix);
      if (next < 4096) {
        dict.set(key, next++);
        if (next > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emit(clear);
        dict = new Map(); codeSize = minCodeSize + 1; next = eoi + 1;
      }
      prefix = k;
    }
    emit(prefix);
    emit(eoi);
    if (bits > 0) out.push(cur & 255);
    return out;
  }

  /**
   * opts: { width, height, frames: [Uint8ClampedArray RGBA], delay (1/100초), transparent, loop }
   * 반환: Uint8Array
   */
  function encode(opts) {
    const { width, height, frames } = opts;
    const transparent = !!opts.transparent;
    const delay = Math.max(2, Math.round(opts.delay || 10));
    const counts = new Map();
    for (const f of frames) {
      for (let i = 0; i < f.length; i += 4) {
        if (transparent && f[i + 3] < 128) continue;
        const k = (f[i] << 16) | (f[i + 1] << 8) | f[i + 2];
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
    const max = transparent ? 255 : 256;
    const off = transparent ? 1 : 0;
    const lookup = new Map();
    let pal;
    if (counts.size <= max) {
      pal = [...counts.keys()].map(k => [(k >> 16) & 255, (k >> 8) & 255, k & 255]);
      pal.forEach((p, i) => lookup.set((p[0] << 16) | (p[1] << 8) | p[2], i + off));
    } else {
      pal = medianCut([...counts].map(([k, c]) => [(k >> 16) & 255, (k >> 8) & 255, k & 255, c]), max);
    }
    if (!pal.length) pal = [[0, 0, 0]];

    const out = [];
    const w16 = v => out.push(v & 255, (v >> 8) & 255);
    const str = s => { for (const ch of s) out.push(ch.charCodeAt(0)); };
    str('GIF89a'); w16(width); w16(height);
    out.push(0xF7, 0, 0);
    const table = new Array(768).fill(0);
    pal.forEach((p, i) => { const j = (i + off) * 3; table[j] = p[0]; table[j + 1] = p[1]; table[j + 2] = p[2]; });
    for (const v of table) out.push(v);
    if (opts.loop !== false) { out.push(0x21, 0xFF, 0x0B); str('NETSCAPE2.0'); out.push(3, 1, 0, 0, 0); }

    const idx = new Uint8Array(width * height);
    for (const f of frames) {
      for (let p = 0, i = 0; p < idx.length; p++, i += 4) {
        if (transparent && f[i + 3] < 128) { idx[p] = 0; continue; }
        const k = (f[i] << 16) | (f[i + 1] << 8) | f[i + 2];
        let v = lookup.get(k);
        if (v === undefined) { v = nearest(pal, f[i], f[i + 1], f[i + 2]) + off; lookup.set(k, v); }
        idx[p] = v;
      }
      out.push(0x21, 0xF9, 4, transparent ? ((2 << 2) | 1) : (1 << 2), delay & 255, (delay >> 8) & 255, 0, 0);
      out.push(0x2C); w16(0); w16(0); w16(width); w16(height); out.push(0);
      out.push(8);
      const data = lzw(idx, 8);
      for (let i = 0; i < data.length; i += 255) {
        const n = Math.min(255, data.length - i);
        out.push(n);
        for (let j = 0; j < n; j++) out.push(data[i + j]);
      }
      out.push(0);
    }
    out.push(0x3B);
    return new Uint8Array(out);
  }

  global.GIFEncoder = { encode };
})(window);
