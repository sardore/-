// 던전 설계. 방을 흩뿌리고 터널로 잇는 대신 건물 한 채를 설계한다:
// 아래 현관 → 가운데 대회랑 → 위 왕좌의 방, 양옆 별관은 옆 복도와 벽을 맞댄 방들.
// 가로 벽은 2줄(벽머리 + 벽면), 세로 벽은 1줄을 쓴다. 같은 seed 면 모두 같은 건물이 나온다.
export const W = 42, H = 64;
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
  const hx = ri(17, 21), hall = add(hx, 19, hx + 3, 47, 'hall'), throne = add(hx - 5, 3, hx + 8, 16, 'throne'), entry = add(hx - 3, 50, hx + 6, 59, 'entry');
  const sides = [], leaves = [];
  const split = (x0, y0, x1, y1) => { // 방 나누기. 가로 벽은 2줄, 세로 벽은 1줄
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 4 || h < 4) return;
    const cv = w >= 11, ch = h >= 12; // 너무 잘게 쪼개지 않는다
    if ((cv || ch) && (w * h > 104 || R() < 0.4)) {
      if (cv && (!ch || w > h * 1.15 || R() < 0.4)) { const c = ri(x0 + 5, x1 - 5); split(x0, y0, c - 1, y1); split(c + 1, y0, x1, y1); return; }
      const c = ri(y0 + 5, y1 - 6); split(x0, y0, x1, c - 1); split(x0, c + 2, x1, y1); return;
    }
    leaves.push(add(x0, y0, x1, y1, null));
  };
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? 2 : hx + 5, x1 = s < 0 ? hx - 2 : 39, cy = ri(30, 35), sd = add(x0, cy, x1, cy + 1, 'side'); sides.push(sd);
    split(x0, 19, x1, cy - 3); split(x0, cy + 4, x1, 47);
    if (s < 0) { split(2, 3, hx - 7, 16); split(2, 50, hx - 5, 59); } else { split(hx + 10, 3, 39, 16); split(hx + 8, 50, 39, 59); }
  }
  // 2. 문: 벽을 맞댄 방끼리만
  const edges = [];
  for (const a of rooms) for (const b of rooms) {
    if (a === b || a === throne || b === throne || a === entry || b === entry) continue;
    if (a.y1 + 3 === b.y0) { const l = Math.max(a.x0, b.x0) + 1, r = Math.min(a.x1, b.x1) - 1; if (r >= l) edges.push({ a, b, o: 'h', l, r, y: a.y1 + 1 }); }
    if (a.x1 + 2 === b.x0) { const l = Math.max(a.y0, b.y0) + 1, r = Math.min(a.y1, b.y1) - 1; if (r >= l) edges.push({ a, b, o: 'v', l, r, x: a.x1 + 1 }); }
  }
  const g = new Uint8Array(W * H), doors = []; for (const r of rooms) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) g[key(x, y)] = 1;
  const link = (e, kind) => { // kind: door, open, crack, gate
    e.used = 1; e.a.links.push(e.b); e.b.links.push(e.a); const d = { id: doors.length, o: e.o, kind, a: e.a.id, b: e.b.id, open: kind === 'open', cells: [] };
    if (e.o === 'h') { d.x = e.at ?? ri(e.l, e.r); d.y = e.y; for (let i = 0; i < (e.wide || 1); i++) d.cells.push([d.x + i, d.y], [d.x + i, d.y + 1]); }
    else { d.x = e.x; d.y = e.at ?? ri(e.l, e.r); for (let i = 0; i < (e.wide || 1); i++) d.cells.push([d.x, d.y + i]); }
    d.wide = e.wide || 1; for (const [x, y] of d.cells) g[key(x, y)] = 2; e.door = d; doors.push(d); return d;
  };
  link({ a: hall, b: entry, o: 'h', y: 48, at: hx, wide: 4 }, 'open'); const gate = link({ a: throne, b: hall, o: 'h', y: 17, at: hx + 1, wide: 2 }, 'gate');
  const seen = new Set([hall]); for (const s of sides) { const e = edges.find(e => (e.a === s && e.b === hall) || (e.b === s && e.a === hall)) || { a: s.x0 < hx ? s : hall, b: s.x0 < hx ? hall : s, o: 'v', x: s.x0 < hx ? hx - 1 : hx + 4 }; e.at = s.y0; e.wide = 2; link(e, 'open'); seen.add(s); }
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
  const solid = new Uint8Array(W * H), keep = new Uint8Array(W * H), props = [], hang = [], lights = [], chests = [], spawns = [], rugs = [], faces = {};
  for (const d of doors) for (const [x, y] of d.cells) for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 2], [0, -2]]) if (d.o === 'h' ? !i : (Math.abs(i) || Math.abs(j) < 1)) { const k = key(x + i, y + j); if (g[k] === 1) keep[k] = 1; }
  const free = (x, y) => g[key(x, y)] === 1 && !solid[key(x, y)] && !keep[key(x, y)];
  const put = (id, x, y, w = 1, h = 1, o = {}) => { // (x,y) 에서 w×h 칸
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!free(x + i, y + j)) return null;
    const p = { id, x: x + w / 2 + (o.dx || 0), y: y + h / 2 + (o.dy || 0), b: y + h, w, h, cx: x, cy: y, s: o.s || 1 }; if (!o.walk) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) solid[key(x + i, y + j)] = 1; props.push(p);
    if (o.lit) lights.push([p.x, p.y, o.lit, 0]); return p;
  };
  const onWall = (r, id, x, w = 1) => { for (let i = Math.floor(x - w / 2 + 0.01); i < x + w / 2 - 0.01; i++) if (g[key(i, r.y0 - 1)] || faces[key(i, r.y0 - 1)]) return false; for (let i = Math.floor(x - w / 2 + 0.01); i < x + w / 2 - 0.01; i++) faces[key(i, r.y0 - 1)] = id; hang.push({ id, x, y: r.y0 - 2 }); return true; };
  const torch = (r, x) => { if (onWall(r, 'h_torch_mounted', x + 0.5)) { lights.push([x + 0.5, r.y0 + 0.4, 6.2, 1]); return true; } };
  const chest = (r, x, y, gold) => { if (!free(x, y)) return false; solid[key(x, y)] = 1; chests.push({ id: chests.length, x, y, gold: !!gold, room: r.id }); return true; };
  const walls = (r, t) => { const c = []; for (let x = r.x0; x <= r.x1; x++) c.push([x, r.y0]); for (let y = r.y0 + 1; y <= r.y1; y++) c.push([r.x0, y], [r.x1, y]); for (let x = r.x0 + 1; x < r.x1; x++) c.push([x, r.y1]); return c.filter(([x, y]) => free(x, y)).sort(() => R() - 0.5).slice(0, t); };
  const line = (r, ids, n) => { for (const [x, y] of walls(r, n)) put(pick(ids), x, y); };
  const F = {
    hall(r) { for (let x = r.x0; x <= r.x1; x += 3) torch(r, x); rugs.push([r.x0 + 1, r.y0 - 2, 2, r.h + 6]); for (let y = r.y0 + 2; y < r.y1; y += 5) { if (put('pillar', r.x0, y)) lights.push([r.x0 + 0.5, y + 1.4, 4.6, 1]); if (put('pillar', r.x1, y)) lights.push([r.x1 + 0.5, y + 1.4, 4.6, 1]); } },
    side(r) { for (let x = r.x0 + 2; x < r.x1; x += 5) torch(r, x); if (R() < 0.6) line(r, ['barrel_small', 'trunk_medium_C'], 1); for (let x = r.x0 + 4; x < r.x1 - 1; x += 6) onWall(r, pick(['h_banner_red', 'h_sword_shield']), x + 0.5); },
    entry(r) { wk[key(r.x0, r.y0 - 1)] = 'wall_arched'; wk[key(r.x0 + 1, r.y0 - 1)] = 'wall_arched+'; faces[key(r.x0, r.y0 - 1)] = faces[key(r.x0 + 1, r.y0 - 1)] = 1; const p = put('stairs_wide', r.x0, r.y0, 2, 2, { s: 0.68, dy: -0.35 }); torch(r, r.x0 + 2); torch(r, r.x1); onWall(r, 'h_banner_patternA_red', r.x1 - 1); put('barrel_large', r.x0, r.y1); put('bed_floor@0', r.x0 + 2, r.y1 - 1, 1, 2); put('bed_floor@0', r.x0 + 4, r.y1 - 1, 1, 2); if (put('table_medium_decorated_A', r.x1 - 2, r.y1 - 3, 1, 1, { lit: 4 })) { put('stool', r.x1 - 3, r.y1 - 3); put('stool', r.x1 - 1, r.y1 - 3); } put('crates_stacked', r.x1, r.y1); put('box_large', r.x1 - 1, r.y1); put('pillar_decorated', r.x0 + 1, r.y0 + 4); put('pillar_decorated', r.x1 - 1, r.y0 + 4); lights.push([r.x0 + 5, r.y0 + 5, 7, 0]); },
    throne(r) {
      const c = r.x0 + 6; rugs.push([c, r.y0 + 1, 2, r.h - 1]); for (const y of [r.y0 + 3, r.y0 + 7, r.y0 + 11]) for (const x of [r.x0 + 2, r.x1 - 2]) if (put(y === r.y0 + 7 ? 'pillar_decorated' : 'pillar', x, y)) lights.push([x + 0.5, y + 1.4, 5, 1]);
      put('chair@0', c, r.y0, 2, 1, { s: 1.9, dy: 0.2 }); onWall(r, 'h_banner_triple_red', c + 1, 2); hang.push({ id: 'h_sword_shield_gold', x: c + 1, y: r.y0 - 2, z: 0.2 }); for (const x of [r.x0 + 1, r.x0 + 4, r.x1 - 4, r.x1 - 1]) torch(r, x); for (const x of [r.x0 + 2.5, r.x1 - 1.5]) onWall(r, 'h_banner_shield_red', x + 0.5, 2);
      put('coin_stack_large', r.x0, r.y0); put('coin_stack_medium', r.x0 + 1, r.y0); put('coin_stack_large', r.x1, r.y0); put('trunk_large_A', r.x1 - 1, r.y0); chest(r, r.x0 + 3, r.y0, 1); chest(r, r.x1 - 3, r.y0, 1);
    },
    dining(r) { // 긴 식탁을 나란히, 양옆에 의자
      const cx = Math.floor((r.x0 + r.x1) / 2), n = Math.floor((r.w - 3) / 2), t = ['table_long_decorated_A@1', 'table_long_tablecloth_decorated_A@1', 'table_long_decorated_C@1'];
      const rows = r.h >= 9 ? [r.y0 + 2, r.y1 - 2] : [Math.floor((r.y0 + r.y1) / 2)]; for (const y of rows) for (let i = 0; i < n; i++) { const x = r.x0 + 1 + Math.floor((r.w - n * 2) / 2) - (r.w % 2 ? 0 : 0) + i * 2 - 0; if (x + 1 > r.x1 - 1) break; if (put(pick(t), x, y, 2, 1, { lit: i % 2 ? 0 : 3.6 })) for (const k of [0, 1]) { if (R() < 0.85) put('chair@0', x + k, y - 1, 1, 1, { dy: 0.18 }); if (R() < 0.85) put('chair@2', x + k, y + 1, 1, 1, { dy: -0.18 }); } }
      onWall(r, 'h_banner_triple_red', cx + 1, 2); torch(r, r.x0 + 1); torch(r, r.x1 - 1); line(r, ['keg', 'barrel_large_decorated'], 2);
    },
    kitchen(r) { for (let x = r.x0; x < r.x1; x += 2) put(pick(['table_medium_decorated_A', 'table_medium', 'keg_decorated']), x, r.y0, x + 1 <= r.x1 && R() < 0.4 ? 1 : 1, 1); wallKind(r, 'wall_shelves', 0.7); torch(r, r.x0 + 1); torch(r, r.x1); put('table_medium_tablecloth_decorated_B', Math.floor((r.x0 + r.x1) / 2), Math.floor((r.y0 + r.y1) / 2), 1, 1, { lit: 3 }); line(r, ['barrel_large', 'crates_stacked', 'box_large', 'barrel_small_stack', 'keg'], 4); },
    barracks(r) { for (let x = r.x0; x <= r.x1; x += 2) { if (put('bed_frame@0', x, r.y0, 1, 2) && x < r.x1 && R() < 0.6) put(pick(['trunk_medium_C', 'trunk_large_B', 'table_small']), x + 1, r.y0); } if (r.h >= 7) for (let x = r.x0; x <= r.x1; x += 2) put('bed_frame@2', x, r.y1 - 1, 1, 2); torch(r, r.x0 + 1); torch(r, r.x1 - 1); onWall(r, 'h_banner_blue', r.x0 + 3.5); },
    armory(r) { for (let x = r.x0 + 1; x <= r.x1; x += 2) onWall(r, R() < 0.7 ? 'h_sword_shield' : 'h_banner_shield_red', x + 0.5); torch(r, r.x0); torch(r, r.x1); put('table_long@1', Math.floor((r.x0 + r.x1) / 2), Math.floor((r.y0 + r.y1) / 2), 2, 1); line(r, ['box_large', 'trunk_large_A', 'barrel_large', 'crates_stacked'], 4); },
    library(r) { wallKind(r, 'wall_shelves', 1); for (let y = r.y0 + 2; y + 1 <= r.y1 - 1; y += 4) for (let x = r.x0 + 1; x + 1 <= r.x1 - 1; x += 3) { const p = put('wall_shelves', x, y, 2, 2, { dy: 0.75 }); if (p) p.shelf = 1; } torch(r, r.x0); torch(r, r.x1); if (put('table_small_decorated_A', r.x1, r.y1, 1, 1, { lit: 3.4 })) put('stool', r.x1 - 1, r.y1); },
    prison(r) { // 위쪽에 쇠창살 감방 줄, 아래는 간수 통로
      const y = r.y0 + 2; for (let x = r.x0; x + 2 <= r.x1; x += 4) { const p = put('wall_gated', x, y, 2, 2, { dy: 0.75 }); if (p) p.shelf = 1; if (x + 3 <= r.x1) { const q = put('wall_pillar', x + 3, y, 1, 2, { dy: 0.75, dx: 0 }); if (q) { q.half = 1; q.shelf = 1; } put('barrier@1', x + 3, r.y0, 1, 2); } put('bed_floor@0', x, r.y0, 1, 2); if (R() < 0.5) put(pick(['bottles', 'box_small', 'rubble_half']), x + 2, r.y0, 1, 1, { s: 0.6 }); } torch(r, r.x0 + 1); torch(r, r.x1 - 1); hang.push({ id: 'h_keyring_hanging', x: r.x0 + 0.5, y: r.y0 - 2 }); if (put('table_small_decorated_A', r.x1, r.y1, 1, 1, { lit: 3.4 })) put('chair@3', r.x1 - 1, r.y1); line(r, ['barrel_small', 'box_small'], 1);
    },
    chapel(r) { const c = Math.floor((r.x0 + r.x1) / 2), a = put('table_long_tablecloth_decorated_A@1', c, r.y0 + 1, 2, 1, { lit: 5 }); onWall(r, 'h_banner_patternA_red', c + 1, 2); torch(r, r.x0); torch(r, r.x1); if (a) { put('pillar', c - 2, r.y0 + 1); put('pillar', c + 3, r.y0 + 1); } rugs.push([c, r.y0 + 2, 2, r.h - 2]); for (let y = r.y0 + 4; y <= r.y1 - 1; y += 2) for (const x of [c - 2, c - 1, c + 2, c + 3]) if (x >= r.x0 && x <= r.x1 && R() < 0.9) put('stool', x, y); },
    cellar(r) { for (let x = r.x0; x <= r.x1; x++) if (R() < 0.8) put(pick(['keg', 'keg', 'barrel_large', 'barrel_small_stack']), x, r.y0); for (let x = r.x0 + 1; x <= r.x1 - 1; x++) if (r.h >= 6 && R() < 0.6) put(pick(['barrel_large', 'keg']), x, r.y0 + 3); torch(r, r.x0 + 1); torch(r, r.x1 - 1); line(r, ['barrel_large_decorated', 'crates_stacked'], 2); },
    study(r) { wallKind(r, 'wall_shelves', 0.8); const c = Math.floor((r.x0 + r.x1) / 2); rugs.push([r.x0 + 1, r.y0 + 1, r.w - 2, r.h - 2]); if (put('table_medium_decorated_A', c, r.y0 + 2, 1, 1, { lit: 4 })) put('chair@0', c, r.y0 + 1); put('bed_frame@0', r.x1, r.y0, 1, 2); torch(r, r.x0); onWall(r, 'h_banner_green', r.x0 + 2.5); line(r, ['trunk_large_A', 'coin_stack_small', 'trunk_medium_C'], 3); },
    guest(r) { put('bed_frame@0', r.x0, r.y0, 1, 2); put('table_small', r.x0 + 1, r.y0, 1, 1, { lit: 3.4 }); if (r.w > 5) put('bed_frame@0', r.x0 + 2, r.y0, 1, 2); torch(r, r.x1); onWall(r, pick(['h_banner_green', 'h_banner_blue']), r.x0 + 3.5); rugs.push([r.x0 + 1, r.y0 + 2, Math.min(3, r.w - 2), 2]); line(r, ['trunk_large_A', 'trunk_medium_C', 'barrel_small'], 2); if (put('table_medium_decorated_A', r.x1 - 1, r.y1 - 1)) put('chair@1', r.x1 - 2, r.y1 - 1); },
    storage(r) { if (r.w >= 5 && r.h >= 5) put('box_stacked', r.x1 - 1, r.y0, 2, 2); line(r, ['box_large', 'crates_stacked', 'barrel_large', 'box_small', 'barrel_small_stack', 'trunk_large_B'], Math.floor(r.w * r.h / 6)); torch(r, r.x0 + 1); torch(r, r.x1); },
    guard(r) { const c = Math.floor((r.x0 + r.x1) / 2), y = Math.floor((r.y0 + r.y1) / 2); if (put('table_medium_decorated_A', c, y, 1, 1, { lit: 3.6 })) { put('stool', c - 1, y); put('chair@3', c + 1, y); } onWall(r, 'h_sword_shield', c + 0.5); torch(r, r.x0); torch(r, r.x1); line(r, ['trunk_large_A', 'barrel_large', 'box_small', 'coin_stack_small'], 3); },
    ruin(r) { if (r.w >= 6 && r.h >= 5) { put('rubble_large', r.x0 + ri(0, r.w - 5), r.y0, 4, 1, { dy: 0.1 }); } else put('rubble_half', r.x0, r.y0, 2, 1, { dx: -1, dy: 0.1 }); wallKind(r, 'wall_cracked', 0.6); put('table_medium_broken', r.x0 + ri(1, r.w - 2), r.y0 + ri(2, r.h - 1)); if (r.w > 5) put('table_long_broken@1', r.x0 + ri(0, r.w - 2), r.y1 - 1, 2, 1); torch(r, r.x1); },
    vault(r) { const c = Math.floor((r.x0 + r.x1) / 2); torch(r, r.x0); torch(r, r.x1); onWall(r, 'h_sword_shield_gold', c + 0.5); line(r, ['coin_stack_large', 'coin_stack_medium', 'coin_stack_small', 'box_small_decorated', 'table_small_decorated_B'], 7); chest(r, c, Math.floor((r.y0 + r.y1) / 2), 1); lights.push([c + 0.5, (r.y0 + r.y1) / 2, 5, 0]); },
  };
  function wallKind(r, id, p) { for (let x = r.x0; x < r.x1; x += 2) if (R() < p && !g[key(x, r.y0 - 1)] && !g[key(x + 1, r.y0 - 1)]) { wk[key(x, r.y0 - 1)] = id; wk[key(x + 1, r.y0 - 1)] = id + '+'; if (id === 'wall_shelves') faces[key(x, r.y0 - 1)] = faces[key(x + 1, r.y0 - 1)] = id; } }
  const glow = r => { if (r.type !== 'side' && !lights.some(l => l[0] >= r.x0 && l[0] <= r.x1 + 1 && l[1] >= r.y0 && l[1] <= r.y0 + 2)) for (let x = r.x0; x <= r.x1; x++) if (torch(r, x)) break; if (r.h >= 7 && !['hall', 'throne', 'entry'].includes(r.type)) { put('candle_triple', r.x0, r.y1 - 1, 1, 1, { lit: 4.4 }); if (r.w > 7) put('candle_triple', r.x1, r.y1 - 1, 1, 1, { lit: 4.4 }); } };
  const wk = {}; // 방마다 채운 뒤, 문과 문 사이가 막히면 나중에 놓은 가구부터 치운다
  const reach = r => { const c = []; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (!solid[key(x, y)]) c.push(key(x, y)); const st = c.filter(k => keep[k]).slice(0, 1); if (!st.length) st.push(c[0]); const s = new Set(st); while (st.length) { const k = st.pop(); for (const n of [k - 1, k + 1, k - W, k + W]) { const x = n % W, y = n / W | 0; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && !solid[n] && !s.has(n)) { s.add(n); st.push(n); } } } return { s, bad: c.filter(k => !s.has(k)) }; };
  for (const r of rooms) {
    const n0 = props.length; (F[r.type] || F.ruin)(r); glow(r); let q;
    while ((q = reach(r)).bad.length && props.length > n0) { const p = props.pop(); for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) solid[key(p.cx + i, p.cy + j)] = 0; for (let i = lights.length - 1; i >= 0; i--) if (!lights[i][3] && lights[i][0] === p.x && lights[i][1] === p.y) lights.splice(i, 1); }
    const open = [...q.s].filter(k => !keep[k]).map(k => [k % W, k / W | 0]), rand = () => pick(open);
    if (r.type !== 'entry' && r.type !== 'throne' && r.type !== 'vault' && open.length) {
      const n = r.type === 'side' ? 1 : r.type === 'hall' ? 3 : Math.min(4, 1 + Math.floor(r.w * r.h / 34 + R()));
      for (let i = 0; i < n; i++) { const [x, y] = rand(); if (r.type === 'hall' && y > r.y1 - 9) continue; if (!spawns.some(s => s.x === x && s.y === y)) spawns.push({ k: R() < (['library', 'chapel', 'study'].includes(r.type) ? 0.6 : 0.22) ? 'smage' : 'minion', x, y, room: r.id }); }
      if (r.key || (r.links.length === 1 && R() < 0.75) || R() < 0.22) for (let t = 0; t < 20; t++) { const [x, y] = rand(); if (spawns.some(s => s.x === x && s.y === y)) continue; solid[key(x, y)] = 1; const ok = !reach(r).bad.length; solid[key(x, y)] = 0; if (ok && (y === r.y0 || x === r.x0 || x === r.x1 || t > 12)) { chest(r, x, y, r.key); if (r.key) { chests.at(-1).key = true; const f = open.filter(([i, j]) => Math.max(Math.abs(i - x), Math.abs(j - y)) === 1 && !solid[key(i, j)]); if (f.length) { const [i, j] = pick(f); if (!spawns.some(s => s.x === i && s.y === j)) spawns.push({ k: 'elite', x: i, y: j, room: r.id }); } } break; } }
    }
  }
  if (!chests.some(c => c.key)) return null;
  spawns.push({ k: 'boss', x: throne.x0 + 6, y: throne.y0 + 4, room: throne.id }, { k: 'smage', x: throne.x0 + 3, y: throne.y0 + 5, room: throne.id }, { k: 'smage', x: throne.x1 - 3, y: throne.y0 + 5, room: throne.id });
  const at = new Int8Array(W * H).fill(-1); for (const r of rooms) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) at[key(x, y)] = r.id;
  const m = { g, rooms, doors, solid, props, hang, lights, chests, spawns, rugs, wk, at, gate, start: [entry.x0 + 5, entry.y0 + 4], pit: [throne.x0 + 6, throne.y0 + 1], hall, throne };
  return whole(m) ? m : null;
}
// 걸어서 모든 방에 갈 수 있는가(잠긴 문과 금 간 벽은 열린 셈 친다)
export function whole(m) { const q = [key(...m.start)], s = new Set(q); while (q.length) { const k = q.pop(); for (const n of [k - 1, k + 1, k - W, k + W]) if (m.g[n] && !m.solid[n] && !s.has(n)) { s.add(n); q.push(n); } } for (let k = 0; k < W * H; k++) if (m.g[k] && !m.solid[k] && !s.has(k)) return false; return m.chests.every(c => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => s.has(key(c.x + i, c.y + j)))); }
