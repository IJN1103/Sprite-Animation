/* Sprite Parts Studio — 메인 */
(function () {
  'use strict';

  // ── 상수 ────────────────────────────────────────────────
  const DIRS = ['down', 'up', 'left', 'right'];
  const DIR_LABEL = { down: '앞', up: '뒤', left: '왼쪽', right: '오른쪽' };
  const DIR_SUB = { down: '정면', up: '후면', left: '좌측', right: '우측' };
  const PRESETS = ['머리', '옆머리', '앞머리', '얼굴', '눈', '입', '옷', '하의', '신발', '소품'];
  const MOVE = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right'
  };
  const VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const RESERVED = new Set([...Object.keys(MOVE), 'ShiftLeft', 'ShiftRight', 'Tab', 'Escape',
    'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight']);

  const ICON = {
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 5v14L8 12z"/><rect x="5" y="5" width="2.5" height="14" rx="1"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5v14l10-7z"/><rect x="16.5" y="5" width="2.5" height="14" rx="1"/></svg>'
  };

  const $ = (s, el = document) => el.querySelector(s);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const keyLabel = code => !code ? '' : code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ')
    .replace('Space', 'Space').replace(/^Arrow/, '');

  // ── 프로젝트 ────────────────────────────────────────────
  function newProject() {
    return {
      version: 1, name: '새 캐릭터',
      canvas: { w: 32, h: 32, auto: true },
      states: [
        { id: 'idle', name: '아이들', fps: 4, loop: true, key: '', builtin: true },
        { id: 'walk', name: '걷기', fps: 8, loop: true, key: '', builtin: true }
      ],
      parts: [],
      images: {},
      settings: { zoom: 0, playZoom: 4, speed: 60, bg: 'checker', bgColor: '#2b3445', mirror: true, idleFallback: true, grid: false }
    };
  }
  let P = newProject();
  const ui = { partId: null, stateId: 'idle', playing: true, t: 0, frame: 0 };

  const getState = id => P.states.find(s => s.id === id) || P.states[0];
  const getPart = id => P.parts.find(p => p.id === id) || null;
  const selPart = () => getPart(ui.partId);
  const sector = (part, sid, dir) => {
    part.frames[sid] = part.frames[sid] || {};
    part.frames[sid][dir] = part.frames[sid][dir] || [];
    return part.frames[sid][dir];
  };

  // ── 이미지 캐시 ─────────────────────────────────────────
  const imgCache = new Map();
  function getImg(id) {
    let im = imgCache.get(id);
    if (!im) {
      const rec = P.images[id];
      if (!rec) return null;
      im = new Image();
      im.src = rec.data;
      imgCache.set(id, im);
    }
    return im.complete && im.naturalWidth ? im : null;
  }
  function waitImages() {
    const ids = new Set();
    for (const p of P.parts) for (const s in p.frames) for (const d in p.frames[s]) p.frames[s][d].forEach(i => ids.add(i));
    return Promise.all([...ids].map(id => {
      getImg(id);
      const im = imgCache.get(id);
      return im && !im.complete ? new Promise(r => { im.onload = im.onerror = r; }) : null;
    }));
  }

  // ── 프레임 해석 / 합성 ──────────────────────────────────
  function partFrames(part, sid, dir, depth = 0) {
    const f = part.frames[sid] || {};
    if (f[dir] && f[dir].length) return { ids: f[dir], flip: false, via: null };
    if (P.settings.mirror && (dir === 'left' || dir === 'right')) {
      const o = dir === 'left' ? 'right' : 'left';
      if (f[o] && f[o].length) return { ids: f[o], flip: true, via: 'mirror' };
    }
    if (depth === 0 && sid !== 'idle' && P.settings.idleFallback) {
      const r = partFrames(part, 'idle', dir, 1);
      if (r.ids.length) return { ...r, via: r.via ? 'idle+mirror' : 'idle' };
    }
    return { ids: [], flip: false, via: null };
  }
  function frameCount(sid, dir) {
    let n = 0;
    for (const p of P.parts) if (p.visible) n = Math.max(n, partFrames(p, sid, dir).ids.length);
    return n;
  }
  const comp = document.createElement('canvas');
  function compose(sid, dir, idx, target = comp) {
    const { w, h } = P.canvas;
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
    const c = target.getContext('2d');
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = false;
    for (let i = P.parts.length - 1; i >= 0; i--) {
      const p = P.parts[i];
      if (!p.visible) continue;
      const { ids, flip } = partFrames(p, sid, dir);
      if (!ids.length) continue;
      const im = getImg(ids[idx % ids.length]);
      if (!im) continue;
      if (flip) {
        c.save(); c.translate(w, 0); c.scale(-1, 1);
        c.drawImage(im, p.x, p.y);
        c.restore();
      } else c.drawImage(im, p.x, p.y);
    }
    return target;
  }

  // ── 배경 ────────────────────────────────────────────────
  const patCache = {};
  function bgFill(ctx, x, y, w, h, tile = 8) {
    const mode = P.settings.bg;
    if (mode === 'solid') { ctx.fillStyle = P.settings.bgColor; ctx.fillRect(x, y, w, h); return; }
    const key = mode + tile;
    if (!patCache[key]) {
      const [a, b] = mode === 'checkerDark' ? ['#2a3242', '#232a38'] : ['#f3f6fb', '#e3e9f3'];
      const t = document.createElement('canvas');
      t.width = t.height = tile * 2;
      const g = t.getContext('2d');
      g.fillStyle = a; g.fillRect(0, 0, tile * 2, tile * 2);
      g.fillStyle = b; g.fillRect(0, 0, tile, tile); g.fillRect(tile, tile, tile, tile);
      patCache[key] = ctx.createPattern(t, 'repeat');
    }
    ctx.fillStyle = patCache[key];
    ctx.fillRect(x, y, w, h);
  }
  const bgDark = () => P.settings.bg === 'checkerDark' ||
    (P.settings.bg === 'solid' && luminance(P.settings.bgColor) < .45);
  function luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
  }

  // ── 실행 취소 ───────────────────────────────────────────
  let undoStack = [], redoStack = [];
  const snapshot = () => JSON.stringify({ name: P.name, canvas: P.canvas, states: P.states, parts: P.parts, settings: P.settings });
  function restore(snap) {
    const d = JSON.parse(snap);
    Object.assign(P, d);
    if (!getPart(ui.partId)) ui.partId = P.parts[0] ? P.parts[0].id : null;
    if (!P.states.some(s => s.id === ui.stateId)) ui.stateId = 'idle';
  }
  function pushUndo(snap) {
    undoStack.push(snap || snapshot());
    if (undoStack.length > 150) undoStack.shift();
    redoStack = [];
  }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    restore(undoStack.pop());
    changed(true);
    toast('실행 취소');
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    restore(redoStack.pop());
    changed(true);
    toast('다시 실행');
  }
  /** 구조 변경: 되돌리기 기록 → 변경 → 다시 그리기/저장 */
  function mutate(fn, opts = {}) {
    pushUndo();
    fn();
    changed(opts.editor !== false);
  }
  function changed(renderEditorToo = true) {
    renderParts();
    renderStates();
    syncSettingsUI();
    if (renderEditorToo) renderEditor();
    updateUndoButtons();
    updateEmpty();
    scheduleSave();
  }

  // ── 자동 저장 ───────────────────────────────────────────
  let saveTimer = null;
  const saveState = $('#saveState');
  function scheduleSave() {
    saveState.textContent = '저장 중…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(doSave, 700);
  }
  function gcImages() {
    const used = new Set();
    for (const p of P.parts) for (const s in p.frames) for (const d in p.frames[s]) p.frames[s][d].forEach(i => used.add(i));
    // 되돌리기 기록에서 참조하는 이미지도 유지
    for (const snap of [...undoStack, ...redoStack]) {
      const m = snap.match(/"img_[a-z0-9]+"/g);
      if (m) m.forEach(s => used.add(s.slice(1, -1)));
    }
    for (const id of Object.keys(P.images)) if (!used.has(id)) { delete P.images[id]; imgCache.delete(id); }
  }
  async function doSave() {
    try {
      gcImages();
      await Store.set('autosave', serialize());
      saveState.textContent = '자동 저장됨';
    } catch (e) {
      saveState.textContent = '자동 저장 실패';
      console.warn(e);
    }
  }
  function serialize() {
    const used = new Set();
    for (const p of P.parts) for (const s in p.frames) for (const d in p.frames[s]) p.frames[s][d].forEach(i => used.add(i));
    const images = {};
    for (const id of used) if (P.images[id]) images[id] = P.images[id];
    return JSON.stringify({ app: 'sprite-parts-studio', version: 1, name: P.name, canvas: P.canvas, states: P.states,
      parts: P.parts, settings: P.settings, images });
  }
  function load(json) {
    const d = typeof json === 'string' ? JSON.parse(json) : json;
    if (!d || !Array.isArray(d.parts)) throw new Error('프로젝트 파일 형식이 아니에요.');
    const base = newProject();
    P = {
      ...base, ...d,
      canvas: { ...base.canvas, ...(d.canvas || {}) },
      settings: { ...base.settings, ...(d.settings || {}) },
      states: (d.states && d.states.length) ? d.states : base.states,
      images: d.images || {}
    };
    P.parts.forEach(p => { p.frames = p.frames || {}; p.x = p.x || 0; p.y = p.y || 0; if (p.visible === undefined) p.visible = true; });
    imgCache.clear();
    undoStack = []; redoStack = [];
    ui.partId = P.parts[0] ? P.parts[0].id : null;
    ui.stateId = 'idle';
    ui.t = 0;
    resetPlay();
  }

  // ── 파일 읽기 / 자동 분류 ───────────────────────────────
  const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  async function readImages(fileList) {
    const files = [...fileList].filter(f => /^image\//.test(f.type) || /\.(png|gif|webp|bmp|jpe?g)$/i.test(f.name));
    files.sort((a, b) => natural(a.name, b.name));
    const out = [];
    for (const f of files) {
      const data = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = () => rej(r.error);
        r.readAsDataURL(f);
      });
      const im = new Image();
      im.src = data;
      try { await im.decode(); } catch (e) { continue; }
      const id = 'img_' + uid();
      imgCache.set(id, im);
      out.push({ id, name: f.name, data, w: im.naturalWidth, h: im.naturalHeight });
    }
    return out;
  }
  function registerImages(recs) {
    for (const r of recs) P.images[r.id] = { name: r.name, data: r.data, w: r.w, h: r.h };
    if (P.canvas.auto && recs.length) {
      P.canvas.w = Math.max(...recs.map(r => r.w));
      P.canvas.h = Math.max(...recs.map(r => r.h));
      P.canvas.auto = false;
      toast(`캔버스 크기를 이미지에 맞춰 ${P.canvas.w}×${P.canvas.h}로 설정했어요`);
    }
  }

  const DIR_WORDS = {
    down: { long: ['front', 'down', 'south', 'forward'], ko: ['앞', '정면', '아래'], short: ['f', 'd', 's', 'fr', 'dn'] },
    up: { long: ['back', 'up', 'north', 'rear'], ko: ['뒤', '후면', '위', '뒷'], short: ['b', 'u', 'n', 'bk'] },
    left: { long: ['left', 'west'], ko: ['왼', '좌'], short: ['l', 'w', 'lt'] },
    right: { long: ['right', 'east'], ko: ['오른', '우측', '오'], short: ['r', 'e', 'rt'] }
  };
  const PART_WORDS = ['앞머리', '뒷머리', '옆머리', '앞치마', '오른손', '왼손'];
  function classify(name) {
    let base = name.replace(/\.[^.]+$/, '').toLowerCase();
    // '앞머리'처럼 방향 글자가 들어간 파츠 이름은 방향 판정에서 제외
    const names = [...PART_WORDS, ...PRESETS, ...P.parts.map(p => p.name.toLowerCase())].sort((a, b) => b.length - a.length);
    for (const n of names) if (n.length >= 2) base = base.split(n).join(' ');
    const tokens = base.split(/[^a-z0-9가-힣]+/).filter(Boolean);
    const subtokens = base.split(/[^a-z가-힣]+|(?<=[a-z])(?=[가-힣])|(?<=[가-힣])(?=[a-z])/).filter(Boolean);
    let dir = null;
    for (const d of DIRS) {
      const w = DIR_WORDS[d];
      if (w.long.some(x => subtokens.includes(x) || (x.length >= 4 && base.includes(x)))) { dir = d; break; }
    }
    if (!dir) for (const d of DIRS) { if (DIR_WORDS[d].ko.some(x => base.includes(x))) { dir = d; break; } }
    if (!dir) for (const d of DIRS) { if (DIR_WORDS[d].short.some(x => subtokens.includes(x))) { dir = d; break; } }
    let sid = null;
    for (const s of P.states) {
      if (s.builtin) continue;
      if (base.includes(s.name.toLowerCase())) { sid = s.id; break; }
    }
    if (!sid) {
      if (/walk|run|move|걷|이동/.test(base)) sid = 'walk';
      else if (/idle|stand|wait|대기|아이들|기본/.test(base)) sid = 'idle';
    }
    void tokens;
    return { dir, sid };
  }

  async function addToSector(partId, sid, dir, files, at) {
    const recs = await readImages(files);
    if (!recs.length) { toast('이미지 파일이 없어요'); return; }
    mutate(() => {
      registerImages(recs);
      const part = getPart(partId);
      const arr = sector(part, sid, dir);
      arr.splice(at == null ? arr.length : at, 0, ...recs.map(r => r.id));
    });
    toast(`${getPart(partId).name} · ${DIR_LABEL[dir]}에 ${recs.length}장 추가`);
  }

  async function bulkAdd(files) {
    const recs = await readImages(files);
    if (!recs.length) { toast('이미지 파일이 없어요'); return; }
    let part = selPart();
    const skipped = [];
    let added = 0;
    mutate(() => {
      if (!part) { part = createPart('파츠 ' + (P.parts.length + 1)); ui.partId = part.id; }
      registerImages(recs);
      for (const r of recs) {
        const c = classify(r.name);
        const dir = c.dir;
        if (!dir) { skipped.push(r.name); continue; }
        sector(part, c.sid || ui.stateId, dir).push(r.id);
        added++;
      }
      // 방향 단어가 하나도 없으면: 현재 상태의 '앞' 칸에 순서대로
      if (!added && skipped.length) {
        const arr = sector(part, ui.stateId, 'down');
        recs.forEach(r => arr.push(r.id));
        added = recs.length;
        skipped.length = 0;
        toast(`파일 이름에 방향이 없어 '${part.name} · 앞' 칸에 ${added}장을 넣었어요`);
      }
    });
    if (skipped.length) toast(`${added}장 자동 분류 완료 · 방향을 알 수 없는 ${skipped.length}장은 제외했어요 (${skipped.slice(0, 3).join(', ')}${skipped.length > 3 ? '…' : ''})`, 5000);
    else if (added && !toastEl.classList.contains('show')) toast(`${added}장을 '${part.name}'에 자동 분류해서 넣었어요`);
  }

  // ── 파츠 조작 ───────────────────────────────────────────
  function createPart(name) {
    const p = { id: 'p_' + uid(), name, visible: true, x: 0, y: 0, frames: {} };
    P.parts.unshift(p);
    return p;
  }
  function addPart(name) {
    mutate(() => {
      const p = createPart(name || '파츠 ' + (P.parts.length + 1));
      ui.partId = p.id;
    });
    const inp = $('#edName');
    if (inp && !name) { inp.focus(); inp.select(); }
  }

  // ── 토스트 ──────────────────────────────────────────────
  const toastEl = $('#toast');
  let toastTimer = null;
  function toast(msg, ms = 2600) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  // ── 렌더: 파츠 목록 ─────────────────────────────────────
  const partList = $('#partList');
  function firstImageOf(p) {
    const order = [['idle', 'down'], ...P.states.flatMap(s => DIRS.map(d => [s.id, d]))];
    for (const [s, d] of order) { const a = p.frames[s] && p.frames[s][d]; if (a && a.length && P.images[a[0]]) return P.images[a[0]].data; }
    return '';
  }
  function totalFrames(p) {
    let n = 0;
    for (const s in p.frames) for (const d in p.frames[s]) n += p.frames[s][d].length;
    return n;
  }
  function renderParts() {
    if (!P.parts.length) {
      partList.innerHTML = '<li class="part-empty">아직 파츠가 없어요.<br>위의 버튼이나 이름 칩으로 추가하세요.</li>';
      return;
    }
    partList.innerHTML = P.parts.map((p, i) => {
      const src = firstImageOf(p);
      return `<li class="part-item${p.id === ui.partId ? ' selected' : ''}${p.visible ? '' : ' hidden-part'}" draggable="true" data-id="${p.id}" tabindex="0" aria-selected="${p.id === ui.partId}">
        <span class="drag-handle" aria-hidden="true">⋮⋮</span>
        ${src ? `<img class="part-thumb" src="${src}" alt="">` : '<span class="part-thumb"></span>'}
        <span class="part-name">${esc(p.name)}</span>
        <span class="part-count" title="전체 이미지 수">${totalFrames(p)}</span>
        <button data-act="vis" title="${p.visible ? '숨기기' : '보이기'}" aria-label="${p.visible ? '숨기기' : '보이기'}">${p.visible ? ICON.eye : ICON.eyeOff}</button>
        <button data-act="up" title="앞으로" aria-label="앞으로" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button>
        <button data-act="down" title="뒤로" aria-label="뒤로" ${i === P.parts.length - 1 ? 'disabled' : ''}>${ICON.down}</button>
      </li>`;
    }).join('');
  }
  partList.addEventListener('click', e => {
    const li = e.target.closest('.part-item');
    if (!li) return;
    const id = li.dataset.id;
    const btn = e.target.closest('button');
    const idx = P.parts.findIndex(p => p.id === id);
    if (btn) {
      const act = btn.dataset.act;
      if (act === 'vis') mutate(() => { P.parts[idx].visible = !P.parts[idx].visible; }, { editor: id === ui.partId });
      if (act === 'up' && idx > 0) mutate(() => { P.parts.splice(idx - 1, 0, P.parts.splice(idx, 1)[0]); }, { editor: false });
      if (act === 'down' && idx < P.parts.length - 1) mutate(() => { P.parts.splice(idx + 1, 0, P.parts.splice(idx, 1)[0]); }, { editor: false });
      return;
    }
    if (ui.partId !== id) { ui.partId = id; renderParts(); renderEditor(); }
  });
  partList.addEventListener('keydown', e => {
    const li = e.target.closest('.part-item');
    if (!li || e.target !== li) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
  });

  // 파츠 드래그 정렬
  let dragPartId = null;
  partList.addEventListener('dragstart', e => {
    const li = e.target.closest('.part-item');
    if (!li) return;
    dragPartId = li.dataset.id;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/x-part', dragPartId);
    li.classList.add('dragging');
  });
  partList.addEventListener('dragend', () => { dragPartId = null; clearPartMarks(); renderParts(); });
  const clearPartMarks = () => partList.querySelectorAll('.drop-before,.drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
  partList.addEventListener('dragover', e => {
    if (!dragPartId) return;
    const li = e.target.closest('.part-item');
    e.preventDefault();
    clearPartMarks();
    if (li && li.dataset.id !== dragPartId) {
      const r = li.getBoundingClientRect();
      li.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
    }
  });
  partList.addEventListener('drop', e => {
    if (!dragPartId) return;
    e.preventDefault();
    e.stopPropagation();
    const li = e.target.closest('.part-item');
    if (!li || li.dataset.id === dragPartId) return;
    const before = li.classList.contains('drop-before');
    const from = P.parts.findIndex(p => p.id === dragPartId);
    mutate(() => {
      const [item] = P.parts.splice(from, 1);
      let to = P.parts.findIndex(p => p.id === li.dataset.id);
      if (!before) to++;
      P.parts.splice(to, 0, item);
    }, { editor: false });
  });

  // 파츠 프리셋 칩
  $('#partPresets').innerHTML = PRESETS.map(n => `<button data-name="${n}" title="'${n}' 파츠 추가">+ ${n}</button>`).join('');
  $('#partPresets').addEventListener('click', e => { const b = e.target.closest('button'); if (b) addPart(b.dataset.name); });
  $('#btnAddPart').addEventListener('click', () => addPart());

  // ── 렌더: 상태 탭 ───────────────────────────────────────
  const stateTabs = $('#stateTabs');
  const stateSettings = $('#stateSettings');
  function renderStates() {
    stateTabs.innerHTML = P.states.map(s => `<button role="tab" data-id="${s.id}" aria-selected="${s.id === ui.stateId}">${esc(s.name)}${s.key ? `<span class="key">${esc(keyLabel(s.key))}</span>` : ''}</button>`).join('') +
      '<button class="add-tab" data-act="add" title="공격·점프 등 상태 추가" aria-label="상태 추가">+ 상태</button>';
    const st = getState(ui.stateId);
    $('#stateFps').value = st.fps;
    if (st.builtin) {
      stateSettings.innerHTML = '';
    } else {
      stateSettings.innerHTML = `
        <label>이름 <input type="text" id="stName" value="${esc(st.name)}" maxlength="20"></label>
        <label>단축키 <button id="stKey" class="keycap" title="클릭 후 키를 누르세요">${st.key ? esc(keyLabel(st.key)) : '지정 안 됨'}</button></label>
        <label class="check"><input type="checkbox" id="stLoop" ${st.loop ? 'checked' : ''}> 키를 누르는 동안 반복</label>
        <button id="stDel" class="sm danger">상태 삭제</button>`;
    }
  }
  stateTabs.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'add') {
      const n = P.states.filter(s => !s.builtin).length + 1;
      mutate(() => {
        const s = { id: 's_' + uid(), name: '액션 ' + n, fps: 10, loop: false, key: '', builtin: false };
        P.states.push(s);
        ui.stateId = s.id;
      });
      const inp = $('#stName');
      if (inp) { inp.focus(); inp.select(); }
      return;
    }
    ui.stateId = b.dataset.id;
    ui.t = 0; ui.frame = 0;
    renderStates();
    renderEditor();
  });
  stateSettings.addEventListener('focusin', e => { if (e.target.id === 'stName') pendingSnap = snapshot(); });
  stateSettings.addEventListener('input', e => {
    if (e.target.id === 'stName') {
      getState(ui.stateId).name = e.target.value || '액션';
      const tab = stateTabs.querySelector(`[data-id="${ui.stateId}"]`);
      if (tab) tab.firstChild.textContent = getState(ui.stateId).name;
    }
  });
  stateSettings.addEventListener('change', e => {
    if (e.target.id === 'stName') { if (pendingSnap) pushUndo(pendingSnap); pendingSnap = null; changed(true); }
    if (e.target.id === 'stLoop') mutate(() => { getState(ui.stateId).loop = e.target.checked; });
  });
  let capturing = false;
  stateSettings.addEventListener('click', e => {
    if (e.target.id === 'stDel') {
      const st = getState(ui.stateId);
      if (!confirm(`'${st.name}' 상태와 그 안의 이미지 배치를 삭제할까요?`)) return;
      mutate(() => {
        P.states = P.states.filter(s => s.id !== st.id);
        P.parts.forEach(p => delete p.frames[st.id]);
        ui.stateId = 'idle';
      });
    }
    if (e.target.id === 'stKey') {
      capturing = true;
      e.target.classList.add('capturing');
      e.target.textContent = '키를 누르세요…';
      e.target.focus();
    }
  });
  stateSettings.addEventListener('keydown', e => {
    if (!capturing || e.target.id !== 'stKey') return;
    e.preventDefault();
    e.stopPropagation();
    if (/^(Shift|Control|Alt|Meta)/.test(e.code)) return;
    if (e.code === 'Escape') { capturing = false; renderStates(); return; }
    if (e.code === 'Backspace' || e.code === 'Delete') {
      capturing = false;
      mutate(() => { getState(ui.stateId).key = ''; });
      return;
    }
    if (RESERVED.has(e.code)) { e.target.textContent = 'WASD·방향키·Shift 제외'; return; }
    capturing = false;
    const code = e.code;
    mutate(() => {
      P.states.forEach(s => { if (s.key === code) s.key = ''; });
      getState(ui.stateId).key = code;
    });
    toast(`'${getState(ui.stateId).name}' 단축키: ${keyLabel(code)}`);
  }, true);
  stateSettings.addEventListener('focusout', e => { if (e.target.id === 'stKey' && capturing) { capturing = false; renderStates(); } });

  $('#stateFps').addEventListener('change', e => {
    const v = clamp(parseFloat(e.target.value) || 1, 0.5, 60);
    mutate(() => { getState(ui.stateId).fps = v; }, { editor: false });
  });

  // ── 렌더: 파츠 편집 ─────────────────────────────────────
  const editor = $('#editor');
  let pendingSnap = null;
  function renderEditor() {
    const p = selPart();
    if (!p) {
      editor.innerHTML = `<div class="card-head"><h2>파츠 편집</h2></div>
        <div class="empty">왼쪽에서 파츠를 추가하거나 선택하세요.<br><br>
        <button class="primary" id="edAddFirst">+ 첫 파츠 만들기</button></div>`;
      $('#edAddFirst').onclick = () => addPart('머리');
      return;
    }
    const st = getState(ui.stateId);
    editor.innerHTML = `
      <div class="card-head"><h2>파츠 편집</h2>
        <div class="btn-group">
          <button id="edDup" class="sm" title="파츠 복제">${ICON.copy.replace('<svg', '<svg width="13" height="13"')} 복제</button>
          <button id="edDel" class="sm danger" title="파츠 삭제">${ICON.trash.replace('<svg', '<svg width="13" height="13"')} 삭제</button>
        </div></div>
      <div class="ed-top">
        <label class="sr-only" for="edName">파츠 이름</label>
        <input type="text" id="edName" value="${esc(p.name)}" maxlength="30" spellcheck="false">
        <label class="check"><input type="checkbox" id="edVis" ${p.visible ? 'checked' : ''}> 보이기</label>
      </div>
      <div class="ed-meta">
        <label title="파츠 이미지를 그릴 위치 (캔버스 왼쪽 위 기준)">위치 X <input type="number" id="edX" value="${p.x}" step="1"></label>
        <label>Y <input type="number" id="edY" value="${p.y}" step="1"></label>
      </div>
      <div class="state-pill">편집 중인 상태:
        <div class="tabs" id="edStates">${P.states.map(s => `<button data-id="${s.id}" aria-selected="${s.id === st.id}">${esc(s.name)}</button>`).join('')}</div>
      </div>
      <div class="bulk-drop" id="bulkDrop" tabindex="0" role="button">
        <b>여러 장 한꺼번에 넣기</b> — 여기에 놓거나 클릭<br>
        파일 이름의 front/back/left/right · 앞/뒤/왼/오 · idle/walk로 칸을 자동 분류해요
      </div>
      ${DIRS.map(d => renderSector(p, st, d)).join('')}`;
  }
  function renderSector(p, st, d) {
    const arr = (p.frames[st.id] && p.frames[st.id][d]) || [];
    let fb = '';
    if (!arr.length) {
      const r = partFrames(p, st.id, d);
      if (r.ids.length) fb = r.via === 'mirror' ? '↔ 반대쪽 반전 사용 중' : r.via === 'idle' ? '아이들 이미지 사용 중' : '아이들(반전) 사용 중';
    }
    return `<div class="sector" data-dir="${d}">
      <div class="sector-head"><b>${DIR_LABEL[d]}</b><span class="cnt">${DIR_SUB[d]} · ${arr.length}프레임</span>
        ${fb ? `<span class="fallback">${fb}</span>` : ''}
        <button class="sm" data-act="add">+ 이미지</button>
        <button class="sm danger" data-act="clear" ${arr.length ? '' : 'disabled'}>비우기</button>
      </div>
      <div class="frames" data-dir="${d}">
        ${arr.map((id, i) => `<div class="thumb" draggable="true" data-i="${i}" title="${esc((P.images[id] || {}).name || '')}">
            <img src="${P.images[id] ? P.images[id].data : ''}" alt="${i + 1}번 프레임"><span class="no">${i + 1}</span>
            <button class="del" data-act="del" aria-label="${i + 1}번 프레임 삭제">${ICON.x}</button></div>`).join('')}
        <button class="add-tile" data-act="add" aria-label="${DIR_LABEL[d]} 칸에 이미지 추가">${arr.length ? '+<br>추가' : '+<br>이미지<br>놓기'}</button>
      </div></div>`;
  }

  // 편집기 이벤트 (위임)
  let fileTarget = null; // {dir} 또는 'bulk'
  const fileImages = $('#fileImages');
  editor.addEventListener('click', e => {
    const p = selPart();
    if (!p) return;
    const t = e.target;
    if (t.closest('#edDup')) {
      mutate(() => {
        const c = JSON.parse(JSON.stringify(p));
        c.id = 'p_' + uid(); c.name = p.name + ' 복사';
        P.parts.splice(P.parts.indexOf(p), 0, c);
        ui.partId = c.id;
      });
      return;
    }
    if (t.closest('#edDel')) {
      if (totalFrames(p) && !confirm(`'${p.name}' 파츠를 삭제할까요?`)) return;
      mutate(() => {
        const i = P.parts.indexOf(p);
        P.parts.splice(i, 1);
        ui.partId = P.parts[Math.min(i, P.parts.length - 1)] ? P.parts[Math.min(i, P.parts.length - 1)].id : null;
      });
      toast('파츠를 삭제했어요 (Ctrl+Z로 되돌리기)');
      return;
    }
    const tab = t.closest('#edStates button');
    if (tab) { ui.stateId = tab.dataset.id; ui.t = 0; renderStates(); renderEditor(); return; }
    if (t.closest('#bulkDrop')) { fileTarget = 'bulk'; fileImages.click(); return; }
    const sec = t.closest('.sector');
    const btn = t.closest('button');
    if (!sec || !btn) return;
    const dir = sec.dataset.dir;
    const act = btn.dataset.act;
    if (act === 'add') { fileTarget = { dir }; fileImages.click(); }
    if (act === 'clear') mutate(() => { sector(p, ui.stateId, dir).length = 0; });
    if (act === 'del') {
      const i = +btn.closest('.thumb').dataset.i;
      mutate(() => { sector(p, ui.stateId, dir).splice(i, 1); });
    }
  });
  editor.addEventListener('keydown', e => {
    if (e.target.id === 'bulkDrop' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); }
  });
  fileImages.addEventListener('change', () => {
    const files = [...fileImages.files];
    fileImages.value = '';
    if (!files.length) return;
    if (fileTarget === 'bulk') bulkAdd(files);
    else if (fileTarget && selPart()) addToSector(ui.partId, ui.stateId, fileTarget.dir, files);
  });
  editor.addEventListener('focusin', e => { if (['edName', 'edX', 'edY'].includes(e.target.id)) pendingSnap = snapshot(); });
  editor.addEventListener('input', e => {
    const p = selPart();
    if (!p) return;
    if (e.target.id === 'edName') { p.name = e.target.value || '파츠'; renderParts(); }
    if (e.target.id === 'edX') p.x = parseInt(e.target.value, 10) || 0;
    if (e.target.id === 'edY') p.y = parseInt(e.target.value, 10) || 0;
  });
  editor.addEventListener('change', e => {
    const p = selPart();
    if (!p) return;
    if (['edName', 'edX', 'edY'].includes(e.target.id)) {
      if (pendingSnap) pushUndo(pendingSnap);
      pendingSnap = snapshot();
      changed(false);
    }
    if (e.target.id === 'edVis') mutate(() => { p.visible = e.target.checked; }, { editor: false });
  });

  // 프레임 드래그(순서 변경·칸 이동) + 파일 드롭
  let dragFrame = null;
  const isFileDrag = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  function clearIns() { editor.querySelectorAll('.ins-before,.ins-after,.over').forEach(el => el.classList.remove('ins-before', 'ins-after', 'over')); }
  function insertIndex(framesEl, e) {
    const thumbs = [...framesEl.querySelectorAll('.thumb')];
    const th = e.target.closest('.thumb');
    if (th) {
      const r = th.getBoundingClientRect();
      const after = e.clientX > r.left + r.width / 2;
      return { idx: +th.dataset.i + (after ? 1 : 0), el: th, after };
    }
    return { idx: thumbs.length, el: thumbs[thumbs.length - 1] || null, after: true };
  }
  editor.addEventListener('dragstart', e => {
    const th = e.target.closest('.thumb');
    if (!th) return;
    dragFrame = { dir: th.closest('.sector').dataset.dir, i: +th.dataset.i };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/x-frame', '1');
    th.classList.add('dragging');
  });
  editor.addEventListener('dragend', () => { dragFrame = null; clearIns(); editor.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging')); });
  editor.addEventListener('dragover', e => {
    const framesEl = e.target.closest('.frames');
    const bulk = e.target.closest('#bulkDrop');
    if (!(dragFrame || isFileDrag(e))) return;
    if (bulk && isFileDrag(e)) { e.preventDefault(); e.stopPropagation(); clearIns(); bulk.classList.add('over'); hideOverlay(); return; }
    if (!framesEl) return;
    e.preventDefault();
    e.stopPropagation();
    hideOverlay();
    e.dataTransfer.dropEffect = dragFrame ? 'move' : 'copy';
    clearIns();
    framesEl.classList.add('over');
    const { el, after } = insertIndex(framesEl, e);
    if (el) el.classList.add(after ? 'ins-after' : 'ins-before');
  });
  editor.addEventListener('dragleave', e => {
    if (e.target.classList && (e.target.classList.contains('frames') || e.target.id === 'bulkDrop') && !e.target.contains(e.relatedTarget)) clearIns();
  });
  editor.addEventListener('drop', e => {
    const p = selPart();
    const framesEl = e.target.closest('.frames');
    const bulk = e.target.closest('#bulkDrop');
    if (!p) return;
    if (bulk && isFileDrag(e)) { e.preventDefault(); e.stopPropagation(); clearIns(); bulkAdd(e.dataTransfer.files); return; }
    if (!framesEl) return;
    e.preventDefault();
    e.stopPropagation();
    const dir = framesEl.dataset.dir;
    const { idx } = insertIndex(framesEl, e);
    clearIns();
    if (dragFrame) {
      const src = dragFrame;
      dragFrame = null;
      mutate(() => {
        const from = sector(p, ui.stateId, src.dir);
        const [id] = from.splice(src.i, 1);
        let to = idx;
        if (src.dir === dir && src.i < idx) to--;
        sector(p, ui.stateId, dir).splice(to, 0, id);
      });
    } else if (isFileDrag(e)) {
      addToSector(p.id, ui.stateId, dir, e.dataTransfer.files, idx);
    }
  });

  // 화면 어디든 파일 드롭 → 선택 파츠에 자동 분류 / 프로젝트 열기
  const overlay = $('#dropOverlay');
  let overlayTimer = null;
  const hideOverlay = () => { overlay.hidden = true; };
  document.addEventListener('dragover', e => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    $('#dropText').textContent = selPart()
      ? `'${selPart().name}' 파츠에 파일 이름으로 자동 분류해 넣어요 (.json은 프로젝트 열기)`
      : '새 파츠를 만들고 파일 이름으로 자동 분류해 넣어요 (.json은 프로젝트 열기)';
    overlay.hidden = false;
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(hideOverlay, 150);
  });
  document.addEventListener('drop', e => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    hideOverlay();
    const files = [...e.dataTransfer.files];
    const json = files.find(f => /\.json$/i.test(f.name));
    if (json) { openProjectFile(json); return; }
    bulkAdd(files);
  });

  // ── 캔버스 / 설정 UI ────────────────────────────────────
  function syncSettingsUI() {
    const S = P.settings;
    $('#projName').value = P.name;
    $('#canvasW').value = P.canvas.w;
    $('#canvasH').value = P.canvas.h;
    $('#optMirror').checked = S.mirror;
    $('#optIdleFallback').checked = S.idleFallback;
    $('#optGrid').checked = S.grid;
    $('#bgMode').value = S.bg;
    $('#bgColor').value = S.bgColor;
    $('#bgColor').disabled = S.bg !== 'solid';
    $('#zoomSel').value = String(S.zoom);
    $('#playZoom').value = String(S.playZoom);
    $('#playSpeed').value = S.speed;
  }
  for (let z = 1; z <= 16; z++) {
    $('#zoomSel').insertAdjacentHTML('beforeend', `<option value="${z}">${z}×</option>`);
    $('#playZoom').insertAdjacentHTML('beforeend', `<option value="${z}">${z}×</option>`);
  }
  const setting = (k, v, editorToo = false) => mutate(() => { P.settings[k] = v; }, { editor: editorToo });
  $('#optMirror').addEventListener('change', e => setting('mirror', e.target.checked, true));
  $('#optIdleFallback').addEventListener('change', e => setting('idleFallback', e.target.checked, true));
  $('#optGrid').addEventListener('change', e => setting('grid', e.target.checked));
  $('#bgMode').addEventListener('change', e => setting('bg', e.target.value));
  $('#bgColor').addEventListener('change', e => setting('bgColor', e.target.value));
  $('#zoomSel').addEventListener('change', e => setting('zoom', +e.target.value));
  $('#playZoom').addEventListener('change', e => setting('playZoom', +e.target.value));
  $('#playSpeed').addEventListener('change', e => setting('speed', clamp(+e.target.value || 60, 5, 1000)));
  function setCanvas(w, h) {
    w = clamp(Math.round(w) || 1, 1, 1024); h = clamp(Math.round(h) || 1, 1, 1024);
    mutate(() => { P.canvas.w = w; P.canvas.h = h; P.canvas.auto = false; }, { editor: false });
  }
  $('#canvasW').addEventListener('change', e => setCanvas(+e.target.value, P.canvas.h));
  $('#canvasH').addEventListener('change', e => setCanvas(P.canvas.w, +e.target.value));
  $('#canvasPreset').addEventListener('change', e => {
    if (e.target.value) setCanvas(+e.target.value, +e.target.value);
    e.target.value = '';
  });
  $('#btnFitCanvas').addEventListener('click', () => {
    let w = 0, h = 0;
    for (const p of P.parts) for (const s in p.frames) for (const d in p.frames[s]) for (const id of p.frames[s][d]) {
      const r = P.images[id];
      if (r) { w = Math.max(w, r.w + Math.max(0, p.x)); h = Math.max(h, r.h + Math.max(0, p.y)); }
    }
    if (!w) { toast('넣은 이미지가 없어요'); return; }
    setCanvas(w, h);
    toast(`캔버스를 ${w}×${h}로 맞췄어요`);
  });
  const projName = $('#projName');
  projName.addEventListener('focus', () => { pendingSnap = snapshot(); });
  projName.addEventListener('change', () => {
    if (pendingSnap) pushUndo(pendingSnap);
    pendingSnap = null;
    P.name = projName.value.trim() || '새 캐릭터';
    changed(false);
  });
  projName.addEventListener('keydown', e => { if (e.key === 'Enter') projName.blur(); });

  // ── 4방향 미리보기 ──────────────────────────────────────
  const dirGrid = $('#dirGrid');
  dirGrid.innerHTML = DIRS.map(d => `<div class="dir-cell" data-dir="${d}" title="클릭하면 조작 테스트의 방향이 바뀌어요">
      <div class="stage"><canvas></canvas></div>
      <div class="dir-label"><b>${DIR_LABEL[d]}</b><span>–</span></div></div>`).join('');
  const cells = {};
  dirGrid.querySelectorAll('.dir-cell').forEach(el => {
    cells[el.dataset.dir] = { el, canvas: $('canvas', el), label: $('.dir-label span', el), stage: $('.stage', el) };
  });
  dirGrid.addEventListener('click', e => {
    const c = e.target.closest('.dir-cell');
    if (c) { play.facing = c.dataset.dir; }
  });

  function cellZoom() {
    if (P.settings.zoom) return P.settings.zoom;
    const avail = cells.down.stage.clientWidth - 16;
    const z = Math.floor(Math.min(avail / P.canvas.w, 260 / P.canvas.h));
    return clamp(z, 1, 16);
  }
  function renderDirGrid() {
    const st = getState(ui.stateId);
    const z = cellZoom();
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = P.canvas;
    for (const d of DIRS) {
      const c = cells[d];
      const n = frameCount(st.id, d);
      const idx = n ? (ui.playing ? Math.floor(ui.t * st.fps) : ui.frame) % n : 0;
      const cw = w * z, ch = h * z;
      const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
      if (c.canvas.width !== pw || c.canvas.height !== ph) {
        c.canvas.width = pw; c.canvas.height = ph;
        c.canvas.style.width = cw + 'px'; c.canvas.style.height = ch + 'px';
      }
      const ctx = c.canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      bgFill(ctx, 0, 0, pw, ph, Math.max(4, Math.round(4 * dpr * Math.max(1, z / 2))));
      if (n) ctx.drawImage(compose(st.id, d, idx), 0, 0, pw, ph);
      if (P.settings.grid && z * dpr >= 4) {
        ctx.strokeStyle = bgDark() ? 'rgba(255,255,255,.12)' : 'rgba(47,111,237,.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 1; x < w; x++) { const px = Math.round(x * z * dpr) + .5; ctx.moveTo(px, 0); ctx.lineTo(px, ph); }
        for (let y = 1; y < h; y++) { const py = Math.round(y * z * dpr) + .5; ctx.moveTo(0, py); ctx.lineTo(pw, py); }
        ctx.stroke();
      }
      c.label.textContent = n ? `${idx + 1} / ${n}` : '비어 있음';
      c.el.classList.toggle('facing', play.facing === d);
    }
  }

  // 재생 컨트롤
  const btnPlay = $('#btnPlay');
  function syncPlayBtn() { btnPlay.innerHTML = ui.playing ? ICON.pause : ICON.play; }
  btnPlay.addEventListener('click', () => {
    const st = getState(ui.stateId);
    if (ui.playing) ui.frame = Math.floor(ui.t * st.fps);
    else ui.t = ui.frame / st.fps;
    ui.playing = !ui.playing;
    syncPlayBtn();
  });
  function stepFrame(dlt) {
    const st = getState(ui.stateId);
    if (ui.playing) { ui.frame = Math.floor(ui.t * st.fps); ui.playing = false; syncPlayBtn(); }
    const n = Math.max(1, ...DIRS.map(d => frameCount(st.id, d)));
    ui.frame = ((ui.frame + dlt) % n + n) % n;
  }
  $('#btnPrev').addEventListener('click', () => stepFrame(-1));
  $('#btnNext').addEventListener('click', () => stepFrame(1));
  $('#btnPrev').innerHTML = ICON.prev;
  $('#btnNext').innerHTML = ICON.next;
  $('#btnUndo').innerHTML = ICON.undo;
  $('#btnRedo').innerHTML = ICON.redo;
  syncPlayBtn();

  // ── 조작 테스트 ─────────────────────────────────────────
  const playCanvas = $('#playCanvas');
  const play = { x: null, y: null, facing: 'down', moving: false, running: false, held: new Set(), order: [],
    action: null, key: null, t: 0, cur: { sid: 'idle', n: 0, idx: 0 } };
  function resetPlay() { play.x = null; play.y = null; play.action = null; play.held.clear(); play.order = []; }
  $('#btnCenter').addEventListener('click', () => { play.x = null; playCanvas.focus(); });
  playCanvas.addEventListener('mousedown', () => playCanvas.focus());

  function isTyping(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') return !['checkbox', 'radio', 'button', 'color', 'range'].includes(el.type);
    return false;
  }
  window.addEventListener('keydown', e => {
    if (capturing) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !isTyping(e.target)) {
      if (e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey)) { e.preventDefault(); redo(); return; }
    }
    if (mod && e.code === 'KeyS') { e.preventDefault(); saveFile(); return; }
    if (mod || e.altKey) return;
    if (document.querySelector('dialog[open]') || isTyping(e.target)) return;
    if (e.repeat) { if (MOVE[e.code] || play.held.has(e.code)) e.preventDefault(); return; }
    if (MOVE[e.code]) {
      e.preventDefault();
      play.held.add(e.code);
      const d = MOVE[e.code];
      play.order = play.order.filter(x => x !== d);
      play.order.push(d);
      return;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { play.held.add('Shift'); return; }
    const st = P.states.find(s => s.key === e.code && !s.builtin);
    if (st) {
      e.preventDefault();
      play.held.add(e.code);
      play.action = { sid: st.id, code: e.code, hold: st.loop };
      play.key = null;
    }
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { play.held.delete('Shift'); return; }
    play.held.delete(e.code);
    if (MOVE[e.code]) {
      const d = MOVE[e.code];
      if (![...play.held].some(k => MOVE[k] === d)) play.order = play.order.filter(x => x !== d);
    }
  });
  window.addEventListener('blur', () => { play.held.clear(); play.order = []; });

  function stepPlay(dt, W, H, z) {
    if (play.x === null) { play.x = W / 2; play.y = H / 2; }
    play.running = play.held.has('Shift');
    if (play.action && play.action.hold && !play.held.has(play.action.code)) { play.action = null; play.key = null; }
    let vx = 0, vy = 0;
    for (const d of new Set(play.order)) { vx += VEC[d][0]; vy += VEC[d][1]; }
    const locked = !!play.action;
    if (play.order.length && !locked) play.facing = play.order[play.order.length - 1];
    play.moving = !!(vx || vy) && !locked;
    if (play.moving) {
      const l = Math.hypot(vx, vy);
      const sp = P.settings.speed * z * (play.running ? 2 : 1);
      play.x += vx / l * sp * dt;
      play.y += vy / l * sp * dt;
    }
    const hw = P.canvas.w * z / 2, hh = P.canvas.h * z / 2;
    play.x = W < hw * 2 ? W / 2 : clamp(play.x, hw, W - hw);
    play.y = H < hh * 2 ? H / 2 : clamp(play.y, hh, H - hh);

    let sid, key;
    if (play.action) { sid = play.action.sid; key = 'act' + sid; }
    else if (play.moving) { sid = 'walk'; key = 'walk'; }
    else { sid = 'idle'; key = 'idle' + play.facing; }
    if (key !== play.key) { play.key = key; play.t = 0; }
    play.t += dt * (play.running && play.moving ? 1.5 : 1);
    const st = getState(sid);
    const n = frameCount(sid, play.facing);
    let raw = Math.floor(play.t * st.fps);
    let idx = n ? raw % n : 0;
    if (play.action && !play.action.hold && n) {
      if (raw >= n) { play.action = null; play.key = null; idx = n - 1; }
      else idx = raw;
    }
    if (play.action && !n) { play.action = null; play.key = null; }
    play.cur = { sid, n, idx };
  }

  function renderPlay(dt) {
    const dpr = window.devicePixelRatio || 1;
    const W = playCanvas.clientWidth, H = playCanvas.clientHeight;
    if (!W || !H) return;
    if (playCanvas.width !== Math.round(W * dpr) || playCanvas.height !== Math.round(H * dpr)) {
      playCanvas.width = Math.round(W * dpr); playCanvas.height = Math.round(H * dpr);
    }
    const z = P.settings.playZoom;
    stepPlay(dt, W, H, z);
    const ctx = playCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    bgFill(ctx, 0, 0, W, H, 16);
    const { sid, n, idx } = play.cur;
    const w = P.canvas.w * z, h = P.canvas.h * z;
    const x = Math.round(play.x - w / 2), y = Math.round(play.y - h / 2);
    if (n) {
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      ctx.beginPath();
      ctx.ellipse(play.x, y + h - Math.max(2, h * .05), w * .26, Math.max(2, h * .05), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(compose(sid, play.facing, idx), x, y, w, h);
    } else {
      ctx.strokeStyle = bgDark() ? 'rgba(255,255,255,.4)' : 'rgba(47,111,237,.5)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.setLineDash([]);
    }
    // 정보
    const st = getState(sid);
    const state = play.action ? st.name : play.moving ? (play.running ? '달리기' : '걷기') : '아이들';
    const lines = [`${DIR_LABEL[play.facing]} · ${state}`, n ? `프레임 ${idx + 1}/${n} · ${st.fps} FPS` : '이미지 없음'];
    ctx.font = '600 12px system-ui, sans-serif';
    const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20;
    ctx.fillStyle = 'rgba(16,32,72,.72)';
    roundRect(ctx, 10, 10, bw, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    lines.forEach((l, i) => ctx.fillText(l, 20, 28 + i * 17));
    if (document.activeElement !== playCanvas && !play.order.length && !play.action) {
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = bgDark() ? 'rgba(255,255,255,.55)' : 'rgba(107,122,144,.9)';
      ctx.textAlign = 'center';
      ctx.fillText('입력칸 밖에서 W A S D를 눌러 움직여 보세요', W / 2, H - 14);
      ctx.textAlign = 'left';
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ── 메인 루프 ───────────────────────────────────────────
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (ui.playing) ui.t += dt;
    renderDirGrid();
    renderPlay(dt);
    requestAnimationFrame(loop);
  }

  // ── 내보내기 ────────────────────────────────────────────
  const exportDlg = $('#exportDlg');
  $('#btnExport').addEventListener('click', () => {
    if (!P.parts.some(p => totalFrames(p))) { toast('먼저 파츠에 이미지를 넣어 주세요'); return; }
    $('#exScale').value = P.settings.zoom || Math.min(8, cellZoom());
    updateExportUI();
    exportDlg.showModal();
  });
  function updateExportUI() {
    const type = exportDlg.querySelector('input[name=exType]:checked').value;
    $('#exGapWrap').style.display = type === 'gif4' || type === 'sheet' ? '' : 'none';
    $('#exColor').disabled = exportDlg.querySelector('input[name=exBg]:checked').value !== 'solid';
  }
  exportDlg.addEventListener('change', updateExportUI);
  exportDlg.addEventListener('close', () => {
    if (exportDlg.returnValue !== 'ok') return;
    const opts = {
      type: exportDlg.querySelector('input[name=exType]:checked').value,
      scale: clamp(+$('#exScale').value || 1, 1, 32),
      gap: clamp(+$('#exGap').value || 0, 0, 200),
      transparent: exportDlg.querySelector('input[name=exBg]:checked').value === 'transparent',
      color: $('#exColor').value
    };
    setTimeout(() => runExport(opts).catch(err => { console.error(err); toast('내보내기 실패: ' + err.message, 5000); }), 30);
  });

  const lcm = (a, b) => { const g = (x, y) => y ? g(y, x % y) : x; return a / g(a, b) * b; };
  function sheetCanvas(cols, rows, s, gap) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, cols * P.canvas.w * s + (cols - 1) * gap);
    c.height = Math.max(1, rows * P.canvas.h * s + (rows - 1) * gap);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }
  function gifFrom(cells, n, s, gap, fps, opts, layoutCols = cells.length) {
    const { c, ctx } = sheetCanvas(layoutCols, Math.ceil(cells.length / layoutCols), s, gap);
    const frames = [];
    for (let i = 0; i < n; i++) {
      ctx.clearRect(0, 0, c.width, c.height);
      if (!opts.transparent) { ctx.fillStyle = opts.color; ctx.fillRect(0, 0, c.width, c.height); }
      cells.forEach((cell, k) => {
        const cx = (k % layoutCols) * (P.canvas.w * s + gap), cy = Math.floor(k / layoutCols) * (P.canvas.h * s + gap);
        if (cell.n) ctx.drawImage(compose(cell.sid, cell.dir, i % cell.n), cx, cy, P.canvas.w * s, P.canvas.h * s);
      });
      frames.push(ctx.getImageData(0, 0, c.width, c.height).data);
    }
    return GIFEncoder.encode({ width: c.width, height: c.height, frames, delay: Math.round(100 / fps), transparent: opts.transparent, loop: true });
  }
  const DIR_FILE = { down: 'front', up: 'back', left: 'left', right: 'right' };
  const fname = s => String(s).replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_') || 'sprite';
  async function runExport(opts) {
    await waitImages();
    const st = getState(ui.stateId);
    const s = opts.scale;
    const base = fname(P.name);
    const cellsOf = sid => DIRS.map(d => ({ sid, dir: d, n: frameCount(sid, d) }));
    if (opts.type === 'gif4') {
      const cs = cellsOf(st.id);
      const ns = cs.map(c => c.n).filter(Boolean);
      if (!ns.length) throw new Error(`'${st.name}' 상태에 이미지가 없어요`);
      let n = ns.reduce(lcm, 1);
      if (n > 120) n = Math.max(...ns);
      download(new Blob([gifFrom(cs, n, s, opts.gap, st.fps, opts)], { type: 'image/gif' }), `${base}_${fname(st.name)}_4dir.gif`);
    } else if (opts.type === 'gifEach' || opts.type === 'gifAll') {
      const files = [];
      const states = opts.type === 'gifAll' ? P.states : [st];
      for (const S of states) for (const c of cellsOf(S.id)) {
        if (!c.n) continue;
        files.push({ name: `${base}_${fname(S.name)}_${DIR_FILE[c.dir]}.gif`, data: gifFrom([c], c.n, s, 0, S.fps, opts) });
      }
      if (!files.length) throw new Error('내보낼 이미지가 없어요');
      download(new Blob([ZipMaker.makeZip(files)], { type: 'application/zip' }), `${base}_${opts.type === 'gifAll' ? 'all' : fname(st.name)}_gif.zip`);
    } else if (opts.type === 'sheet') {
      const rows = [];
      for (const S of P.states) for (const d of DIRS) { const n = frameCount(S.id, d); if (n) rows.push({ sid: S.id, dir: d, n, name: S.name }); }
      if (!rows.length) throw new Error('내보낼 이미지가 없어요');
      const cols = Math.max(...rows.map(r => r.n));
      const { c, ctx } = sheetCanvas(cols, rows.length, s, opts.gap);
      if (!opts.transparent) { ctx.fillStyle = opts.color; ctx.fillRect(0, 0, c.width, c.height); }
      rows.forEach((r, ri) => {
        for (let i = 0; i < r.n; i++) ctx.drawImage(compose(r.sid, r.dir, i), i * (P.canvas.w * s + opts.gap), ri * (P.canvas.h * s + opts.gap), P.canvas.w * s, P.canvas.h * s);
      });
      const blob = await new Promise(res => c.toBlob(res, 'image/png'));
      download(blob, `${base}_sheet.png`);
      toast(`시트 행 순서: ${rows.map(r => `${r.name}-${DIR_LABEL[r.dir]}`).join(', ')}`, 6000);
      return;
    }
    toast('내보내기 완료!');
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ── 프로젝트 파일 ───────────────────────────────────────
  function saveFile() {
    gcImages();
    download(new Blob([serialize()], { type: 'application/json' }), `${fname(P.name)}.sprite.json`);
    toast('프로젝트 파일을 저장했어요');
  }
  async function openProjectFile(file) {
    try {
      const text = await file.text();
      const hasWork = P.parts.length > 0;
      if (hasWork && !confirm('지금 작업을 닫고 이 프로젝트를 열까요?\n(현재 작업은 먼저 "파일로 저장"해 두는 걸 권장해요)')) return;
      load(text);
      changed(true);
      toast(`'${P.name}' 프로젝트를 열었어요`);
    } catch (err) {
      toast('열 수 없는 파일이에요: ' + err.message, 5000);
    }
  }
  $('#btnSave').addEventListener('click', saveFile);
  $('#btnOpen').addEventListener('click', () => $('#fileOpen').click());
  $('#fileOpen').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) openProjectFile(f);
  });
  $('#btnNew').addEventListener('click', () => {
    if (P.parts.length && !confirm('새로 만들까요? 지금 작업은 사라져요.\n(Ctrl+Z로 되돌릴 수 없으니 필요하면 먼저 "파일로 저장"하세요)')) return;
    load(newProject());
    changed(true);
  });
  $('#btnUndo').addEventListener('click', undo);
  $('#btnRedo').addEventListener('click', redo);
  $('#btnHelp').addEventListener('click', () => $('#helpDlg').showModal());
  function updateUndoButtons() {
    $('#btnUndo').disabled = !undoStack.length;
    $('#btnRedo').disabled = !redoStack.length;
  }
  function updateEmpty() {
    const has = P.parts.some(p => totalFrames(p));
    $('#emptyGuide').hidden = has;
  }

  // ── 예제 ────────────────────────────────────────────────
  async function loadSample() {
    const parts = SampleCharacter.build();
    const proj = newProject();
    proj.name = '예제 캐릭터';
    proj.canvas = { w: SampleCharacter.size, h: SampleCharacter.size, auto: false };
    proj.states.push({ id: 's_wave', name: '액션', fps: 10, loop: false, key: 'KeyJ', builtin: false });
    for (const sp of parts) {
      const part = { id: 'p_' + uid(), name: sp.name, visible: true, x: 0, y: 0, frames: {} };
      for (const sid in sp.frames) {
        part.frames[sid] = {};
        for (const d in sp.frames[sid]) {
          part.frames[sid][d] = sp.frames[sid][d].map(data => {
            const id = 'img_' + uid();
            proj.images[id] = { name: `${sp.name}_${sid}_${d}.png`, data, w: SampleCharacter.size, h: SampleCharacter.size };
            return id;
          });
        }
      }
      proj.parts.push(part);
    }
    // 예제 액션: '옷' 걷기 프레임 일부 재사용 (오른쪽은 반전으로 대체)
    const body = proj.parts.find(p => p.name === '옷');
    body.frames.s_wave = { down: body.frames.walk.down.slice(0, 2), up: body.frames.walk.up.slice(0, 2), left: body.frames.walk.left.slice(0, 2) };
    const had = P.parts.length;
    if (had) pushUndo();
    const keepUndo = undoStack;
    load(proj);
    undoStack = had ? keepUndo : [];
    ui.partId = proj.parts[0].id;
    await waitImages();
    changed(true);
    toast('예제를 불러왔어요! W A S D로 움직이고 J로 액션을 눌러 보세요', 4000);
  }
  $('#btnSample').addEventListener('click', loadSample);

  // ── 시작 ────────────────────────────────────────────────
  async function init() {
    try {
      const saved = await Store.get('autosave');
      var restored = false;
      if (saved) { load(saved); restored = true; }
    } catch (e) { console.warn(e); }
    changed(true);
    clearTimeout(saveTimer);
    saveState.textContent = restored ? '이전 작업을 불러왔어요' : '자동 저장 켜짐';
    requestAnimationFrame(loop);
  }
  init();

  // 테스트/디버그용
  window.__SPS = { get project() { return P; }, ui, play, loadSample, compose, frameCount, classify, runExport };
})();
