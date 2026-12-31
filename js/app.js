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
        { id: 'base', name: '기본', fps: 1, loop: false, key: '', builtin: true, still: true },
        { id: 'idle', name: '아이들', fps: 4, loop: true, key: '', builtin: true },
        { id: 'walk', name: '걷기', fps: 8, loop: true, key: '', builtin: true }
      ],
      parts: [],
      folders: [],
      images: {},
      settings: { zoom: 0, playZoom: 4, speed: 60, bg: 'checker', bgColor: '#2b3445', mirror: true, idleFallback: true, grid: false, baseFirst: true, onion: false, linkDirs: true }
    };
  }
  let P = newProject();
  const ui = { partId: null, folderId: null, stateId: 'idle', playing: true, t: 0, frame: 0, mode: 'preview', sel: null };

  const getState = id => P.states.find(s => s.id === id) || P.states[0];
  const getPart = id => P.parts.find(p => p.id === id) || null;
  // ── 폴더: P.folders = [{ id, name, visible, open, fo: {sid:{dir:{i:[dx,dy]}}}, len: {sid: 프레임 수} }], part.folder = 폴더 id
  const getFolder = id => (id && (P.folders || []).find(f => f.id === id)) || null;
  const folderOfPart = p => getFolder(p.folder);
  /** 레이어 목록 순서 (위=앞): 폴더는 첫 레이어 자리에 묶음으로, 빈 폴더는 맨 위 */
  function layerItems() {
    const items = [], seen = new Set();
    for (const f of P.folders || []) if (!P.parts.some(p => p.folder === f.id)) items.push({ type: 'folder', f, parts: [] });
    for (const p of P.parts) {
      const f = folderOfPart(p);
      if (!f) { items.push({ type: 'part', p }); continue; }
      if (seen.has(f.id)) continue;
      seen.add(f.id);
      items.push({ type: 'folder', f, parts: P.parts.filter(q => q.folder === f.id) });
    }
    return items;
  }
  const applyItems = items => { P.parts = items.flatMap(it => it.type === 'part' ? [it.p] : it.parts); };
  function normalizeLayers() {
    P.folders = P.folders || [];
    for (const p of P.parts) if (p.folder && !getFolder(p.folder)) p.folder = null;
    applyItems(layerItems());
  }
  /** 폴더 움직임: 그 프레임에서 폴더 안 레이어 전체에 더해지는 이동값 */
  function folderOff(p, sid, dir, idx) {
    const f = folderOfPart(p);
    const o = f && f.fo && f.fo[sid] && f.fo[sid][dir] && f.fo[sid][dir][idx];
    return o || null;
  }
  const folderLen = (f, sid) => (f.len && f.len[sid]) || 0;
  const selPart = () => getPart(ui.partId);
  // '기본' = 애니메이션이 아닌 정지 최종본 (파일명에 애니메이션 이름·넘버가 없는 파일)
  const BASE_STATE = () => ({ id: 'base', name: '기본', fps: 1, loop: false, key: '', builtin: true, still: true });
  const isStill = sid => sid === 'base';
  // 파츠 = 모양(파츠 넘버)별 변형들의 묶음. 화면에는 선택된 모양(active)이 합성됨
  function variantOf(part, num, create) {
    let v = part.variants.find(x => x.num === num);
    if (!v && create) {
      v = { num, frames: {} };
      part.variants.push(v);
      part.variants.sort((a, b) => a.num - b.num);
    }
    return v || null;
  }
  function activeV(part) {
    let v = variantOf(part, part.active);
    if (!v) { v = part.variants[0] || variantOf(part, 1, true); part.active = v.num; }
    return v;
  }
  const vf = part => activeV(part).frames;
  function forEachId(p, fn) {
    for (const v of p.variants) {
      for (const s in v.frames) for (const d in v.frames[s]) v.frames[s][d].forEach(fn);
      // 움직임 템플릿의 교체 프레임
      if (v.over) for (const s in v.over) for (const d in v.over[s]) for (const i in v.over[s][d]) fn(v.over[s][d][i]);
      // 함께 쓰는 파츠에 따른 2버전 그림
      if (v.alts) for (const s in v.alts) for (const d in v.alts[s]) for (const i in v.alts[s][d]) v.alts[s][d][i].forEach(a => fn(a.img));
    }
  }
  // 교체 프레임: v.over[sid][dir][frameIndex] = imgId
  const overOf = (v, sid, dir) => (v.over && v.over[sid] && v.over[sid][dir]) || {};
  function setOver(v, sid, dir, i, id) {
    v.over = v.over || {};
    v.over[sid] = v.over[sid] || {};
    v.over[sid][dir] = v.over[sid][dir] || {};
    if (id) v.over[sid][dir][i] = id; else delete v.over[sid][dir][i];
  }
  // 움직임 템플릿: state.motion = { n: 프레임 수, offs: { 파츠id: [[dx, dy], ...] } }
  const motionOf = sid => { const st = P.states.find(s => s.id === sid); return st && !st.still && st.motion && st.motion.on ? st.motion : null; };
  const offAt = (m, partId, i) => {
    const a = m.offs && m.offs[partId], o = (a && a[i]) || [0, 0];
    // 템플릿 표의 폴더 줄 값도 더함
    const p = getPart(partId), fa = p && p.folder && m.foffs && m.foffs[p.folder], fo = fa && fa[i];
    return fo ? [o[0] + fo[0], o[1] + fo[1]] : o;
  };
  const ownOffAt = (m, key, i, folder) => { const a = (folder ? m.foffs : m.offs) || {}; return (a[key] && a[key][i]) || [0, 0]; };
  /** 기본(정지) 이미지 찾기 (없으면 반대쪽 반전) → { id, flip } | null */
  function baseOf(part, dir, v) {
    const f = (v || activeV(part)).frames.base || {};
    if (f[dir] && f[dir].length) return { id: f[dir][0], flip: false, dir };
    if (P.settings.mirror && (dir === 'left' || dir === 'right')) {
      const o = dir === 'left' ? 'right' : 'left';
      if (f[o] && f[o].length) return { id: f[o][0], flip: true, dir: o };
    }
    return null;
  }
  const sector = (part, sid, dir, v) => {
    const f = (v || activeV(part)).frames;
    f[sid] = f[sid] || {};
    f[sid][dir] = f[sid][dir] || [];
    return f[sid][dir];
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
    for (const p of P.parts) forEachId(p, i => ids.add(i));
    return Promise.all([...ids].map(id => {
      getImg(id);
      const im = imgCache.get(id);
      return im && !im.complete ? new Promise(r => { im.onload = im.onerror = r; }) : null;
    }));
  }

  // ── 프레임 해석 / 합성 ──────────────────────────────────
  // ── 애니메이션 1번 프레임 = 기본(정지) 이미지 (복사가 아니라 연결: 기본을 바꾸면 같이 바뀜) ──
  const f1Cache = new Map();
  /** 이 이미지가 스스로 '1번 프레임'인지: 파일명 애니넘버가 1이거나, 애니메이션의 정지 파일 */
  function claimsFirst(id) {
    const rec = P.images[id];
    if (!rec) return false;
    const key = id + '|' + rec.name;
    if (!f1Cache.has(key)) {
      const r = parseName(rec.name);
      f1Cache.set(key, !!(r.ok && r.anim && !isStillAnim(r.anim) && (r.animNum === 1 || r.animNum === null)));
    }
    return f1Cache.get(key);
  }
  const noBaseOf = (v, sid, dir) => !!(v.noBase && v.noBase[sid] && v.noBase[sid][dir]);
  function setNoBase(v, sid, dir, on) {
    v.noBase = v.noBase || {};
    v.noBase[sid] = v.noBase[sid] || {};
    if (on) v.noBase[sid][dir] = true; else delete v.noBase[sid][dir];
  }
  /** 칸(dir)의 프레임 앞에 붙일 기본 이미지 → { id, flip } | null */
  function baseFirst(part, sid, dir, arr) {
    if (isStill(sid) || !P.settings.baseFirst) return null;
    if (noBaseOf(activeV(part), sid, dir)) return null;
    const b = baseOf(part, dir);
    if (!b) return null;
    if (arr.length) {
      // 이미 1번을 직접 넣었거나(같은 그림), 1번 프레임 파일이 있으면 붙이지 않음
      const h = hashOfId(b.id);
      if (arr[0] === b.id || (h && hashOfId(arr[0]) === h)) return null;
      if (arr.some(claimsFirst)) return null;
    }
    return b;
  }
  const withBase = (b, ids, flipAll, via) => ({ ids: [b.id, ...ids], flip: flipAll, fl: [b.flip !== flipAll, ...ids.map(() => flipAll)], via, vb: true });

  // ── 프레임별 위치 조정: v.fo[sid][dir][프레임번호(0부터)] = [dx, dy] ──
  const foOf = (v, sid, dir) => (v.fo && v.fo[sid] && v.fo[sid][dir]) || {};
  function setFo(v, sid, dir, i, o) {
    v.fo = v.fo || {}; v.fo[sid] = v.fo[sid] || {}; v.fo[sid][dir] = v.fo[sid][dir] || {};
    if (o && (o[0] || o[1])) v.fo[sid][dir][i] = [o[0], o[1]]; else delete v.fo[sid][dir][i];
  }
  /** 프레임을 빼거나 넣을 때 뒤쪽 위치값도 같이 당기거나 밀기 */
  function foShift(v, sid, dir, at, delta) {
    const m = foOf(v, sid, dir);
    const keys = Object.keys(m).map(Number).sort((a, b) => delta > 0 ? b - a : a - b);
    const next = {};
    for (const k of keys) {
      if (k < at) next[k] = m[k];
      else if (delta < 0 && k === at) continue;
      else next[k + delta] = m[k];
    }
    if (v.fo && v.fo[sid]) v.fo[sid][dir] = next;
    // 2버전 그림도 같은 프레임 번호를 따라감
    const am = v.alts && v.alts[sid] && v.alts[sid][dir];
    if (am) {
      const nx = {};
      for (const k of Object.keys(am).map(Number)) {
        if (k < at) nx[k] = am[k];
        else if (delta < 0 && k === at) continue;
        else nx[k + delta] = am[k];
      }
      v.alts[sid][dir] = nx;
    }
  }
  // ── 2버전(대체 그림): v.alts[sid][dir][프레임] = [{ img, part: 파츠id, v: 모양(0 = 모든 모양) }] ──
  // 조건 파츠가 최종본에 보이면(그 모양이면) 이 칸은 img로 그려요. 앞에 있는 조건이 먼저.
  const altsOf = (v, sid, dir, i) => (v.alts && v.alts[sid] && v.alts[sid][dir] && v.alts[sid][dir][i]) || [];
  function setAlts(v, sid, dir, i, list) {
    v.alts = v.alts || {}; v.alts[sid] = v.alts[sid] || {}; v.alts[sid][dir] = v.alts[sid][dir] || {};
    if (list && list.length) v.alts[sid][dir][i] = list; else delete v.alts[sid][dir][i];
  }
  // 조건 파츠가 이 방향에서 순서 예외로 옮겨졌고, 그 예외에서 이 파츠는 1버전을 쓰라고 정했으면 조건 무시
  // 제외(ex): 이 중 하나라도 최종본에 쓰이고 있으면 조건이 맞아도 이 버전은 안 씀
  // 제외 항목에 with가 있으면 '그 조합일 때만' 제외
  // 버전 자기 조건과 겹치는 제외(예: '뒷머리 2번' 버전에 '뒷머리 2번' 제외)는 버전을 아예 꺼 버리니 무시
  const exSelf = (a, x) => [x, ...(x.with || [])].every(y => [a, ...(a.with || [])].some(c => c.part === y.part && (!y.v || y.v === (c.v || 0))));
  const exHit = a => (a.ex || []).some(x => !exSelf(a, x) && condOn(x) && (x.with || []).every(condOn));
  const altScore = a => [a, ...(a.with || [])].reduce((n, x) => n + (x.v ? 2 : 1), 0);
  // 그리고(with): 함께 맞아야 하는 조건들 (조합 전용 버전)
  const condOn = x => { const q = getPart(x.part); return !!(q && shown(q) && (!x.v || q.active === x.v)); };
  const altMet = (a, part, dir) => { if (!condOn(a) || !(a.with || []).every(condOn) || exHit(a)) return false;
    return !(part && dir && [a, ...(a.with || [])].some(x => { const q = getPart(x.part); return liveRules(q).some(r => ruleOn(q, r) && r.dirs.includes(dir) && r.alt && r.alt[part.id] === 'v1'); })); };
  /** 이 파츠의 r(partFrames 결과) k번 프레임에 쓸 2버전 그림 id (없으면 null) */
  function altFor(part, sid, dir, r, k) {
    const v = activeV(part);
    if (!v.alts) return null;
    const opp = dir === 'left' ? 'right' : dir === 'right' ? 'left' : dir;
    const via = r.via || '';
    const s0 = via.startsWith('idle') ? 'idle' : sid, d0 = via === 'mirror' || via === 'idle+mirror' ? opp : dir;
    let list = altsOf(v, s0, d0, k);
    // 자동으로 붙은 기본 이미지(애니 1번·템플릿 자동 칸)는 따로 정한 게 없으면 기본(정지) 칸의 2버전을 따름
    if (!list.length && s0 !== 'base') { const b = baseOf(part, dir); if (b && r.ids[k] === b.id) list = altsOf(v, 'base', b.dir, 0); }
    // 조건이 여러 개 맞으면 더 구체적인 버전이 이김 (조합 전용 > 특정 모양 > 모든 모양), 같으면 앞에 있는 것
    let a = null, best = -1;
    for (const x of list) { if (!altMet(x, part, dir)) continue; const sc = altScore(x); if (sc > best) { best = sc; a = x; } }
    return a && P.images[a.img] ? a.img : null;
  }
  function partFrames(part, sid, dir, depth = 0) {
    const r = rawFrames(part, sid, dir, depth);
    if (!r.ids.length || (r.via && r.via.startsWith('idle'))) return r; // 아이들 대체는 아이들 쪽 위치값이 이미 적용됨
    const mirrored = r.via === 'mirror';
    const src = mirrored ? (dir === 'left' ? 'right' : 'left') : dir;
    const fo = foOf(activeV(part), sid, src);
    if (!Object.keys(fo).length) return r;
    const offs = r.ids.map((_, i) => {
      const a = r.offs ? r.offs[i] : [0, 0], b = fo[i] || [0, 0];
      return [a[0] + (mirrored ? -b[0] : b[0]), a[1] + b[1]];
    });
    return { ...r, offs };
  }
  /** 이 애니메이션·방향에 직접 넣은 프레임이 어느 파츠에도 없고 템플릿도 꺼져 있으면 true */
  function stateEmpty(sid, dir) {
    if (motionOf(sid)) return false;
    const o = dir === 'left' ? 'right' : dir === 'right' ? 'left' : null;
    return !P.parts.some(p => p.variants.some(v => { const f = v.frames && v.frames[sid]; return f && ((f[dir] && f[dir].length) || (P.settings.mirror && o && f[o] && f[o].length)); }));
  }
  function rawFrames(part, sid, dir, depth = 0) {
    const f = vf(part)[sid] || {};
    if (f[dir] && f[dir].length) {
      const b = baseFirst(part, sid, dir, f[dir]);
      return b ? withBase(b, f[dir], false, null) : { ids: f[dir], flip: false, via: null };
    }
    if (P.settings.mirror && (dir === 'left' || dir === 'right')) {
      const o = dir === 'left' ? 'right' : 'left';
      if (f[o] && f[o].length) {
        const b = baseFirst(part, sid, o, f[o]);
        return b ? withBase(b, f[o], true, 'mirror') : { ids: f[o], flip: true, via: 'mirror' };
      }
    }
    // 직접 그린 프레임이 없으면 → 움직임 템플릿으로 기본(정지) 이미지에서 자동 생성
    const m = motionOf(sid);
    const b = m && baseOf(part, dir);
    if (b) {
      const v = activeV(part);
      const own = overOf(v, sid, dir), opp = b.flip ? overOf(v, sid, b.dir) : {};
      const ids = [], fl = [], offs = [], ov = [];
      for (let i = 0; i < m.n; i++) {
        if (own[i]) { ids.push(own[i]); fl.push(false); ov.push(true); }
        else if (opp[i]) { ids.push(opp[i]); fl.push(true); ov.push(true); }
        else { ids.push(b.id); fl.push(b.flip); ov.push(false); }
        offs.push(offAt(m, part.id, i));
      }
      return { ids, flip: b.flip, fl, offs, ov, via: 'motion' };
    }
    // 아이들 대체는 그 애니메이션(방향)이 통째로 비었을 때만 → 한 화면에 두 애니가 섞여 재생되지 않게
    if (depth === 0 && sid !== 'idle' && !isStill(sid) && P.settings.idleFallback && stateEmpty(sid, dir)) {
      const r = partFrames(part, 'idle', dir, 1);
      if (r.ids.length) return { ...r, via: r.via === 'mirror' ? 'idle+mirror' : 'idle' };
    }
    // 아무 프레임도 없으면 기본(정지) 이미지 한 장
    const b0 = baseFirst(part, sid, dir, []);
    if (b0) return { ids: [b0.id], flip: b0.flip, fl: [b0.flip], via: 'base', vb: true };
    return { ids: [], flip: false, via: null };
  }
  // 숨김 규칙: 어떤 파츠의 모양(variant)이 hides에 다른 파츠(·모양)를 적어 두면, 그 모양이 쓰일 때 대상 파츠를 최종본에서 뺌
  // hides: [{ part: 파츠id, v: 모양번호(0 = 모든 모양) }]
  function hiddenBy(p) {
    for (const q of P.parts) {
      if (q === p || !q.visible) continue;
      const hides = activeV(q).hides;
      if (hides && hides.some(h => h.part === p.id && (!h.v || h.v === p.active))) return q;
    }
    return null;
  }
  const shown = p => p.visible && !(folderOfPart(p) && !folderOfPart(p).visible) && !hiddenBy(p);
  function frameCount(sid, dir) {
    let n = 0;
    for (const p of P.parts) if (shown(p)) {
      n = Math.max(n, partFrames(p, sid, dir).ids.length);
      const f = folderOfPart(p);
      if (f && !isStill(sid)) n = Math.max(n, folderLen(f, sid));
    }
    return n;
  }
  const comp = document.createElement('canvas');
  // ── 방향별 레이어 순서 예외 ─────────────────────────────
  // part.orderRules = [{ v: 모양번호(0 = 모든 모양), dirs: ['up', ...], pos: 'behind' | 'front', target: 파츠id, note: 메모 }]
  const POS_KO = { behind: '뒤', front: '앞', top: '맨 앞', bottom: '맨 뒤' };
  const absPos = r => r.pos === 'top' || r.pos === 'bottom';
  const ruleWhere = r => absPos(r) ? POS_KO[r.pos] : `${getPart(r.target).name} ${POS_KO[r.pos]}`;
  const DIR_NM = { down: '정면', up: '후면', left: '좌측', right: '우측' };
  const ruleOn = (p, r) => !r.v || r.v === p.active;
  const liveRules = p => (p.orderRules || []).filter(r => (absPos(r) || (getPart(r.target) && r.target !== p.id)) && r.dirs && r.dirs.length);
  /** 그 방향의 실제 레이어 순서 (앞 → 뒤) */
  function layerOrder(dir) {
    const list = P.parts.slice();
    const tops = [], bottoms = [];
    for (const p of P.parts) for (const r of liveRules(p)) {
      if (!ruleOn(p, r) || !r.dirs.includes(dir)) continue;
      if (r.pos === 'top') { tops.push(p); continue; }
      if (r.pos === 'bottom') { bottoms.push(p); continue; }
      list.splice(list.indexOf(p), 1);
      const t = list.indexOf(getPart(r.target));
      list.splice(r.pos === 'front' ? t : t + 1, 0, p);
    }
    // 맨 앞 / 맨 뒤는 마지막에 (다른 예외보다 우선)
    const rest = list.filter(p => !tops.includes(p) && !bottoms.includes(p));
    return [...tops.filter((p, i) => tops.indexOf(p) === i), ...rest, ...bottoms.filter((p, i) => bottoms.indexOf(p) === i)];
  }
  const ruleText = (p, r) => `${p.name}${r.v ? ` 모양 ${r.v}` : '(모든 모양)'}은(는) ${r.dirs.map(d => DIR_NM[d]).join('·')}일 때 ${ruleWhere(r)}에 위치${altNote(r)}`;
  const altNote = r => { const ks = Object.keys(r.alt || {}).filter(k => r.alt[k] === 'v1' && getPart(k)); return ks.length ? ` (이때 ${ks.map(k => getPart(k).name).join('·')}은(는) 1버전 사용)` : ''; };
  function compose(sid, dir, idx, target = comp, only = null) {
    const { w, h } = P.canvas;
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
    const c = target.getContext('2d');
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = false;
    const order = layerOrder(dir);
    for (let i = order.length - 1; i >= 0; i--) {
      const p = order[i];
      if (!shown(p) || (only && !only.has(p.id))) continue;
      const r = partFrames(p, sid, dir);
      const { ids } = r;
      if (!ids.length) continue;
      const k = idx % ids.length;
      const im = getImg(altFor(p, sid, dir, r, k) || ids[k]);
      if (!im) continue;
      const flip = r.fl ? r.fl[k] : r.flip;
      let [dx, dy] = r.offs ? r.offs[k] : [0, 0];
      const ff = folderOff(p, sid, dir, idx);
      if (ff) { dx += ff[0]; dy += ff[1]; }
      if (flip) {
        // 반전 상태에서도 이동은 화면 기준
        c.save(); c.translate(w, 0); c.scale(-1, 1);
        c.drawImage(im, p.x - dx, p.y + dy);
        c.restore();
      } else c.drawImage(im, p.x + dx, p.y + dy);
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
  const snapshot = () => JSON.stringify({ name: P.name, canvas: P.canvas, states: P.states, parts: P.parts, folders: P.folders, settings: P.settings });
  function restore(snap) {
    const d = JSON.parse(snap);
    Object.assign(P, d);
    if (!getPart(ui.partId)) ui.partId = P.parts[0] ? P.parts[0].id : null;
    if (!P.states.some(s => s.id === ui.stateId)) ui.stateId = 'idle';
    if (!P.states.some(s => s.id === 'base')) P.states.unshift(BASE_STATE());
    P.folders = P.folders || [];
    if (ui.folderId && !getFolder(ui.folderId)) ui.folderId = null;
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
    normalizeLayers();
    changed(opts.editor !== false);
  }
  function changed(renderEditorToo = true) {
    renderParts();
    renderStates();
    syncSettingsUI();
    try { renderDirNotes(); } catch (e) { /* 시작 전 */ }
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
    for (const p of P.parts) forEachId(p, i => used.add(i));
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
    for (const p of P.parts) forEachId(p, i => used.add(i));
    const images = {};
    for (const id of used) if (P.images[id]) images[id] = P.images[id];
    return JSON.stringify({ app: 'sprite-parts-studio', version: 1, name: P.name, canvas: P.canvas, states: P.states,
      parts: P.parts, folders: P.folders, settings: P.settings, combos: P.combos || {}, images });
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
    if (!P.states.some(s => s.id === 'base')) P.states = [BASE_STATE(), ...P.states];
    P.folders = Array.isArray(d.folders) ? d.folders : [];
    normalizeLayers();
    P.parts.forEach(p => {
      if (!Array.isArray(p.variants)) { p.variants = [{ num: 1, frames: p.frames || {} }]; p.active = 1; }
      delete p.frames;
      if (!p.variants.some(v => v.num === p.active)) p.active = p.variants.length ? p.variants[0].num : 1;
      p.x = p.x || 0; p.y = p.y || 0; if (p.visible === undefined) p.visible = true;
    });
    imgCache.clear();
    undoStack = []; redoStack = [];
    ui.partId = P.parts[0] ? P.parts[0].id : null;
    ui.folderId = null; ui.sel = null;
    ui.stateId = 'idle';
    ui.t = 0;
    resetPlay();
  }

  // ── 파일 읽기 / 자동 분류 ───────────────────────────────
  const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  // 픽셀 내용 지문: 크기 + 두 가지 해시 (파일 형식·이름이 달라도 그림이 같으면 같은 값)
  const hashCanvas = document.createElement('canvas');
  function pixelHash(im) {
    const w = im.naturalWidth, h = im.naturalHeight;
    hashCanvas.width = w; hashCanvas.height = h;
    const c = hashCanvas.getContext('2d', { willReadFrequently: true });
    c.clearRect(0, 0, w, h);
    c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, w, h).data;
    let h1 = 0x811c9dc5, h2 = 5381;
    for (let i = 0; i < d.length; i += 4) {
      // 완전 투명 픽셀은 색값을 무시 (저장 프로그램마다 다를 수 있음)
      const a = d[i + 3];
      const v = a === 0 ? 0 : ((d[i] << 24) | (d[i + 1] << 16) | (d[i + 2] << 8) | a) >>> 0;
      h1 = Math.imul(h1 ^ v, 16777619) >>> 0;
      h2 = (Math.imul(h2, 33) + v) >>> 0;
    }
    return `${w}x${h}:${h1.toString(36)}.${h2.toString(36)}`;
  }
  function hashOfId(id) {
    const rec = P.images[id];
    if (!rec) return '';
    if (!rec.hash) { const im = getImg(id); if (im) rec.hash = pixelHash(im); }
    return rec.hash || '';
  }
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
      out.push({ id, name: f.name, orig: f.name, data, w: im.naturalWidth, h: im.naturalHeight, hash: pixelHash(im), mod: f.lastModified || 0 });
    }
    return out;
  }
  function registerImages(recs) {
    for (const r of recs) P.images[r.id] = { name: r.name, orig: r.orig || r.name, data: r.data, w: r.w, h: r.h, hash: r.hash };
    if (P.canvas.auto && recs.length) {
      P.canvas.w = Math.max(...recs.map(r => r.w));
      P.canvas.h = Math.max(...recs.map(r => r.h));
      P.canvas.auto = false;
      toast(`캔버스 크기를 이미지에 맞춰 ${P.canvas.w}×${P.canvas.h}로 설정했어요`);
    }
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

  // ── 파일명 양식: 파츠이름_방향_파츠넘버_애니메이션이름[_애니넘버].png ──
  const DIR_FROM_KO = { '정면': 'down', '후면': 'up', '좌측': 'left', '우측': 'right' };
  const DIR_TO_KO = { down: '정면', up: '후면', left: '좌측', right: '우측' };
  const FORMAT_TEXT = '파츠이름_방향_파츠넘버_애니메이션이름_애니넘버';
  const nfc = s => String(s == null ? '' : s).normalize('NFC').trim();
  const isNum = s => /^\d+$/.test(nfc(s));
  const splitExt = name => { const m = /(\.[^.]+)$/.exec(name); return m ? [name.slice(0, -m[1].length), m[1]] : [name, '.png']; };

  /** 양식 검사 → { ok, part, dir, variant, anim, animNum(null=정지) } 또는 { ok:false, reason } */
  function parseName(fileName) {
    const base = nfc(splitExt(nfc(fileName))[0]);
    const seg = base.split('_').map(x => x.trim());
    if (seg.length < 3) return { ok: false, reason: `밑줄(_)로 나뉜 3~5부분이 필요해요 (지금 ${seg.length}부분)` };
    const dirAt = seg.findIndex(x => DIR_FROM_KO[x]);
    if (dirAt < 0) return { ok: false, reason: '방향(정면/후면/좌측/우측)이 없어요' };
    const part = seg.slice(0, dirAt).join('_');
    const rest = seg.slice(dirAt + 1);
    if (!part) return { ok: false, reason: '맨 앞에 파츠 이름이 없어요' };
    if (rest.length < 1) return { ok: false, reason: '방향 뒤에 파츠넘버가 필요해요' };
    if (rest.length > 3) return { ok: false, reason: '애니 넘버 뒤에 다른 내용이 더 있어요 (애니메이션 이름에는 _를 쓸 수 없어요)' };
    const [v, anim, an] = rest;
    if (!isNum(v)) return { ok: false, reason: `파츠넘버 "${v}" → 숫자만 쓸 수 있어요` };
    // 파츠넘버 뒤가 없으면 → 기본(정지) 최종본용 파일
    if (anim === undefined) return { ok: true, part, dir: DIR_FROM_KO[seg[dirAt]], variant: parseInt(v, 10), anim: '', animNum: null };
    if (!anim) return { ok: false, reason: '애니메이션 이름이 비어 있어요' };
    if (isNum(anim)) return { ok: false, reason: `애니메이션 이름 자리에 숫자 "${anim}"가 있어요` };
    if (an !== undefined && !isNum(an)) return { ok: false, reason: `애니 넘버 "${an}" → 숫자만 쓸 수 있어요 (애니가 없으면 아예 빼세요)` };
    return { ok: true, part, dir: DIR_FROM_KO[seg[dirAt]], variant: parseInt(v, 10), anim, animNum: an === undefined ? null : parseInt(an, 10) };
  }
  const makeName = (part, dir, variant, anim, animNum, ext) => nfc(anim)
    ? `${nfc(part)}_${DIR_TO_KO[dir]}_${variant}_${nfc(anim)}${animNum === null || animNum === '' || animNum === undefined ? '' : '_' + animNum}${ext || '.png'}`
    : `${nfc(part)}_${DIR_TO_KO[dir]}_${variant}${ext || '.png'}`;

  // 상태(애니메이션) 이름 찾기: 아이들/걷기는 영어·비슷한 말도 인식
  const STATE_ALIAS = { base: ['기본', 'base', '정지', 'still'], idle: ['아이들', 'idle', '대기', 'stand'], walk: ['걷기', 'walk', '이동', 'move'] };
  function findStateByName(name) {
    const n = nfc(name).toLowerCase();
    if (!n) return P.states.find(x => x.id === 'base') || null; // 애니메이션 이름 없음 = 기본(정지)
    const s = P.states.find(x => nfc(x.name).toLowerCase() === n);
    if (s) return s;
    for (const id in STATE_ALIAS) if (STATE_ALIAS[id].includes(n)) return P.states.find(x => x.id === id) || null;
    return null;
  }

  /** 프로젝트 안의 모든 프레임: { id, part, v, sid, dir, info(parseName) } */
  function allFrames() {
    const out = [];
    for (const p of P.parts) for (const v of p.variants) for (const sid in v.frames) for (const dir in v.frames[sid]) {
      for (const id of v.frames[sid][dir]) {
        const im = P.images[id];
        out.push({ id, part: p, v, sid, dir, name: im ? nfc(im.name) : '', info: im ? parseName(im.name) : { ok: false } });
      }
    }
    return out;
  }
  const animKey = anim => { const st = findStateByName(anim); return st ? st.id : '?' + nfc(anim).toLowerCase(); };
  const isStillAnim = anim => animKey(anim) === 'base';
  const slotKey = (part, dir, variant, anim) => `${nfc(part).toLowerCase()}|${dir}|${variant}|${animKey(anim)}`;

  /** 같은 칸 안의 충돌 검사. items: [{ part, dir, variant, anim, animNum }] → Map(index → 이유) */
  function groupProblems(items) {
    const problems = new Map();
    const groups = new Map();
    items.forEach((it, i) => {
      const k = slotKey(it.part, it.dir, it.variant, it.anim);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i);
    });
    for (const idxs of groups.values()) {
      if (isStillAnim(items[idxs[0]].anim)) {
        // 기본(정지) 칸은 방향마다 1장
        idxs.slice(1).forEach(i => problems.set(i, '같은 파츠·모양·방향의 기본(정지) 이미지가 여러 개예요'));
        continue;
      }
      const statics = idxs.filter(i => items[i].animNum === null);
      const numbered = idxs.filter(i => items[i].animNum !== null);
      if (statics.length && numbered.length) statics.forEach(i => problems.set(i, '같은 칸에 애니 넘버가 있는 파일이 있어요 (넘버를 붙이거나 빼서 통일해 주세요)'));
      else if (statics.length > 1) statics.slice(1).forEach(i => problems.set(i, '애니 넘버 없는(정지) 파일이 같은 칸에 여러 개예요'));
      const seen = new Map();
      for (const i of numbered) {
        const n = items[i].animNum;
        if (seen.has(n)) problems.set(i, `애니 넘버 ${n}이(가) 겹쳐요`);
        else seen.set(n, i);
      }
    }
    return problems;
  }

  /** 양식에 맞는 파일 배치. items: [{ rec, part, dir, variant, anim, animNum }] */
  function placeFiles(items, dupCount = 0) {
    const created = [], newStates = [], newVariants = [], partsTouched = new Set(), stateCount = {};
    let replaced = 0, overCount = 0;
    mutate(() => {
      registerImages(items.map(i => i.rec));
      const groups = new Map();
      for (const it of items) {
        let st = findStateByName(it.anim);
        if (!st) {
          st = { id: 's_' + uid(), name: nfc(it.anim), fps: 8, loop: false, key: '', builtin: false };
          P.states.push(st);
          newStates.push(st.name);
        }
        stateCount[st.id] = (stateCount[st.id] || 0) + 1;
        let part = P.parts.find(p => nfc(p.name).toLowerCase() === nfc(it.part).toLowerCase());
        if (!part) {
          part = { id: 'p_' + uid(), name: nfc(it.part), visible: true, x: 0, y: 0, variants: [], active: it.variant };
          P.parts.splice(created.length, 0, part);
          created.push(part.name);
        }
        if (!variantOf(part, it.variant)) {
          if (part.variants.length && !created.includes(part.name)) newVariants.push(`${part.name} ${it.variant}`);
          variantOf(part, it.variant, true);
        }
        if (created.includes(part.name)) part.active = Math.min(part.active, it.variant);
        partsTouched.add(part.id);
        const k = [part.id, it.variant, st.id, it.dir].join('|');
        if (!groups.has(k)) groups.set(k, { part, v: variantOf(part, it.variant), sid: st.id, dir: it.dir, items: [] });
        groups.get(k).items.push(it);
      }
      // 기본(정지)을 먼저 넣어야 템플릿 교체 판단이 맞음
      for (const g of [...groups.values()].sort((a, b) => isStill(b.sid) - isStill(a.sid))) {
        const arr = sector(g.part, g.sid, g.dir, g.v);
        const m = motionOf(g.sid);
        if (m && !arr.length && baseOf(g.part, g.dir, g.v) && g.items.every(it => it.animNum !== null && it.animNum >= 1 && it.animNum <= m.n)) {
          // 움직임 템플릿 애니: 번호 붙은 파일은 그 프레임만 교체
          for (const it of g.items) { setOver(g.v, g.sid, g.dir, it.animNum - 1, it.rec.id); overCount++; }
          continue;
        }
        const stat = isStill(g.sid) ? g.items[g.items.length - 1] : g.items.find(it => it.animNum === null);
        if (stat) {
          // 애니 넘버 없음 → 정지 이미지 1장으로 칸 전체를 교체
          if (arr.length) replaced += arr.length;
          arr.splice(0, arr.length, stat.rec.id);
          continue;
        }
        for (const it of g.items) {
          const same = arr.findIndex(id => P.images[id] && nfc(P.images[id].name).toLowerCase() === nfc(it.rec.name).toLowerCase());
          if (same >= 0) { arr[same] = it.rec.id; replaced++; }
          else arr.push(it.rec.id);
        }
        // 정지 이미지는 빼고, 애니 넘버 순으로 정렬 (양식 밖 프레임은 뒤에 그대로)
        const info = id => P.images[id] ? parseName(P.images[id].name) : { ok: false };
        const kept = arr.filter(id => !(info(id).ok && info(id).animNum === null));
        replaced += arr.length - kept.length;
        const named = kept.filter(id => info(id).ok).sort((a, b) => info(a).animNum - info(b).animNum);
        const other = kept.filter(id => !info(id).ok);
        arr.splice(0, arr.length, ...named, ...other);
      }
      if (!getPart(ui.partId) || !partsTouched.has(ui.partId)) ui.partId = [...partsTouched][0];
      ui.folderId = null;
      // 가장 많이 올린 애니메이션 상태를 보여 주기
      const top = Object.entries(stateCount).sort((a, b) => b[1] - a[1])[0];
      if (top) { ui.stateId = top[0]; ui.t = 0; }
    });
    let msg = `${items.length}장을 파츠 ${partsTouched.size}개에 넣었어요`;
    if (created.length) msg += ` · 새 파츠: ${created.join(', ')}`;
    const existing = [...partsTouched].map(getPart).filter(q => q && !created.includes(q.name)).map(q => q.name + (folderOfPart(q) ? `(📁${folderOfPart(q).name})` : ''));
    if (existing.length) msg += ` · 기존 파츠에 추가: ${existing.join(', ')}`;
    revealPart(ui.partId);
    if (newVariants.length) msg += ` · 새 모양: ${newVariants.join(', ')}`;
    if (newStates.length) msg += ` · 새 애니메이션: ${newStates.join(', ')}`;
    if (stateCount.base) msg += ` · 기본(정지) ${stateCount.base}장`;
    if (overCount) msg += ` · 템플릿 프레임 교체 ${overCount}장`;
    if (replaced) msg += ` · 기존 ${replaced}장 교체`;
    if (dupCount) msg += ` · 중복 이미지 ${dupCount}장은 무시`;
    toast(msg, 5000);
  }

  /** 들어갈 칸(파츠·모양·애니·방향)에 이미 있는 이미지들의 지문 */
  function slotHashes(it) {
    const part = P.parts.find(p => nfc(p.name).toLowerCase() === nfc(it.part).toLowerCase());
    const st = findStateByName(it.anim);
    const v = part && variantOf(part, it.variant);
    const arr = v && st && v.frames[st.id] && v.frames[st.id][it.dir];
    const ov = v && st ? Object.values(overOf(v, st.id, it.dir)) : [];
    return new Set([...(arr || []), ...ov].map(hashOfId));
  }
  /** 파츠에 쓰이고 있는 같은 이름의 이미지 id들.
   *  원래 이름(orig)까지 보는 건 양식이 틀린 파일일 때만 — 양식에 맞는 이름은 그 이름이 가리키는 칸이 정답이라
   *  예전에 다른 이름으로 바꿔 넣은 파일과 엮으면 안 됨 (예: 옷_정면_1.png를 아이들로 바꿔 넣었던 경우 기본에 안 들어가던 버그) */
  function idsByName(name) {
    const n = nfc(name).toLowerCase();
    const useOrig = !parseName(name).ok;
    const out = new Set();
    for (const p of P.parts) forEachId(p, id => {
      const im = P.images[id];
      if (im && (nfc(im.name).toLowerCase() === n || (useOrig && nfc(im.orig || '').toLowerCase() === n))) out.add(id);
    });
    return [...out];
  }
  /** 이미지 id를 모든 칸(프레임·교체 프레임)에서 새 id로 바꿈 */
  function replaceRefs(oldId, newId) {
    for (const p of P.parts) for (const v of p.variants) {
      for (const sid in v.frames) for (const d in v.frames[sid]) {
        const a = v.frames[sid][d];
        for (let i = 0; i < a.length; i++) if (a[i] === oldId) a[i] = newId;
      }
      if (v.over) for (const sid in v.over) for (const d in v.over[sid]) for (const i in v.over[sid][d]) if (v.over[sid][d][i] === oldId) v.over[sid][d][i] = newId;
      if (v.alts) for (const sid in v.alts) for (const d in v.alts[sid]) for (const i in v.alts[sid][d]) v.alts[sid][d][i].forEach(a => { if (a.img === oldId) a.img = newId; });
    }
  }
  /** 이미 같은 그림이 들어 있는 항목을 걸러냄 → [남길 항목들, 무시한 이름들] */
  function dropSlotDuplicates(items) {
    const keep = [], dup = [];
    for (const it of items) (slotHashes(it).has(it.rec.hash) ? dup : keep).push(it);
    return [keep, dup.map(it => it.rec.orig || it.rec.name)];
  }

  async function bulkAdd(fileList) {
    const all = [...fileList];
    const read = await readImages(all);
    const notImages = all.filter(f => !read.some(r => r.orig === f.name)).map(f => f.name);
    if (!read.length) { toast('이미지 파일이 없어요'); return; }
    await waitImages();
    const dupes = [];
    // 한 번에 같은 이름이 여러 개 → 가장 최근에 수정한 파일만
    const latest = new Map();
    let olderSame = 0;
    for (const r of read) {
      const k = nfc(r.name).toLowerCase();
      const o = latest.get(k);
      if (o) olderSame++;
      if (!o || r.mod >= o.mod) latest.set(k, r);
    }
    const recs = [...latest.values()];
    // 이미 같은 이름의 이미지가 있으면 → 그림이 같으면 무시, 다르면 새 파일로 덮어쓰기 (복사해 둔 곳까지 전부)
    const swaps = [];
    const fresh = [];
    for (const rec of recs) {
      const olds = idsByName(rec.name);
      if (!olds.length) { fresh.push(rec); continue; }
      if (olds.every(id => hashOfId(id) === rec.hash)) { dupes.push(rec.name); continue; }
      rec.name = P.images[olds[0]].name; // 이름을 바꿔 넣었던 파일이면 그 이름 유지
      swaps.push({ rec, olds: olds.filter(id => hashOfId(id) !== rec.hash) });
    }
    if (swaps.length) {
      mutate(() => {
        registerImages(swaps.map(x => x.rec));
        for (const x of swaps) for (const old of x.olds) replaceRefs(old, x.rec.id);
      });
    }
    let good = [];
    const bad = [];
    for (const rec of fresh) {
      const r = parseName(rec.name);
      if (r.ok) {
        if (slotHashes(r).has(rec.hash)) dupes.push(rec.name);
        else good.push({ rec, ...r });
      } else bad.push({ rec, reason: r.reason, guess: guessName(rec.name) });
    }
    if (swaps.length) {
      const hit = new Set();
      for (const x of swaps) for (const q of P.parts) forEachId(q, id => { if (id === x.rec.id) hit.add(q); });
      const where = [...hit].map(q => q.name + (folderOfPart(q) ? `(📁${folderOfPart(q).name})` : ''));
      if (hit.size && !good.length) { ui.partId = [...hit][0].id; ui.folderId = null; renderParts(); renderEditor(); revealPart(ui.partId); }
      const msg = `같은 이름 ${swaps.length}장을 새 파일로 덮어썼어요` + (swaps.length <= 3 ? `: ${swaps.map(x => x.rec.orig).join(', ')}` : '') +
        (where.length ? ` → 레이어: ${where.join(', ')}` : '') +
        (olderSame ? ` · 한 번에 올린 같은 이름 중 예전 파일 ${olderSame}장은 건너뜀` : '');
      if (!good.length && !bad.length) { toast(msg + (dupes.length ? ` · 그대로인 ${dupes.length}장은 무시` : ''), 5000); return; }
      setTimeout(() => toast(msg, 4000), 5200);
    }
    const probs = groupProblems(good);
    if (probs.size) {
      good.forEach((g, i) => {
        if (probs.has(i)) bad.push({ rec: g.rec, reason: probs.get(i), guess: { part: g.part, dir: g.dir, variant: String(g.variant), anim: g.anim, animNum: null } });
      });
      good = good.filter((g, i) => !probs.has(i));
    }
    if (good.length) placeFiles(good, dupes.length);
    if (bad.length) openRenameDialog(bad, good.length, notImages, dupes);
    else if (!good.length && dupes.length) toast(`모두 이미 들어 있는 이미지라 무시했어요 (${dupes.length}장)`, 4000);
    else if (notImages.length) toast(`이미지가 아닌 파일 ${notImages.length}개는 건너뛰었어요`, 4000);
  }

  /** 양식이 틀린 파일의 바꿀 이름 추측 (팝업 기본값) */
  const GUESS_DIR = [
    ['down', ['정면', '앞', 'front', 'down', 'south']], ['up', ['후면', '뒤', 'back', 'up', 'north', 'rear']],
    ['left', ['좌측', '왼', '좌', 'left', 'west']], ['right', ['우측', '오른', '우', 'right', 'east']]
  ];
  const PART_WORDS = ['앞머리', '뒷머리', '옆머리', '앞치마', '오른손', '왼손'];
  function guessName(fileName) {
    const base = nfc(splitExt(nfc(fileName))[0]);
    const low = base.toLowerCase();
    const knownParts = [...new Set([...P.parts.map(p => p.name), ...PART_WORDS, ...PRESETS])].sort((a, b) => b.length - a.length);
    let part = knownParts.find(n => low.includes(n.toLowerCase())) || '';
    let rest = part ? low.split(part.toLowerCase()).join(' ') : low;
    // 애니메이션 이름
    let anim = '';
    const stNames = [...P.states.map(s => s.name), ...Object.values(STATE_ALIAS).flat()].sort((a, b) => b.length - a.length);
    const hit = stNames.find(n => rest.includes(n.toLowerCase()));
    if (hit) { const st = findStateByName(hit); anim = st ? st.name : hit; rest = rest.split(hit.toLowerCase()).join(' '); }
    const tokens = rest.split(/[^a-z0-9가-힣]+/).filter(Boolean);
    let dir = '';
    for (const [d, words] of GUESS_DIR) {
      if (words.some(w => (w.length >= 2 && rest.includes(w)) || tokens.includes(w))) { dir = d; break; }
    }
    const nums = rest.match(/\d+/g) || [];
    if (!part) {
      const first = base.split(/[_\-\s.]+/).filter(Boolean)[0] || '';
      if (first && !isNum(first) && !GUESS_DIR.some(([, ws]) => ws.includes(first.toLowerCase()))) part = first;
    }
    // 애니메이션 이름이 보이면: 숫자 2개 이상 = 파츠넘버·애니넘버, 1개 = 애니넘버
    // 안 보이면: 기본(정지) 이미지로 보고 첫 숫자 = 파츠넘버
    let variant = '1', animNum = '';
    if (anim && !isStillAnim(anim)) {
      if (nums.length >= 2) { variant = String(parseInt(nums[0], 10)); animNum = String(parseInt(nums[nums.length - 1], 10)); }
      else if (nums.length === 1) animNum = String(parseInt(nums[0], 10));
    } else {
      anim = '';
      if (nums.length) variant = String(parseInt(nums[0], 10));
    }
    return { part, dir, variant, anim, animNum };
  }

  // ── 양식 오류 팝업 ──────────────────────────────────────
  const renameDlg = $('#renameDlg');
  let renameRows = [];
  function existingNames() {
    return new Set(allFrames().map(f => f.name.toLowerCase()).filter(Boolean));
  }
  function openRenameDialog(bad, placedCount, notImages, dupes = []) {
    renameRows = bad;
    // 추측한 이름이 이미 있는 프레임이나 다른 줄과 겹치면 애니 넘버를 다음 번호로
    const taken = existingNames();
    for (const r of bad) {
      const s = rowState(r);
      if (s.ok && taken.has(s.newName.toLowerCase()) && r.guess.animNum !== '') r.guess.animNum = null;
      else if (s.ok) taken.add(s.newName.toLowerCase());
    }
    autoNumber(false);
    $('#rnTitle').textContent = `양식에 맞지 않는 파일 ${bad.length}개`;
    $('#rnIntro').innerHTML = (placedCount ? `양식에 맞는 <b>${placedCount}장</b>은 넣었어요. ` : '') +
      `아래 파일은 <b>${esc(FORMAT_TEXT)}</b> 양식이 아니라서 <b>넣지 않았어요</b>. 어떻게 이름을 바꿀지 정하면 그 이름으로 넣어 드려요.`;
    const extra = [];
    if (dupes.length) extra.push(`이미 들어 있는 이미지라 무시한 중복 ${dupes.length}장: ${dupes.slice(0, 6).join(', ')}${dupes.length > 6 ? ' 외' : ''}`);
    if (notImages.length) extra.push(`이미지가 아니라 제외: ${notImages.join(', ')}`);
    $('#rnNotImages').hidden = !extra.length;
    $('#rnNotImages').innerHTML = extra.map(esc).join('<br>');
    $('#rnParts').innerHTML = [...new Set([...P.parts.map(p => p.name), ...PRESETS])].map(n => `<option value="${esc(n)}">`).join('');
    $('#rnAnims').innerHTML = P.states.map(s => `<option value="${esc(s.name)}">`).join('');
    renderRenameRows();
    renameDlg.showModal();
  }
  function rowItem(r) {
    const g = r.guess;
    return { part: nfc(g.part), dir: g.dir, variant: nfc(g.variant), anim: nfc(g.anim), animNum: g.animNum == null ? '' : nfc(g.animNum) };
  }
  function rowState(r) {
    const it = rowItem(r);
    let err = '';
    if (!it.part) err = '파츠이름을 적어 주세요';
    else if (it.part.includes('_')) err = '파츠이름에 _를 쓸 수 없어요';
    else if (!DIR_TO_KO[it.dir]) err = '방향을 골라 주세요';
    else if (!isNum(it.variant)) err = '파츠넘버(숫자)를 적어 주세요';
    else if (isNum(it.anim) || it.anim.includes('_')) err = '애니메이션 이름에는 숫자만 쓰거나 _를 쓸 수 없어요';
    else if (it.animNum !== '' && !isNum(it.animNum)) err = '애니넘버는 숫자이거나 비워 두세요';
    else if (it.animNum !== '' && isStillAnim(it.anim)) err = '애니넘버를 쓰려면 애니메이션 이름이 필요해요 (비우면 기본 정지 이미지)';
    const ok = !err;
    const animNum = it.animNum === '' ? null : parseInt(it.animNum, 10);
    const newName = ok ? makeName(it.part, it.dir, parseInt(it.variant, 10), it.anim, animNum, splitExt(r.rec.name)[1]) : '';
    return { ok, err, newName, item: ok ? { part: it.part, dir: it.dir, variant: parseInt(it.variant, 10), anim: it.anim, animNum } : null,
      replaces: ok && existingNames().has(newName.toLowerCase()) };
  }
  function newCell(s) {
    if (!s.ok) return `<span class="need">${esc(s.err)}</span>`;
    return `→ <b>${esc(s.newName)}</b>` + (isStillAnim(s.item.anim) ? '<span class="static">기본(정지) 최종본</span>' : s.item.animNum === null ? '<span class="static">애니 없음(정지 이미지)</span>' : '') +
      (s.replaces ? '<span class="replace">같은 이름의 기존 프레임을 교체해요</span>' : '');
  }
  function renderRenameRows() {
    $('#rnRows').innerHTML = renameRows.map((r, i) => {
      const s = rowState(r), g = r.guess;
      return `<tr data-i="${i}" class="${r.skip ? 'skip' : s.ok ? '' : 'incomplete'}">
        <td><input type="checkbox" data-f="use" ${r.skip ? '' : 'checked'} aria-label="이 파일 넣기"></td>
        <td><img class="rn-thumb" src="${r.rec.data}" alt=""></td>
        <td class="rn-old"><span class="rn-name" title="${esc(r.rec.name)}">${esc(r.rec.name)}</span><small>${esc(r.reason)}</small></td>
        <td><input type="text" data-f="part" list="rnParts" value="${esc(g.part || '')}" placeholder="파츠이름" aria-label="파츠 이름"></td>
        <td><select data-f="dir" aria-label="방향"><option value="">방향</option>${DIRS.map(d => `<option value="${d}" ${g.dir === d ? 'selected' : ''}>${DIR_TO_KO[d]}</option>`).join('')}</select></td>
        <td><input type="number" data-f="variant" min="0" value="${esc(g.variant || '')}" placeholder="파츠" aria-label="파츠넘버" class="n"></td>
        <td><input type="text" data-f="anim" list="rnAnims" value="${esc(g.anim || '')}" placeholder="비우면 기본(정지)" aria-label="애니메이션 이름" class="anim"></td>
        <td><input type="number" data-f="animNum" min="0" value="${esc(g.animNum == null ? '' : g.animNum)}" placeholder="없음" aria-label="애니넘버 (비우면 정지 이미지)" class="n"></td>
        <td class="rn-new">${newCell(s)}</td>
      </tr>`;
    }).join('');
    updateRenameFooter();
  }
  function readyRows() {
    return renameRows.map((r, i) => ({ r, i, s: rowState(r) })).filter(x => !x.r.skip && x.s.ok);
  }
  function updateRenameFooter() {
    const use = renameRows.filter(r => !r.skip);
    const ready = readyRows();
    let warn = '';
    const missing = use.length - ready.length;
    if (missing) warn = `빈칸·오류가 남은 ${missing}개는 넣지 않아요`;
    const names = ready.map(x => x.s.newName.toLowerCase());
    const dup = names.filter((n, i) => names.indexOf(n) !== i);
    // 이미 있는 프레임과 합쳐서 정지/애니 섞임 검사
    const existing = allFrames().filter(f => f.info.ok).map(f => ({ ...f.info, name: f.name.toLowerCase() }));
    const incoming = ready.map(x => x.s.item);
    const replacedNames = new Set(names);
    const merged = [...existing.filter(e => !replacedNames.has(e.name)), ...incoming];
    const probs = groupProblems(merged);
    const off = merged.length - incoming.length;
    const rowProb = [...probs.keys()].filter(k => k >= off).map(k => [ready[k - off], probs.get(k)]);
    let block = false;
    if (dup.length) { warn = `같은 이름이 있어요: ${[...new Set(dup)].join(', ')} (애니 넘버를 바꿔 주세요)`; block = true; }
    else if (rowProb.length) {
      const [x, why] = rowProb[0];
      // 정지 이미지가 기존 애니를 대체하는 건 허용 (칸 전체 교체)
      if (!(x.s.item.animNum === null && /애니 넘버가 있는/.test(why))) { warn = `${x.r.rec.name}: ${why}`; block = true; }
    }
    $('#rnGo').textContent = `이름 바꿔서 넣기 (${ready.length}개)`;
    $('#rnGo').disabled = !ready.length || block;
    $('#rnZip').disabled = !ready.length;
    $('#rnWarn').textContent = warn;
  }
  function refreshRow(tr) {
    const r = renameRows[+tr.dataset.i];
    const s = rowState(r);
    tr.className = r.skip ? 'skip' : s.ok ? '' : 'incomplete';
    $('.rn-new', tr).innerHTML = newCell(s);
    updateRenameFooter();
  }
  /** 애니 넘버 매기기: force면 체크된 줄 전부, 아니면 null(자동 필요)인 줄만 */
  function autoNumber(force) {
    const used = {};
    for (const f of allFrames()) {
      if (!f.info.ok || f.info.animNum === null) continue;
      const k = slotKey(f.info.part, f.info.dir, f.info.variant, f.info.anim);
      used[k] = Math.max(used[k] || 0, f.info.animNum);
    }
    if (force) {
      // 다시 매길 줄들이 차지하던 번호는 비움
      for (const r of renameRows) if (!r.skip) {
        const it = rowItem(r);
        if (it.part && it.dir && isNum(it.variant) && !isStillAnim(it.anim)) used[slotKey(it.part, it.dir, it.variant, it.anim)] = used[slotKey(it.part, it.dir, it.variant, it.anim)] || 0;
      }
    }
    // 기본(정지) 이미지가 1번에 들어가는 칸은 2번부터
    const baseHolds = it => {
      if (!P.settings.baseFirst) return false;
      const part = P.parts.find(p => nfc(p.name).toLowerCase() === nfc(it.part).toLowerCase());
      const v = part && variantOf(part, parseInt(it.variant, 10));
      const st = findStateByName(it.anim);
      return !!(v && st && !noBaseOf(v, st.id, it.dir) && baseOf(part, it.dir, v));
    };
    for (const r of renameRows) {
      if (r.skip) continue;
      const it = rowItem(r);
      if (!isStillAnim(it.anim) && it.part && DIR_TO_KO[it.dir] && isNum(it.variant)) {
        const k = slotKey(it.part, it.dir, parseInt(it.variant, 10), it.anim);
        if (!used[k] && baseHolds(it)) used[k] = 1;
      }
    }
    for (const r of renameRows) {
      if (r.skip) continue;
      const it = rowItem(r);
      if (isStillAnim(it.anim)) { if (r.guess.animNum === null || force) r.guess.animNum = ''; continue; }
      if (!it.part || !it.dir || !isNum(it.variant)) continue;
      const k = slotKey(it.part, it.dir, parseInt(it.variant, 10), it.anim);
      if (force || r.guess.animNum === null) r.guess.animNum = String((used[k] || 0) + 1);
      if (isNum(r.guess.animNum)) used[k] = Math.max(used[k] || 0, parseInt(r.guess.animNum, 10));
    }
  }
  $('#rnRows').addEventListener('input', e => {
    const tr = e.target.closest('tr');
    if (!tr) return;
    const r = renameRows[+tr.dataset.i];
    const f = e.target.dataset.f;
    if (f === 'use') r.skip = !e.target.checked;
    else r.guess[f] = e.target.value;
    refreshRow(tr);
  });
  $('#rnApplyAll').addEventListener('click', () => {
    const vals = { part: $('#rnAllPart').value.trim(), dir: $('#rnAllDir').value, variant: $('#rnAllVariant').value.trim(), anim: $('#rnAllAnim').value.trim() };
    if (!Object.values(vals).some(Boolean)) { toast('적용할 값을 하나 이상 골라 주세요'); return; }
    for (const r of renameRows) {
      if (r.skip) continue;
      for (const k in vals) if (vals[k]) r.guess[k] = vals[k];
    }
    renderRenameRows();
  });
  $('#rnAutoNum').addEventListener('click', () => { autoNumber(true); renderRenameRows(); });
  $('#rnBase').addEventListener('click', () => {
    for (const r of renameRows) if (!r.skip) { r.guess.anim = ''; r.guess.animNum = ''; }
    renderRenameRows();
  });
  $('#rnNoAnim').addEventListener('click', () => {
    for (const r of renameRows) if (!r.skip) r.guess.animNum = '';
    renderRenameRows();
  });
  $('#rnSkip').addEventListener('click', () => { renameDlg.close(); toast(`${renameRows.length}개 파일은 넣지 않았어요`); renameRows = []; });
  $('#rnGo').addEventListener('click', () => {
    const all = readyRows().map(({ r, s }) => { r.rec.name = s.newName; return { rec: r.rec, ...s.item }; });
    if (!all.length) return;
    renameDlg.close();
    renameRows = [];
    const [items, dup] = dropSlotDuplicates(all);
    if (items.length) placeFiles(items, dup.length);
    else toast(`고른 칸에 이미 같은 이미지가 있어 모두 무시했어요 (${dup.length}장)`, 4000);
  });
  $('#rnZip').addEventListener('click', () => {
    const files = readyRows().map(({ r, s }) => {
      const bin = atob(r.rec.data.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { name: s.newName, data: bytes };
    });
    if (files.length) download(new Blob([ZipMaker.makeZip(files)], { type: 'application/zip' }), 'renamed_files.zip');
  });

  // ── 파츠 조작 ───────────────────────────────────────────
  function createPart(name) {
    const p = { id: 'p_' + uid(), name, visible: true, x: 0, y: 0, variants: [{ num: 1, frames: {} }], active: 1 };
    P.parts.unshift(p);
    return p;
  }
  function addPart(name) {
    mutate(() => {
      const p = createPart(name || '파츠 ' + (P.parts.length + 1));
      ui.partId = p.id; ui.folderId = null;
    });
    revealPart(ui.partId);
    const inp = $('#edName');
    if (inp && !name) { inp.focus(); inp.select(); }
  }
  /** 레이어 목록에서 그 파츠가 보이게: 접힌 폴더는 펼치고, 목록을 그 자리로 스크롤 */
  function revealPart(id) {
    const p = getPart(id);
    if (!p) return;
    const f = folderOfPart(p);
    if (f && f.open === false) { f.open = true; renderParts(); }
    const li = partList.querySelector(`.part-item[data-id="${id}"]`);
    if (!li) return;
    li.scrollIntoView({ block: 'nearest' });
    li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash');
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
    const order = [['base', 'down'], ['idle', 'down'], ...P.states.flatMap(s => DIRS.map(d => [s.id, d]))];
    const f = vf(p);
    for (const [s, d] of order) { const a = f[s] && f[s][d]; if (a && a.length && P.images[a[0]]) return P.images[a[0]].data; }
    return '';
  }
  function totalFrames(p) {
    let n = 0;
    forEachId(p, () => n++);
    return n;
  }
  function partLi(p, canUp, canDown, inFolder) {
    const src = firstImageOf(p);
    const by = p.visible ? hiddenBy(p) : null;
    const f = folderOfPart(p);
    const off = !p.visible || by || (f && !f.visible);
    const sel = p.id === ui.partId && !ui.folderId;
    return `<li class="part-item${sel ? ' selected' : ''}${off ? ' hidden-part' : ''}${inFolder ? ' in-folder' : ''}" draggable="true" data-id="${p.id}" tabindex="0" aria-selected="${sel}">
        <span class="drag-handle" aria-hidden="true">⋮⋮</span>
        ${src ? `<img class="part-thumb" src="${src}" alt="">` : '<span class="part-thumb"></span>'}
        <span class="part-name">${esc(p.name)}</span>${liveRules(p).some(r => ruleOn(p, r)) ? `<small class="or-badge" title="${esc(liveRules(p).filter(r => ruleOn(p, r)).map(r => ruleText(p, r)).join('\n'))}">↕ 순서 예외</small>` : ''}${by ? `<small class="hid-by" title="'${esc(by.name)}' 모양 ${by.active} 때문에 최종본에서 빠져 있어요">숨김</small>` : ''}
        ${p.variants.length > 1 ? `<button data-act="cyc" class="var-badge" title="모양 바꾸기 (${p.variants.map(v => v.num).join(', ')})" aria-label="모양 바꾸기, 지금 ${p.active}">#${p.active}</button>` : ''}
        <span class="part-count" title="전체 이미지 수">${totalFrames(p)}</span>
        <button data-act="vis" title="${p.visible ? '숨기기' : '보이기'}" aria-label="${p.visible ? '숨기기' : '보이기'}">${p.visible ? ICON.eye : ICON.eyeOff}</button>
        <button data-act="up" title="앞으로" aria-label="앞으로" ${canUp ? '' : 'disabled'}>${ICON.up}</button>
        <button data-act="down" title="뒤로" aria-label="뒤로" ${canDown ? '' : 'disabled'}>${ICON.down}</button>
      </li>`;
  }
  function renderParts() {
    if (!P.parts.length && !P.folders.length) {
      partList.innerHTML = '<li class="part-empty">아직 파츠가 없어요.<br>위의 버튼이나 이름 칩으로 추가하세요.</li>';
      return;
    }
    const items = layerItems();
    partList.innerHTML = items.map((it, k) => {
      const up = k > 0, down = k < items.length - 1;
      if (it.type === 'part') return partLi(it.p, up, down, false);
      const f = it.f, open = f.open !== false, sel = ui.folderId === f.id;
      return `<li class="folder-item${sel ? ' selected' : ''}${f.visible === false ? ' hidden-part' : ''}" data-fid="${f.id}" tabindex="0" aria-selected="${sel}" aria-expanded="${open}" title="클릭해서 폴더 선택 · 레이어를 여기로 끌어다 놓으면 폴더에 들어가요">
          <button data-act="fold" class="caret" title="${open ? '접기' : '펼치기'}" aria-label="${open ? '접기' : '펼치기'}">${open ? '▾' : '▸'}</button>
          <span class="ficon" aria-hidden="true">${open ? '📂' : '📁'}</span><span class="folder-name">${esc(f.name)}${!open && it.parts.length ? `<small class="folder-peek" title="접혀 있어요 — 누르면 펼쳐져요">${it.parts.map(p => esc(p.name)).join(', ')}</small>` : ''}</span>
          <span class="part-count" title="안에 있는 레이어 수">${it.parts.length}</span>
          <button data-act="fvis" title="${f.visible === false ? '폴더 보이기' : '폴더 숨기기'}" aria-label="${f.visible === false ? '폴더 보이기' : '폴더 숨기기'}">${f.visible === false ? ICON.eyeOff : ICON.eye}</button>
          <button data-act="fup" title="폴더를 앞으로" aria-label="폴더를 앞으로" ${up ? '' : 'disabled'}>${ICON.up}</button>
          <button data-act="fdown" title="폴더를 뒤로" aria-label="폴더를 뒤로" ${down ? '' : 'disabled'}>${ICON.down}</button>
        </li>` + (open ? (it.parts.length ? it.parts.map((p, j) => partLi(p, j > 0, j < it.parts.length - 1, true)).join('')
          : '<li class="folder-empty">비어 있어요 — 레이어를 끌어다 놓거나 파츠 편집의 「폴더」에서 고르세요</li>') : '');
    }).join('');
  }
  function moveLayer(kind, id, dir) {
    const items = layerItems();
    if (kind === 'part') {
      const p = getPart(id);
      if (p.folder) {
        const a = items.find(x => x.type === 'folder' && x.f.id === p.folder).parts, i = a.indexOf(p), j = i + dir;
        if (j < 0 || j >= a.length) return;
        [a[i], a[j]] = [a[j], a[i]];
      } else {
        const i = items.findIndex(x => x.type === 'part' && x.p === p), j = i + dir;
        if (j < 0 || j >= items.length) return;
        [items[i], items[j]] = [items[j], items[i]];
      }
    } else {
      const i = items.findIndex(x => x.type === 'folder' && x.f.id === id), j = i + dir;
      if (j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]];
      // 빈 폴더는 위치를 레이어 순서로 표현할 수 없어 P.folders 순서만 바꿈
    }
    applyItems(items);
  }
  /** 레이어를 폴더에 넣기 (폴더 맨 아래로) / 빼기(folderId = null) */
  function putInFolder(p, folderId) {
    const items = layerItems();
    const srcF = p.folder;
    // 지금 자리에서 빼기
    for (const it of items) if (it.type === 'folder') it.parts = it.parts.filter(q => q !== p);
    let at = items.findIndex(x => x.type === 'part' && x.p === p);
    if (at >= 0) items.splice(at, 1);
    p.folder = folderId || null;
    if (folderId) {
      const it = items.find(x => x.type === 'folder' && x.f.id === folderId);
      // 빈 폴더는 처음 넣는 레이어 자리로 옮겨서 앞뒤 순서가 바뀌지 않게
      if (!it.parts.length && at >= 0) {
        const fi = items.indexOf(it);
        items.splice(fi, 1);
        items.splice(fi < at ? at - 1 : at, 0, it);
      }
      // 원래 레이어 순서(앞뒤)를 지키며 넣음
      const before = P.parts.indexOf(p);
      const k = it.parts.findIndex(q => P.parts.indexOf(q) > before);
      if (k < 0) it.parts.push(p); else it.parts.splice(k, 0, p);
    } else {
      // 폴더에서 빼면 그 폴더 바로 아래(뒤)에 둠
      const k = items.findIndex(x => x.type === 'folder' && x.f.id === srcF);
      items.splice(k >= 0 ? k + 1 : 0, 0, { type: 'part', p });
    }
    applyItems(items);
  }
  function selectPart(id) { ui.partId = id; ui.folderId = null; ui.sel = null; renderParts(); renderEditor(); }
  function selectFolder(id) { ui.folderId = id; ui.sel = null; renderParts(); renderEditor(); }
  function deletePart(p, ask = true) {
    if (ask && totalFrames(p) && !confirm(`'${p.name}' 파츠를 삭제할까요?`)) return;
    mutate(() => {
      const i = P.parts.indexOf(p);
      P.parts.splice(i, 1);
      if (ui.partId === p.id) ui.partId = P.parts[Math.min(i, P.parts.length - 1)] ? P.parts[Math.min(i, P.parts.length - 1)].id : null;
    });
    toast(`'${p.name}' 레이어를 삭제했어요 (Ctrl+Z로 되돌리기)`);
  }
  function deleteFolder(F, withParts) {
    const mem = P.parts.filter(p => p.folder === F.id);
    if (!confirm(withParts ? `'${F.name}' 폴더와 안의 레이어 ${mem.length}개를 모두 지울까요?` : `'${F.name}' 폴더를 지울까요? 안의 레이어는 그대로 남아요.`)) return;
    mutate(() => {
      if (withParts) P.parts = P.parts.filter(p => p.folder !== F.id);
      else P.parts.forEach(p => { if (p.folder === F.id) p.folder = null; });
      P.folders = P.folders.filter(x => x !== F);
      if (ui.folderId === F.id) ui.folderId = null;
      if (!getPart(ui.partId)) ui.partId = P.parts[0] ? P.parts[0].id : null;
    });
    toast(withParts ? `'${F.name}' 폴더와 레이어 ${mem.length}개를 지웠어요 (Ctrl+Z로 되돌리기)` : '폴더를 지웠어요 (Ctrl+Z로 되돌리기)');
  }
  // 레이어 우클릭 메뉴
  const ctxMenu = document.createElement('div');
  ctxMenu.className = 'ctx-menu'; ctxMenu.hidden = true; ctxMenu.setAttribute('role', 'menu');
  document.body.appendChild(ctxMenu);
  let ctxTarget = null;
  const closeCtx = () => { ctxMenu.hidden = true; ctxTarget = null; };
  let ctxOpenedAt = 0;
  function openCtx(x, y, html, target) {
    ctxTarget = target; ctxOpenedAt = Date.now();
    ctxMenu.innerHTML = html;
    ctxMenu.hidden = false;
    const r = ctxMenu.getBoundingClientRect();
    ctxMenu.style.left = Math.min(x, innerWidth - r.width - 8) + 'px';
    ctxMenu.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
    ctxMenu.querySelector('button:not([disabled])').focus({ preventScroll: true });
  }
  partList.addEventListener('contextmenu', e => {
    const pli = e.target.closest('.part-item'), fli = e.target.closest('.folder-item');
    if (!pli && !fli) return;
    e.preventDefault();
    if (pli) {
      const p = getPart(pli.dataset.id);
      if (ui.partId !== p.id || ui.folderId) selectPart(p.id);
      openCtx(e.clientX, e.clientY, `<div class="ctx-title">${esc(p.name)}</div>
        <button role="menuitem" data-ctx="order">↕ 레이어 순서 예외…${liveRules(p).length ? ` <small>(${liveRules(p).length})</small>` : ''}</button>
        <button role="menuitem" class="danger" data-ctx="delPart">🗑 레이어 삭제</button>`, { part: p.id });
    } else {
      const f = getFolder(fli.dataset.fid);
      if (ui.folderId !== f.id) selectFolder(f.id);
      const n = P.parts.filter(p => p.folder === f.id).length;
      openCtx(e.clientX, e.clientY, `<div class="ctx-title">📁 ${esc(f.name)}</div>
        <button role="menuitem" class="danger" data-ctx="delFolder">🗑 폴더 삭제 <small>(안의 레이어는 남김)</small></button>
        ${n ? `<button role="menuitem" class="danger" data-ctx="delFolderAll">🗑 폴더와 레이어 ${n}개 모두 삭제</button>` : ''}`, { folder: f.id });
    }
  });
  ctxMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-ctx]');
    if (!b || !ctxTarget) return;
    const T = ctxTarget, act = b.dataset.ctx;
    closeCtx();
    if (act === 'delPart' && getPart(T.part)) deletePart(getPart(T.part));
    if (act === 'order' && getPart(T.part)) openOrderDlg(getPart(T.part));
    if (T.cell && getPart(T.cell.p.id)) {
      if (act === 'imgCopy') imgCopy(T.cell);
      if (act === 'pasteAfter') imgPaste(T.cell, 'after');
      if (act === 'pasteReplace') imgPaste(T.cell, 'replace');
      if (act === 'pasteEnd') imgPaste(T.cell, 'end');
    }
    if (act === 'delFolder' && getFolder(T.folder)) deleteFolder(getFolder(T.folder), false);
    if (act === 'delFolderAll' && getFolder(T.folder)) deleteFolder(getFolder(T.folder), true);
  });
  document.addEventListener('mousedown', e => { if (!ctxMenu.hidden && !ctxMenu.contains(e.target)) closeCtx(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ctxMenu.hidden) { e.stopPropagation(); closeCtx(); } }, true);
  // 메뉴를 연 직후에 늦게 도착하는 스크롤 이벤트로 바로 닫히지 않게
  window.addEventListener('scroll', () => { if (!ctxMenu.hidden && Date.now() - ctxOpenedAt > 250) closeCtx(); }, true);
  window.addEventListener('resize', closeCtx);
  function makeFolder() {
    const names = new Set(P.folders.map(f => f.name));
    let n = P.folders.length + 1;
    while (names.has('폴더 ' + n)) n++;
    return { id: 'f_' + uid(), name: '폴더 ' + n, visible: true, open: true, fo: {}, len: {} };
  }
  function addFolder() {
    let f;
    mutate(() => {
      f = makeFolder();
      P.folders.unshift(f);
      ui.folderId = f.id; ui.sel = null;
    });
    const inp = $('#fdName');
    if (inp) { inp.focus(); inp.select(); }
    toast('폴더를 만들었어요. 이름을 정하고, 레이어를 폴더 위로 끌어다 놓아 묶으세요', 4500);
  }
  $('#btnAddFolder').addEventListener('click', addFolder);
  partList.addEventListener('click', e => {
    const fli = e.target.closest('.folder-item');
    if (fli) {
      const f = getFolder(fli.dataset.fid);
      const act = (e.target.closest('button') || {}).dataset ? (e.target.closest('button') || { dataset: {} }).dataset.act : null;
      if (act === 'fold') { f.open = f.open === false; renderParts(); scheduleSave(); return; }
      if (act === 'fvis') { mutate(() => { f.visible = f.visible === false; }); return; }
      if (act === 'fup' || act === 'fdown') { mutate(() => moveLayer('folder', f.id, act === 'fup' ? -1 : 1), { editor: false }); return; }
      // 접힌 폴더를 누르면 펼쳐서 안의 레이어가 보이게
      if (f.open === false) { f.open = true; scheduleSave(); }
      if (ui.folderId !== f.id) selectFolder(f.id); else renderParts();
      return;
    }
    const li = e.target.closest('.part-item');
    if (!li) return;
    const id = li.dataset.id;
    const btn = e.target.closest('button');
    const p = getPart(id);
    if (btn) {
      const act = btn.dataset.act;
      if (act === 'cyc') {
        const i = p.variants.findIndex(v => v.num === p.active);
        mutate(() => { p.active = p.variants[(i + 1) % p.variants.length].num; });
        return;
      }
      if (act === 'vis') mutate(() => { p.visible = !p.visible; });
      if (act === 'up' || act === 'down') mutate(() => moveLayer('part', id, act === 'up' ? -1 : 1), { editor: false });
      return;
    }
    if (ui.partId !== id || ui.folderId) selectPart(id);
  });
  partList.addEventListener('dblclick', e => {
    if (e.target.closest('.folder-item') && !e.target.closest('button')) { const inp = $('#fdName'); if (inp) { inp.focus(); inp.select(); } }
  });
  partList.addEventListener('keydown', e => {
    const li = e.target.closest('.part-item, .folder-item');
    if (!li || e.target !== li) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
  });

  // 레이어 드래그: 순서 바꾸기 / 폴더에 넣기·빼기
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
  const clearPartMarks = () => partList.querySelectorAll('.drop-before,.drop-after,.drop-into').forEach(el => el.classList.remove('drop-before', 'drop-after', 'drop-into'));
  partList.addEventListener('dragover', e => {
    if (!dragPartId) return;
    e.preventDefault();
    clearPartMarks();
    const fli = e.target.closest('.folder-item');
    if (fli) {
      const r = fli.getBoundingClientRect();
      fli.classList.add(e.clientY < r.top + r.height * 0.3 ? 'drop-before' : 'drop-into');
      return;
    }
    const li = e.target.closest('.part-item');
    if (li && li.dataset.id !== dragPartId) {
      const r = li.getBoundingClientRect();
      li.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
    }
  });
  partList.addEventListener('drop', e => {
    if (!dragPartId) return;
    e.preventDefault();
    e.stopPropagation();
    const p = getPart(dragPartId);
    const fli = e.target.closest('.folder-item');
    if (fli) {
      const f = getFolder(fli.dataset.fid);
      if (fli.classList.contains('drop-into')) {
        if (p.folder !== f.id) { mutate(() => putInFolder(p, f.id)); toast(`'${p.name}'을(를) '${f.name}' 폴더에 넣었어요`); }
      } else {
        // 폴더 바로 위(앞)에, 폴더 밖으로
        mutate(() => {
          const items = layerItems();
          for (const it of items) if (it.type === 'folder') it.parts = it.parts.filter(q => q !== p);
          const at = items.findIndex(x => x.type === 'part' && x.p === p);
          if (at >= 0) items.splice(at, 1);
          p.folder = null;
          items.splice(items.findIndex(x => x.type === 'folder' && x.f.id === f.id), 0, { type: 'part', p });
          applyItems(items);
        });
      }
      return;
    }
    const li = e.target.closest('.part-item');
    if (!li || li.dataset.id === dragPartId) return;
    const before = li.classList.contains('drop-before');
    const target = getPart(li.dataset.id);
    const wasIn = p.folder;
    mutate(() => {
      // 놓은 자리의 레이어와 같은 폴더(또는 폴더 밖)로
      const from = P.parts.indexOf(p);
      P.parts.splice(from, 1);
      p.folder = target.folder || null;
      let to = P.parts.indexOf(target);
      if (!before) to++;
      P.parts.splice(to, 0, p);
    }, { editor: false });
    if (wasIn !== p.folder) toast(p.folder ? `'${p.name}'을(를) '${getFolder(p.folder).name}' 폴더에 넣었어요` : `'${p.name}'을(를) 폴더에서 뺐어요`);
  });

  // 파츠 프리셋 칩
  $('#partPresets').innerHTML = PRESETS.map(n => `<button data-name="${n}" title="'${n}' 파츠 추가">+ ${n}</button>`).join('');
  $('#partPresets').addEventListener('click', e => { const b = e.target.closest('button'); if (b) addPart(b.dataset.name); });
  $('#btnAddPart').addEventListener('click', () => addPart());
  $('#btnBulk').addEventListener('click', () => { fileTarget = 'bulk'; fileImages.click(); });

  // ── 렌더: 상태 탭 ───────────────────────────────────────
  const stateTabs = $('#stateTabs');
  const stateSettings = $('#stateSettings');
  function renderStates() {
    const anim = ui.mode === 'anim';
    stateTabs.innerHTML = P.states.map(s => `<button role="tab" data-id="${s.id}" aria-selected="${s.id === ui.stateId}"${s.still ? ' class="still-tab" title="애니메이션 없는 정지 최종본"' : ''}>${esc(s.name)}${s.still ? '<span class="still-tag">정지</span>' : ''}${s.key ? `<span class="key">${esc(keyLabel(s.key))}</span>` : ''}</button>`).join('') +
      (anim ? '<button class="add-tab" data-act="add" title="공격·점프 등 상태 추가" aria-label="상태 추가">+ 상태</button>' : '');
    const st = getState(ui.stateId);
    renderMotion(st);
    syncFps(st);
    $('#speedBox').hidden = !!st.still;
    if (st.still) {
      stateSettings.innerHTML = '<p class="still-note">애니메이션 이름·넘버가 없는 파일(<code>파츠이름_방향_파츠넘버</code>)이 모인 <b>정지 최종본</b>이에요. 파츠 편집에서 이 이미지를 <b>Ctrl+드래그</b>하면 애니메이션 칸에 복사돼요.</p>';
    } else if (st.builtin) {
      stateSettings.innerHTML = '';
    } else {
      stateSettings.innerHTML = `
        <label>이름 <input type="text" id="stName" value="${esc(st.name)}" maxlength="20"></label>
        <label>단축키 <button id="stKey" class="keycap" title="클릭 후 키를 누르세요">${st.key ? esc(keyLabel(st.key)) : '지정 안 됨'}</button></label>
        <label class="check"><input type="checkbox" id="stLoop" ${st.loop ? 'checked' : ''}> 키를 누르는 동안 반복</label>
        <button id="stDel" class="sm danger">상태 삭제</button>`;
    }
  }
  // ── 움직임 템플릿 패널 ──────────────────────────────────
  const motionPanel = $('#motionPanel');
  const fmtOff = o => !o || (!o[0] && !o[1]) ? '' : o[0] ? `${o[0]},${o[1]}` : String(o[1]);
  function parseOff(t) {
    t = nfc(t).replace(/\s+/g, '');
    if (!t) return [0, 0];
    const m = /^(-?\d+)(?:,(-?\d+))?$/.exec(t);
    if (!m) return null;
    return m[2] === undefined ? [0, +m[1]] : [+m[1], +m[2]];
  }
  let keepMotionDom = false;
  const motionOpen = {}; // 애니메이션별 패널 펼침 상태
  motionPanel.addEventListener('toggle', e => { motionOpen[ui.stateId] = e.target.open; }, true);
  function renderMotion(st) {
    if (keepMotionDom) { keepMotionDom = false; return; }
    if (st.still) { motionPanel.innerHTML = ''; return; }
    const m = st.motion || { on: false, n: 2, offs: {} };
    const open = st.id in motionOpen ? motionOpen[st.id] : !!m.on;
    const n = m.n || 2;
    const cols = [...Array(n).keys()];
    const manual = P.parts.filter(p => DIRS.some(d => { const a = vf(p)[st.id] && vf(p)[st.id][d]; return a && a.length; }));
    const noBase = P.parts.filter(p => !DIRS.some(d => baseOf(p, d)));
    const same = i => { const vals = P.parts.map(p => fmtOff(ownOffAt(m, p.id, i))); return vals.length && vals.every(v => v === vals[0]) ? vals[0] : ''; };
    const pRow = (p, inF) => `<tr class="${inF ? 'mt-in' : ''}${manual.includes(p) ? ' mt-manual" title="이 애니메이션에 직접 그린 프레임이 있어서 그 그림을 써요' : ''}"><th>${esc(p.name)}${manual.includes(p) ? ' <small>직접 그림</small>' : ''}</th>${cols.map(i => `<td><input data-p="${p.id}" data-i="${i}" value="${esc(fmtOff(ownOffAt(m, p.id, i)))}" placeholder="0" aria-label="${esc(p.name)} ${i + 1}프레임 이동"></td>`).join('')}</tr>`;
    const fRow = f => `<tr class="mt-folder" title="폴더 줄 값은 안의 레이어 모두에 더해져요"><th>📁 ${esc(f.name)}</th>${cols.map(i => `<td><input data-f="${f.id}" data-i="${i}" value="${esc(fmtOff(ownOffAt(m, f.id, i, true)))}" placeholder="0" aria-label="폴더 ${esc(f.name)} ${i + 1}프레임 이동"></td>`).join('')}</tr>`;
    motionPanel.innerHTML = `<details class="motion"${open ? ' open' : ''}>
      <summary><b>움직임 템플릿</b> <span class="mt-state ${m.on ? 'on' : ''}">${m.on ? '켜짐' : '꺼짐'}</span>
        <small>기본(정지) 이미지 + 파츠별 이동으로 '${esc(st.name)}'을(를) 모든 모양에 자동으로 만들어요</small></summary>
      <div class="mt-body">
        <div class="mt-top">
          <label class="check"><input type="checkbox" id="mtOn" ${m.on ? 'checked' : ''}> 이 애니메이션을 템플릿으로 자동 생성</label>
          <label>프레임 수 <input type="number" id="mtN" min="1" max="24" value="${n}"></label>
          <button type="button" class="sm" id="mtPreset" title="2프레임: 2번째 프레임에서 하체를 뺀 파츠가 1px 아래로">숨쉬기 예시 넣기</button>
          <button type="button" class="sm danger" id="mtClear">이동값 비우기</button>
        </div>
        <p class="mt-hint">칸의 숫자 = 위아래 이동 px (<b>1</b> = 1px 아래, <b>-1</b> = 위). 좌우도 옮기려면 <b>x,y</b> (예: <b>1,-1</b>). 빈칸 = 그대로.
          📁 폴더 줄에 적은 값은 그 폴더 안 레이어 모두에 더해져요. 특정 프레임만 다른 그림(눈 깜빡임 등)은 레이어 편집에서 그 프레임 칸에 그림을 놓으면 돼요.</p>
        <div class="mt-wrap"><table class="mt-table">
          <thead><tr><th>파츠</th>${cols.map(i => `<th>${i + 1}</th>`).join('')}</tr></thead>
          <tbody>
            <tr class="mt-all"><th title="입력하면 모든 파츠에 같은 값">전체</th>${cols.map(i => `<td><input data-p="*" data-i="${i}" value="${esc(same(i))}" placeholder="0" aria-label="전체 ${i + 1}프레임 이동"></td>`).join('')}</tr>
            ${layerItems().map(it => it.type === 'folder' ? fRow(it.f) + it.parts.map(p => pRow(p, true)).join('') : pRow(it.p, false)).join('')}
          </tbody></table></div>
        ${m.on && noBase.length ? `<p class="mt-warn">기본(정지) 이미지가 없는 파츠는 템플릿이 적용되지 않아요: ${noBase.map(p => esc(p.name)).join(', ')}</p>` : ''}
      </div></details>`;
  }
  const ensureMotion = st => (st.motion = st.motion || { on: false, n: 2, offs: {} });
  motionPanel.addEventListener('change', e => {
    const st = getState(ui.stateId);
    const t = e.target;
    if (t.id === 'mtOn') {
      mutate(() => { const m = ensureMotion(st); m.on = t.checked; });
      if (t.checked) toast(`'${st.name}': 직접 그린 프레임이 없는 파츠는 기본(정지) 이미지로 자동 생성해요`, 4000);
      return;
    }
    if (t.id === 'mtN') { mutate(() => { ensureMotion(st).n = clamp(parseInt(t.value, 10) || 1, 1, 24); }); return; }
    if (t.dataset.f) {
      const o = parseOff(t.value);
      if (!o) { toast('숫자 하나(위아래) 또는 x,y 형식으로 적어 주세요'); renderMotion(st); return; }
      const i = +t.dataset.i;
      t.value = fmtOff(o);
      keepMotionDom = true;
      mutate(() => {
        const m = ensureMotion(st);
        m.foffs = m.foffs || {};
        const a = m.foffs[t.dataset.f] = m.foffs[t.dataset.f] || [];
        while (a.length <= i) a.push([0, 0]);
        a[i] = o;
      });
      return;
    }
    if (t.dataset.p) {
      const o = parseOff(t.value);
      if (!o) { toast('숫자 하나(위아래) 또는 x,y 형식으로 적어 주세요'); renderMotion(st); return; }
      const i = +t.dataset.i;
      // 표를 다시 그리지 않음 (Tab으로 다음 칸 이동이 끊기지 않게)
      t.value = fmtOff(o);
      if (t.dataset.p === '*') motionPanel.querySelectorAll(`input[data-i="${i}"]`).forEach(x => { x.value = fmtOff(o); });
      keepMotionDom = true;
      mutate(() => {
        const m = ensureMotion(st);
        m.offs = m.offs || {};
        for (const p of (t.dataset.p === '*' ? P.parts : [getPart(t.dataset.p)])) {
          const a = m.offs[p.id] = m.offs[p.id] || [];
          while (a.length <= i) a.push([0, 0]);
          a[i] = o;
        }
      });
    }
  });
  motionPanel.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
  motionPanel.addEventListener('click', e => {
    const st = getState(ui.stateId);
    if (e.target.id === 'mtPreset') {
      const lower = /하의|바지|치마|신발|다리|발|그림자/;
      mutate(() => {
        const m = ensureMotion(st);
        m.on = true; m.n = 2; m.offs = {}; m.foffs = {};
        for (const p of P.parts) m.offs[p.id] = lower.test(p.name) ? [[0, 0], [0, 0]] : [[0, 0], [0, 1]];
        if (st.fps > 4) st.fps = 3;
      });
      toast('숨쉬기 예시: 2번째 프레임에서 하체를 뺀 파츠가 1px 내려가요. 표에서 자유롭게 고치세요', 4500);
    }
    if (e.target.id === 'mtClear') mutate(() => { const m = ensureMotion(st); m.offs = {}; m.foffs = {}; });
  });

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
        P.parts.forEach(p => p.variants.forEach(v => delete v.frames[st.id]));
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

  // ── 애니메이션별 속도 ───────────────────────────────────
  const FPS_STEPS = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 40, 60];
  const fpsIdx = v => { let k = 0; FPS_STEPS.forEach((x, i) => { if (Math.abs(x - v) < Math.abs(FPS_STEPS[k] - v)) k = i; }); return k; };
  function syncFps(st) {
    $('#stateFps').value = st.fps;
    $('#fpsRange').value = fpsIdx(st.fps);
    $('#fpsMs').textContent = `한 프레임 ${Math.round(1000 / st.fps)}ms`;
    $('#fpsDown').disabled = st.fps <= FPS_STEPS[0];
    $('#fpsUp').disabled = st.fps >= FPS_STEPS[FPS_STEPS.length - 1];
  }
  // 재생 중 속도를 바꿔도 지금 프레임에서 이어지게
  function applyFps(st, v) {
    v = clamp(Math.round(v * 2) / 2 || 0.5, 0.5, 60);
    if (ui.t && st.fps) ui.t = ui.t * st.fps / v;
    st.fps = v;
    return v;
  }
  function commitFps(v, from) {
    const st = getState(ui.stateId);
    if (from != null) st.fps = from; // 드래그 중 미리 바꾼 값을 되돌린 뒤 한 번에 기록(되돌리기 1번)
    mutate(() => { applyFps(st, v); }, { editor: false });
    syncFps(st);
  }
  $('#stateFps').addEventListener('change', e => commitFps(parseFloat(e.target.value) || 1));
  let fpsDragFrom = null;
  $('#fpsRange').addEventListener('input', e => {
    const st = getState(ui.stateId);
    if (fpsDragFrom == null) fpsDragFrom = st.fps;
    applyFps(st, FPS_STEPS[+e.target.value]);
    $('#stateFps').value = st.fps;
    $('#fpsMs').textContent = `한 프레임 ${Math.round(1000 / st.fps)}ms`;
  });
  $('#fpsRange').addEventListener('change', e => { const from = fpsDragFrom; fpsDragFrom = null; commitFps(FPS_STEPS[+e.target.value], from); });
  $('#fpsDown').addEventListener('click', () => { const st = getState(ui.stateId); const lower = FPS_STEPS.filter(x => x < st.fps - 0.01); if (lower.length) commitFps(lower[lower.length - 1]); });
  $('#fpsUp').addEventListener('click', () => { const st = getState(ui.stateId); const up = FPS_STEPS.find(x => x > st.fps + 0.01); if (up) commitFps(up); });

  // ── 렌더: 파츠 편집 ─────────────────────────────────────
  const editor = $('#editor');
  let pendingSnap = null;
  // 편집기에서 다루는 상태: 미리보기 탭 = 기본(정지), 애니메이션 탭 = 고른 애니메이션
  const edSid = () => ui.mode === 'anim' ? ui.stateId : 'base';
  const animStates = () => P.states.filter(s => !s.still);
  const SM_ICON = k => ICON[k].replace('<svg', '<svg width="13" height="13"');
  function renderEditor() {
    const f = getFolder(ui.folderId);
    if (f) {
      if (getState(ui.stateId).still) { renderFolderEdit(f); return; }
      renderFolderAnim(f);
      editor.insertAdjacentHTML('beforeend', `<details class="layer-set" id="folderSet"${ui.layerSetOpen ? ' open' : ''}><summary><b>폴더 설정</b> <small>이름 · 보이기 · 안의 레이어</small></summary>${folderEditHTML(f).replace(/<div class="card-head">[\s\S]*?<\/div>/, '<div class="fd-del-row"><button id="fdDel" class="sm danger" title="폴더만 지우고 안의 레이어는 남겨요">폴더 삭제</button></div>').replace(/<label class="sr-only" for="fdName">[^<]*<\/label>\s*<input[^>]*id="fdName"[^>]*>/, '')}</details>`);
      $('#folderSet').addEventListener('toggle', e => { ui.layerSetOpen = e.target.open; });
      return;
    }
    const p = selPart();
    if (!p) {
      editor.innerHTML = `<div class="card-head"><h2>${ui.mode === 'anim' ? '애니메이션 편집' : '파츠 편집'}</h2></div>
        <div class="empty">왼쪽에서 파츠나 폴더를 ${ui.mode === 'anim' ? '선택' : '추가하거나 선택'}하세요.<br><br>
        <button class="primary" id="edAddFirst">+ 첫 파츠 만들기</button></div>`;
      if ($('#edAddFirst')) $('#edAddFirst').onclick = () => addPart('머리');
      return;
    }
    const variants = `<div class="state-pill">모양 (파츠넘버):
        <div class="tabs" id="edVariants">${p.variants.map(v => `<button data-num="${v.num}" aria-selected="${v.num === p.active}" title="모양 ${v.num}${v.num === p.active ? ' (최종본에 사용 중)' : ''}">${v.num}</button>`).join('')}<button data-act="addv" class="add-tab" title="새 모양 추가">+ 모양</button></div>
        ${p.variants.length > 1 ? `<button id="edDelV" class="sm danger" title="모양 ${p.active} 삭제">모양 ${p.active} 삭제</button>` : ''}
      </div>`;
    if (ui.mode === 'anim') {
      const st = getState(ui.stateId);
      const f0 = folderOfPart(p);
      const setOpen = ui.layerSetOpen ? ' open' : '';
      editor.innerHTML = `
        <div class="card-head"><h2>애니메이션 편집</h2>
          <div class="btn-group">
            <button id="edDup" class="sm" title="파츠 복제">${SM_ICON('copy')} 복제</button>
            <button id="edDel" class="sm danger" title="파츠 삭제">${SM_ICON('trash')} 삭제</button>
          </div></div>
        <p class="ed-sub"><b>${esc(p.name)}</b> 레이어${f0 ? ` · 📁 ${esc(f0.name)} 폴더 안 (폴더 움직임이 함께 더해져요)` : ''}</p>
        ${variants}
        <div class="state-pill">애니메이션:
          <div class="tabs" id="edStates">${P.states.map(s => `<button data-id="${s.id}" aria-selected="${s.id === st.id}"${s.still ? ' class="still-tab" title="애니메이션 없는 정지 이미지 (애니 1번에 자동으로 붙어요)"' : ''}>${esc(s.name)}${s.still ? ' <small>정지</small>' : ''}</button>`).join('')}</div>
        </div>
        ${st.still ? '<p class="ed-sub">기본(정지) 이미지 — 애니메이션 1번 프레임에 자동으로 붙어요.</p>' : renderBaseStrip(p)}
        ${DIRS.map(d => renderSector(p, st, d)).join('')}
        ${renderOrderRules(p)}
        <details class="layer-set" id="layerSet"${setOpen}>
          <summary><b>레이어 설정</b> <small>이름 · 보이기 · 위치 · 폴더 · 모양별 숨김 규칙 · 파일 일괄 업로드</small></summary>
          <div class="ed-top">
            <label class="sr-only" for="edName">파츠 이름</label>
            <input type="text" id="edName" value="${esc(p.name)}" maxlength="30" spellcheck="false">
            <label class="check"><input type="checkbox" id="edVis" ${p.visible ? 'checked' : ''}> 보이기</label>
          </div>
          <div class="ed-meta">
            <label title="파츠 이미지를 그릴 위치 (캔버스 왼쪽 위 기준)">위치 X <input type="number" id="edX" value="${p.x}" step="1"></label>
            <label>Y <input type="number" id="edY" value="${p.y}" step="1"></label>
            <label title="레이어를 묶을 폴더">폴더 <select id="edFolder"><option value="">없음</option>${P.folders.map(x => `<option value="${x.id}" ${p.folder === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="__new">+ 새 폴더…</option></select></label>
          </div>
          ${renderHideRules(p)}
          <div class="bulk-drop" id="bulkDrop" tabindex="0" role="button">
            <b>파일 일괄 업로드</b> — 여기에 놓거나 클릭<br>
            <code>파츠이름_방향_파츠넘버_애니메이션이름_애니넘버</code><br>
            애니메이션 이름·넘버를 빼면(<code>파츠이름_방향_파츠넘버</code>) 기본(정지) 이미지로 들어가요
          </div>
        </details>`;
      $('#layerSet').addEventListener('toggle', e => { ui.layerSetOpen = e.target.open; });
      return;
    }
    const st = getState('base');
    editor.innerHTML = `
      <div class="card-head"><h2>파츠 편집</h2>
        <div class="btn-group">
          <button id="edDup" class="sm" title="파츠 복제">${SM_ICON('copy')} 복제</button>
          <button id="edDel" class="sm danger" title="파츠 삭제">${SM_ICON('trash')} 삭제</button>
        </div></div>
      <div class="ed-top">
        <label class="sr-only" for="edName">파츠 이름</label>
        <input type="text" id="edName" value="${esc(p.name)}" maxlength="30" spellcheck="false">
        <label class="check"><input type="checkbox" id="edVis" ${p.visible ? 'checked' : ''}> 보이기</label>
      </div>
      <div class="ed-meta">
        <label title="파츠 이미지를 그릴 위치 (캔버스 왼쪽 위 기준)">위치 X <input type="number" id="edX" value="${p.x}" step="1"></label>
        <label>Y <input type="number" id="edY" value="${p.y}" step="1"></label>
        <label title="레이어를 묶을 폴더">폴더 <select id="edFolder"><option value="">없음</option>${P.folders.map(x => `<option value="${x.id}" ${p.folder === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="__new">+ 새 폴더…</option></select></label>
      </div>
      ${variants}
      ${renderHideRules(p)}
      ${renderOrderRules(p)}
      <div class="bulk-drop" id="bulkDrop" tabindex="0" role="button">
        <b>파일 일괄 업로드</b> — 여기에 놓거나 클릭<br>
        <code>파츠이름_방향_파츠넘버_애니메이션이름_애니넘버</code><br>
        애니메이션 이름·넘버를 빼면(<code>파츠이름_방향_파츠넘버</code>) 기본(정지) 이미지로 들어가요
      </div>
      <p class="ed-sub"><b>기본(정지) 이미지</b> — 애니메이션 프레임은 위의 <b>[애니메이션]</b> 탭에서 편집해요.</p>
      ${DIRS.map(d => renderSector(p, st, d)).join('')}`;
  }
  // 미리보기 탭: 폴더 설정
  function renderFolderEdit(f) { editor.innerHTML = folderEditHTML(f); }
  function folderEditHTML(f) {
    const mem = P.parts.filter(p => p.folder === f.id), rest = P.parts.filter(p => p.folder !== f.id);
    return `
      <div class="card-head"><h2>폴더 편집</h2>
        <button id="fdDel" class="sm danger" title="폴더만 지우고 안의 레이어는 남겨요">${SM_ICON('trash')} 폴더 삭제</button></div>
      <div class="ed-top">
        <label class="sr-only" for="fdName">폴더 이름</label>
        <input type="text" id="fdName" value="${esc(f.name)}" maxlength="30" spellcheck="false">
        <label class="check"><input type="checkbox" id="fdVis" ${f.visible !== false ? 'checked' : ''}> 보이기</label>
      </div>
      <p class="ed-sub">안에 있는 레이어 (${mem.length})</p>
      <div class="fd-members">${mem.map(p => `<span class="fd-chip">${esc(p.name)}<button data-act="fdout" data-id="${p.id}" aria-label="${esc(p.name)} 폴더에서 빼기" title="폴더에서 빼기">×</button></span>`).join('') || '<em class="ed-sub">아직 없어요</em>'}</div>
      ${rest.length ? `<select id="fdAdd" aria-label="폴더에 레이어 넣기"><option value="">+ 레이어 넣기</option>${rest.map(p => `<option value="${p.id}">${esc(p.name)}${p.folder ? ` (지금 ${esc(getFolder(p.folder).name)})` : ''}</option>`).join('')}</select>` : ''}
      <p class="hint">레이어 목록에서 레이어를 <b>폴더 위로 끌어다 놓아도</b> 들어가요. 폴더를 고른 채 <b>애니메이션</b>을 고르면, 프레임마다 위치를 정해 안의 레이어를 <b>한꺼번에</b> 움직일 수 있어요.</p>`;
  }
  // 애니메이션 탭: 폴더 움직임 (프레임 수 + 프레임별 위치)
  const foldCanvas = document.createElement('canvas');
  function renderFolderAnim(f) {
    const st = getState(ui.stateId);
    const mem = P.parts.filter(p => p.folder === f.id);
    const only = new Set(mem.map(p => p.id));
    // 칸 수 = 폴더에 정한 프레임 수와 안의 레이어 프레임 수 중 큰 값
    const memMax = Math.max(0, ...DIRS.flatMap(d => mem.map(p => partFrames(p, st.id, d).ids.length)));
    const len = Math.max(folderLen(f, st.id), memMax);
    const rows = DIRS.map(d => {
      const slots = [...Array(len).keys()].map(i => {
        const src = mem.length ? compose(st.id, d, i, foldCanvas, only).toDataURL() : '';
        const o = (f.fo && f.fo[st.id] && f.fo[st.id][d] && f.fo[st.id][d][i]) || null;
        const sel = ui.sel && ui.sel.folder === f.id && ui.sel.sid === st.id && ui.sel.dir === d && ui.sel.i === i;
        return `<div class="fslot${sel ? ' sel' : ''}" data-fi="${i}" tabindex="0" role="button" title="${i + 1}번 프레임 — 클릭해서 폴더 위치 조정">
          ${src ? `<img src="${src}" alt="">` : ''}<span class="no">${i + 1}</span>${offBadge(o)}</div>`;
      }).join('');
      return `<div class="sector folder-sector" data-dir="${d}">
        <div class="sector-head"><b>${DIR_LABEL[d]}</b><span class="cnt">${DIR_SUB[d]} · ${len}프레임</span></div>
        ${len ? `<div class="fslots">${slots}</div>` : '<p class="mslot-hint" style="padding:10px">폴더에 레이어를 넣으면 칸이 생겨요</p>'}
        ${fposPanel(null, st, d, len, false, f)}</div>`;
    }).join('');
    editor.innerHTML = `
      <div class="card-head"><h2>애니메이션 편집</h2></div>
      <div class="ed-meta"><label>📁 폴더 이름 <input type="text" id="fdName" value="${esc(f.name)}" maxlength="30"></label></div>
      <p class="ed-sub">안의 레이어 ${mem.length}개(${mem.map(p => esc(p.name)).join(', ') || '없음'})가 같이 움직여요</p>
      <div class="state-pill">애니메이션:
        <div class="tabs" id="edStates">${animStates().map(s => `<button data-id="${s.id}" aria-selected="${s.id === st.id}">${esc(s.name)}</button>`).join('')}</div>
      </div>
      <div class="ed-meta">
        <label title="안의 레이어 프레임보다 길게 움직이고 싶을 때 늘리세요. 레이어 그림이 모자라면 처음부터 반복돼요">프레임 수 <input type="number" id="fdLen" min="${memMax}" max="120" value="${len}"></label>
        ${memMax ? `<small class="muted">레이어 프레임 ${memMax}개</small>` : ''}
        ${f.fo && f.fo[st.id] || f.len && f.len[st.id] ? '<button class="sm danger" id="fdClearMove">이 애니메이션 폴더 움직임 비우기</button>' : ''}
      </div>
      <p class="hint">프레임 칸을 클릭하고 위치를 옮기면 그 프레임에서 폴더 안 레이어가 <b>모두 같이</b> 움직여요. 각 레이어는 자기 프레임 그림(없으면 기본 이미지)을 그대로 쓰고, 레이어별 위치값은 여기에 더해져요.</p>
      ${rows}`;
  }
  function renderHideRules(p) {
    const v = activeV(p);
    const rules = (v.hides || []).filter(h => getPart(h.part));
    const by = p.visible ? hiddenBy(p) : null;
    const others = P.parts.filter(q => q !== p);
    const has = (id, n) => rules.some(h => h.part === id && (h.v || 0) === n);
    const opts = others.map(q => `<optgroup label="${esc(q.name)}">
        ${has(q.id, 0) ? '' : `<option value="${q.id}|0">${esc(q.name)} (모든 모양)</option>`}
        ${q.variants.filter(x => !has(q.id, x.num)).map(x => `<option value="${q.id}|${x.num}">${esc(q.name)} 모양 ${x.num}</option>`).join('')}
      </optgroup>`).join('');
    return `<div class="hide-rules">
      ${by ? `<p class="hid-note">지금 <b>${esc(by.name)}</b> 모양 ${by.active} 때문에 이 파츠는 최종본에서 빠져 있어요.</p>` : ''}
      <div class="hr-line"><span>모양 ${v.num}일 때 숨길 파츠:</span>
        ${rules.map((h, i) => { const q = getPart(h.part); return `<span class="hr-chip">${esc(q.name)} ${h.v ? h.v : '(전체)'}<button data-act="hrdel" data-k="${(v.hides || []).indexOf(h)}" aria-label="${esc(q.name)} 숨김 규칙 삭제">×</button></span>`; }).join('') || '<em>없음</em>'}
        ${others.length ? `<select id="hrAdd" aria-label="숨길 파츠 추가"><option value="">+ 숨길 파츠</option>${opts}</select>` : ''}
      </div></div>`;
  }
  function addOrderRule(p, r) {
    const key = x => absPos(x) ? '#abs' : x.target;
    mutate(() => {
      // 같은 모양·같은 방향의 예외는 새 것으로 교체
      p.orderRules = (p.orderRules || []).filter(x => !((x.v || 0) === r.v && x.dirs.some(d => r.dirs.includes(d)) && (key(x) === key(r) || absPos(r) || absPos(x))));
      if (!r.v) p.orderRules = p.orderRules.filter(x => !(key(x) === key(r) && x.dirs.some(d => r.dirs.includes(d))));
      p.orderRules.push(r);
    });
    toast(ruleText(p, r), 4500);
  }
  /** 이 파츠(모양 v)를 조건으로 쓰는 2버전이 있는 파츠들 */
  function altUsersOf(p, v) {
    return P.parts.filter(q => q !== p && q.variants.some(x => Object.values(x.alts || {}).some(ds => Object.values(ds).some(fr => Object.values(fr).some(l => l.some(a => [a, ...(a.with || [])].some(x => x.part === p.id && (!v || !x.v || x.v === v))))))));
  }
  // 레이어 우클릭 → 순서 예외 창
  const orDlg = $('#orDlg');
  let orPart = null;
  function openOrderDlg(p) {
    orPart = p;
    const others = P.parts.filter(q => q !== p);
    $('#odTitle').textContent = `레이어 순서 예외 — ${p.name}`;
    $('#odV').innerHTML = `<option value="0">모든 모양</option>` + p.variants.map(v => `<option value="${v.num}"${v.num === p.active && p.variants.length > 1 ? ' selected' : ''}>모양 ${v.num}${v.num === p.active ? ' (지금)' : ''}</option>`).join('');
    $('#odDirs').innerHTML = DIRS.map(d => `<label class="od-dir"><input type="checkbox" name="odDir" value="${d}"><span>${DIR_NM[d]}</span></label>`).join('');
    $('#odPos').innerHTML = `<label class="od-pos"><input type="radio" name="odPos" value="top" checked><span>⬆ 맨 앞</span></label>
      <label class="od-pos"><input type="radio" name="odPos" value="bottom"><span>⬇ 맨 뒤</span></label>
      ${others.length ? `<label class="od-pos"><input type="radio" name="odPos" value="front"><span>기준 앞</span></label>
      <label class="od-pos"><input type="radio" name="odPos" value="behind"><span>기준 뒤</span></label>
      <select id="odTarget" aria-label="기준 파츠" disabled>${others.map(q => `<option value="${q.id}">${esc(q.name)}</option>`).join('')}</select>` : ''}`;
    $('#odNote').value = '';
    orRender();
    orDlg.showModal();
  }
  function orRender() {
    const p = orPart, v = +$('#odV').value;
    const pos = (orDlg.querySelector('input[name=odPos]:checked') || {}).value;
    if ($('#odTarget')) $('#odTarget').disabled = absPos({ pos });
    const users = altUsersOf(p, v);
    $('#odAlt').innerHTML = users.length ? `<b>2버전 사용</b> <small>이 파츠를 조건으로 2버전을 쓰는 파츠예요. 이 예외가 걸리는 방향에서 어떤 그림을 쓸지 골라 주세요.</small>
      ${users.map(q => `<label class="od-alt"><span>${esc(q.name)}</span><select data-alt="${q.id}"><option value="keep">2버전 그대로</option><option value="v1">1버전 사용</option></select></label>`).join('')}` : '';
    const rules = liveRules(p);
    $('#odList').innerHTML = rules.length ? `<b>지금 있는 예외</b>${rules.map(r => `<div class="od-rule${ruleOn(p, r) ? '' : ' off'}"><span>${esc(ruleText(p, r))}${r.note ? ` <small>— ${esc(r.note)}</small>` : ''}</span><button type="button" class="sm" data-odel="${p.orderRules.indexOf(r)}" aria-label="예외 삭제">삭제</button></div>`).join('')}` : '';
  }
  orDlg.addEventListener('change', e => { if (e.target.name === 'odPos' || e.target.id === 'odV') orRender(); });
  orDlg.addEventListener('click', e => {
    const del = e.target.closest('[data-odel]');
    if (del) { mutate(() => { orPart.orderRules.splice(+del.dataset.odel, 1); }); orRender(); return; }
    if (e.target.id === 'odCancel') { orDlg.close(); return; }
    if (e.target.id !== 'odApply') return;
    const dirs = [...orDlg.querySelectorAll('input[name=odDir]:checked')].map(x => x.value);
    if (!dirs.length) { toast('방향을 하나 이상 골라 주세요'); return; }
    const pos = orDlg.querySelector('input[name=odPos]:checked').value;
    const alt = {};
    orDlg.querySelectorAll('[data-alt]').forEach(s => { if (s.value === 'v1') alt[s.dataset.alt] = 'v1'; });
    const r = { v: +$('#odV').value, dirs, pos, target: absPos({ pos }) ? null : $('#odTarget').value, note: $('#odNote').value.trim() };
    if (Object.keys(alt).length) r.alt = alt;
    addOrderRule(orPart, r);
    orDlg.close();
  });
  function renderOrderRules(p) {
    const rules = liveRules(p);
    const others = P.parts.filter(q => q !== p);
    if (!others.length) return '';
    const chips = rules.map(r => `<span class="hr-chip or-chip${ruleOn(p, r) ? '' : ' off'}" title="${esc(ruleText(p, r))}${r.note ? ' — ' + esc(r.note) : ''}${ruleOn(p, r) ? '' : ' (지금 쓰는 모양이 아니라 적용 안 됨)'}">
        ${r.dirs.map(d => DIR_NM[d]).join('·')}: ${esc(ruleWhere(r))} <small>${r.v ? '모양 ' + r.v : '모든 모양'}</small>${r.note ? ' 📝' : ''}
        <button data-act="ordel" data-k="${p.orderRules.indexOf(r)}" aria-label="순서 예외 삭제">×</button></span>`).join('');
    return `<details class="order-rules"${rules.length ? ' open' : ''}>
      <summary><b>방향별 레이어 순서 예외</b> <small>(${rules.length}) 한 방향에서만 앞뒤가 바뀌는 경우 — 최종본에 반영되고 공유 패키지에 AI용 주석으로 남아요</small></summary>
      <div class="hr-line">${chips || '<em>없음</em>'}</div>
      <div class="or-add">
        <select id="orV" aria-label="적용할 모양">
          <option value="0">${esc(p.name)} 모든 모양</option>
          ${p.variants.map(v => `<option value="${v.num}">${esc(p.name)} 모양 ${v.num}만</option>`).join('')}
        </select>
        <span class="or-dirs">${DIRS.map(d => `<label class="check"><input type="checkbox" name="orDir" value="${d}"${d === 'up' ? ' checked' : ''}> ${DIR_NM[d]}</label>`).join('')}</span>
        <span>일 때</span>
        <select id="orTarget" aria-label="기준 파츠">${others.map(q => `<option value="${q.id}">${esc(q.name)}</option>`).join('')}</select>
        <select id="orPos" aria-label="위치"><option value="behind">뒤에</option><option value="front">앞에</option><option value="top">→ 맨 앞 (기준 파츠 무시)</option><option value="bottom">→ 맨 뒤 (기준 파츠 무시)</option></select>
        <input type="text" id="orNote" maxlength="80" placeholder="메모 (선택, AI에게 남길 설명)">
        <button class="sm primary" data-act="oradd">+ 예외 추가</button>
      </div></details>`;
  }
  // 애니메이션 편집 중에 보이는 '기본(정지)' 이미지 줄 — Ctrl+드래그로 아래 칸에 복사
  function renderBaseStrip(p) {
    const f = vf(p).base || {};
    if (!DIRS.some(d => f[d] && f[d].length)) return '';
    return `<div class="base-strip">
      <div class="base-strip-head"><b>기본 (정지) 이미지</b><span><kbd>Ctrl</kbd>+드래그 → 아래 칸에 <b>복사</b> · 그냥 드래그 → 옮기기</span></div>
      <div class="base-row">${DIRS.map(d => `<div class="base-dir"><small>${DIR_LABEL[d]}</small>
        <div class="frames mini" data-sid="base" data-dir="${d}">${(f[d] || []).map((id, i) => `<div class="thumb" draggable="true" data-i="${i}" title="${esc((P.images[id] || {}).name || '')} — Ctrl+드래그로 복사">
          <img src="${P.images[id] ? P.images[id].data : ''}" alt="${DIR_LABEL[d]} 기본 이미지"></div>`).join('')}</div></div>`).join('')}</div></div>`;
  }
  const altTag = (p, sid, d, i) => { const l = altsOf(activeV(p), sid, d, i); return l.length ? `<span class="alt-tag" title="${esc(l.map(a => '+' + altLabel(a)).join(', '))}일 때 다른 그림">${l.length + 1}버전</span>` : ''; };
  function renderSector(p, st, d) {
    const arr = (vf(p)[st.id] && vf(p)[st.id][d]) || [];
    const m = motionOf(st.id);
    if (m && !arr.length && baseOf(p, d)) return renderMotionSector(p, st, d, m);
    let fb = '';
    const r = partFrames(p, st.id, d);
    if (!arr.length && r.ids.length && r.via !== 'base') fb = st.still ? '↔ 반대쪽 반전 사용 중' : r.via === 'mirror' ? '↔ 반대쪽 반전 사용 중' : r.via === 'idle' ? '아이들 이미지 사용 중' : '아이들(반전) 사용 중';
    // 1번 = 기본(정지) 이미지 (자동 연결)
    const bAny = !st.still && P.settings.baseFirst && baseOf(p, d);
    const off = noBaseOf(activeV(p), st.id, d);
    const b = bAny && !off ? baseFirst(p, st.id, d, arr) : null;
    const claimed = bAny && !off && !b && arr.length;
    const k0 = b ? 1 : 0;
    const fo = foOf(activeV(p), st.id, d);
    const bThumb = b ? `<div class="thumb bfirst${selCls(p, st, d, 0)}" data-fi="0" tabindex="0" title="기본(정지) 이미지가 자동으로 1번에 들어가요 (기본을 바꾸면 같이 바뀌어요) · 클릭해서 위치 조정">
        <img src="${P.images[b.id] ? P.images[b.id].data : ''}" alt="1번 프레임 (기본)"${imgShift(b.id, fo[0], b.flip)}><span class="no">1</span><span class="btag">기본</span>${offBadge(fo[0])}${altTag(p, st.id, d, 0)}
        <button class="del" data-act="bdel" aria-label="1번 기본 이미지 빼기">${ICON.x}</button></div>` : '';
    return `<div class="sector" data-dir="${d}">
      <div class="sector-head"><b>${DIR_LABEL[d]}</b><span class="cnt">${DIR_SUB[d]} · ${arr.length + k0}프레임</span>
        ${fb ? `<span class="fallback">${fb}</span>` : ''}
        ${bAny && off ? '<button class="sm" data-act="bin" title="기본(정지) 이미지를 다시 1번에 넣기">+ 기본을 1번에</button>' : ''}
        ${claimed ? '<span class="fallback" title="파일명 애니넘버 1(또는 같은 그림)이 있어서 기본 이미지 대신 그걸 1번으로 써요">1번 파일 사용 중</span>' : ''}
        <button class="sm" data-act="add">+ 이미지</button>
        <button class="sm danger" data-act="clear" ${arr.length ? '' : 'disabled'}>비우기</button>
      </div>
      <div class="frames" data-sid="${st.id}" data-dir="${d}">
        ${bThumb}${arr.map((id, i) => `<div class="thumb${selCls(p, st, d, i + k0)}" draggable="true" data-i="${i}" data-fi="${i + k0}" tabindex="0" title="${esc((P.images[id] || {}).name || '')} · 클릭해서 위치 조정">
            <img src="${P.images[id] ? P.images[id].data : ''}" alt="${i + 1 + k0}번 프레임"${imgShift(id, fo[i + k0], false)}><span class="no">${i + 1 + k0}</span>${offBadge(fo[i + k0])}${altTag(p, st.id, d, i + k0)}
            <button class="del" data-act="del" aria-label="${i + 1 + k0}번 프레임 삭제">${ICON.x}</button></div>`).join('')}
        <button class="add-tile" data-act="add" aria-label="${DIR_LABEL[d]} 칸에 이미지 추가">${arr.length ? '+<br>추가' : '+<br>이미지<br>놓기'}</button>
      </div>${fposPanel(p, st, d, arr.length + k0, false)}</div>`;
  }
  // ── 프레임 선택 / 위치 조정 패널 ──
  const isSel = (p, st, d, i) => !!(ui.sel && ui.sel.part === p.id && ui.sel.sid === st.id && ui.sel.dir === d && ui.sel.i === i);
  const selCls = (p, st, d, i) => isSel(p, st, d, i) ? ' sel' : '';
  function imgShift(id, o, flip) {
    const im = P.images[id] || {};
    const sc = 64 / Math.max(im.w || P.canvas.w, im.h || P.canvas.h, 1);
    const t = [];
    if (o && (o[0] || o[1])) t.push(`translate(${o[0] * sc}px,${o[1] * sc}px)`);
    if (flip) t.push('scaleX(-1)');
    return t.length ? ` style="transform:${t.join(' ')}"` : '';
  }
  const offBadge = o => o && (o[0] || o[1]) ? `<span class="offb" title="위치 조정 X ${o[0]}, Y ${o[1]}">${o[0] ? (o[0] > 0 ? '→' : '←') + Math.abs(o[0]) : ''}${o[1] ? (o[1] > 0 ? '↓' : '↑') + Math.abs(o[1]) : ''}</span>` : '';
  // 선택 대상(레이어 또는 폴더)의 위치값 읽기/쓰기
  const ffoOf = (f, sid, dir) => (f.fo && f.fo[sid] && f.fo[sid][dir]) || {};
  function setFfo(f, sid, dir, i, o) {
    f.fo = f.fo || {}; f.fo[sid] = f.fo[sid] || {}; f.fo[sid][dir] = f.fo[sid][dir] || {};
    if (o && (o[0] || o[1])) f.fo[sid][dir][i] = [o[0], o[1]]; else delete f.fo[sid][dir][i];
  }
  const selTarget = () => {
    if (!ui.sel) return null;
    if (ui.sel.folder) { const f = getFolder(ui.sel.folder); return f && { get: (d, i) => ffoOf(f, ui.sel.sid, d)[i], set: (d, i, o) => setFfo(f, ui.sel.sid, d, i, o) }; }
    const p = getPart(ui.sel.part);
    return p && { get: (d, i) => foOf(activeV(p), ui.sel.sid, d)[i], set: (d, i, o) => setFo(activeV(p), ui.sel.sid, d, i, o) };
  };
  function fposPanel(p, st, d, count, motionSlot, folder) {
    const s0 = ui.sel;
    if (!s0 || s0.sid !== st.id || s0.dir !== d || s0.i >= count) return '';
    if (folder ? s0.folder !== folder.id : (s0.folder || s0.part !== p.id)) return '';
    const i = s0.i;
    const o = selTarget().get(d, i) || [0, 0];
    const link = P.settings.linkDirs;
    return `<div class="fpos" data-dir="${d}">
      <div class="fpos-row"><b>${i + 1}번 프레임 위치</b><span class="muted">${folder ? '📁 ' + esc(folder.name) + ' 폴더 전체' : esc(p.name)} · ${link ? '4방향 같이' : DIR_LABEL[d]} · ${esc(st.name)}</span>
        <button class="sm" data-act="fpclose" title="선택 해제">닫기</button></div>
      <div class="fpos-row">
        <label>X <input type="number" id="fpX" value="${o[0]}" step="1"></label>
        <label>Y <input type="number" id="fpY" value="${o[1]}" step="1"></label>
        <span class="nudge">
          <button class="sm" data-act="nd" data-nd="-1,0" aria-label="왼쪽으로 1px">←</button><button class="sm" data-act="nd" data-nd="0,-1" aria-label="위로 1px">↑</button><button class="sm" data-act="nd" data-nd="0,1" aria-label="아래로 1px">↓</button><button class="sm" data-act="nd" data-nd="1,0" aria-label="오른쪽으로 1px">→</button>
        </span>
        <button class="sm" data-act="fpzero" ${o[0] || o[1] ? '' : 'disabled'}>원위치</button>
        ${link ? '' : '<button class="sm" data-act="fpall" title="같은 번호 프레임의 다른 방향(앞·뒤·왼쪽·오른쪽)에도 같은 값">모든 방향에</button>'}
        ${motionSlot ? '<button class="sm" data-act="mrep" title="이 프레임만 다른 그림으로 교체">그림 교체</button>' : ''}
        ${!folder ? '<button class="sm primary" data-act="pxedit" title="이 프레임에 직접 도트 찍기 (칸을 더블클릭해도 돼요)">✏️ 도트 편집</button>' : ''}
      </div>
      <label class="check link-dirs" title="켜면 앞·뒤·왼쪽·오른쪽의 같은 번호 프레임이 함께 움직여요"><input type="checkbox" id="fpLink" ${link ? 'checked' : ''}> 4방향 같이 움직이기</label>
      <p class="muted">선택한 칸에서 키보드 <kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd>로도 1px씩 움직여요 (<kbd>Shift</kbd>+방향키 = 4px). 가운데 미리보기가 이 프레임에서 멈춰 있어 바로 확인돼요.</p>
    </div>`;
  }
  function selectFrame(p, d, i, folder) {
    ui.sel = folder ? { folder: folder.id, sid: edSid(), dir: d, i } : { part: p.id, sid: edSid(), dir: d, i };
    const st = getState(edSid());
    if (!st.still && !P.settings.keepPlay) { ui.playing = false; ui.frame = i; syncPlayBtn(); }
    renderEditor();
    const th = editor.querySelector(`.sector[data-dir="${d}"] [data-fi="${i}"]`);
    if (th) th.focus({ preventScroll: true });
  }
  function nudgeSel(dx, dy, abs) {
    const T = selTarget();
    if (!T) return;
    const { dir, i } = ui.sel;
    const o = T.get(dir, i) || [0, 0];
    const n = abs ? [dx, dy] : [o[0] + dx, o[1] + dy];
    mutate(() => { for (const d of P.settings.linkDirs ? DIRS : [dir]) T.set(d, i, n); });
    const th = editor.querySelector(`.sector[data-dir="${dir}"] [data-fi="${i}"]`);
    if (th) th.focus({ preventScroll: true });
  }

  // 움직임 템플릿 칸: 프레임마다 자동(기본 이미지+이동) 또는 교체 그림
  function renderMotionSector(p, st, d, m) {
    const r = partFrames(p, st.id, d);
    const b = baseOf(p, d);
    const im0 = P.images[b.id] || {};
    const sc = 64 / Math.max(im0.w || P.canvas.w, im0.h || P.canvas.h);
    const nOver = r.ov.filter(Boolean).length;
    const fo = foOf(activeV(p), st.id, d);
    return `<div class="sector motion-sector" data-dir="${d}">
      <div class="sector-head"><b>${DIR_LABEL[d]}</b><span class="cnt">${DIR_SUB[d]} · 템플릿 ${m.n}프레임${nOver ? ` · 교체 ${nOver}` : ''}</span>
        <span class="fallback">${b.flip ? '반대쪽 기본 반전 · ' : ''}자동 생성</span>
        <button class="sm" data-act="add" title="직접 그린 프레임을 넣으면 이 방향은 템플릿 대신 그 그림을 써요">+ 직접 그린 프레임</button>
      </div>
      <div class="mslots" data-dir="${d}">
        ${r.ids.map((id, i) => { const [dx, dy] = r.offs[i]; const fl = r.fl[i];
          return `<div class="mslot${r.ov[i] ? ' over' : ''}${selCls(p, st, d, i)}" data-i="${i}" data-fi="${i}" data-dir="${d}" tabindex="0" role="button"
            title="${i + 1}번째 프레임 — ${r.ov[i] ? '교체 그림 (×로 되돌리기)' : '자동'} · 클릭하면 위치 조정, 그림을 끌어다 놓으면 이 프레임만 교체">
            <img src="${P.images[id] ? P.images[id].data : ''}" alt="" style="transform:translate(${dx * sc}px,${dy * sc}px)${fl ? ' scaleX(-1)' : ''}">
            <span class="no">${i + 1}</span><span class="tag">${r.ov[i] ? '교체' : '자동'}</span>${offBadge(fo[i])}${altTag(p, st.id, d, i)}
            ${r.ov[i] ? `<button class="del" data-act="mdel" aria-label="${i + 1}번 프레임 교체 취소">${ICON.x}</button>` : ''}</div>`; }).join('')}
      </div>
      ${fposPanel(p, st, d, m.n, true)}
      <p class="mslot-hint">프레임 칸에 그림을 끌어다 놓으면(파일·기본 이미지) <b>그 프레임만</b> 교체돼요. 클릭하면 위치 조정·그림 교체를 할 수 있어요.</p></div>`;
  }
  function setSlot(p, dir, i, id) {
    const st = getState(ui.stateId);
    mutate(() => { setOver(activeV(p), st.id, dir, i, id); });
  }

  // 편집기 이벤트 (위임)
  let fileTarget = null; // {dir} 또는 'bulk'
  const fileImages = $('#fileImages');
  // 위치 창 공통 버튼 (레이어·폴더 둘 다)
  function fposClick(btn, dir) {
    const act = btn.dataset.act;
    if (act === 'nd') { const [x, y] = btn.dataset.nd.split(',').map(Number); nudgeSel(x, y); return true; }
    if (act === 'fpzero') { nudgeSel(0, 0, true); return true; }
    if (act === 'fpclose') { ui.sel = null; renderEditor(); return true; }
    if (act === 'fpall' && ui.sel) {
      const T = selTarget(), i = ui.sel.i, o = T.get(dir, i) || [0, 0];
      mutate(() => { for (const d2 of DIRS) T.set(d2, i, o); });
      toast(`${i + 1}번 프레임 위치(X ${o[0]}, Y ${o[1]})를 모든 방향에 적용했어요`);
      return true;
    }
    return false;
  }
  editor.addEventListener('click', e => {
    const t = e.target;
    const F = getFolder(ui.folderId);
    if (F) {
      if (t.closest('#fdDel')) { deleteFolder(F, false); return; }
      const out = t.closest('[data-act=fdout]');
      if (out) { mutate(() => putInFolder(getPart(out.dataset.id), null)); return; }
      if (t.closest('#fdClearMove')) { mutate(() => { if (F.fo) delete F.fo[ui.stateId]; if (F.len) delete F.len[ui.stateId]; ui.sel = null; }); return; }
      const tab = t.closest('#edStates button');
      if (tab) { ui.stateId = tab.dataset.id; ui.t = 0; ui.sel = null; renderStates(); renderEditor(); return; }
      const fs = t.closest('.fslot');
      if (fs) { selectFrame(null, fs.closest('.sector').dataset.dir, +fs.dataset.fi, F); return; }
      const b = t.closest('button'), sec = t.closest('.sector');
      if (b && sec) fposClick(b, sec.dataset.dir);
      return;
    }
    const p = selPart();
    if (!p) return;
    if (t.closest('#edDup')) {
      mutate(() => {
        const c = JSON.parse(JSON.stringify(p));
        c.id = 'p_' + uid(); c.name = p.name + ' 복사';
        P.parts.splice(P.parts.indexOf(p), 0, c);
        ui.partId = c.id;
      });
      return;
    }
    if (t.closest('#edDel')) { deletePart(p); return; }
    const vb = t.closest('#edVariants button');
    if (vb) {
      if (vb.dataset.act === 'addv') {
        mutate(() => { const n = Math.max(0, ...p.variants.map(v => v.num)) + 1; variantOf(p, n, true); p.active = n; });
        toast(`'${p.name}'에 모양 ${p.active}을(를) 추가했어요`);
      } else if (+vb.dataset.num !== p.active) mutate(() => { p.active = +vb.dataset.num; });
      return;
    }
    if (t.closest('#edDelV')) {
      const v = activeV(p);
      let n = 0; for (const sid in v.frames) for (const d in v.frames[sid]) n += v.frames[sid][d].length;
      if (n && !confirm(`'${p.name}'의 모양 ${v.num}과(와) 그 안의 이미지 ${n}장을 삭제할까요?`)) return;
      mutate(() => { p.variants = p.variants.filter(x => x !== v); p.active = p.variants[0].num; });
      return;
    }
    const md = t.closest('[data-act=mdel]');
    if (md) { const sl = md.closest('.mslot'); setSlot(p, sl.dataset.dir, +sl.dataset.i, null); toast(`${+sl.dataset.i + 1}번 프레임을 자동으로 되돌렸어요`); return; }
    // 썸네일 클릭 → 프레임 선택 (위치 조정)
    const pick = t.closest('.thumb[data-fi], .mslot');
    if (pick && !t.closest('button')) {
      const sec0 = pick.closest('.sector'), d0 = sec0.dataset.dir, f0 = +pick.dataset.fi;
      // 같은 칸을 빠르게 두 번 = 도트 편집 (칸이 다시 그려져서 dblclick 이벤트 대신 직접 판단)
      const key = `${p.id}|${edSid()}|${d0}|${f0}`, now = Date.now();
      if (lastPick.key === key && now - lastPick.t < 400) { lastPick = {}; openPixel(p, edSid(), d0, f0); return; }
      lastPick = { key, t: now };
      selectFrame(p, d0, f0); return;
    }
    if (t.closest('[data-act=oradd]')) {
      const dirs = [...editor.querySelectorAll('input[name=orDir]:checked')].map(x => x.value);
      if (!dirs.length) { toast('방향을 하나 이상 골라 주세요'); return; }
      const pos = $('#orPos').value;
      addOrderRule(p, { v: +$('#orV').value, dirs, pos, target: absPos({ pos }) ? null : $('#orTarget').value, note: $('#orNote').value.trim() });
      return;
    }
    const od = t.closest('[data-act=ordel]');
    if (od) { mutate(() => { p.orderRules.splice(+od.dataset.k, 1); }); return; }
    const hd = t.closest('[data-act=hrdel]');
    if (hd) { mutate(() => { activeV(p).hides.splice(+hd.dataset.k, 1); }); return; }
    const tab = t.closest('#edStates button');
    if (tab) { ui.stateId = tab.dataset.id; ui.t = 0; renderStates(); renderEditor(); return; }
    if (t.closest('#bulkDrop')) { fileTarget = 'bulk'; fileImages.click(); return; }
    const sec = t.closest('.sector');
    const btn = t.closest('button');
    if (!sec || !btn) return;
    const dir = sec.dataset.dir;
    const act = btn.dataset.act;
    if (act === 'add') { fileTarget = { dir }; fileImages.click(); }
    if (fposClick(btn, dir)) return;
    if (act === 'pxedit' && ui.sel) { openPixel(p, edSid(), dir, ui.sel.i); return; }
    if (act === 'mrep' && ui.sel) { fileTarget = { dir, slot: ui.sel.i }; fileImages.click(); return; }
    if (act === 'bdel') { mutate(() => { setNoBase(activeV(p), edSid(), dir, true); }); toast(`${DIR_LABEL[dir]} 칸의 1번 기본 이미지를 뺐어요 ('+ 기본을 1번에'로 다시 넣기)`); return; }
    if (act === 'bin') { mutate(() => { setNoBase(activeV(p), edSid(), dir, false); }); return; }
    if (act === 'clear') mutate(() => { sector(p, edSid(), dir).length = 0; });
    if (act === 'del') {
      const th = btn.closest('.thumb');
      const i = +th.dataset.i, fi = +th.dataset.fi;
      mutate(() => { sector(p, edSid(), dir).splice(i, 1); foShift(activeV(p), edSid(), dir, fi, -1); });
    }
  });
  editor.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (k && e.target.matches && e.target.matches('.thumb.sel, .mslot.sel, .fslot.sel')) {
      e.preventDefault(); e.stopPropagation();
      const n = e.shiftKey ? 4 : 1;
      nudgeSel(k[0] * n, k[1] * n);
      return;
    }
    if (e.key === 'Escape' && ui.sel) { ui.sel = null; renderEditor(); return; }
    if ((e.target.id === 'bulkDrop' || e.target.classList.contains('mslot') || e.target.classList.contains('fslot')) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); }
  });
  fileImages.addEventListener('change', () => {
    const files = [...fileImages.files];
    fileImages.value = '';
    if (!files.length) return;
    if (fileTarget === 'bulk') bulkAdd(files);
    else if (fileTarget && fileTarget.slot != null && selPart()) slotFromFiles(selPart(), fileTarget.dir, fileTarget.slot, files);
    else if (fileTarget && selPart()) addToSector(ui.partId, edSid(), fileTarget.dir, files);
  });
  editor.addEventListener('focusin', e => { if (['edName', 'edX', 'edY', 'fdName'].includes(e.target.id)) pendingSnap = snapshot(); });
  editor.addEventListener('input', e => {
    const F = getFolder(ui.folderId);
    if (F) { if (e.target.id === 'fdName') { F.name = e.target.value || '폴더'; renderParts(); } return; }
    const p = selPart();
    if (!p) return;
    if (e.target.id === 'edName') { p.name = e.target.value || '파츠'; renderParts(); }
    if (e.target.id === 'edX') p.x = parseInt(e.target.value, 10) || 0;
    if (e.target.id === 'edY') p.y = parseInt(e.target.value, 10) || 0;
  });
  // 위치 X/Y 칸 (레이어·폴더 공통)
  function fposInput() {
    const T = selTarget();
    if (!T || !ui.sel) return;
    const { dir, i } = ui.sel;
    const o = [parseInt($('#fpX').value, 10) || 0, parseInt($('#fpY').value, 10) || 0];
    mutate(() => { for (const d of P.settings.linkDirs ? DIRS : [dir]) T.set(d, i, o); }, { editor: false });
    // 다음 칸으로 옮긴 포커스가 끊기지 않게 다시 그린 뒤 되돌림
    setTimeout(() => {
      const id = document.activeElement && document.activeElement.id;
      renderEditor();
      if (id === 'fpX' || id === 'fpY') $('#' + id).focus();
    }, 0);
  }
  editor.addEventListener('change', e => {
    const id = e.target.id;
    if (id === 'fpLink') { mutate(() => { P.settings.linkDirs = e.target.checked; }); return; }
    if (id === 'fpX' || id === 'fpY') { fposInput(); return; }
    const F = getFolder(ui.folderId);
    if (F) {
      if (id === 'fdName') { if (pendingSnap) pushUndo(pendingSnap); pendingSnap = null; changed(true); return; }
      if (id === 'fdVis') { mutate(() => { F.visible = e.target.checked; }); return; }
      if (id === 'fdAdd' && e.target.value) { const q = getPart(e.target.value); mutate(() => putInFolder(q, F.id)); toast(`'${q.name}'을(를) '${F.name}' 폴더에 넣었어요`); return; }
      if (id === 'fdLen') {
        const n = Math.max(0, Math.min(120, parseInt(e.target.value, 10) || 0));
        const mem = P.parts.filter(p => p.folder === F.id);
        const memMax = Math.max(0, ...DIRS.flatMap(d => mem.map(p => partFrames(p, ui.stateId, d).ids.length)));
        mutate(() => { F.len = F.len || {}; if (n > memMax) F.len[ui.stateId] = n; else delete F.len[ui.stateId]; });
        return;
      }
      return;
    }
    const p = selPart();
    if (!p) return;
    if (id === 'edFolder') {
      const v = e.target.value;
      if (v === '__new') {
        mutate(() => { const f = makeFolder(); P.folders.push(f); putInFolder(p, f.id); });
        toast(`새 폴더를 만들고 '${p.name}'을(를) 넣었어요. 레이어 목록에서 폴더 이름을 바꿀 수 있어요`);
      } else mutate(() => putInFolder(p, v || null));
      return;
    }
    if (['edName', 'edX', 'edY'].includes(e.target.id)) {
      if (pendingSnap) pushUndo(pendingSnap);
      pendingSnap = snapshot();
      changed(false);
    }
    if (e.target.id === 'edVis') mutate(() => { p.visible = e.target.checked; }, { editor: false });
    if (e.target.id === 'hrAdd' && e.target.value) {
      const [part, n] = e.target.value.split('|');
      const v = activeV(p);
      mutate(() => {
        v.hides = v.hides || [];
        // '모든 모양'을 고르면 같은 파츠의 개별 규칙은 정리
        if (+n === 0) v.hides = v.hides.filter(h => h.part !== part);
        v.hides.push({ part, v: +n });
      });
      const q = getPart(part);
      toast(`'${p.name}' 모양 ${v.num}이(가) 쓰이면 '${q.name}'${+n ? ` 모양 ${n}` : ''}을(를) 숨겨요`);
    }
  });

  async function slotFromFiles(p, dir, i, files) {
    const recs = await readImages(files);
    if (!recs.length) { toast('이미지 파일이 없어요'); return; }
    mutate(() => { registerImages([recs[0]]); setOver(activeV(p), ui.stateId, dir, i, recs[0].id); });
    toast(`${DIR_LABEL[dir]} ${i + 1}번 프레임을 '${recs[0].name}'(으)로 교체했어요`);
  }

  let lastPick = {};
  // 우클릭 = 같은 칸(섹션)에 바로 뒤로 복사 (미리보기·애니메이션 공통)
  // 이미지 우클릭 → 복사 / 붙여넣기 메뉴 (다른 칸·방향·애니·파츠에도 붙여넣기)
  let imgClip = null; // { id, part, label, fo }
  /** 우클릭한 칸 정보 */
  function cellAt(el) {
    const p = selPart();
    if (!p) return null;
    const th = el.closest('.thumb, .mslot'), sec = el.closest('.sector'), fr = el.closest('.frames');
    if (th && th.classList.contains('mslot')) return { p, kind: 'mslot', sid: edSid(), dir: th.dataset.dir || sec.dataset.dir, i: +th.dataset.i };
    if (th && th.classList.contains('bfirst')) return { p, kind: 'bfirst', sid: edSid(), dir: sec.dataset.dir, i: 0 };
    if (th && fr) return { p, kind: 'thumb', sid: fr.dataset.sid || edSid(), dir: fr.dataset.dir || sec.dataset.dir, i: +th.dataset.i };
    const tile = el.closest('.add-tile, .frames');
    if (tile && sec && !el.closest('.mslots')) { const f2 = sec.querySelector('.frames'); return { p, kind: 'end', sid: (f2 && f2.dataset.sid) || edSid(), dir: sec.dataset.dir }; }
    return null;
  }
  /** 그 칸의 그림 id와 위치값 (반전된 그림은 null) */
  function cellImage(c) {
    const v = activeV(c.p);
    if (c.kind === 'mslot') { const r = partFrames(c.p, c.sid, c.dir); return r.fl && r.fl[c.i] ? null : { id: r.ids[c.i], fo: foOf(v, c.sid, c.dir)[c.i] || null }; }
    if (c.kind === 'bfirst') { const b = baseOf(c.p, c.dir); return b && !b.flip ? { id: b.id, fo: foOf(v, c.sid, c.dir)[0] || null } : null; }
    const arr = sector(c.p, c.sid, c.dir), k0 = baseFirst(c.p, c.sid, c.dir, arr) ? 1 : 0;
    return { id: arr[c.i], fo: foOf(v, c.sid, c.dir)[c.i + k0] || null };
  }
  const cellLabel = c => `${c.p.name} · ${getState(c.sid).name} · ${DIR_LABEL[c.dir]}${c.kind === 'end' ? '' : ` ${c.i + 1}번`}`;
  editor.addEventListener('contextmenu', e => {
    const c = cellAt(e.target);
    if (!c) return;
    e.preventDefault();
    const can = !!(imgClip && P.images[imgClip.id]);
    const clipNm = can ? esc(imgClip.label) : '';
    let html = `<div class="ctx-title">${esc(cellLabel(c))}</div>`;
    if (c.kind !== 'end') html += `<button role="menuitem" data-ctx="imgCopy">📋 복사</button>`;
    if (c.kind === 'mslot') html += `<button role="menuitem" data-ctx="pasteReplace"${can ? '' : ' disabled'}>📥 붙여넣기 <small>이 칸 그림 교체</small></button>`;
    else if (c.kind === 'end') html += `<button role="menuitem" data-ctx="pasteEnd"${can ? '' : ' disabled'}>📥 붙여넣기 <small>맨 뒤에 추가</small></button>`;
    else html += `<button role="menuitem" data-ctx="pasteAfter"${can ? '' : ' disabled'}>📥 붙여넣기 <small>이 칸 뒤에 추가</small></button>
      <button role="menuitem" data-ctx="pasteReplace"${can ? '' : ' disabled'}>🔁 붙여넣기 <small>이 칸 그림 교체</small></button>`;
    html += can ? `<div class="ctx-clip">복사한 그림: ${clipNm}</div>` : `<div class="ctx-clip">복사한 그림 없음</div>`;
    openCtx(e.clientX, e.clientY, html, { cell: c });
  });
  function imgCopy(c) {
    const im = cellImage(c);
    if (!im || !im.id) { toast('반대쪽을 반전해 쓰는 그림이라 복사할 수 없어요'); return; }
    imgClip = { id: im.id, part: c.p.id, label: cellLabel(c), fo: im.fo };
    toast(`복사했어요: ${cellLabel(c)} — 붙여넣을 칸을 우클릭하세요`, 3000);
  }
  function imgPaste(c, how) {
    if (!imgClip || !P.images[imgClip.id]) { toast('먼저 그림을 복사해 주세요'); return; }
    const { id } = imgClip, v = activeV(c.p);
    const fo = imgClip.part === c.p.id ? imgClip.fo : null; // 같은 파츠일 때만 위치값도 같이
    mutate(() => {
      if (c.kind === 'mslot') { setOver(v, c.sid, c.dir, c.i, id); if (fo) setFo(v, c.sid, c.dir, c.i, fo); return; }
      const arr = sector(c.p, c.sid, c.dir), b = baseOf(c.p, c.dir);
      const k0 = baseFirst(c.p, c.sid, c.dir, arr) ? 1 : 0;
      if (how === 'replace') {
        if (c.kind === 'bfirst') { if (arr.length) arr.unshift(id); else arr.push(id); }
        else arr[c.i] = id;
        const fi = c.kind === 'bfirst' ? 0 : c.i + k0;
        if (fi === 0 && !isStill(c.sid) && baseFirst(c.p, c.sid, c.dir, arr)) setNoBase(v, c.sid, c.dir, true);
        if (fo) setFo(v, c.sid, c.dir, fi, fo);
        return;
      }
      const at = c.kind === 'end' ? arr.length : c.kind === 'bfirst' ? 0 : c.i + 1;
      arr.splice(at, 0, id);
      // 자동으로 붙던 1번(기본)이 붙여넣은 그림 때문에 빠지지 않게
      if (k0 && b && !baseFirst(c.p, c.sid, c.dir, arr)) { arr.unshift(b.id); foShift(v, c.sid, c.dir, 0, 0); }
      const k1 = baseFirst(c.p, c.sid, c.dir, arr) ? 1 : 0;
      const pos = arr.indexOf(id, at) + k1;
      foShift(v, c.sid, c.dir, pos, 1);
      if (fo) setFo(v, c.sid, c.dir, pos, fo);
    });
    toast(`붙여넣었어요: ${cellLabel(c)}${how === 'replace' || c.kind === 'mslot' ? ' (교체)' : ''} · Ctrl+Z로 되돌리기`, 3000);
  }

  // 프레임 드래그(순서 변경·칸 이동) + 파일 드롭
  let dragFrame = null;
  const isFileDrag = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  // Ctrl(맥은 ⌘·Option도) 누른 채 드래그 = 복사
  const isCopyDrag = e => e.ctrlKey || e.metaKey || e.altKey;
  function clearIns() { editor.querySelectorAll('.ins-before,.ins-after,.over:not(.mslot),.mslot.dragover').forEach(el => el.classList.remove('ins-before', 'ins-after', 'over', 'dragover')); }
  function insertIndex(framesEl, e) {
    const thumbs = [...framesEl.querySelectorAll('.thumb:not(.bfirst)')];
    const th = e.target.closest('.thumb');
    if (th && th.classList.contains('bfirst')) return { idx: 0, el: thumbs[0] || null, after: false };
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
    const fr = th.closest('.frames');
    dragFrame = { sid: fr.dataset.sid || ui.stateId, dir: fr.dataset.dir, i: +th.dataset.i };
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setData('text/x-frame', '1');
    th.classList.add('dragging');
  });
  editor.addEventListener('dragend', () => { dragFrame = null; clearIns(); editor.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging')); });
  editor.addEventListener('dragover', e => {
    const framesEl = e.target.closest('.frames');
    const bulk = e.target.closest('#bulkDrop');
    if (!(dragFrame || isFileDrag(e))) return;
    if (bulk && isFileDrag(e)) { e.preventDefault(); e.stopPropagation(); clearIns(); bulk.classList.add('over'); hideOverlay(); return; }
    const slot = e.target.closest('.mslot');
    if (slot) { e.preventDefault(); e.stopPropagation(); hideOverlay(); clearIns(); slot.classList.add('dragover'); e.dataTransfer.dropEffect = 'copy'; return; }
    if (!framesEl) return;
    e.preventDefault();
    e.stopPropagation();
    hideOverlay();
    e.dataTransfer.dropEffect = dragFrame && !isCopyDrag(e) ? 'move' : 'copy';
    clearIns();
    framesEl.classList.add('over');
    const { el, after } = insertIndex(framesEl, e);
    if (el) el.classList.add(after ? 'ins-after' : 'ins-before');
  });
  editor.addEventListener('dragleave', e => {
    if (e.target.classList && (e.target.classList.contains('frames') || e.target.classList.contains('mslot') || e.target.id === 'bulkDrop') && !e.target.contains(e.relatedTarget)) clearIns();
  });
  editor.addEventListener('drop', e => {
    const p = selPart();
    const framesEl = e.target.closest('.frames');
    const bulk = e.target.closest('#bulkDrop');
    if (!p) return;
    if (bulk && isFileDrag(e)) { e.preventDefault(); e.stopPropagation(); clearIns(); bulkAdd(e.dataTransfer.files); return; }
    const slot = e.target.closest('.mslot');
    if (slot) {
      e.preventDefault(); e.stopPropagation(); clearIns();
      const dir = slot.dataset.dir, i = +slot.dataset.i;
      if (dragFrame) {
        // 교체 칸으로는 항상 복사 (원본은 그대로)
        const src = dragFrame; dragFrame = null;
        const id = sector(p, src.sid, src.dir)[src.i];
        if (id) { setSlot(p, dir, i, id); toast(`${DIR_LABEL[dir]} ${i + 1}번 프레임을 교체했어요 (원본은 그대로)`); }
      } else if (isFileDrag(e)) slotFromFiles(p, dir, i, e.dataTransfer.files);
      return;
    }
    if (!framesEl) return;
    e.preventDefault();
    e.stopPropagation();
    const dir = framesEl.dataset.dir;
    const sid = framesEl.dataset.sid || ui.stateId;
    const { idx } = insertIndex(framesEl, e);
    clearIns();
    if (dragFrame) {
      const src = dragFrame;
      dragFrame = null;
      const copy = isCopyDrag(e);
      const same = src.sid === sid && src.dir === dir;
      if (!copy && same && (idx === src.i || idx === src.i + 1)) return;
      mutate(() => {
        const v = activeV(p);
        const from = sector(p, src.sid, src.dir);
        const k0s = baseFirst(p, src.sid, src.dir, from) ? 1 : 0;
        let to = idx;
        let id, o = null;
        if (copy) { id = from[src.i]; o = foOf(v, src.sid, src.dir)[src.i + k0s] || null; }
        else {
          [id] = from.splice(src.i, 1);
          // 위치값도 프레임과 함께 이동
          o = foOf(v, src.sid, src.dir)[src.i + k0s] || null;
          foShift(v, src.sid, src.dir, src.i + k0s, -1);
          if (same && src.i < idx) to--;
        }
        const arr = sector(p, sid, dir);
        // 기본(정지)은 방향마다 1장: 넣으면 교체
        if (isStill(sid) && !same) arr.splice(0, arr.length, id);
        else {
          const k0d = baseFirst(p, sid, dir, arr) ? 1 : 0;
          arr.splice(to, 0, id);
          foShift(v, sid, dir, to + k0d, 1);
          if (o) setFo(v, sid, dir, to + k0d, o);
        }
      });
      if (src.sid !== sid) {
        const what = `${DIR_LABEL[src.dir]} ${getState(src.sid).name} → ${DIR_LABEL[dir]} ${getState(sid).name}`;
        toast(copy ? `복사했어요: ${what}` : `옮겼어요: ${what} (복사하려면 Ctrl+드래그)`, 3500);
      }
    } else if (isFileDrag(e)) {
      addToSector(p.id, sid, dir, e.dataTransfer.files, idx);
    }
  });

  // 화면 어디든 파일 드롭 → 선택 파츠에 자동 분류 / 프로젝트 열기
  const overlay = $('#dropOverlay');
  let overlayTimer = null;
  const hideOverlay = () => { overlay.hidden = true; };
  document.addEventListener('dragover', e => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    $('#dropText').textContent = '파일 이름(파츠이름_방향_파츠넘버[_애니메이션이름_애니넘버])을 보고 알맞은 칸에 넣어요 · 애니 부분이 없으면 기본(정지) · .json은 프로젝트 열기';
    overlay.hidden = false;
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(hideOverlay, 150);
  });
  document.addEventListener('drop', e => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    hideOverlay();
    const files = [...e.dataTransfer.files];
    const json = files.find(f => /\.(json|zip)$/i.test(f.name));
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
    $('#optBaseFirst').checked = S.baseFirst;
    $('#optGrid').checked = S.grid;
    $('#optOnion').checked = S.onion;
    $('#optKeepPlay').checked = !!S.keepPlay;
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
  $('#optBaseFirst').addEventListener('change', e => setting('baseFirst', e.target.checked, true));
  $('#optGrid').addEventListener('change', e => setting('grid', e.target.checked));
  $('#optOnion').addEventListener('change', e => setting('onion', e.target.checked));
  $('#optKeepPlay').addEventListener('change', e => { setting('keepPlay', e.target.checked); if (e.target.checked && !ui.playing) $('#btnPlay').click(); });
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
    for (const p of P.parts) forEachId(p, id => {
      const r = P.images[id];
      if (r) { w = Math.max(w, r.w + Math.max(0, p.x)); h = Math.max(h, r.h + Math.max(0, p.y)); }
    });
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
      <div class="dir-label"><b>${DIR_LABEL[d]}</b><span>–</span></div><div class="dir-note" hidden></div></div>`).join('');
  const cells = {};
  dirGrid.querySelectorAll('.dir-cell').forEach(el => {
    cells[el.dataset.dir] = { el, canvas: $('canvas', el), label: $('.dir-label span', el), stage: $('.stage', el), note: $('.dir-note', el) };
  });
  dirGrid.addEventListener('click', e => {
    const c = e.target.closest('.dir-cell');
    if (c) { play.facing = c.dataset.dir; }
  });

  // 최종본 칸 아래: 이 방향에만 적용되는 레이어 순서 예외 주석
  function renderDirNotes() {
    for (const d of DIRS) {
      const lines = P.parts.flatMap(p => liveRules(p).filter(r => ruleOn(p, r) && r.dirs.includes(d)).map(r => `${esc(p.name)} → ${esc(ruleWhere(r))}${r.note ? ` <i>(${esc(r.note)})</i>` : ''}`));
      cells[d].note.hidden = !lines.length;
      cells[d].note.innerHTML = lines.length ? '↕ ' + lines.join('<br>↕ ') : '';
    }
  }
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
      const idx = st.still ? 0 : n ? (ui.playing ? Math.floor(ui.t * st.fps) : ui.frame) % n : 0;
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
      if (n > 1 && P.settings.onion && !ui.playing && !st.still) {
        ctx.globalAlpha = 0.3;
        ctx.drawImage(compose(st.id, d, (idx - 1 + n) % n), 0, 0, pw, ph);
        ctx.globalAlpha = 1;
      }
      if (n) ctx.drawImage(compose(st.id, d, idx), 0, 0, pw, ph);
      if (P.settings.grid && z * dpr >= 4) {
        ctx.strokeStyle = bgDark() ? 'rgba(255,255,255,.12)' : 'rgba(47,111,237,.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 1; x < w; x++) { const px = Math.round(x * z * dpr) + .5; ctx.moveTo(px, 0); ctx.lineTo(px, ph); }
        for (let y = 1; y < h; y++) { const py = Math.round(y * z * dpr) + .5; ctx.moveTo(0, py); ctx.lineTo(pw, py); }
        ctx.stroke();
      }
      c.label.textContent = !n ? '비어 있음' : st.still ? (n > 1 ? `정지 (첫 장, ${n}장 중)` : '정지 이미지') : `${idx + 1} / ${n}`;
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
  // ── 공유 패키지 (ZIP): 사이트에서 그대로 열 수 있는 프로젝트 + 사람·AI가 읽는 설명/이미지/미리보기 ──
  const SITE_URL = 'https://ijn1103.github.io/Sprite-Animation/';
  const DIR_KO = { down: '정면(앞)', up: '후면(뒤)', left: '좌측(왼쪽)', right: '우측(오른쪽)' };
  const b64bytes = dataUrl => { const bin = atob(dataUrl.split(',')[1] || ''); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const extOf = dataUrl => (/^data:image\/(png|gif|webp|bmp|jpeg)/.exec(dataUrl) || [, 'png'])[1].replace('jpeg', 'jpg');
  const canvasBytes = async c => new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer());
  const VIA_KO = { null: '직접 넣은 프레임', mirror: '반대 방향 프레임을 좌우 반전', motion: '움직임 템플릿 (기본 이미지 + 이동)', base: '기본(정지) 이미지 1장', idle: '비어 있어서 아이들 프레임으로 대체', 'idle+mirror': '비어 있어서 아이들(반전)으로 대체' };

  async function buildSharePackage() {
    await waitImages();
    gcImages();
    const enc = new TextEncoder();
    const files = [];
    const root = fname(P.name) + '_share/';
    const add = (name, data) => files.push({ name: root + name, data: typeof data === 'string' ? enc.encode(data) : data });
    // 1) 원본 이미지: 프로젝트에 쓰인 것만, 파일 이름은 업로드한 이름 기준
    const imgPath = {}, usedNames = new Set();
    for (const p of P.parts) forEachId(p, id => {
      if (imgPath[id] || !P.images[id]) return;
      const rec = P.images[id];
      let n = fname(splitExt(nfc(rec.name))[0]), k = 2;
      const ext = extOf(rec.data);
      while (usedNames.has((n + '.' + ext).toLowerCase())) n = fname(splitExt(nfc(rec.name))[0]) + '_' + k++;
      usedNames.add((n + '.' + ext).toLowerCase());
      imgPath[id] = `images/${n}.${ext}`;
      add(imgPath[id], b64bytes(rec.data));
    });
    // 2) 파츠별 해석 (모양마다 · 애니메이션마다 · 방향마다 실제로 쓰이는 프레임)
    const partsOut = [];
    P.parts.forEach((p, layer) => {
      const keep = p.active;
      const shapes = p.variants.map(v => {
        p.active = v.num;
        const anims = {};
        for (const st of P.states) {
          const dirs = {};
          for (const d of DIRS) {
            const r = partFrames(p, st.id, d);
            if (!r.ids.length) continue;
            dirs[d] = r.ids.map((id, i) => {
              const f = { frame: i + 1, image: imgPath[id] || null, flipped: !!(r.fl ? r.fl[i] : r.flip) };
              const o = r.offs ? r.offs[i] : null;
              if (o && (o[0] || o[1])) f.offset = { x: o[0], y: o[1] };
              f.source = r.vb && i === 0 ? '기본(정지) 이미지 자동 1번' : r.ov && r.ov[i] ? '템플릿 교체 그림' : VIA_KO[r.via] || VIA_KO.null;
              return f;
            });
          }
          if (Object.keys(dirs).length) anims[st.name] = dirs;
        }
        const hides = (v.hides || []).filter(h => getPart(h.part)).map(h => ({ part: getPart(h.part).name, shape: h.v || 'all' }));
        return { shape: v.num, in_use: v.num === keep, hides_while_used: hides, animations: anims };
      });
      p.active = keep;
      partsOut.push({ name: p.name, layer: layer + 1, layer_note: layer === 0 ? '맨 앞' : layer === P.parts.length - 1 ? '맨 뒤' : '', visible: p.visible, hidden_by_rule: hiddenBy(p) ? hiddenBy(p).name : null,
        position: { x: p.x, y: p.y }, folder: p.folder && getFolder(p.folder) ? getFolder(p.folder).name : null, active_shape: p.active, shapes,
        conditional_versions: p.variants.flatMap(v => Object.entries(v.alts || {}).flatMap(([sid, ds]) => Object.entries(ds).flatMap(([d, fr]) => Object.entries(fr).map(([i, list]) => ({
          shape: v.num, animation: getState(sid) ? getState(sid).name : sid, direction: d, frame: +i + 1,
          versions: list.filter(a => getPart(a.part)).map((a, k) => ({ version: k + 2, image: imgPath[a.img] || null, when_used_with: getPart(a.part).name, when_shape: a.v || 'all',
            sentence: `${p.name} 모양 ${v.num}의 ${getState(sid) ? getState(sid).name : sid} ${DIR_KO[d]} ${+i + 1}번 그림은 ${altLabel({ part: a.part, v: a.v, with: a.with })}와(과) 함께 쓰일 때 ${k + 2}버전(${imgPath[a.img] || '?'})으로 바뀜${liveEx(a).length ? ` (단, ${liveEx(a).map(exLabel).join('·')}을(를) 쓸 때는 제외)` : ''}`, except_when_used: liveEx(a).map(x => ({ part: getPart(x.part).name, shape: x.v || 'all' })), also_requires: liveWith(a).map(x => ({ part: getPart(x.part).name, shape: x.v || 'all' })), priority: altScore(a) }))
        }))))).filter(x => x.versions.length),
        layer_order_exceptions: liveRules(p).map(r => ({ shapes: r.v ? r.v : 'all', directions: r.dirs, position: r.pos, relative_to: absPos(r) ? null : getPart(r.target).name, use_version1_for: Object.keys(r.alt || {}).filter(k => r.alt[k] === 'v1' && getPart(k)).map(k => getPart(k).name), note: r.note || null, active_now: ruleOn(p, r), sentence: ruleText(p, r) })) });
    });
    // 3) 최종 합성 프레임 PNG + 미리보기 GIF + 시트
    const animsOut = [];
    const one = document.createElement('canvas');
    const T = { transparent: true, color: '#fff' };
    const sheetRows = [];
    for (const st of P.states) {
      const fin = {};
      const cells = DIRS.map(d => ({ sid: st.id, dir: d, n: frameCount(st.id, d) }));
      for (const c of cells) {
        if (!c.n) continue;
        const list = [];
        const n = st.still ? 1 : c.n;
        for (let i = 0; i < n; i++) {
          const path = `final_frames/${fname(st.name)}/${DIR_FILE[c.dir]}_${String(i + 1).padStart(2, '0')}.png`;
          add(path, await canvasBytes(compose(st.id, c.dir, i, one)));
          list.push(path);
        }
        fin[c.dir] = { frames: n, files: list };
        if (!st.still) {
          const g = `preview/${fname(st.name)}_${DIR_FILE[c.dir]}.gif`;
          add(g, gifFrom([c], c.n, 4, 0, st.fps, T));
          fin[c.dir].gif_x4 = g;
        }
        sheetRows.push({ sid: st.id, dir: c.dir, n, name: st.name });
      }
      if (!Object.keys(fin).length) continue;
      let all4 = null;
      if (!st.still) {
        const ns = cells.map(c => c.n).filter(Boolean);
        let n = ns.reduce(lcm, 1); if (n > 120) n = Math.max(...ns);
        all4 = `preview/${fname(st.name)}_4dir.gif`;
        add(all4, gifFrom(cells, n, 4, 8, st.fps, T));
      }
      const m = st.motion && st.motion.on ? { frames: st.motion.n, note: '파츠별 값에는 폴더 줄 값이 이미 더해져 있어요', offsets_per_part: Object.fromEntries(P.parts.map(p => [p.name, [...Array(st.motion.n).keys()].map(i => { const o = offAt(st.motion, p.id, i); return { x: o[0], y: o[1] }; })])) } : null;
      animsOut.push({ name: st.name, kind: st.still ? '정지 최종본' : '애니메이션', fps: st.still ? null : st.fps, loop_while_key_held: !!st.loop, test_key: st.key ? keyLabel(st.key) : null,
        motion_template: m, final: fin, preview_4dir_gif: all4 });
    }
    if (sheetRows.length) {
      const cols = Math.max(...sheetRows.map(r => r.n));
      const { c, ctx } = sheetCanvas(cols, sheetRows.length, 1, 0);
      sheetRows.forEach((r, ri) => { for (let i = 0; i < r.n; i++) ctx.drawImage(compose(r.sid, r.dir, i), i * P.canvas.w, ri * P.canvas.h); });
      add('preview/sheet_x1.png', await canvasBytes(c));
    }
    // 4) 설명 파일들
    const manifest = {
      format: 'Sprite Parts Studio share package', format_version: 1, created: new Date().toISOString(), site: SITE_URL,
      how_to_open: `사이트(${SITE_URL})에서 [열기]로 project.sprite.json 또는 이 ZIP을 열면 똑같이 보여요.`,
      character: P.name, canvas: { width: P.canvas.w, height: P.canvas.h },
      coordinates: '좌표는 캔버스 왼쪽 위가 (0,0), x는 오른쪽 +, y는 아래 +. 파츠 이미지는 (position + offset) 위치에 그려요.',
      directions: { down: DIR_KO.down, up: DIR_KO.up, left: DIR_KO.left, right: DIR_KO.right },
      layer_rule: 'layer 1이 맨 앞(가장 나중에 그림). 숫자가 클수록 뒤. 단, parts[].layer_order_exceptions에 적힌 방향에서는 그 파츠가 relative_to 파츠의 앞/뒤로 옮겨져요 (layer_order_by_direction이 실제 순서).',
      layer_order_by_direction: Object.fromEntries(DIRS.map(d => [d, layerOrder(d).map(p => p.name)])),
      rules: {
        mirror_missing_side: !!P.settings.mirror, idle_fallback: !!P.settings.idleFallback, base_as_frame_1: !!P.settings.baseFirst,
        explain: '빈 왼쪽/오른쪽은 반대쪽을 좌우 반전, 통째로 빈 애니메이션(방향)은 아이들로 대체(설정에 따라, 일부 파츠만 비면 그 파츠는 기본 이미지), 애니메이션 1번 프레임은 기본(정지) 이미지(설정에 따라). 아래 parts의 frames는 이 규칙을 모두 적용한 "실제로 화면에 쓰이는" 결과예요.'
      },
      animations: animsOut, parts: partsOut,
      combo_reviews: comboReviewsOut(),
      folders: P.folders.map(f => ({
        name: f.name, visible: f.visible !== false, members_front_to_back: P.parts.filter(p => p.folder === f.id).map(p => p.name),
        explain: '폴더 움직임: 그 애니메이션·방향·프레임에서 폴더 안 레이어 모두에 (x,y)를 더해요. 레이어 각자의 offset 위에 더해짐.',
        movement: Object.fromEntries(P.states.filter(st => !st.still).map(st => [st.name, {
          frames_at_least: folderLen(f, st.id) || null,
          offsets: Object.fromEntries(DIRS.map(d => [d, Object.entries((f.fo && f.fo[st.id] && f.fo[st.id][d]) || {}).filter(([, o]) => o && (o[0] || o[1])).map(([i, o]) => ({ frame: +i + 1, x: o[0], y: o[1] }))]).filter(([, a]) => a.length))
        }]).filter(([, v]) => v.frames_at_least || Object.keys(v.offsets).length))
      })),
      files: { 'project.sprite.json': '사이트에서 다시 열 수 있는 원본 프로젝트', 'images/': '올린 원본 파츠 이미지', 'final_frames/': '모든 파츠를 합성한 최종 프레임 (1배, 애니메이션/방향/번호)', 'preview/': '4배 확대 미리보기 GIF와 1배 스프라이트 시트 (행 순서는 README 참고)' }
    };
    add('manifest.json', JSON.stringify(manifest, null, 2));
    add('project.sprite.json', serialize());
    add('README.md', shareReadme(manifest, sheetRows));
    return { files, name: fname(P.name) + '_share.zip' };
  }
  function shareReadme(m, rows) {
    const L = [];
    L.push(`# ${m.character} — 스프라이트 파츠 공유 패키지`, '');
    L.push(`이 폴더는 [Sprite Parts Studio](${SITE_URL})에서 만든 캐릭터의 **모든 정보**를 담고 있어요.`, '');
    L.push('## 여는 방법', `- 사이트에서 **[열기]** → 이 ZIP 파일이나 \`project.sprite.json\`을 고르면 만든 사람과 똑같은 화면이 나와요.`,
      '- 사이트 없이 보려면 `preview/`의 GIF, `final_frames/`의 PNG를 보면 돼요.', '- 다른 AI에게 전달할 때는 이 README와 `manifest.json`(구조화된 전체 정보)을 함께 주세요.', '');
    L.push('## 기본 정보', `- 캔버스: ${m.canvas.width}×${m.canvas.height} px`, `- 방향: down=${DIR_KO.down}, up=${DIR_KO.up}, left=${DIR_KO.left}, right=${DIR_KO.right}`,
      `- ${m.coordinates}`, `- 레이어: ${m.layer_rule}`, `- 규칙: ${m.rules.explain}`,
      `  - 반대쪽 반전 ${m.rules.mirror_missing_side ? '켜짐' : '꺼짐'} · 아이들 대체 ${m.rules.idle_fallback ? '켜짐' : '꺼짐'} · 1번=기본 이미지 ${m.rules.base_as_frame_1 ? '켜짐' : '꺼짐'}`, '');
    L.push('## 애니메이션', '', '| 이름 | 종류 | FPS | 방향별 프레임 수 (앞/뒤/왼/오) | 테스트 키 | 움직임 템플릿 |', '|---|---|---|---|---|---|');
    for (const a of m.animations) L.push(`| ${a.name} | ${a.kind} | ${a.fps ?? '-'} | ${DIRS.map(d => a.final[d] ? a.final[d].frames : 0).join(' / ')} | ${a.test_key || '-'} | ${a.motion_template ? a.motion_template.frames + '프레임' : '-'} |`);
    L.push('');
    for (const a of m.animations) if (a.motion_template) {
      L.push(`### '${a.name}' 움직임 템플릿 (파츠별 프레임 이동, x,y px)`, '', `| 파츠 | ${[...Array(a.motion_template.frames).keys()].map(i => i + 1).join(' | ')} |`, `|---|${'---|'.repeat(a.motion_template.frames)}`);
      for (const [pn, arr] of Object.entries(a.motion_template.offsets_per_part)) L.push(`| ${pn} | ${arr.map(o => `${o.x},${o.y}`).join(' | ')} |`);
      L.push('');
    }
    if (m.folders.length) {
      L.push('## 폴더 (레이어 묶음)', '', '폴더 움직임 = 그 프레임에서 폴더 안 레이어 **모두**에 더하는 이동(x,y px). 아래 파츠별 프레임의 "이동"은 폴더 움직임을 뺀 레이어 자신의 값이에요.', '');
      for (const f of m.folders) {
        L.push(`### 📁 ${f.name}${f.visible ? '' : ' (숨김)'}`, `- 안의 레이어(앞→뒤): ${f.members_front_to_back.join(', ') || '없음'}`);
        for (const [an, mv] of Object.entries(f.movement)) {
          L.push(`- '${an}'${mv.frames_at_least ? ` · 프레임 수 최소 ${mv.frames_at_least}` : ''}`);
          for (const [d, arr] of Object.entries(mv.offsets)) L.push(`  - ${DIR_KO[d]}: ${arr.map(o => `${o.frame}번(${o.x},${o.y})`).join(' ')}`);
        }
        L.push('');
      }
    }
    const exc = m.parts.flatMap(p => p.layer_order_exceptions.map(e => ({ p, e })));
    if (exc.length) {
      L.push('## ⚠️ 방향별 레이어 순서 예외 (주석)', '', '아래 방향에서는 기본 레이어 순서와 다르게 그려야 해요. 리소스를 새로 만들거나 넣을 때 이 순서를 지켜 주세요.', '');
      for (const { p, e } of exc) L.push(`- **${e.sentence}**${e.note ? ` — ${e.note}` : ''}${e.active_now ? '' : ' (지금 쓰는 모양이 아니라 현재 최종본에는 적용 안 됨)'}`);
      L.push('', '방향별 실제 레이어 순서 (앞 → 뒤):', '');
      for (const d of DIRS) L.push(`- ${DIR_KO[d]}: ${m.layer_order_by_direction[d].join(' > ')}`);
      L.push('');
    }
    if (m.combo_reviews.length) {
      L.push('## 조합 검수 결과 (조합표)', '');
      for (const c of m.combo_reviews) L.push(`- ${c.status === 'ok' ? '✓ 자연스러움' : '✗ 어색함'}: ${c.combination}${c.note ? ` — ${c.note}` : ''}`);
      L.push('');
    }
    L.push('## 파츠 (위에서부터 앞 레이어)', '');
    for (const p of m.parts) {
      L.push(`### ${p.layer}. ${p.name}${p.layer_note ? ` (${p.layer_note})` : ''}`, `- 위치: x ${p.position.x}, y ${p.position.y}${p.folder ? ` · 폴더: ${p.folder}` : ''} · 보이기: ${p.visible ? '예' : '아니오'}${p.hidden_by_rule ? ` · 지금 '${p.hidden_by_rule}' 규칙 때문에 숨김` : ''}`,
        `- 모양(파츠넘버): ${p.shapes.map(s => s.shape).join(', ')} · 최종본에 쓰는 모양: ${p.active_shape}`);
      for (const e of p.layer_order_exceptions) L.push(`- ↕ 순서 예외: ${e.sentence}${e.note ? ` — ${e.note}` : ''}`);
      for (const cv of p.conditional_versions) for (const x of cv.versions) L.push(`- 🔀 조건부 버전: ${x.sentence}`);
      for (const sh of p.shapes) {
        L.push('', `**모양 ${sh.shape}**${sh.in_use ? ' (사용 중)' : ''}${sh.hides_while_used.length ? ` — 이 모양일 때 숨기는 파츠: ${sh.hides_while_used.map(h => `${h.part} ${h.shape === 'all' ? '(전체)' : h.shape}`).join(', ')}` : ''}`, '');
        L.push('| 애니메이션 | 방향 | 프레임 순서 (이미지 · 반전 · 이동 · 출처) |', '|---|---|---|');
        for (const [an, dirs] of Object.entries(sh.animations)) for (const d of DIRS) if (dirs[d]) {
          L.push(`| ${an} | ${DIR_KO[d]} | ${dirs[d].map(f => `${f.frame}) \`${f.image || '?'}\`${f.flipped ? ' 반전' : ''}${f.offset ? ` 이동(${f.offset.x},${f.offset.y})` : ''} · ${f.source}`).join('<br>')} |`);
        }
      }
      L.push('');
    }
    if (rows.length) L.push('## preview/sheet_x1.png 행 순서', '', ...rows.map((r, i) => `${i + 1}. ${r.name} · ${DIR_KO[r.dir]} (${r.n}프레임)`), '');
    return L.join('\n');
  }
  async function downloadShare() {
    try {
      toast('공유 패키지를 만드는 중…', 10000);
      const { files, name } = await buildSharePackage();
      download(new Blob([ZipMaker.makeZip(files)], { type: 'application/zip' }), name);
      toast(`공유 패키지를 저장했어요 (${files.length}개 파일)`, 4000);
    } catch (err) { console.error(err); toast('공유 패키지를 만들지 못했어요: ' + err.message, 5000); }
  }

  // 공유 창
  const shareDlg = $('#shareDlg');
  const shareLink = () => `${SITE_URL}?project=${encodeURIComponent('shared/' + nfc($('#shName').value || '')).replace(/%2F/g, '/')}`;
  $('#btnShare').addEventListener('click', () => {
    if (!$('#shName').value) $('#shName').value = `${fname(P.name)}_share.zip`;
    $('#shLink').value = shareLink();
    shareDlg.showModal();
  });
  $('#shName').addEventListener('input', () => { $('#shLink').value = shareLink(); });
  $('#shZip').addEventListener('click', downloadShare);
  // 화샤드에 보내기: 공유 패키지(ZIP)를 화샤드 서버로 보내고, 돌려받은 미리 보기 주소를 연다
  const SWS_URL = 'https://qkvrjzbxrfbbanjznrmq.supabase.co/functions/v1/dot-sync'; // 화샤드의 받는 주소
  async function sendToSws() {
    if (!SWS_URL) return toast('화샤드 받는 주소가 아직 없어요');
    let key = localStorage.getItem('sws-send-key') || '';
    if (!key) { key = (prompt('화샤드에서 받은 보내기 열쇠를 넣어 주세요') || '').trim(); if (!key) return; }
    const btn = $('#shSend');
    const win = window.open('', '_blank'); if (win) win.opener = null; // 누른 순간에 빈 탭을 먼저 열어 둔다(보낸 뒤에 열면 팝업으로 막힘)
    btn.disabled = true;
    try {
      toast('화샤드로 보내는 중…', 30000);
      const { files } = await buildSharePackage();
      const res = await fetch(SWS_URL, { method: 'POST', headers: { 'content-type': 'application/zip', 'x-dot-key': key },
        body: new Blob([ZipMaker.makeZip(files)], { type: 'application/zip' }) });
      const r = await res.json().catch(() => ({}));
      if (res.status === 401) { localStorage.removeItem('sws-send-key'); throw new Error('열쇠가 맞지 않아요'); }
      if (!res.ok || !r.ok) throw new Error(r.msg || `서버 응답 ${res.status}`);
      localStorage.setItem('sws-send-key', key); // 열쇠는 이 브라우저에만 저장
      toast('보냈어요. 화샤드 미리 보기에서 확인해 주세요', 6000);
      if (!/^https:\/\//.test(r.url || '')) throw new Error('미리 보기 주소를 받지 못했어요');
      if (win) win.location.replace(r.url); else if (confirm('보냈어요. 이 탭에서 미리 보기를 열까요?')) location.href = r.url;
    } catch (err) { if (win) win.close(); console.error(err); toast('보내지 못했어요: ' + err.message, 6000); }
    finally { btn.disabled = false; }
  }
  $('#shSend').addEventListener('click', sendToSws);
  $('#shCopy').addEventListener('click', async () => {
    $('#shLink').select();
    try { await navigator.clipboard.writeText($('#shLink').value); toast('링크를 복사했어요'); }
    catch (e) { document.execCommand('copy'); toast('링크를 복사했어요'); }
  });
  // ?project=주소 로 열기 (공유 링크)
  async function openFromUrl(src, hadWork) {
    try {
      const url = new URL(src, location.href);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`파일을 찾을 수 없어요 (${res.status}). 올린 지 1~2분이 지났는지, 파일 이름이 맞는지 확인해 주세요`);
      const blob = await res.blob();
      const name = decodeURIComponent(url.pathname.split('/').pop() || 'project.json');
      const text = await projectTextFrom(new File([blob], name, { type: blob.type }));
      if (hadWork && !confirm('공유받은 프로젝트를 열까요?\n이 브라우저에 저장돼 있던 작업은 이 프로젝트로 바뀌어요.\n(필요하면 취소하고 먼저 "파일로 저장"하세요)')) return;
      load(text);
      changed(true);
      toast(`공유받은 '${P.name}' 프로젝트를 열었어요`, 4000);
    } catch (err) {
      toast('공유 링크를 열지 못했어요: ' + err.message, 7000);
    } finally {
      history.replaceState(null, '', location.pathname);
    }
  }

  function saveFile() {
    gcImages();
    download(new Blob([serialize()], { type: 'application/json' }), `${fname(P.name)}.sprite.json`);
    toast('프로젝트 파일을 저장했어요');
  }
  async function projectTextFrom(file) {
    if (/\.zip$/i.test(file.name) || file.type === 'application/zip') {
      const entries = ZipMaker.readZip(await file.arrayBuffer());
      const e = entries.find(x => /(^|\/)project\.sprite\.json$/i.test(x.name)) || entries.find(x => /\.sprite\.json$/i.test(x.name)) || entries.find(x => /\.json$/i.test(x.name) && !/manifest\.json$/i.test(x.name));
      if (!e) throw new Error('ZIP 안에 프로젝트 파일(project.sprite.json)이 없어요');
      return new TextDecoder().decode(await e.read());
    }
    return file.text();
  }
  async function openProjectFile(file) {
    try {
      const text = await projectTextFrom(file);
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
    const stName = sid => proj.states.find(x => x.id === sid).name;
    const toVariant = (sp, num, frames) => {
      const v = { num, frames: {} };
      for (const sid in frames) {
        v.frames[sid] = {};
        for (const d in frames[sid]) {
          const list = frames[sid][d];
          v.frames[sid][d] = list.map((data, i) => {
            const id = 'img_' + uid();
            // 새 파일명 양식과 같은 이름으로 저장 (1장이면 애니넘버 없음)
            const name = makeName(sp.name, d, num, sid === 'base' ? '' : stName(sid), list.length > 1 ? i + 1 : null, '.png');
            proj.images[id] = { name, data, w: SampleCharacter.size, h: SampleCharacter.size };
            return id;
          });
        }
      }
      return v;
    };
    for (const sp of parts) {
      // 기본(정지): 아이들 첫 장을 정지 이미지로
      const withBase = f => f.idle ? { base: Object.fromEntries(Object.entries(f.idle).filter(([, l]) => l.length).map(([d, l]) => [d, [l[0]]])), ...f } : f;
      sp.frames = withBase(sp.frames);
      if (sp.variants) sp.variants = sp.variants.map(withBase);
      const part = { id: 'p_' + uid(), name: sp.name, visible: true, x: 0, y: 0, active: 1,
        variants: [toVariant(sp, 1, sp.frames), ...(sp.variants || []).map((f, i) => toVariant(sp, i + 2, f))] };
      proj.parts.push(part);
    }
    // 예제 액션: '옷' 걷기 프레임 일부 재사용 (오른쪽은 반전으로 대체)
    const bf = proj.parts.find(p => p.name === '옷').variants[0].frames;
    bf.s_wave = { down: bf.walk.down.slice(0, 2), up: bf.walk.up.slice(0, 2), left: bf.walk.left.slice(0, 2) };
    // 예제 움직임 템플릿: '숨쉬기' = 기본(정지) 이미지 + 상체 1px 들썩임, 눈은 4번째 프레임만 깜빡임 그림으로 교체
    const breath = { id: 's_breath', name: '숨쉬기', fps: 4, loop: true, key: 'KeyK', builtin: false, motion: { on: true, n: 4, offs: {} } };
    proj.states.push(breath);
    for (const p of proj.parts) breath.motion.offs[p.id] = p.name === '옷' ? [] : [[0, 0], [0, 0], [0, 1], [0, 1]];
    const eye = proj.parts.find(p => p.name === '눈').variants[0];
    for (const d of DIRS) { const l = eye.frames.idle[d]; if (l && l.length >= 4) setOver(eye, 's_breath', d, 3, l[3]); }
    const had = P.parts.length;
    if (had) pushUndo();
    const keepUndo = undoStack;
    load(proj);
    undoStack = had ? keepUndo : [];
    ui.partId = proj.parts[0].id;
    await waitImages();
    changed(true);
    toast('예제를 불러왔어요! W A S D로 움직이고 J로 액션, K로 숨쉬기(움직임 템플릿 예시) · 머리는 모양 1/2를 바꿔 볼 수 있어요', 5000);
  }
  $('#btnSample').addEventListener('click', loadSample);

  // ── 도트 편집 (애니메이션 탭) ───────────────────────────
  // 편집 결과는 늘 새 이미지로 저장 (되돌리기 가능). 바뀌는 건 '이 애니메이션·방향·프레임 칸' 하나뿐.
  const pixDlg = $('#pixDlg'), pxCanvas = $('#pxCanvas'), pxStage = $('#pxStage');
  const DEF_PAL = ['#000000', '#1d1d29', '#3b3b4f', '#5d5d75', '#8a8aa3', '#b8b8cc', '#e4e4ee', '#ffffff',
    '#5a2e1c', '#8b4a2b', '#c27a4a', '#e8b48a', '#f7dcc0', '#ffe9dc', '#f4a6a6', '#e86a6a',
    '#c0303a', '#7a1a2a', '#f29a3a', '#f7d046', '#fff3a0', '#9ad24a', '#3fa34d', '#1f6b45',
    '#2f6fed', '#1f3fa8', '#58c4f0', '#a0e4f7', '#7a4ac8', '#c08ae8', '#f07ac8', '#ffd0ec'];
  const PX = { open: false, tool: 'brush', size: 1, color: [0, 0, 0, 255], zoom: 8, recent: [], undo: [], redo: [], dirty: false };
  const hex2rgba = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255, 255]; };
  const rgba2hex = c => '#' + c.slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join('');
  /** 고른 칸의 상태: 어떤 그림을, 어디에 그리는지 */
  function pixCell(p, sid, dir, fi) {
    const st = getState(sid);
    if (!st) return { err: '애니메이션을 찾을 수 없어요' };
    const r = partFrames(p, sid, dir);
    if (fi >= r.ids.length) return { err: '그릴 프레임이 없어요' };
    const flip = r.fl ? r.fl[fi] : r.flip;
    if (r.via && r.via.startsWith('idle')) return { err: `이 칸은 '${st.name}'에 그림이 없어 아이들을 빌려 쓰는 중이라 여기서 그릴 수 없어요` };
    if (flip || r.via === 'mirror') return { err: '반대쪽 그림을 좌우 반전해서 쓰는 칸이라 그릴 수 없어요. 이 방향에 그림을 먼저 넣어 주세요' };
    const id = r.ids[fi], rec = P.images[id];
    if (!rec) return { err: '이미지를 찾을 수 없어요' };
    const [dx, dy] = r.offs ? r.offs[fi] : [0, 0];
    const ff = folderOff(p, sid, dir, fi) || [0, 0];
    return { p, st, sid, dir, fi, r, id, rec, x: p.x + dx + ff[0], y: p.y + dy + ff[1] };
  }
  function refCount(id) { let n = 0; for (const q of P.parts) forEachId(q, x => { if (x === id) n++; }); return n; }
  async function openPixel(p, sid, dir, fi) {
    const c = pixCell(p, sid, dir, fi);
    if (c.err) { toast(c.err, 4000); return; }
    const im = getImg(c.id) || await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = c.rec.data; });
    if (!im) { toast('이미지를 불러오지 못했어요'); return; }
    Object.assign(PX, { cell: c, dirty: false, open: true });
    const w = im.naturalWidth, h = im.naturalHeight;
    PX.work = document.createElement('canvas'); PX.work.width = w; PX.work.height = h;
    PX.wctx = PX.work.getContext('2d', { willReadFrequently: true });
    const toData = img => { PX.work.width = img.naturalWidth; PX.work.height = img.naturalHeight; PX.wctx.clearRect(0, 0, PX.work.width, PX.work.height); PX.wctx.drawImage(img, 0, 0); return PX.wctx.getImageData(0, 0, PX.work.width, PX.work.height); };
    // 1버전 = 이 칸의 그림, 2버전부터 = 함께 쓰는 파츠에 따른 대체 그림
    PX.vers = [{ alt: null, img: toData(im), undo: [], redo: [], dirty: false }];
    for (const a of altsOf(activeV(p), sid, dir, fi)) {
      const ai = getImg(a.img) || await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = (P.images[a.img] || {}).data || ''; });
      if (!a.g) a.g = 'g_' + uid(); // 예전 버전엔 묶음 id가 없음
      if (ai) PX.vers.push({ alt: { part: a.part, v: a.v || 0, ex: (a.ex || []).map(x => ({ ...x })), with: (a.with || []).map(x => ({ ...x })), g: a.g, anims: altAnimsWith(p, a.g, sid) }, src: a.img, img: toData(ai), undo: [], redo: [], dirty: false });
    }
    PX.altsChanged = false;
    PX.oldGroups = PX.vers.slice(1).map(x => x.alt.g);
    pxUseVer(0, true);
    // 다른 레이어 합성 (같은 애니·방향·프레임)
    // 다른 레이어 합성 (같은 애니·방향·프레임): 이 파츠보다 뒤 / 앞을 따로 → '그대로' 보기에서 실제 겹침 순서대로
    const order = layerOrder(dir), me = order.indexOf(p);
    const front = new Set(order.slice(0, me).map(q => q.id)), back = new Set(order.slice(me + 1).map(q => q.id));
    PX.back = compose(sid, dir, fi, document.createElement('canvas'), back);
    PX.front = compose(sid, dir, fi, document.createElement('canvas'), front);
    pxOthersUI();
    // 보이는 영역 = 캔버스 ∪ 이미지
    const x0 = Math.min(0, c.x), y0 = Math.min(0, c.y);
    PX.view = { x0, y0, w: Math.max(P.canvas.w, c.x + w) - x0, h: Math.max(P.canvas.h, c.y + h) - y0 };
    const shared = refCount(c.id) > 1 || (c.r.ids.indexOf(c.id) !== fi) || (isBaseLinked(c) && !c.st.still);
    $('#pxInfo').textContent = `${p.name} · ${c.st.name} · ${DIR_LABEL[dir]} ${fi + 1}번${c.st.still ? '' : ' 프레임'} · ${w}×${h}px` +
      (c.st.still ? ' · 기본(정지) 이미지라 애니 1번에 자동으로 붙은 칸도 같이 바뀌어요' : shared ? ' · 다른 칸과 같이 쓰는 그림이라, 적용하면 이 칸만 새 그림으로 바뀌어요' : '');
    pixDlg.showModal();
    pxVersUI();
    pxFit();
    pxPalettes();
    pxSyncTools();
  }
  const isBaseLinked = c => { const b = baseOf(c.p, c.dir); return !!(b && b.id === c.id); };
  /** 묶음 g인 버전이 들어 있는 다른 애니 목록 */
  function altAnimsWith(p, g, exceptSid) {
    const out = new Set(), al = activeV(p).alts || {};
    for (const s2 in al) if (s2 !== exceptSid) for (const d in al[s2]) for (const i in al[s2][d]) if (al[s2][d][i].some(a => a.g === g)) out.add(s2);
    return out;
  }
  /** 애니 sid에서 그림 srcId와 같은 그림(같은 파일 또는 픽셀이 같은 복사본)을 쓰는 칸들 */
  function sameImageCells(p, sid, srcId, dir) {
    const h = hashOfId(srcId), out = [];
    for (const d of [dir]) { // 버전은 방향마다 따로 그리니까 같은 방향만
      const r = partFrames(p, sid, d);
      if (!r.ids.length || (r.via && (r.via.startsWith('idle') || r.via === 'mirror'))) continue;
      r.ids.forEach((id, k) => { if ((r.fl ? r.fl[k] : r.flip)) return; if (id === srcId || (h && hashOfId(id) === h)) out.push({ d, k }); });
    }
    return out;
  }
  function removeAltGroup(v, sid, g, keep, only) {
    const al = v.alts && v.alts[sid];
    if (!al) return;
    for (const d in al) for (const i in al[d]) {
      if (keep && keep.d === d && keep.k === +i) continue;
      al[d][i] = al[d][i].filter(a => !(a.g === g && (!only || only(a)))); if (!al[d][i].length) delete al[d][i];
    }
  }
  const loadImgEl = id => getImg(id) || (P.images[id] ? new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = P.images[id].data; }) : Promise.resolve(null));
  /** 1버전(base)과 2버전(ver)의 차이(바뀐 픽셀)만 다른 그림(target) 위에 얹은 새 이미지 */
  async function diffRec(target, base, ver, name) {
    const w = target.naturalWidth, h = target.naturalHeight;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(target, 0, 0);
    const out = g.getImageData(0, 0, w, h), o = out.data;
    const px = (im, x, y) => (x < im.width && y < im.height) ? (y * im.width + x) * 4 : -1;
    let n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = px(base, x, y), b = px(ver, x, y);
      const A = a < 0 ? [0, 0, 0, 0] : base.data.slice(a, a + 4), B = b < 0 ? [0, 0, 0, 0] : ver.data.slice(b, b + 4);
      if (!A[3] && !B[3]) continue;
      if (A[0] === B[0] && A[1] === B[1] && A[2] === B[2] && A[3] === B[3]) continue;
      const k = (y * w + x) * 4; o[k] = B[0]; o[k + 1] = B[1]; o[k + 2] = B[2]; o[k + 3] = B[3]; n++;
    }
    g.putImageData(out, 0, 0);
    const data = cv.toDataURL('image/png');
    const im = new Image(); im.src = data; await im.decode();
    const rec = { id: 'img_' + uid(), name, orig: name, data, w, h, hash: pixelHash(im) };
    imgCache.set(rec.id, im);
    return { rec, n };
  }
  function pxUseVer(i, quiet) {
    if (PX.vers[PX.cur] && !quiet) PX.vers[PX.cur].img = PX.img;
    PX.cur = i;
    const ver = PX.vers[i];
    PX.img = ver.img; PX.undo = ver.undo; PX.redo = ver.redo;
    if (PX.work.width !== PX.img.width || PX.work.height !== PX.img.height) { PX.work.width = PX.img.width; PX.work.height = PX.img.height; }
    if (!quiet) { pxVersUI(); pxRender(); pxPalettes(); }
  }
  const exOne = x => { const q = getPart(x.part); return q ? `${q.name}${x.v ? ' ' + x.v + '번' : '(모든 모양)'}` : ''; };
  const exLabel = x => [x, ...(x.with || [])].map(exOne).filter(Boolean).join(' + ');
  const liveEx = a => (a.ex || []).filter(x => getPart(x.part) && !exSelf(a, x));
  const liveWith = a => (a.with || []).filter(x => getPart(x.part));
  const altLabel = a => { const q = getPart(a.part); if (!q) return '조건 없음'; const ex = liveEx(a), w = liveWith(a);
    return `${q.name}${a.v ? ' ' + a.v + '번' : ''}${w.map(x => ' + ' + exLabel(x)).join('')}${ex.length ? ` (제외 ${ex.map(exLabel).join('·')})` : ''}`; };
  const altKey = a => [`${a.part}:${a.v || 0}`, ...liveWith(a).map(x => `${x.part}:${x.v || 0}`).sort()].join('&');
  function pxVersUI() {
    const c = PX.cell, others = P.parts.filter(q => q !== c.p);
    const ver = PX.vers[PX.cur];
    const tabs = PX.vers.map((x, i) => `<button type="button" data-ver="${i}" class="${i === PX.cur ? 'on' : ''}" title="${i ? `'${esc(altLabel(x.alt))}'와(과) 함께 쓰일 때 이 그림을 써요` : '평소에 쓰는 그림'}">${i + 1}버전${i ? ` <small>+${esc(altLabel(x.alt))}</small>` : ' <small>기본</small>'}${x.dirty ? ' •' : ''}</button>`).join('');
    let cond = '';
    if (ver.alt) {
      const q = getPart(ver.alt.part);
      cond = `<div class="pix-cond"><b>${PX.cur + 1}버전 조건</b> — 이 파츠와 함께 쓰일 때:
        <select id="pxAltPart" aria-label="함께 쓰는 파츠">${others.map(o => `<option value="${o.id}"${o.id === ver.alt.part ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select>
        <select id="pxAltV" aria-label="모양">${[`<option value="0">모든 모양</option>`, ...(q ? q.variants : []).map(x => `<option value="${x.num}"${x.num === ver.alt.v ? ' selected' : ''}>모양 ${x.num}</option>`)].join('')}</select>
        <button type="button" class="sm danger" id="pxAltDel">이 버전 삭제</button>
        <div class="pix-ex"><span>그리고 이 파츠도 함께일 때 (조합 전용):</span>
          ${liveWith(ver.alt).map((x, k) => `<span class="hr-chip w-chip">+ ${esc(exLabel(x))}<button type="button" data-wdel="${k}" aria-label="${esc(exLabel(x))} 조건 삭제">×</button></span>`).join('') || '<em>없음</em>'}
          <select id="pxAltWith" aria-label="함께 맞아야 하는 조건 추가"><option value="">+ 조건 추가</option>
            ${P.parts.filter(o => o !== c.p && o.id !== ver.alt.part && !liveWith(ver.alt).some(x => x.part === o.id)).map(o => `<optgroup label="${esc(o.name)}"><option value="${o.id}|0">${esc(o.name)} 모든 모양</option>${o.variants.map(x => `<option value="${o.id}|${x.num}">${esc(o.name)} ${x.num}번</option>`).join('')}</optgroup>`).join('')}
          </select></div>
        <div class="pix-ex"><span>단, 이 파츠를 쓸 때는 제외 (1버전 사용):</span>
          ${liveEx(ver.alt).map((x, k) => `<span class="hr-chip">${esc(exLabel(x))}<button type="button" data-exdel="${k}" aria-label="${esc(exLabel(x))} 제외 삭제">×</button></span>`).join('') || '<em>없음</em>'}
          <select id="pxAltEx" aria-label="제외할 파츠·모양 추가"><option value="">+ 제외 추가</option>
            ${P.parts.filter(o => o !== c.p).map(o => { const has = n => liveEx(ver.alt).some(x => x.part === o.id && (x.v || 0) === n);
              return `<optgroup label="${esc(o.name)}">${has(0) ? '' : `<option value="${o.id}|0">${esc(o.name)} 모든 모양</option>`}${o.variants.filter(x => !has(x.num) && !(o.id === ver.alt.part && ver.alt.v && x.num === ver.alt.v)).map(x => `<option value="${o.id}|${x.num}">${esc(o.name)} ${x.num}번</option>`).join('')}</optgroup>`; }).join('')}
          </select></div>
        <div class="pix-anims"><span>함께 적용할 애니:</span>
          <label class="check"><input type="checkbox" checked disabled> ${esc(c.st.name)} <small>(지금)</small></label>
          ${P.states.filter(x => x.id !== c.sid).map(x => `<label class="check" title="'${esc(x.name)}'에서 이 칸과 같은 그림을 쓰는 칸에도 이 버전을 걸어요"><input type="checkbox" name="pxAltAnim" value="${x.id}"${ver.alt.anims.has(x.id) ? ' checked' : ''}> ${esc(x.name)}</label>`).join('')}
        </div></div>`;
    }
    $('#pxVers').innerHTML = `<div class="pix-tabs">${tabs}
      ${others.length ? '<button type="button" class="sm" id="pxAltAdd" title="지금 그림을 복사해서, 특정 파츠와 함께 쓰일 때만 쓰는 버전을 만들어요">+ 버전 추가</button>' : ''}
      ${comboCtxFor(c.p).length ? `<button type="button" class="sm primary" id="pxComboAdd" title="조합표에서 고른 파츠들의 '지금 모양' 조합에서만 쓰는 버전을 만들어요 (이미 있으면 그 버전으로 이동). 다른 조합에는 영향이 없어요">🧩 지금 조합 전용 버전 <small>${esc(comboCtxFor(c.p).map(exLabel).join(' + '))}</small></button>` : ''}</div>${cond}`;
  }
  /** 조합표에서 고른 조합이 아직 화면에 그대로 있으면, 편집 중인 파츠를 뺀 나머지 조건 */
  // 조합 파츠 = 조합표에서 고른 가로·세로·함께 볼 파츠(저장됨). 없으면 이 칸 버전 조건에 나오는 파츠. 모양은 '지금' 모양
  function comboCtxFor(p) {
    const ax = P.settings.cbAxes || {};
    let ids = [ax.row, ax.col, ax.page].filter(id => id && getPart(id));
    if (!ids.length && PX.cell) {
      const set = new Set();
      PX.vers.slice(1).forEach(x => [x.alt, ...(x.alt.with || [])].forEach(y => set.add(y.part)));
      ids = [...set].filter(id => getPart(id) && getPart(id).variants.length > 1);
    }
    return [...new Set(ids)].filter(id => id !== p.id).map(id => ({ part: id, v: getPart(id).active }));
  }
  $('#pxVers').addEventListener('click', e => {
    const t = e.target.closest('[data-ver]');
    if (t) { pxUseVer(+t.dataset.ver); return; }
    const combo = e.target.closest('#pxComboAdd');
    if (e.target.closest('#pxAltAdd') || combo) {
      const c = PX.cell, q = P.parts.find(o => o !== c.p), cx = combo ? comboCtxFor(c.p) : [];
      if (cx.length) {
        const k = altKey({ part: cx[0].part, v: cx[0].v, with: cx.slice(1) });
        const at = PX.vers.findIndex((x, i) => i && altKey(x.alt) === k);
        if (at > 0) { pxUseVer(at); toast(`'${altLabel(PX.vers[at].alt)}' 조합 전용 버전이 이미 있어서 그 버전으로 옮겼어요`, 3500); return; }
      }
      PX.vers[PX.cur].img = PX.img;
      const src = PX.vers[PX.cur].img;
      const alt = cx.length ? { part: cx[0].part, v: cx[0].v, with: cx.slice(1).map(x => ({ ...x })) } : { part: q.id, v: 0, with: [] };
      PX.vers.push({ alt: { ...alt, ex: [], g: 'g_' + uid(), anims: new Set() }, img: new ImageData(new Uint8ClampedArray(src.data), src.width, src.height), undo: [], redo: [], dirty: true });
      PX.altsChanged = true; PX.dirty = true;
      pxUseVer(PX.vers.length - 1);
      toast(cx.length ? `'${altLabel(alt)}' 조합에서만 쓰는 버전을 만들었어요. 다른 조합에는 영향이 없어요` : '지금 그림을 복사해 새 버전을 만들었어요. 위에서 함께 쓰는 파츠를 고르고 그려 주세요', 4500);
      return;
    }
    const wd = e.target.closest('[data-wdel]');
    if (wd) { const ver = PX.vers[PX.cur]; ver.touched = true; ver.alt.with = liveWith(ver.alt); ver.alt.with.splice(+wd.dataset.wdel, 1); PX.altsChanged = true; PX.dirty = true; pxVersUI(); return; }
    const xd = e.target.closest('[data-exdel]');
    if (xd) { const ver = PX.vers[PX.cur]; ver.touched = true; ver.alt.ex = liveEx(ver.alt); ver.alt.ex.splice(+xd.dataset.exdel, 1); PX.altsChanged = true; PX.dirty = true; pxVersUI(); return; }
    if (e.target.closest('#pxAltDel')) {
      if (!confirm(`${PX.cur + 1}버전을 지울까요?`)) return;
      PX.vers.splice(PX.cur, 1); PX.altsChanged = true; PX.dirty = true;
      pxUseVer(0, true); pxVersUI(); pxRender(); pxPalettes();
    }
  });
  $('#pxVers').addEventListener('change', e => {
    const ver = PX.vers[PX.cur];
    if (!ver.alt) return;
    if (e.target.id === 'pxAltPart') { ver.alt.part = e.target.value; ver.alt.v = 0; }
    if (e.target.id === 'pxAltV') { ver.alt.v = +e.target.value; }
    if (e.target.id === 'pxAltWith') { if (!e.target.value) return; const [part, n] = e.target.value.split('|'); ver.alt.with = [...liveWith(ver.alt), { part, v: +n }]; }
    if (e.target.id === 'pxAltPart') ver.alt.with = liveWith(ver.alt).filter(x => x.part !== e.target.value);
    if (e.target.id === 'pxAltEx') { if (!e.target.value) return; const [part, n] = e.target.value.split('|'); ver.alt.ex = [...liveEx(ver.alt), { part, v: +n }]; }
    if (e.target.name === 'pxAltAnim') { if (e.target.checked) ver.alt.anims.add(e.target.value); else ver.alt.anims.delete(e.target.value); }
    ver.touched = true; PX.altsChanged = true; PX.dirty = true;
    pxVersUI();
  });
  function pxFit() {
    const sw = pxStage.clientWidth - 40, sh = pxStage.clientHeight - 40;
    PX.zoom = clamp(Math.floor(Math.min(sw / PX.view.w, sh / PX.view.h)), 1, 48);
    pxRender();
  }
  function pxSetZoom(z) { PX.zoom = clamp(Math.round(z), 1, 48); pxRender(); }
  function pxRender() {
    if (!PX.open) return;
    const { x0, y0, w, h } = PX.view, z = PX.zoom, c = PX.cell;
    if (pxCanvas.width !== w * z || pxCanvas.height !== h * z) { pxCanvas.width = w * z; pxCanvas.height = h * z; }
    $('#pxZoomVal').textContent = z + '×';
    const g = pxCanvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    // 체크 배경 (캔버스 픽셀 단위)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = (x + y) % 2 ? '#e3e9f3' : '#f6f8fc'; g.fillRect(x * z, y * z, z, z); }
    const om = pxOthersMode();
    const lay = cv => g.drawImage(cv, -x0 * z, -y0 * z, cv.width * z, cv.height * z);
    if (om === 'dim') { g.globalAlpha = 0.35; lay(PX.back); lay(PX.front); g.globalAlpha = 1; }
    if (om === 'full') lay(PX.back);
    if (PX.vers) PX.vers[PX.cur].img = PX.img;
    PX.wctx.putImageData(PX.img, 0, 0);
    g.drawImage(PX.work, (c.x - x0) * z, (c.y - y0) * z, PX.work.width * z, PX.work.height * z);
    if (om === 'full') lay(PX.front);
    if ($('#pxGrid').checked && z >= 6) {
      g.strokeStyle = 'rgba(40,60,100,.12)'; g.lineWidth = 1; g.beginPath();
      for (let x = 0; x <= w; x++) { g.moveTo(x * z + .5, 0); g.lineTo(x * z + .5, h * z); }
      for (let y = 0; y <= h; y++) { g.moveTo(0, y * z + .5); g.lineTo(w * z, y * z + .5); }
      g.stroke();
    }
    // 캔버스 테두리(파랑) · 이미지 테두리(주황 점선)
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(47,111,237,.7)'; g.strokeRect(-x0 * z + .5, -y0 * z + .5, P.canvas.w * z - 1, P.canvas.h * z - 1);
    g.setLineDash([4, 3]); g.strokeStyle = 'rgba(240,140,40,.9)';
    g.strokeRect((c.x - x0) * z + .5, (c.y - y0) * z + .5, PX.work.width * z - 1, PX.work.height * z - 1); g.setLineDash([]);
    // 브러쉬 미리보기
    if (PX.hover && (PX.tool === 'brush' || PX.tool === 'eraser')) {
      const s = PX.size, o = Math.floor((s - 1) / 2);
      g.strokeStyle = PX.tool === 'eraser' ? '#d23a3a' : '#2f6fed';
      g.strokeRect((PX.hover[0] - o + c.x - x0) * z + .5, (PX.hover[1] - o + c.y - y0) * z + .5, s * z - 1, s * z - 1);
    }
  }
  // 마우스 → 이미지 픽셀 좌표
  function pxAt(e) {
    const r = pxCanvas.getBoundingClientRect(), z = PX.zoom;
    const cx = Math.floor((e.clientX - r.left) / z) + PX.view.x0, cy = Math.floor((e.clientY - r.top) / z) + PX.view.y0;
    return [cx - PX.cell.x, cy - PX.cell.y, cx, cy];
  }
  function pxPut(x, y, col) {
    const { width: w, height: h, data } = PX.img;
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = (y * w + x) * 4;
    data[k] = col[0]; data[k + 1] = col[1]; data[k + 2] = col[2]; data[k + 3] = col[3];
  }
  function pxDab(x, y, erase) {
    const s = PX.size, o = Math.floor((s - 1) / 2), col = erase ? [0, 0, 0, 0] : PX.color;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) pxPut(x - o + i, y - o + j, col);
  }
  function pxLine(a, b, erase) {
    let [x0, y0] = a; const [x1, y1] = b;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      pxDab(x0, y0, erase);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function pxFill(x, y) {
    const { width: w, height: h, data } = PX.img;
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const k0 = (y * w + x) * 4, t = [data[k0], data[k0 + 1], data[k0 + 2], data[k0 + 3]], c = PX.color;
    const same = k => t[3] === 0 ? data[k + 3] === 0 : data[k] === t[0] && data[k + 1] === t[1] && data[k + 2] === t[2] && data[k + 3] === t[3];
    if (t[3] && t.every((v, i) => v === c[i])) return false;
    const seen = new Uint8Array(w * h), stack = [[x, y]];
    while (stack.length) {
      const [a, b] = stack.pop();
      if (a < 0 || b < 0 || a >= w || b >= h) continue;
      const n = b * w + a;
      if (seen[n] || !same(n * 4)) continue;
      seen[n] = 1; pxPut(a, b, c);
      stack.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
    return true;
  }
  function pxPick(x, y, cx, cy) {
    const { width: w, height: h, data } = PX.img;
    const om = pxOthersMode();
    const at = cv => { if (cx < 0 || cy < 0 || cx >= cv.width || cy >= cv.height) return null; const d = cv.getContext('2d').getImageData(cx, cy, 1, 1).data; return d[3] ? [d[0], d[1], d[2], 255] : null; };
    // 보이는 그대로: 앞 레이어(그대로 보기일 때) → 이 그림 → 뒤 레이어
    if (om === 'full') { const f = at(PX.front); if (f) return f; }
    if (x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3]) { const k = (y * w + x) * 4; return [data[k], data[k + 1], data[k + 2], 255]; }
    if (om !== 'off') return (om === 'dim' && at(PX.front)) || at(PX.back);
    return null;
  }
  // 다른 레이어 보기: off(끄기) / dim(흐리게) / full(그대로 100%)
  const pxOthersMode = () => ['off', 'dim', 'full'].includes(P.settings.pxOthers) ? P.settings.pxOthers : 'dim';
  function pxOthersUI() { pixDlg.querySelectorAll('[data-om]').forEach(b => { const on = b.dataset.om === pxOthersMode(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  const pxSnap = () => { PX.undo.push(new ImageData(new Uint8ClampedArray(PX.img.data), PX.img.width, PX.img.height)); if (PX.undo.length > 100) PX.undo.shift(); PX.redo.length = 0; };
  // 그린 칸 표시 (버전마다)
  function pxMark() { PX.dirty = true; const ver = PX.vers && PX.vers[PX.cur]; if (ver) { ver.dirty = true; ver.img = PX.img; } }
  function pxUndo(redo) {
    const from = redo ? PX.redo : PX.undo, to = redo ? PX.undo : PX.redo;
    if (!from.length) return;
    to.push(PX.img); PX.img = from.pop(); pxMark(); pxRender(); pxPalettes();
  }
  function pxSetColor(c, keepRecent) {
    PX.color = c;
    const hx = rgba2hex(c);
    $('#pxColor').value = hx; $('#pxHex').value = hx; $('#pxCur').style.background = hx;
    if (!keepRecent) { PX.recent = [hx, ...PX.recent.filter(x => x !== hx)].slice(0, 12); }
    pxPalettes();
  }
  function pxSetTool(t) { PX.tool = t; pxSyncTools(); pxRender(); }
  function pxSyncTools() {
    pixDlg.querySelectorAll('[data-tool]').forEach(b => { b.classList.toggle('on', b.dataset.tool === PX.tool); b.setAttribute('aria-pressed', b.dataset.tool === PX.tool); });
    $('#pxSize').value = PX.size; $('#pxSizeVal').textContent = PX.size;
    $('#pxCur').style.background = rgba2hex(PX.color);
    $('#pxUndo').disabled = !PX.undo.length; $('#pxRedo').disabled = !PX.redo.length;
  }
  function pxSetSize(n) { PX.size = clamp(n, 1, 16); pxSyncTools(); pxRender(); }
  function pxImageColors() {
    const d = PX.img.data, m = new Map();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const h = rgba2hex([d[i], d[i + 1], d[i + 2]]); m.set(h, (m.get(h) || 0) + 1); }
    const lum = h => { const c = hex2rgba(h); return c[0] * .3 + c[1] * .59 + c[2] * .11; };
    return [...m.keys()].sort((a, b) => lum(a) - lum(b)).slice(0, 64);
  }
  function pxPalettes() {
    const cur = rgba2hex(PX.color);
    const sw = (list, mine) => list.length ? list.map(h => `<button type="button" style="background:${h}" data-col="${h}"${mine ? ' data-mine="1"' : ''} class="${h === cur ? 'on' : ''}" title="${h}${mine ? ' · 우클릭으로 지우기' : ''}" aria-label="색 ${h}"></button>`).join('') : '<em>없음</em>';
    $('#pxRecent').innerHTML = sw(PX.recent);
    $('#pxImgPal').innerHTML = sw(pxImageColors());
    $('#pxMyPal').innerHTML = sw(P.settings.palette || [], true);
    $('#pxDefPal').innerHTML = sw(DEF_PAL);
    pxSyncTools();
  }
  // 캔버스 조작
  let pxDraw = null, pxPan = null, spaceDown = false;
  pxCanvas.addEventListener('contextmenu', e => e.preventDefault());
  pxCanvas.addEventListener('pointerdown', e => {
    if (!PX.open) return;
    e.preventDefault();
    pxStage.focus({ preventScroll: true }); // 색 코드 칸 등에 있던 포커스를 빼서 단축키가 먹게
    pxCanvas.setPointerCapture(e.pointerId);
    if (spaceDown || e.button === 1) { pxPan = { x: e.clientX, y: e.clientY, l: pxStage.scrollLeft, t: pxStage.scrollTop }; return; }
    const [x, y, cx, cy] = pxAt(e);
    const tool = e.altKey ? 'picker' : e.button === 2 ? 'eraser' : PX.tool;
    if (tool === 'picker') { const c = pxPick(x, y, cx, cy); if (c) pxSetColor(c); else toast('투명한 곳이에요'); return; }
    if (tool === 'fill') { pxSnap(); if (pxFill(x, y)) { pxMark(); pxRender(); pxPalettes(); } else PX.undo.pop(); return; }
    pxSnap();
    pxDraw = { last: [x, y], erase: tool === 'eraser' };
    pxDab(x, y, pxDraw.erase); pxMark(); pxRender();
  });
  pxCanvas.addEventListener('pointermove', e => {
    if (!PX.open) return;
    if (pxPan) { pxStage.scrollLeft = pxPan.l - (e.clientX - pxPan.x); pxStage.scrollTop = pxPan.t - (e.clientY - pxPan.y); return; }
    const [x, y] = pxAt(e);
    PX.hover = [x, y];
    const { width: w, height: h } = PX.img;
    $('#pxPos').textContent = x >= 0 && y >= 0 && x < w && y < h ? `x ${x}, y ${y}` : '이미지 밖';
    if (pxDraw) { pxLine(pxDraw.last, [x, y], pxDraw.erase); pxDraw.last = [x, y]; }
    pxRender();
  });
  const pxUp = () => { if (pxDraw) { pxDraw = null; pxPalettes(); if (PX.tool === 'brush') pxSetColor(PX.color); } pxPan = null; };
  pxCanvas.addEventListener('pointerup', pxUp);
  pxCanvas.addEventListener('pointercancel', pxUp);
  pxCanvas.addEventListener('pointerleave', () => { PX.hover = null; pxRender(); });
  pxStage.addEventListener('wheel', e => { if (!PX.open) return; e.preventDefault(); pxSetZoom(PX.zoom + (e.deltaY < 0 ? 1 : -1) * Math.max(1, Math.round(PX.zoom / 6))); }, { passive: false });
  pixDlg.addEventListener('keydown', e => {
    // 사이트 전체 단축키(되돌리기 등)로 새지 않게
    e.stopPropagation();
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); pxUndo(false); return; }
    if (mod && (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey))) { e.preventDefault(); pxUndo(true); return; }
    if (mod) return;
    if (e.key === 'Escape') { e.preventDefault(); pxClose(); return; }
    if (e.code === 'Space') { e.preventDefault(); spaceDown = true; pxStage.classList.add('panning'); return; }
    const t = { KeyB: 'brush', KeyE: 'eraser', KeyI: 'picker', KeyG: 'fill' }[e.code];
    if (t) { pxSetTool(t); return; }
    if (e.key === '[') pxSetSize(PX.size - 1);
    if (e.key === ']') pxSetSize(PX.size + 1);
    if (e.code === 'KeyO') { const m = ['off', 'dim', 'full'], n = m[(m.indexOf(pxOthersMode()) + 1) % 3]; P.settings.pxOthers = n; scheduleSave(); pxOthersUI(); pxRender(); toast(`다른 레이어: ${{ off: '끄기', dim: '흐리게', full: '그대로(100%)' }[n]}`, 1500); return; }
    if (e.key === '+' || e.key === '=') pxSetZoom(PX.zoom + 1);
    if (e.key === '-') pxSetZoom(PX.zoom - 1);
  });
  pixDlg.addEventListener('keyup', e => { if (e.code === 'Space') { spaceDown = false; pxStage.classList.remove('panning'); } });
  pixDlg.addEventListener('cancel', e => { e.preventDefault(); pxClose(); });
  pixDlg.addEventListener('click', e => {
    const tb = e.target.closest('[data-tool]'); if (tb) { pxSetTool(tb.dataset.tool); return; }
    const sw = e.target.closest('[data-col]'); if (sw) { pxSetColor(hex2rgba(sw.dataset.col)); if (PX.tool === 'eraser' || PX.tool === 'picker') pxSetTool('brush'); }
  });
  pixDlg.addEventListener('contextmenu', e => {
    const sw = e.target.closest('[data-mine]');
    if (!sw) return;
    e.preventDefault();
    P.settings.palette = (P.settings.palette || []).filter(h => h !== sw.dataset.col);
    scheduleSave(); pxPalettes();
  });
  $('#pxPalAdd').addEventListener('click', () => {
    const h = rgba2hex(PX.color);
    P.settings.palette = [...(P.settings.palette || []).filter(x => x !== h), h].slice(-64);
    scheduleSave(); pxPalettes();
  });
  $('#pxColor').addEventListener('input', e => { pxSetColor(hex2rgba(e.target.value)); if (PX.tool !== 'brush' && PX.tool !== 'fill') pxSetTool('brush'); });
  $('#pxHex').addEventListener('change', e => { const c = hex2rgba(e.target.value.trim()); if (c) pxSetColor(c); else e.target.value = rgba2hex(PX.color); });
  $('#pxHex').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.dispatchEvent(new Event('change')); pxStage.focus({ preventScroll: true }); } });
  $('#pxSize').addEventListener('input', e => pxSetSize(+e.target.value));
  $('#pxSizeDown').addEventListener('click', () => pxSetSize(PX.size - 1));
  $('#pxSizeUp').addEventListener('click', () => pxSetSize(PX.size + 1));
  $('#pxZoomIn').addEventListener('click', () => pxSetZoom(PX.zoom + Math.max(1, Math.round(PX.zoom / 4))));
  $('#pxZoomOut').addEventListener('click', () => pxSetZoom(PX.zoom - Math.max(1, Math.round(PX.zoom / 4))));
  $('#pxFit').addEventListener('click', pxFit);
  $('#pxOthers').addEventListener('click', e => {
    const b = e.target.closest('[data-om]');
    if (!b) return;
    P.settings.pxOthers = b.dataset.om; scheduleSave();
    pxOthersUI(); pxRender();
  });
  $('#pxGrid').addEventListener('change', pxRender);
  $('#pxUndo').addEventListener('click', () => pxUndo(false));
  $('#pxRedo').addEventListener('click', () => pxUndo(true));
  $('#pxClose').addEventListener('click', () => pxClose());
  $('#pxCancel').addEventListener('click', () => pxClose());
  $('#pxApply').addEventListener('click', () => pxApply());
  $('#pxDownload').addEventListener('click', () => {
    PX.wctx.putImageData(PX.img, 0, 0);
    const name = pxFileName();
    PX.work.toBlob(b => { download(b, name); toast(`'${name}'(으)로 내려받았어요. 원본 폴더에 덮어쓰면 PC 파일도 바뀌어요`, 4500); }, 'image/png');
  });
  function pxClose(force) {
    if (!force && PX.dirty && !confirm('그린 내용을 적용하지 않고 닫을까요?')) return;
    PX.open = false; pxDraw = null; spaceDown = false;
    pixDlg.close();
  }
  /** 저장될 파일 이름: 이 칸에서만 쓰던 그림이면 원래 이름, 다른 칸과 같이 쓰던 그림이면 양식 이름(파츠_방향_모양_애니_번호) */
  function pxFileName() {
    const c = PX.cell;
    const own = !isBaseLinked(c) && refCount(c.id) === 1 && c.r.ids.indexOf(c.id) === c.fi && !(c.r.via === 'motion' && !(c.r.ov && c.r.ov[c.fi]));
    const base = c.st.still ? `${c.p.name}_${DIR_TO_KO[c.dir]}_${activeV(c.p).num}` : `${c.p.name}_${DIR_TO_KO[c.dir]}_${activeV(c.p).num}_${c.st.name}_${c.fi + 1}`;
    if (PX.cur > 0) return `${(own ? c.rec.name.replace(/\.[a-z]+$/i, '') : base)}_v${PX.cur + 1}.png`;
    if (own || (c.st.still && !refCountOthers(c))) return c.rec.name;
    return base + '.png';
  }
  const refCountOthers = c => refCount(c.id) > 1;
  // 버전 하나를 PNG 이미지 기록으로
  async function pxMakeRec(i) {
    const keep = PX.cur;
    PX.vers[PX.cur].img = PX.img;
    PX.cur = i;
    const img = PX.vers[i].img;
    PX.work.width = img.width; PX.work.height = img.height;
    PX.wctx.putImageData(img, 0, 0);
    const name = pxFileName();
    const data = PX.work.toDataURL('image/png');
    PX.cur = keep;
    const k = PX.vers[keep].img; PX.work.width = k.width; PX.work.height = k.height;
    const im = new Image(); im.src = data;
    await im.decode();
    const rec = { id: 'img_' + uid(), name, orig: name, data, w: im.naturalWidth, h: im.naturalHeight, hash: pixelHash(im) };
    imgCache.set(rec.id, im);
    return rec;
  }
  async function pxApply() {
    if (!PX.dirty) { pxClose(true); return; }
    const c = PX.cell, p = c.p, v = activeV(p), { sid, dir, fi } = c;
    const impact = PX.skipImpact ? null : impactBefore(c);
    let rec = null, altRecs = [];
    try {
      if (PX.vers[0].dirty) rec = await pxMakeRec(0);
      for (let i = 1; i < PX.vers.length; i++) altRecs.push(PX.vers[i].dirty || !PX.vers[i].src ? await pxMakeRec(i) : null);
    } catch (e) { toast('이미지를 저장하지 못했어요'); return; }
    const altList = PX.vers.slice(1).map((x, i) => ({ img: altRecs[i] ? altRecs[i].id : x.src, part: x.alt.part, v: x.alt.v || 0, ex: liveEx(x.alt).map(y => ({ part: y.part, v: y.v || 0, ...(y.with && y.with.length ? { with: y.with.map(w => ({ part: w.part, v: w.v || 0 })) } : {}) })), with: liveWith(x.alt).map(y => ({ part: y.part, v: y.v || 0 })), g: x.alt.g }));
    const groups = PX.vers.slice(1).map(x => x.alt);
    // 다른 칸에 다시 퍼뜨리는 건 이번에 고친(그림·조건·애니 체크) 버전만. 손대지 않은 버전은 다른 칸에 따로 만든 버전을 덮지 않게
    const touchedG = new Set(PX.vers.slice(1).filter(x => x.dirty || x.touched).map(x => x.alt.g));
    const report = [];
    // 다른 애니에서 자동으로 걸린 사본(직접 다듬은 칸이 아님): 표시가 있거나, 이 칸의 예전 그림을 그대로 쓰는 것
    const srcOf = {}; PX.vers.slice(1).forEach(x => { srcOf[x.alt.g] = x.src; });
    const isCopy = a => a.from || (srcOf[a.g] && a.img === srcOf[a.g]);
    const hasOwn = (s2, d, k, g) => altsOf(v, s2, d, k).some(a => a.g === g && !isCopy(a));
    // 같은 그림이 없는 애니 → 같은 방향·같은 번호 칸(기본이면 1번) 그림에 1버전과 달라진 부분만 얹어서
    const derived = [];
    try {
      for (let i = 1; i < PX.vers.length; i++) {
        const x = PX.vers[i], a = x.alt;
        if (!touchedG.has(a.g)) continue;
        for (const s2 of P.states) {
          if (s2.id === sid || !a.anims.has(s2.id) || sameImageCells(p, s2.id, c.id, dir).length) continue;
          const r = partFrames(p, s2.id, dir), k = isStill(s2.id) ? 0 : fi;
          if (k >= r.ids.length || (r.via && (r.via.startsWith('idle') || r.via === 'mirror')) || (r.fl ? r.fl[k] : r.flip)) { derived.push({ s2, a, none: true }); continue; }
          if (hasOwn(s2.id, dir, k, a.g)) { derived.push({ s2, a, own: true }); continue; }
          const tim = await loadImgEl(r.ids[k]);
          if (!tim) continue;
          const nm = `${p.name}_${DIR_TO_KO[dir]}_${v.num}${isStill(s2.id) ? '' : `_${s2.name}_${k + 1}`}_v${i + 1}.png`;
          const { rec: dr } = await diffRec(tim, PX.vers[0].img, x.img, nm);
          derived.push({ s2, a, d: dir, k, rec: dr });
        }
      }
    } catch (e) { console.warn(e); }
    const altDirty = PX.altsChanged || altRecs.some(Boolean);
    mutate(() => {
      registerImages(altRecs.filter(Boolean));
      if (altDirty) setAlts(v, sid, dir, fi, altList);
      // 다른 애니: 같은 그림을 쓰는 칸에 같은 버전을 걸고, 체크를 뺀 애니·지운 버전은 정리
      // (지금 애니도 같은 그림을 쓰는 다른 칸이 있으면 함께)
      const keepG = new Set(groups.map(a => a.g)), here = { d: dir, k: fi };
      for (const gOld of PX.oldGroups || []) if (!keepG.has(gOld)) for (const s2 of P.states) removeAltGroup(v, s2.id, gOld, s2.id === sid ? here : null);
      registerImages(derived.filter(x => x.rec).map(x => x.rec));
      for (const s2 of P.states) {
        const cur = s2.id === sid;
        const cells = cur || groups.some(a => a.anims.has(s2.id)) ? sameImageCells(p, s2.id, c.id, dir).filter(x => !(cur && x.d === dir && x.k === fi)) : [];
        for (const a of groups) {
          if (!touchedG.has(a.g)) continue;
          const on = cur || a.anims.has(s2.id);
          // 체크한 애니: 자동 사본만 새로 만들고, 그 칸에서 직접 다듬은 버전은 남김 / 체크 뺀 애니: 모두 정리
          removeAltGroup(v, s2.id, a.g, cur ? here : null, on ? isCopy : null);
          if (!on) continue;
          const entry = altList.find(x => x.g === a.g);
          // 그 칸에 따로 만들어 둔 같은 조건의 다른 버전은 이걸로 바꿈 (앞에 있는 버전이 먼저 쓰여서, 남겨 두면 새 설정이 안 보임)
          const same = x => x.g !== entry.g && altKey(x) === altKey(entry);
          const put = (d, k, img) => setAlts(v, s2.id, d, k, [...altsOf(v, s2.id, d, k).filter(x => !same(x)), { ...entry, img, from: true }]);
          let n = 0;
          for (const { d, k } of cells) { if (hasOwn(s2.id, d, k, a.g)) continue; put(d, k, entry.img); n++; }
          if (cur) { if (n) report.push(`${s2.name}의 같은 그림 ${n}칸`); continue; }
          const dv = derived.filter(x => x.s2 === s2 && x.a === a);
          for (const x of dv) if (x.rec) put(x.d, x.k, x.rec.id);
          if (n) report.push(`${s2.name} ${n}칸`);
          if (dv.some(x => x.rec)) report.push(`${s2.name} ${dv[0].k + 1}번 칸(달라진 부분만)`);
          if (dv.some(x => x.own)) report.push(`${s2.name}: 직접 다듬은 버전 유지`);
          if (!n && !dv.length && !cells.length) report.push(`${s2.name} 0칸`);
          if (dv.some(x => x.none)) report.push(`${s2.name} 0칸`);
        }
      }
      if (!rec) return;
      registerImages([rec]);
      if (c.r.via === 'motion') { setOver(v, sid, dir, fi, rec.id); return; }
      const arr = sector(p, sid, dir);
      const k0 = arr.length ? (baseFirst(p, sid, dir, arr) ? 1 : 0) : 0;
      if (!arr.length) arr.push(rec.id);               // 기본 이미지만 보이던 칸 → 이 애니 전용 1번
      else if (fi < k0) arr.unshift(rec.id);           // 자동으로 붙은 1번(기본) → 이 애니 전용 1번
      else arr[fi - k0] = rec.id;
      // 1번 자리에 기본 이미지가 다시 붙지 않게
      if (fi === 0 && baseFirst(p, sid, dir, arr)) setNoBase(v, sid, dir, true);
    });
    // 영향 확인: 다른 조합(특히 ✓ 확인한 조합)이 바뀌면 먼저 보여 주고 고르게
    if (impact) {
      const ch = impactAfter(impact);
      const cur = comboKey(impact.cands.find(x => x.current) ? impact.cands.find(x => x.current).list : []);
      if (ch.some(x => x.locked) || ch.filter(x => x.key !== cur).length) {
        const ans = await askImpact(ch);
        if (ans !== 'keep') {
          quietUndo();
          PX.cell = pixCell(getPart(p.id), sid, dir, fi) || PX.cell;
          if (ans === 'cancel') { toast('적용을 취소했어요. 계속 편집할 수 있어요', 3000); return; }
          addComboExclusions(ans.exclude);
          PX.skipImpact = true; PX.altsChanged = true;
          try { await pxApply(); } finally { PX.skipImpact = false; }
          toast(`조합 ${ans.exclude.length}개는 이 버전에서 제외하고 적용했어요 (Ctrl+Z로 되돌리기)`, 5000);
          return;
        }
      }
    }
    PX.dirty = false;
    pxClose(true);
    const nAlt = altList.length;
    const rep2 = [...new Set(report)];
    const none = rep2.filter(x => / 0칸$/.test(x));
    toast(`${DIR_LABEL[dir]} ${fi + 1}번${c.st.still ? '' : ' 프레임'}에 적용했어요${nAlt ? ` · 버전 ${nAlt + 1}개 (${altList.map(a => '+' + altLabel(a)).join(', ')})` : ''}` +
      (rep2.length ? ` · 함께 적용: ${rep2.join(', ')}` : '') + (none.length ? ` — ${none.map(x => x.replace(/ 0칸$/, '')).join(', ')}에는 넣을 칸이 없어요(그 번호 프레임이 없거나 반전·아이들 대체 칸)` : '') + ' (Ctrl+Z로 되돌리기)', 6000);
  }


  // ── 조합표: 파츠 모양 조합을 표로 펼쳐 검수 ────────────────
  // P.combos[key] = { s: 'ok' | 'bad', note }  · key = 'partId:모양|partId:모양' (id 순 정렬)
  const comboKey = list => list.filter(x => x.part).map(x => `${x.part}:${x.v}`).sort().join('|');
  const comboName = key => key.split('|').map(t => { const [id, v] = t.split(':'); const q = getPart(id); return q ? `${q.name} ${v}번` : null; }).filter(Boolean).join(' + ');
  function comboReviewsOut() {
    return Object.entries(P.combos || {}).filter(([k, c]) => c && (c.s || c.note) && k.split('|').every(t => getPart(t.split(':')[0])))
      .map(([k, c]) => ({ combination: comboName(k), status: c.s || null, note: c.note || null }));
  }
  const comboDlg = $('#comboDlg');
  const CB = { row: null, col: null, page: '', pageV: 0, dir: 'down', sid: 'base', fi: 0, sel: null };
  const multiParts = () => P.parts.filter(p => p.variants.length > 1);
  /** 모양을 잠시 바꿔서 합성 (끝나면 원래대로) */
  function withShapes(list, fn) {
    const keep = list.map(x => { const q = getPart(x.part); const a = q.active; q.active = x.v; return [q, a]; });
    try { return fn(); } finally { keep.forEach(([q, a]) => { q.active = a; }); }
  }
  const cbCanvas = document.createElement('canvas');
  function cbThumb(list, dirs, size) {
    const out = document.createElement('canvas');
    const { w, h } = P.canvas, z = Math.max(1, Math.floor(size / Math.max(w, h)));
    out.width = w * z * dirs.length + (dirs.length - 1) * 4; out.height = h * z;
    const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
    withShapes(list, () => dirs.forEach((d, i) => { compose(CB.sid, d, CB.fi, cbCanvas); g.drawImage(cbCanvas, i * (w * z + 4), 0, w * z, h * z); }));
    return out;
  }
  function openCombo() {
    const mp = multiParts();
    const ax = P.settings.cbAxes; if (ax && !CB.row) Object.assign(CB, { row: ax.row, col: ax.col, page: ax.page || '', pageV: ax.pageV || 0 });
    if (mp.length < 2) { toast('모양이 2개 이상인 파츠가 2개 이상 있어야 조합표를 쓸 수 있어요'); return; }
    if (!getPart(CB.row) || getPart(CB.row).variants.length < 2) CB.row = mp[0].id;
    if (!getPart(CB.col) || getPart(CB.col).variants.length < 2 || CB.col === CB.row) CB.col = mp.find(p => p.id !== CB.row).id;
    if (CB.page && !getPart(CB.page)) CB.page = '';
    if (!getState(CB.sid)) CB.sid = 'base';
    CB.sid = ui.stateId; CB.fi = 0;
    comboDlg.showModal();
    cbControls(); cbRender(); cbSaveAxes();
  }
  // 도트 편집의 '이 조합 전용 버전'이 어느 파츠로 조합을 만들지 기억
  function cbSaveAxes() { P.settings.cbAxes = { row: CB.row, col: CB.col, page: CB.page || '', pageV: CB.pageV }; scheduleSave(); }
  function cbControls() {
    const mp = multiParts(), opt = (id, ex) => mp.filter(p => !ex.includes(p.id)).map(p => `<option value="${p.id}"${p.id === id ? ' selected' : ''}>${esc(p.name)} (${p.variants.length})</option>`).join('');
    $('#cbRow').innerHTML = opt(CB.row, [CB.col]);
    $('#cbCol').innerHTML = opt(CB.col, [CB.row]);
    $('#cbPage').innerHTML = `<option value="">없음 (지금 모양 그대로)</option>` + opt(CB.page, [CB.row, CB.col]);
    const pg = getPart(CB.page);
    if (pg && !pg.variants.some(x => x.num === CB.pageV)) CB.pageV = pg.variants[0].num;
    $('#cbPageV').innerHTML = pg ? pg.variants.map(x => `<button type="button" data-pv="${x.num}" class="${x.num === CB.pageV ? 'on' : ''}">${x.num}번</button>`).join('') : '';
    $('#cbSid').innerHTML = P.states.map(s => `<option value="${s.id}"${s.id === CB.sid ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
    $('#cbDir').value = CB.dir;
    const n = Math.max(1, ...DIRS.map(d => frameCount(CB.sid, d)));
    CB.fi = Math.min(CB.fi, n - 1);
    $('#cbFrame').innerHTML = [...Array(n).keys()].map(i => `<option value="${i}"${i === CB.fi ? ' selected' : ''}>${i + 1}번</option>`).join('');
    $('#cbFrame').disabled = n < 2;
  }
  const cbList = (rv, cv) => [{ part: CB.row, v: rv }, { part: CB.col, v: cv }, ...(CB.page ? [{ part: CB.page, v: CB.pageV }] : [])];
  function cbRender() {
    const R = getPart(CB.row), C = getPart(CB.col), dirs = CB.dir === 'all' ? DIRS : [CB.dir];
    const size = dirs.length > 1 ? 40 : 72;
    const tbl = document.createElement('table'); tbl.className = 'cb-grid';
    let html = `<thead><tr><th class="cb-corner">${esc(R.name)} ↓ · ${esc(C.name)} →</th>${C.variants.map(x => `<th>${esc(C.name)} ${x.num}</th>`).join('')}</tr></thead><tbody>`;
    let tot = 0, ok = 0, bad = 0;
    for (const r of R.variants) {
      html += `<tr><th>${esc(R.name)} ${r.num}</th>`;
      for (const c of C.variants) {
        const key = comboKey(cbList(r.num, c.num)), st = (P.combos || {})[key] || {};
        tot++; if (st.s === 'ok') ok++; if (st.s === 'bad') bad++;
        const sel = CB.sel === key;
        html += `<td><button type="button" class="cb-cell ${st.s || 'none'}${sel ? ' sel' : ''}" data-k="${key}" data-r="${r.num}" data-c="${c.num}" title="${esc(comboName(key))}${st.note ? ' — ' + esc(st.note) : ''}">
          <span class="cb-img"></span><span class="cb-mark">${st.s === 'ok' ? '✓' : st.s === 'bad' ? '✗' : '?'}</span>${st.note ? '<span class="cb-note">📝</span>' : ''}</button></td>`;
      }
      html += '</tr>';
    }
    tbl.innerHTML = html + '</tbody>';
    // 썸네일 그리기
    tbl.querySelectorAll('.cb-cell').forEach(b => b.querySelector('.cb-img').appendChild(cbThumb(cbList(+b.dataset.r, +b.dataset.c), dirs, size)));
    const wrap = $('#cbGrid'); wrap.innerHTML = ''; wrap.appendChild(tbl);
    const all = Object.values(P.combos || {}).filter(x => x && x.s);
    $('#cbProgress').innerHTML = `이 표: <b>${tot}</b>개 중 <b>${ok + bad}</b>개 확인 · <span class="ok">✓ ${ok}</span> · <span class="bad">✗ ${bad}</span> · 안 봄 ${tot - ok - bad}<small> (전체 기록: ✓ ${all.filter(x => x.s === 'ok').length} · ✗ ${all.filter(x => x.s === 'bad').length})</small>`;
    cbSide();
  }
  function cbSide() {
    const side = $('#cbSide');
    if (!CB.sel) { side.innerHTML = '<p class="muted">칸을 누르면 여기서 크게 보고 판정할 수 있어요.<br><kbd>1</kbd> 자연스러움 · <kbd>2</kbd> 어색함 · <kbd>0</kbd> 지우기 · 방향키로 칸 이동 · <kbd>N</kbd> 다음 안 본 조합<br>더블클릭하면 그 조합으로 편집 화면에 보여 줘요.</p>'; return; }
    const list = CB.sel.split('|').map(t => { const [part, v] = t.split(':'); return { part, v: +v }; });
    const st = (P.combos || {})[CB.sel] || {};
    side.innerHTML = `<b class="cb-title">${esc(comboName(CB.sel))}</b><div class="cb-big"></div>
      <div class="cb-btns"><button type="button" data-cs="ok" class="${st.s === 'ok' ? 'on ok' : ''}">✓ 자연스러움 <kbd>1</kbd></button><button type="button" data-cs="bad" class="${st.s === 'bad' ? 'on bad' : ''}">✗ 어색함 <kbd>2</kbd></button><button type="button" data-cs="">지우기 <kbd>0</kbd></button></div>
      <textarea id="cbNote" rows="3" maxlength="200" placeholder="메모 (어디가 어색한지 등)">${esc(st.note || '')}</textarea>
      <button type="button" class="primary sm" id="cbShow" title="이 조합으로 모양을 바꾸고 창을 닫아요 (도트 편집 등으로 고칠 때)">이 조합으로 편집 화면 보기</button>`;
    side.querySelector('.cb-big').appendChild(cbThumb(list, DIRS, 112));
  }
  function cbSet(s) {
    if (!CB.sel) return;
    P.combos = P.combos || {};
    const cur = P.combos[CB.sel] || {};
    const next = { ...cur, s: s || undefined };
    if (!next.s && !next.note) delete P.combos[CB.sel]; else P.combos[CB.sel] = next;
    scheduleSave(); cbRender();
  }
  function cbMove(dr, dc) {
    const cells = [...comboDlg.querySelectorAll('.cb-cell')];
    const C = getPart(CB.col).variants.length, i = Math.max(0, cells.findIndex(b => b.dataset.k === CB.sel));
    const r = Math.floor(i / C), c = i % C, R = cells.length / C;
    const j = ((r + dr + R) % R) * C + ((c + dc + C) % C);
    CB.sel = cells[j].dataset.k; cbRender(); cbFocus();
  }
  const cbFocus = () => { const b = comboDlg.querySelector('.cb-cell.sel'); if (b) b.focus({ preventScroll: false }); };
  function cbNext() {
    const cells = [...comboDlg.querySelectorAll('.cb-cell')], i = cells.findIndex(b => b.dataset.k === CB.sel);
    const order = [...cells.slice(i + 1), ...cells.slice(0, i + 1)];
    const nx = order.find(b => b.classList.contains('none'));
    if (!nx) { toast('이 표는 모두 확인했어요'); return; }
    CB.sel = nx.dataset.k; cbRender(); cbFocus();
  }
  function cbShow(key) {
    const list = key.split('|').map(t => { const [part, v] = t.split(':'); return { part, v: +v }; });
    mutate(() => { list.forEach(x => { const q = getPart(x.part); if (q && q.variants.some(y => y.num === x.v)) q.active = x.v; }); });
    ui.comboCtx = list; // 도트 편집에서 '이 조합 전용 버전'에 씀
    ui.stateId = CB.sid; comboDlg.close(); renderStates(); renderEditor();
    toast(`${comboName(key)} 조합으로 바꿨어요 (Ctrl+Z로 원래 모양으로)`, 4000);
  }
  $('#btnCombo').addEventListener('click', openCombo);
  comboDlg.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'cbRow') CB.row = t.value;
    else if (t.id === 'cbCol') CB.col = t.value;
    else if (t.id === 'cbPage') CB.page = t.value;
    else if (t.id === 'cbSid') { CB.sid = t.value; CB.fi = 0; }
    else if (t.id === 'cbDir') CB.dir = t.value;
    else if (t.id === 'cbFrame') CB.fi = +t.value;
    else return;
    cbControls(); cbRender(); cbSaveAxes();
  });
  comboDlg.addEventListener('input', e => {
    if (e.target.id !== 'cbNote' || !CB.sel) return;
    P.combos = P.combos || {};
    const cur = P.combos[CB.sel] || {}, note = e.target.value.trim();
    const next = { ...cur, note: note || undefined };
    if (!next.s && !next.note) delete P.combos[CB.sel]; else P.combos[CB.sel] = next;
    scheduleSave();
    const b = comboDlg.querySelector('.cb-cell.sel'); if (b && !b.querySelector('.cb-note') && note) b.insertAdjacentHTML('beforeend', '<span class="cb-note">📝</span>');
  });
  let cbLast = {};
  comboDlg.addEventListener('click', e => {
    const t = e.target;
    const pv = t.closest('[data-pv]'); if (pv) { CB.pageV = +pv.dataset.pv; cbControls(); cbRender(); cbSaveAxes(); return; }
    const cell = t.closest('.cb-cell');
    if (cell) {
      const now = Date.now();
      if (cbLast.k === cell.dataset.k && now - cbLast.t < 400) { cbShow(cell.dataset.k); return; }
      cbLast = { k: cell.dataset.k, t: now };
      CB.sel = cell.dataset.k; cbRender(); cbFocus(); return;
    }
    const cs = t.closest('[data-cs]'); if (cs) { cbSet(cs.dataset.cs); cbFocus(); return; }
    if (t.id === 'cbShow' && CB.sel) { cbShow(CB.sel); return; }
    if (t.id === 'cbNextBtn') { cbNext(); return; }
    if (t.id === 'cbSwap') { [CB.row, CB.col] = [CB.col, CB.row]; cbControls(); cbRender(); return; }
    if (t.id === 'cbClose') comboDlg.close();
  });
  comboDlg.addEventListener('keydown', e => {
    if (e.target.matches('textarea, input, select')) return;
    const k = e.key;
    if (k === '1') { cbSet('ok'); cbFocus(); }
    else if (k === '2') { cbSet('bad'); cbFocus(); }
    else if (k === '0' || k === 'Delete') { cbSet(''); cbFocus(); }
    else if (k === 'n' || k === 'N' || e.code === 'KeyN') cbNext();
    else if (k.startsWith('Arrow') && CB.sel) cbMove(k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0, k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0);
    else return;
    e.preventDefault(); e.stopPropagation();
  });


  // ── 적용 전 영향 확인 (3단계) ─────────────────────────────
  /** 이 파츠가 각 애니·방향·프레임에서 실제로 쓰는 그림 id 목록 (지금 모양 기준) */
  function partPicks(p) {
    const out = {};
    for (const st of P.states) for (const d of DIRS) {
      const r = partFrames(p, st.id, d);
      r.ids.forEach((id, k) => { const x = altFor(p, st.id, d, r, k) || id; out[`${st.id}|${d}|${k}`] = hashOfId(x) || x; });
    }
    return out;
  }
  const comboList = key => key.split('|').map(t => { const [part, v] = t.split(':'); return { part, v: +v }; }).filter(x => { const q = getPart(x.part); return q && q.variants.some(y => y.num === x.v); });
  /** 영향을 볼 조합: 이 칸 버전들의 조건에 나오는 파츠 모양 조합 + ✓ 확인한(잠긴) 조합 */
  function impactBefore(c) {
    const p = c.p, ids = new Set();
    const add = a => { if (!a) return; [a, ...(a.with || [])].forEach(x => { if (x.part !== p.id && getPart(x.part)) ids.add(x.part); }); (a.ex || []).forEach(add); };
    PX.vers.slice(1).forEach(x => add(x.alt));
    altsOf(activeV(p), c.sid, c.dir, c.fi).forEach(add);
    const multi = [...ids].map(getPart).filter(q => q.variants.length > 1);
    let lists = [[]];
    for (const q of multi) { const nx = []; for (const l of lists) for (const x of q.variants) nx.push([...l, { part: q.id, v: x.num }]); lists = nx; if (lists.length > 64) { lists = lists.slice(0, 64); break; } }
    const cands = new Map();
    const curKey = comboKey(multi.map(q => ({ part: q.id, v: q.active })));
    for (const l of lists) if (l.length) cands.set(comboKey(l), { list: l, locked: false, current: comboKey(l) === curKey });
    for (const [k, r] of Object.entries(P.combos || {})) {
      if (!r || r.s !== 'ok') continue;
      const l = comboList(k);
      if (!l.length) continue;
      const kk = comboKey(l);
      if (cands.has(kk)) cands.get(kk).locked = true; else cands.set(kk, { list: l, locked: true, current: false });
    }
    const out = [...cands.entries()].map(([key, x]) => ({ key, ...x, before: withShapes(x.list, () => partPicks(p)), thumbB: impThumb(x.list, c) }));
    return { c, cands: out };
  }
  function impThumb(list, c) {
    const cv = document.createElement('canvas');
    withShapes(list, () => compose(c.sid, c.dir, c.fi, cv));
    return cv;
  }
  function impactAfter(imp) {
    const p = getPart(imp.c.p.id), out = [];
    for (const x of imp.cands) {
      const after = withShapes(x.list, () => partPicks(p));
      const keys = Object.keys({ ...x.before, ...after }).filter(k => x.before[k] !== after[k]);
      if (!keys.length) continue;
      // 그 칸들이 2버전 때문에 바뀐 것인지 (1버전 자체를 고친 것이면 제외로 막을 수 없음)
      const viaAlt = withShapes(x.list, () => keys.some(k => { const [sid, d, kk] = k.split('|'); const r = partFrames(p, sid, d), id = r.ids[+kk]; return (hashOfId(id) || id) !== after[k]; }));
      out.push({ ...x, keys, viaAlt, thumbA: impThumb(x.list, { ...imp.c, p }) });
    }
    return out;
  }
  const impDlg = $('#impDlg');
  function askImpact(ch) {
    return new Promise(res => {
      const lockedN = ch.filter(x => x.locked).length;
      $('#impInfo').innerHTML = `이 수정으로 <b>${ch.length}개 조합</b>의 그림이 바뀌어요${lockedN ? ` · 그중 <b class="bad">🔒 ✓ 확인한 조합 ${lockedN}개</b>` : ''}. 체크를 빼면 그 조합은 이 버전에서 <b>제외</b>하고 적용해요.`;
      $('#impList').innerHTML = ch.map((x, i) => `<label class="imp-row${x.locked ? ' locked' : ''}">
          <input type="checkbox" data-i="${i}"${x.locked && x.viaAlt ? '' : ' checked'}${x.viaAlt ? '' : ' disabled'}>
          <span class="imp-name">${x.locked ? '🔒 ' : ''}${esc(comboName(x.key))}${x.current ? ' <small>(지금 조합)</small>' : ''}${x.viaAlt ? '' : ' <small class="muted">— 1버전 자체를 고쳐서 제외할 수 없어요</small>'}
            <small class="muted">바뀌는 칸 ${x.keys.length}개</small></span>
          <span class="imp-thumbs" data-t="${i}"></span></label>`).join('');
      ch.forEach((x, i) => {
        const box = $('#impList').querySelector(`[data-t="${i}"]`);
        const mk = (cv, label) => { const w = document.createElement('span'); w.className = 'imp-th'; const z = Math.max(1, Math.floor(64 / Math.max(cv.width, cv.height))); const o = document.createElement('canvas'); o.width = cv.width * z; o.height = cv.height * z; const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, o.width, o.height); w.appendChild(o); w.insertAdjacentHTML('beforeend', `<small>${label}</small>`); return w; };
        box.appendChild(mk(x.thumbB, '전')); box.insertAdjacentHTML('beforeend', '<span class="imp-arrow">→</span>'); box.appendChild(mk(x.thumbA, '후'));
      });
      const done = v => { impDlg.close(); impDlg.onclick = null; res(v); };
      impDlg.onclick = e => {
        if (e.target.id === 'impCancel') done('cancel');
        if (e.target.id === 'impApply') {
          const ex = [...impDlg.querySelectorAll('input[data-i]')].filter(b => !b.checked && !b.disabled).map(b => ch[+b.dataset.i]);
          done(ex.length ? { exclude: ex } : 'keep');
        }
      };
      impDlg.oncancel = e => { e.preventDefault(); done('cancel'); };
      impDlg.showModal();
    });
  }
  /** 고른 조합들을 그 조합에서 조건이 맞는 버전들의 제외 목록에 넣음 */
  function addComboExclusions(list) {
    const p = PX.cell.p;
    for (const x of list) {
      const rest = x.list.filter(y => y.part !== p.id);
      if (!rest.length) continue;
      const exItem = { part: rest[0].part, v: rest[0].v, ...(rest.length > 1 ? { with: rest.slice(1).map(y => ({ ...y })) } : {}) };
      for (const ver of PX.vers.slice(1)) {
        const hit = withShapes(x.list, () => condOn(ver.alt) && (ver.alt.with || []).every(condOn));
        if (hit && !exSelf(ver.alt, exItem) && !(ver.alt.ex || []).some(e => exLabel(e) === exLabel(exItem))) { ver.alt.ex = [...(ver.alt.ex || []), exItem]; ver.touched = true; }
      }
    }
  }
  function quietUndo() { if (!undoStack.length) return; redoStack.push(snapshot()); restore(undoStack.pop()); changed(true); }

  // ── 작업 화면(탭): 미리보기 / 애니메이션 ───────────────
  const modeBar = $('.mode-bar');
  function setMode(m, quiet) {
    m = 'anim'; // 탭을 하나로 합침: 항상 애니메이션 화면 (기본(정지)도 애니메이션 목록에서 고름)
    ui.mode = m; ui.sel = null;
    document.body.classList.toggle('mode-preview', m === 'preview');
    document.body.classList.toggle('mode-anim', m === 'anim');
    modeBar.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
    try { localStorage.setItem('sps-mode', m); } catch (e) { /* 저장 못 해도 괜찮음 */ }
    ui.t = 0;
    if (!quiet) { renderStates(); renderParts(); renderEditor(); }
  }
  modeBar.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  modeBar.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const m = ui.mode === 'anim' ? 'preview' : 'anim';
    setMode(m); modeBar.querySelector(`[data-mode="${m}"]`).focus();
  });
  try { setMode(localStorage.getItem('sps-mode'), true); } catch (e) { setMode('preview', true); }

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
    const shared = new URLSearchParams(location.search).get('project');
    if (shared) openFromUrl(shared, restored && P.parts.length > 0);
    requestAnimationFrame(loop);
  }
  init();

  // 테스트/디버그용
  window.__SPS = { get project() { return P; }, ui, setMode, play, loadSample, compose, frameCount, parseName, guessName, runExport, placeFiles };
})();
