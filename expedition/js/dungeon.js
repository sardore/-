// 던전 설계. 방을 흩뿌리고 터널로 잇는 대신 건물 한 채를 설계한다:
// 아래 현관 → 가운데 대회랑 → 위 왕좌의 방, 양옆 별관은 옆 복도와 벽을 맞댄 방들.
// 방마다 한 칸 두께의 벽을 두르고, 이웃한 방은 벽끼리 등을 맞댄다(벽 사이 두 칸). 같은 seed 면 모두 같은 건물이 나온다.
export const W = 44, H = 64;
export const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const key = (x, y) => y * W + x;

export const ROOM = {
  hall: { n: '대회랑', fl: 'stone' }, side: { n: '옆 복도', fl: 'stone' }, entry: { n: '현관', fl: 'stone' }, throne: { n: '왕좌의 방', fl: 'stone' },
  dining: { n: '연회장', fl: 'wood', w: 8, h: 6 }, kitchen: { n: '부엌', fl: 'stone', w: 5, h: 5 }, barracks: { n: '병사 숙소', fl: 'dark', w: 6, h: 5 }, armory: { n: '무기고', fl: 'stone', w: 5, h: 4 },
  library: { n: '서고', fl: 'wood', w: 7, h: 7 }, prison: { n: '감옥', fl: 'dirt', w: 8, h: 7 }, chapel: { n: '예배당', fl: 'stone', w: 6, h: 7 }, cellar: { n: '술 창고', fl: 'dirt', w: 5, h: 4 },
  study: { n: '성주의 서재', fl: 'wood', w: 5, h: 5 }, storage: { n: '창고', fl: 'dark', w: 4, h: 4 }, guard: { n: '경비실', fl: 'dark', w: 5, h: 4 }, guest: { n: '손님방', fl: 'wood', w: 4, h: 5 }, ruin: { n: '무너진 방', fl: 'dirt', w: 4, h: 4 }, vault: { n: '숨은 금고', fl: 'stone', w: 4, h: 4 },
};

export function build(seed) { for (let k = 0; ; k++) { const m = attempt(seed + k * 7919); if (m) { m.seed = seed; return m; } } }

function attempt(seed) {
  const R = rng(seed), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const rooms = [], add = (x0, y0, x1, y1, type) => { const r = { id: rooms.length, x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, type, links: [] }; rooms.push(r); return r; };
  // 1. 뼈대
  const hx = ri(18, 22), hall = add(hx, 19, hx + 3, 47, 'hall'), throne = add(hx - 5, 3, hx + 8, 16, 'throne'), entry = add(hx - 3, 50, hx + 6, 59, 'entry');
  const sides = [], leaves = [];
  const split = (x0, y0, x1, y1) => { // 방 나누기
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 4 || h < 4) return;
    const cv = w >= 12, ch = h >= 12; // 너무 잘게 쪼개지 않는다
    if ((cv || ch) && (w * h > 104 || R() < 0.4)) {
      if (cv && (!ch || w > h * 1.15 || R() < 0.4)) { const c = ri(x0 + 5, x1 - 6); split(x0, y0, c - 1, y1); split(c + 2, y0, x1, y1); return; }
      const c = ri(y0 + 5, y1 - 6); split(x0, y0, x1, c - 1); split(x0, c + 2, x1, y1); return;
    }
    leaves.push(add(x0, y0, x1, y1, null));
  };
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? 2 : hx + 6, x1 = s < 0 ? hx - 3 : 41, cy = ri(30, 35), sd = add(x0, cy, x1, cy + 1, 'side'); sides.push(sd);
    split(x0, 19, x1, cy - 3); split(x0, cy + 4, x1, 47);
    if (s < 0) { split(2, 3, hx - 8, 16); split(2, 50, hx - 6, 59); } else { split(hx + 11, 3, 41, 16); split(hx + 9, 50, 41, 59); }
  }
  // 2. 문: 벽을 맞댄 방끼리만
  const edges = [];
  for (const a of rooms) for (const b of rooms) {
    if (a === b || a === throne || b === throne || a === entry || b === entry) continue;
    if (a.y1 + 3 === b.y0) { const l = Math.max(a.x0, b.x0) + 1, r = Math.min(a.x1, b.x1) - 1; if (r >= l) edges.push({ a, b, o: 'h', l, r, y: a.y1 + 1 }); }
    if (a.x1 + 3 === b.x0) { const l = Math.max(a.y0, b.y0) + 1, r = Math.min(a.y1, b.y1) - 1; if (r >= l) edges.push({ a, b, o: 'v', l, r, x: a.x1 + 1 }); }
  }
  const g = new Uint8Array(W * H), doors = []; for (const r of rooms) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) g[key(x, y)] = 1;
  const link = (e, kind) => { // kind: door, open, crack, gate
    e.used = 1; e.a.links.push(e.b); e.b.links.push(e.a); const d = { id: doors.length, o: e.o, kind, a: e.a.id, b: e.b.id, open: kind === 'open', cells: [] };
    if (e.o === 'h') { d.x = e.at ?? ri(e.l, e.r); d.y = e.y; for (let i = 0; i < (e.wide || 1); i++) d.cells.push([d.x + i, d.y], [d.x + i, d.y + 1]); }
    else { d.x = e.x; d.y = e.at ?? ri(e.l, e.r); for (let i = 0; i < (e.wide || 1); i++) d.cells.push([d.x, d.y + i], [d.x + 1, d.y + i]); }
    d.wide = e.wide || 1; for (const [x, y] of d.cells) g[key(x, y)] = 2; e.door = d; doors.push(d); return d;
  };
  link({ a: hall, b: entry, o: 'h', y: 48, at: hx, wide: 4 }, 'open'); const gate = link({ a: throne, b: hall, o: 'h', y: 17, at: hx + 1, wide: 2 }, 'gate');
  const seen = new Set([hall]); for (const s of sides) { const e = edges.find(e => (e.a === s && e.b === hall) || (e.b === s && e.a === hall)) || { a: s.x0 < hx ? s : hall, b: s.x0 < hx ? hall : s, o: 'v', x: s.x0 < hx ? hx - 2 : hx + 4 }; e.at = s.y0; e.wide = 2; link(e, 'open'); seen.add(s); }
  while (seen.size < rooms.length - 2) { // 이어진 방에서 한 칸씩 넓힌다. 복도에서 뻗는 문을 좋아한다
    const c = edges.filter(e => !e.used && seen.has(e.a) !== seen.has(e.b)); if (!c.length) return null;
    const wt = e => { const s = seen.has(e.a) ? e.a : e.b; return s.type === 'side' ? 5 : s.type === 'hall' ? 1.6 : s.links.length > 2 ? 0.3 : 1.4; };
    let t = R() * c.reduce((s, e) => s + wt(e), 0), e = c[0]; for (const q of c) { t -= wt(q); if (t <= 0) { e = q; break; } } link(e, 'door'); seen.add(e.a); seen.add(e.b);
  }
  // 3. 깊이와 열쇠, 숨은 방
  const depth = () => { for (const r of rooms) r.d = 99; const q = [entry]; entry.d = 0; while (q.length) { const r = q.shift(); for (const n of r.links) if (n.d > r.d + 1) { n.d = r.d + 1; q.push(n); } } }; depth();
  const leaf = leaves.filter(r => r.links.length === 1), hid = leaf.filter(r => r.w * r.h <= 70 && doors.some(d => d.o === 'h' && (d.a === r.id || d.b === r.id) && rooms[d.b] === r)).sort((a, b) => a.w * a.h - b.w * b.h)[0];
  if (!hid) return null; // 남쪽을 보는 벽면에 금이 보여야 하므로, 위에서 아래로 들어가는 방은 쓰지 않는다
  const cd = doors.find(d => d.a === hid.id || d.b === hid.id); cd.kind = 'crack'; cd.hp = 3; hid.type = 'vault'; hid.secret = true;
  for (const e of edges) if (!e.used && e.a !== hid && e.b !== hid && R() < 0.3) link(e, 'door'); depth(); // 돌아가는 길
  const far = leaves.filter(r => r !== hid).sort((a, b) => b.d - a.d || b.w * b.h - a.w * a.h)[0]; far.key = true;
  // 4. 방의 용도
  const left = leaves.filter(r => r !== hid).sort((a, b) => b.w * b.h - a.w * a.h), want = ['dining', 'prison', 'library', 'chapel', 'barracks', 'kitchen', 'study', 'armory', 'cellar', 'guard', 'ruin', 'guest', 'storage', 'barracks', 'guest', 'ruin', 'cellar', 'guard', 'guest', 'storage'];
  for (const t of want) { const s = ROOM[t]; let c = left.filter(r => !r.type && r.w >= s.w && r.h >= s.h); if (t === 'kitchen') { const n = c.filter(r => r.links.some(l => l.type === 'dining')); if (n.length) c = n; } if (['storage', 'guard', 'ruin', 'cellar', 'armory', 'study', 'kitchen', 'guest'].includes(t)) c.reverse(); if (c.length) (['dining', 'prison', 'library', 'chapel'].includes(t) ? c[0] : c[Math.floor(R() * Math.min(3, c.length))]).type = t; }
  for (const r of left) r.type ||= r.w * r.h > 60 ? 'barracks' : 'storage';

  // 5. 가구. solid 는 지나갈 수 없는 칸, keep 은 비워 둘 칸(문 앞)
  const solid = new Uint8Array(W * H), keep = new Uint8Array(W * H), props = [], lights = [], chests = [], spawns = [], rugs = [];
  for (const d of doors) for (const [x, y] of d.cells) for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 2], [0, -2], [2, 0], [-2, 0]]) if (d.o === 'h' ? !i : !j) { const k = key(x + i, y + j); if (g[k] === 1) keep[k] = 1; }
  const free = (x, y) => g[key(x, y)] === 1 && !solid[key(x, y)] && !keep[key(x, y)];
  const at = new Int8Array(W * H).fill(-1); for (const r of rooms) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) at[key(x, y)] = r.id;
  const put = (id, x, y, w = 1, h = 1, o = {}) => { // (x,y) 에서 w×h 칸. 그림은 칸 아래쪽 가운데에 맞춘다
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!free(x + i, y + j)) return null;
    const p = { id, x: x + w / 2, y: y + h, w, h, cx: x, cy: y, room: at[key(x, y)], up: o.up || 0, flat: o.flat || 0 }; if (!o.flat) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) solid[key(x + i, y + j)] = 1; props.push(p);
    if (o.lit) lights.push([p.x, y + h / 2, o.lit, 0]); return p;
  };
  const deco = (id, x, y) => props.push({ id, x, y, w: 0, h: 0, cx: Math.floor(x), cy: Math.floor(y - 0.01), flat: 1, room: at[key(Math.floor(x), Math.floor(y - 0.01))] }); // 바닥 장식
  const fire = (x, y) => put('brazier', x, y, 1, 1, { lit: 6 }), door = (r, x) => g[key(x, r.y0 - 1)] === 2;
  const row = (r, ids, y = r.y0, p = 1, w = 1) => { for (let x = r.x0; x + w - 1 <= r.x1; x += w) if (R() < p) put(pick(ids), x, y, w); }; // 벽에 나란히
  const chest = (r, x, y, gold) => { if (!free(x, y)) return false; solid[key(x, y)] = 1; chests.push({ id: chests.length, x, y, gold: !!gold, room: r.id }); return true; };
  const walls = (r, t) => { const c = []; for (let x = r.x0; x <= r.x1; x++) c.push([x, r.y0]); for (let y = r.y0 + 1; y <= r.y1; y++) c.push([r.x0, y], [r.x1, y]); return c.filter(([x, y]) => free(x, y)).sort(() => R() - 0.5).slice(0, t); };
  const line = (r, ids, n) => { for (const [x, y] of walls(r, n)) put(pick(ids), x, y); };
  const F = {
    hall(r) { rugs.push([r.x0 + 1, r.y0 - 2, 2, r.h + 5]); for (let y = r.y0 + 2, n = 0; y < r.y1; y += 5, n++) for (const x of [r.x0, r.x1]) if (n & 1) put('pillar', x, y); else fire(x, y); for (const [x, f] of [[r.x0, 'flag_red'], [r.x1, 'flag_red']]) put(f, x, r.y0); },
    side(r) { for (let x = r.x0 + 1; x < r.x1; x += 5) { fire(x, r.y0); if (R() < 0.5) put(pick(['vase', 'urn', 'barrel', 'stonebox']), x + 2, r.y0); } },
    entry(r) { rugs.push([r.x0 + 4, r.y0, 2, 5]); put('stairs_up', r.x0, r.y0); fire(r.x0 + 1, r.y0 + 2); fire(r.x1 - 1, r.y0 + 2); put('flag_blue', r.x0 + 2, r.y0); put('flag_blue', r.x1 - 2, r.y0); put('sentinel', r.x1 - 1, r.y0, 2); const x = r.x0 + 1, y = r.y1 - 2; deco('mat', x + 1.5, y + 3); put('straw', x, y); put('straw', x + 2, y); put('sack', r.x0, r.y1); put('barrel', r.x1, r.y1); put('crate_b', r.x1 - 1, r.y1); put('logs', r.x1 - 3, r.y1, 2); put('stew', r.x0 + 5, r.y1 - 1, 1, 1, { lit: 5 }); },
    throne(r) {
      const c = r.x0 + 6; rugs.push([c, r.y0, 2, r.h + 1]); put('bear', c, r.y0, 2, 1); for (const y of [r.y0 + 3, r.y0 + 7, r.y0 + 11]) for (const x of [r.x0 + 2, r.x1 - 2]) if (y === r.y0 + 7) put('pillar', x, y); else fire(x, y);
      for (const x of [c - 2, c + 3]) put('flag_gold', x, r.y0); for (const x of [r.x0, r.x1]) { put('pillar', x, r.y0); put('sentinel', x === r.x0 ? x : x - 1, r.y1, 2); } put('coins', r.x0 + 1, r.y0); put('cup', r.x1 - 1, r.y0); chest(r, r.x0 + 2, r.y0, 1); chest(r, r.x1 - 2, r.y0, 1);
    },
    dining(r) { // 긴 식탁을 나란히, 양옆에 방석
      const n = Math.floor((r.w - 2) / 3), x0 = r.x0 + Math.floor((r.w - n * 3) / 2), ys = r.h >= 9 ? [r.y0 + 3, r.y1 - 2] : [Math.floor((r.y0 + r.y1) / 2)]; rugs.push([x0, ys[0] - 1, n * 3, ys.at(-1) - ys[0] + 3]);
      for (const y of ys) for (let i = 0; i < n; i++) { const tb = put('table3', x0 + i * 3, y, 3, 1, { lit: 4 }); if (!tb) continue; tb.food = [0, 1, 2].map(() => pick(['meat', 'stew', 'cup', 'meat', '', 'gem'])); for (let k = 0; k < 3; k++) { deco(R() < 0.5 ? 'cushion' : 'stool', x0 + i * 3 + k + 0.5, y); deco('cushion', x0 + i * 3 + k + 0.5, y + 2); } }
      fire(r.x0, r.y0); fire(r.x1, r.y0); row(r, ['flag_red', 'barrel_full', 'cupboard', 'plant'], r.y0, 0.55);
    },
    kitchen(r) { put('oven', r.x0, r.y0, 2, 1, { lit: 5 }); for (let x = r.x0 + 2; x < r.x1; x += 2) put(pick(['stove', 'bench', 'dresser']), x, r.y0, 2); fire(r.x1, r.y0); const c = Math.floor((r.x0 + r.x1) / 2), y = Math.floor((r.y0 + r.y1) / 2); put('bench', c, y, 2); line(r, ['fish', 'veg', 'apples', 'crate_a', 'crate_b', 'sack', 'jar1', 'jar3', 'barrel_full', 'cauldron'], 6); },
    barracks(r) { const two = r.h >= 8; for (let x = r.x0; x <= r.x1; x += 2) { if (put('bed_blue', x, r.y0, 1, 2) && x < r.x1) put(pick(['box', 'drawers', 'sack', 'swords']), x + 1, r.y0); if (two) put('bed_blue', x, r.y1 - 1, 1, 2); } const c = Math.floor((r.x0 + r.x1) / 2), y = two ? Math.floor((r.y0 + r.y1) / 2) : r.y1 - 1; if (put('table1', c, y, 1, 1, { lit: 4 })) { deco('stool', c - 0.5, y + 1); deco('stool', c + 1.5, y + 1); } fire(r.x1, r.y1); fire(r.x0, r.y1); },
    armory(r) { for (let x = r.x0; x < r.x1; x += 2) put(pick(['rack1', 'rack2']), x, r.y0, 2); fire(r.x0, r.y1 - 1); fire(r.x1, r.y1 - 1); const c = Math.floor((r.x0 + r.x1) / 2), y = Math.floor((r.y0 + r.y1) / 2); put('anvil', c, y); put('bench', c + 1, y, 2); line(r, ['swords', 'swords', 'box', 'barrel', 'crate_e'], 4); },
    library(r) { for (let x = r.x0; x <= r.x1; x += 2) put(R() < 0.8 ? 'shelf2' : 'shelf2e', x, r.y0, 2) || put('shelf1', x, r.y0) || put('shelf1', x + 1, r.y0); for (let y = r.y0 + 3; y <= r.y1 - 1; y += 3) for (let x = r.x0 + 1; x + 1 <= r.x1 - 1; x += 3) put(R() < 0.85 ? 'shelf2' : 'shelf2e', x, y, 2); fire(r.x0, r.y1); if (put('table1', r.x1, r.y1, 1, 1, { lit: 5 })) deco('cushion', r.x1 - 0.5, r.y1 + 1); },
    prison(r) { // 위쪽에 쇠창살 감방 줄, 아래는 간수 통로
      const y = r.y0 + 2; for (let x = r.x0; x + 2 <= r.x1; x += 4) { put('straw', x, r.y0, 1, 2); if (R() < 0.6) put(pick(['pot', 'grave2', 'jar3']), x + 1, r.y0); put('bars', x, y); put('bars', x + 1, y); if (x + 3 <= r.x1) for (let j = 0; j < 3; j++) put('block', x + 3, r.y0 + j); } fire(r.x0, r.y1); fire(r.x1, r.y1 - 1); if (put('table1', r.x1 - 1, r.y1, 1, 1, { lit: 4 })) deco('stool', r.x1 - 1.5, r.y1 + 1); line(r, ['barrel', 'box'], 1); },
    chapel(r) { const c = Math.floor((r.x0 + r.x1) / 2); rugs.push([c, r.y0 + 1, 2, r.h - 1]); put('orbman', c, r.y0, 2, 1, { lit: 5 }); fire(c - 1, r.y0 + 1); fire(c + 2, r.y0 + 1); put('pillar', r.x0, r.y0 + 1); put('pillar', r.x1, r.y0 + 1); put('flag_purple', c - 2, r.y0); put('flag_purple', c + 3, r.y0); for (let y = r.y0 + 4; y <= r.y1; y += 2) for (const x of [c - 2, c - 1, c + 2, c + 3]) if (x >= r.x0 && x <= r.x1) deco('cushion', x + 0.5, y); put('tomb1', r.x0, r.y1); put('tomb2', r.x1, r.y1); },
    cellar(r) { row(r, ['barrel', 'barrel', 'barrel_full', 'jar1', 'jar2']); if (r.h >= 6) for (let x = r.x0 + 1; x <= r.x1 - 1; x++) if (R() < 0.7) put(pick(['barrel', 'barrel_open', 'barrel']), x, r.y0 + 3); fire(r.x0, r.y1); fire(r.x1, r.y1 - 1); line(r, ['jar3', 'crate_e', 'sack'], 3); },
    study(r) { const c = Math.floor((r.x0 + r.x1) / 2); rugs.push([r.x0 + 1, r.y0 + 1, r.w - 2, r.h - 2]); put('shelf2', r.x0, r.y0, 2); put('bed_red', r.x1, r.y0, 1, 2); put('drawers', r.x1 - 1, r.y0); put('redtable', c, r.y0 + 2, 1, 1, { lit: 5 }); deco('cushion', c + 0.5, r.y0 + 4); fire(r.x0, r.y1); line(r, ['plant', 'vase', 'coins', 'paint1', 'idol'], 3); },
    guest(r) { put('bed_red', r.x0, r.y0, 1, 2); put('drawers', r.x0 + 1, r.y0); if (r.w > 5) { put('bed_red', r.x0 + 2, r.y0, 1, 2); put('cupboard', r.x0 + 3, r.y0); } fire(r.x1, r.y0); rugs.push([r.x0 + 1, r.y0 + 2, Math.min(3, r.w - 2), 2]); if (put('table1', r.x1 - 1, r.y1 - 1, 1, 1, { lit: 3 })) deco('stool', r.x1 - 1.5, r.y1); line(r, ['plant', 'vase', 'chair', 'box'], 2); },
    storage(r) { line(r, ['crate_e', 'crate_b', 'crate_c', 'box', 'barrel', 'sack', 'jar1', 'stonebox'], Math.floor(r.w * r.h / 5)); fire(r.x0, r.y1); if (r.w >= 7 && r.h >= 6) { const c = Math.floor((r.x0 + r.x1) / 2), y = Math.floor((r.y0 + r.y1) / 2); put('box', c, y); put('box', c + 1, y); put('crate_e', c, y + 1); } fire(r.x1, r.y0); },
    guard(r) { const c = Math.floor((r.x0 + r.x1) / 2), y = Math.floor((r.y0 + r.y1) / 2); if (put('table1', c, y, 1, 1, { lit: 4 })) { deco('stool', c - 0.5, y + 1); deco('stool', c + 1.5, y + 1); } put('rack2', r.x0, r.y0, 2); fire(r.x1, r.y0); fire(r.x0, r.y1); line(r, ['swords', 'flag_green', 'barrel', 'drawers', 'coins'], 4); },
    ruin(r) { row(r, ['tomb1', 'grave1', 'grave2', 'urn', 'tomb2'], r.y0, 0.5); fire(r.x1, r.y1); put('brazier_off', r.x0, r.y1); if (r.w > 6 && r.h > 5) put('frog', r.x0 + Math.floor(r.w / 2) - 1, r.y0 + Math.floor(r.h / 2), 2); line(r, ['stonebox', 'pot', 'grave2', 'brazier_off'], 4); },
    vault(r) { const c = Math.floor((r.x0 + r.x1) / 2); fire(r.x0, r.y0); fire(r.x1, r.y0); put('flag_gold', c - 1, r.y0); put('flag_gold', c + 1, r.y0); line(r, ['coins', 'coins', 'cup', 'urn'], 7); chest(r, c, Math.floor((r.y0 + r.y1) / 2), 1); lights.push([c + 0.5, (r.y0 + r.y1) / 2, 5, 0]); },
  };
  const glow = r => { if (!lights.some(l => l[0] >= r.x0 && l[0] <= r.x1 + 1 && l[1] >= r.y0 && l[1] <= r.y1 + 1)) for (const [x, y] of [...walls(r, 20)]) if (fire(x, y)) break; };
  // 방마다 채운 뒤, 문과 문 사이가 막히면 나중에 놓은 가구부터 치운다
  const reach = r => { const c = []; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (!solid[key(x, y)]) c.push(key(x, y)); const st = c.filter(k => keep[k]).slice(0, 1); if (!st.length) st.push(c[0]); const s = new Set(st); while (st.length) { const k = st.pop(); for (const n of [k - 1, k + 1, k - W, k + W]) { const x = n % W, y = n / W | 0; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && !solid[n] && !s.has(n)) { s.add(n); st.push(n); } } } return { s, bad: c.filter(k => !s.has(k)) }; };
  for (const r of rooms) {
    const n0 = props.length; (F[r.type] || F.ruin)(r); glow(r); let q;
    while ((q = reach(r)).bad.length && props.length > n0) { const n1 = props.findLastIndex(p => !p.flat), p = props.splice(n1 < n0 ? props.length - 1 : n1, 1)[0]; if (!p.flat) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) solid[key(p.cx + i, p.cy + j)] = 0; for (let i = lights.length - 1; i >= 0; i--) if (lights[i][0] === p.x && lights[i][1] === p.cy + p.h / 2) lights.splice(i, 1); }
    const open = [...q.s].filter(k => !keep[k]).map(k => [k % W, k / W | 0]), rand = () => pick(open);
    if (r.type !== 'entry' && r.type !== 'throne' && r.type !== 'vault' && open.length) {
      const n = r.type === 'side' ? 1 : r.type === 'hall' ? 3 : Math.min(4, 1 + Math.floor(r.w * r.h / 34 + R()));
      for (let i = 0; i < n; i++) { const [x, y] = rand(); if (r.type === 'hall' && y > r.y1 - 9) continue; if (!spawns.some(s => s.x === x && s.y === y)) spawns.push({ k: R() < (['library', 'chapel', 'study'].includes(r.type) ? 0.6 : 0.22) ? 'smage' : 'minion', x, y, room: r.id }); }
      if (r.key || (r.links.length === 1 && R() < 0.75) || R() < 0.22) for (let t = 0; t < 20; t++) { const [x, y] = rand(); if (spawns.some(s => s.x === x && s.y === y)) continue; solid[key(x, y)] = 1; const ok = !reach(r).bad.length; solid[key(x, y)] = 0; if (ok && (y === r.y0 || x === r.x0 || x === r.x1 || t > 12)) { chest(r, x, y, r.key); if (r.key) { chests.at(-1).key = true; const f = open.filter(([i, j]) => Math.max(Math.abs(i - x), Math.abs(j - y)) === 1 && !solid[key(i, j)]); if (f.length) { const [i, j] = pick(f); if (!spawns.some(s => s.x === i && s.y === j)) spawns.push({ k: 'elite', x: i, y: j, room: r.id }); } } break; } }
    }
  }
  if (!chests.some(c => c.key)) return null;
  spawns.push({ k: 'boss', x: throne.x0 + 6, y: throne.y0 + 4, room: throne.id }, { k: 'smage', x: throne.x0 + 3, y: throne.y0 + 5, room: throne.id }, { k: 'smage', x: throne.x1 - 3, y: throne.y0 + 5, room: throne.id });
  const m = { g, rooms, doors, solid, props, lights, chests, spawns, rugs, at, gate, start: [entry.x0 + 5, entry.y0 + 4], pit: [throne.x0 + 6, throne.y0 + 1], hall, throne };
  return whole(m) ? m : null;
}
// 걸어서 모든 방에 갈 수 있는가(잠긴 문과 금 간 벽은 열린 셈 친다)
export function whole(m) { const q = [key(...m.start)], s = new Set(q); while (q.length) { const k = q.pop(); for (const n of [k - 1, k + 1, k - W, k + W]) if (m.g[n] && !m.solid[n] && !s.has(n)) { s.add(n); q.push(n); } } for (let k = 0; k < W * H; k++) if (m.g[k] && !m.solid[k] && !s.has(k)) return false; return m.chests.every(c => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => s.has(key(c.x + i, c.y + j)))); }
