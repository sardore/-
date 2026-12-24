// 방장이 돌리는 규칙. 물때, 물건, 소라게, 배. 화면을 모른다.
import { TIDES, HIGH, YARD, PLACES, PLACE_IDS, seaLevel, phaseLen, clamp } from './world.js';
import { GEAR, capOf } from './phys.js';
export const flowOf = t => t.ph === 0 ? -1.1 * Math.sin(Math.PI * clamp(t.t / TIDES[t.n].ebb, 0, 1)) : t.ph === 2 ? 2.9 : t.ph === 3 ? 1.2 : 0;
export const DRAFT = 2.3, DECK = 3.35;
export const needFor = n => [4, 7, 9, 11][clamp(n, 1, 4) - 1];
export function newState(W, count) {
  const f = W.sites.ferry, v = W.sites.village, [cx, cz] = W.local(v, 5, 2);
  return { on: 1, tide: { n: 0, ph: 0, t: 5 }, items: W.items.map(i => ({ ...i })), nid: 200, gear: {}, shells: [], places: {}, ferry: { need: needFor(count), got: 0, st: 0, t: 0, x: f.x, z: f.z, y: f.y, rot: f.rot, aboard: [] }, crab: { x: cx, z: cz, yaw: 0, home: 'pot', st: 0, t: 0, tx: cx, tz: cz }, end: null, time: 0, fast: 0 };
}
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function step(S, W, P, dt, emit) {   // P: Map(pid → {x,y,z,swim,swept})
  if (!S.on || S.end) return; const t = S.tide, all = [...P.values()];
  S.time += dt; S.fast = t.ph >= 2 && S.ferry.st === 0 && !(S.ferry.got >= S.ferry.need) && all.length > 0 && all.every(p => Math.hypot(p.x, p.z) < 40 && p.y > -.6 && !p.swept) ? 1 : 0;
  t.t += dt * (S.fast ? 5 : S.ferry.st >= 2 ? 2.4 : 1);
  if (t.t >= phaseLen(t)) { t.t = 0; if (t.ph < 3) { t.ph++; emit({ k: 'phase', ph: t.ph, n: t.n }); } else if (t.n >= 4) { t.t = HIGH; if (S.ferry.st === 0) finish(S, false, emit); } else { t.n++; t.ph = 0; emit({ k: 'phase', ph: 0, n: t.n }); washUp(S, W, t.n); } }
  const sea = seaLevel(t), flow = flowOf(t);
  for (const it of S.items) {
    if (it.st === 1) { const p = P.get(it.by); if (!p || p.swept) { release(it, p || it, W); continue; } it.x = p.x; it.z = p.z; it.y = p.y; if (it.k !== 'buoy' && it.k !== 'jar' && Math.hypot(p.x, p.z) < YARD && sea < 3) land(S, it, emit, it.by); continue; }
    if (it.st !== 0) continue; const g = W.top(it.x, it.z, it.y + .6), floats = it.k === 'buoy' || (GEAR[it.k] && it.n >= GEAR[it.k].need), r = Math.hypot(it.x, it.z) || 1;
    if (floats && sea > g + .3) { it.y = sea - .1; const v = it.k === 'buoy' ? flow : flow * .92; if (r > 37) { const nx = it.x - it.x / r * v * dt, nz = it.z - it.z / r * v * dt; if (W.height(nx, nz) < sea - .25) { it.x = nx; it.z = nz; } } } else it.y = Math.max(g, it.y - 9 * dt);
    if (GEAR[it.k] && r < YARD) land(S, it, emit, it.by);
  }
  crab(S, W, all, dt, emit, sea); ferry(S, W, P, dt, emit, sea);
  for (const [pid, p] of P) for (const id of PLACE_IDS) if (!S.places[id] && Math.hypot(p.x - W.sites[id].x, p.z - W.sites[id].z) < PLACES[id].rad + 5) { S.places[id] = pid; emit({ k: 'place', id, pid }); }
}
function washUp(S, W, n) { const loose = S.items.filter(i => i.k === 'buoy' && i.st < 2).length; for (let i = 0; i < Math.min(3, 20 - loose); i++) { const [x, z] = W.spot(...[[0, 0], [70, 135], [120, 195], [170, 255], [220, 300]][n]); S.items.push({ id: S.nid++, k: 'buoy', x, y: W.height(x, z), z, st: 0, by: '', n: 0 }); } }
function release(it, p, W) { it.st = 0; it.by = ''; it.x = p.x; it.z = p.z; it.y = Math.max(p.y, W.height(p.x, p.z)); }
function land(S, it, emit, pid) { it.st = 3; it.by = ''; S.gear[it.k] = 1; for (let i = 0; i < it.n; i++) { const a = i * 2.4 + it.id; S.items.push({ id: S.nid++, k: 'buoy', x: Math.cos(a) * 14, z: Math.sin(a) * 14, y: 5, st: 0, by: '', n: 0 }); } it.n = 0; emit({ k: 'gear', g: it.k, pid }); }
function crab(S, W, all, dt, emit, sea) {
  const c = S.crab, v = W.sites.village; if (sea > v.y + 1.4) return; const jar = c.home === 'pot' && S.items.find(i => i.k === 'jar' && i.st === 0 && i.n && d2(i, c) < 11); let sp = 1.1;
  if (jar) { c.tx = jar.x; c.tz = jar.z; sp = 3.2; if (d2(jar, c) < .7) { c.t += dt; if (c.t > 1.1) { jar.st = 3; c.home = 'jar'; c.t = 0; S.items.push({ id: S.nid++, k: 'pot', x: c.x, y: W.height(c.x, c.z), z: c.z, st: 0, by: '', n: 0 }); emit({ k: 'swap', x: c.x, z: c.z }); } return; } }
  else { let q = null, bd = 6; for (const p of all) { const d = d2(p, c); if (d < bd) { bd = d; q = p; } } c.t -= dt; if (q && c.home === 'pot') { sp = 6.8; const a = Math.atan2(c.z - q.z, c.x - q.x), to = Math.atan2(v.z - c.z, v.x - c.x), far = d2(c, v) > 17; const b = far ? to + .9 : a; c.tx = c.x + Math.cos(b) * 5; c.tz = c.z + Math.sin(b) * 5; } else if (c.t <= 0) { c.t = 2 + Math.random() * 4; const a = Math.random() * 6.28, r = Math.random() * 16; c.tx = v.x + Math.cos(a) * r; c.tz = v.z + Math.sin(a) * r; } }
  const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); c.mv = d > .3 ? sp : 0; if (d > .3) { c.x += dx / d * sp * dt; c.z += dz / d * sp * dt; c.yaw = Math.atan2(dx, dz); }
  if (!jar || d2(jar, c) > 5) for (const s of W.near(c.x, c.z)) { const q = Math.hypot(c.x - s.x, c.z - s.z), m = (s.hw ? Math.min(s.r, 3.6) : s.r) + .9; if (q < m) { c.x = s.x + (c.x - s.x) / (q || 1) * m; c.z = s.z + (c.z - s.z) / (q || 1) * m; if (jar) { const ox = c.x - s.x, oz = c.z - s.z, w = (ox * (c.tz - s.z) - oz * (c.tx - s.x) < 0 ? -1 : 1) * sp * dt / m; c.x -= oz * w; c.z += ox * w; } } }
}
function ferry(S, W, P, dt, emit, sea) {
  const f = S.ferry, y0 = W.sites.ferry.y; f.aboard = f.aboard.filter(p => P.has(p));
  if (f.st === 0) { if (f.got >= f.need && sea > y0 + DRAFT + .2 && S.tide.ph >= 2) { f.st = 1; f.t = 0; emit({ k: 'float' }); } return; }
  f.t += dt; f.y += (Math.max(y0, sea - DRAFT) - f.y) * Math.min(1, dt * .8);
  if (f.st === 1 && f.t > 14 && (f.t > 45 || f.aboard.length === P.size)) { f.st = 2; f.t = 0; f.r0 = Math.hypot(f.x, f.z); emit({ k: 'sail' }); }
  if (f.st === 2) { const u = clamp(f.t / 30, 0, 1), e = u * u * (3 - 2 * u), a = W.sites.ferry.a, r = f.r0 + (72 - f.r0) * e; f.x = Math.cos(a) * r; f.z = Math.sin(a) * r; if (u >= 1) { f.st = 3; f.t = 0; } }
  if (f.st === 3 && f.t > 1.5) finish(S, true, emit);
}
function finish(S, win, emit) { S.end = { win, gear: Object.keys(S.gear), shells: S.shells.length, got: S.ferry.got, need: S.ferry.need, places: Object.keys(S.places).length, aboard: S.ferry.aboard, time: Math.round(S.time), tide: S.tide.n + 1 }; emit({ k: 'end' }); }
// 손에 든 것
export const heldBy = (S, pid) => S.items.filter(i => i.st === 1 && i.by === pid);
export function ferryNear(S, p, m = 7) { const f = S.ferry, c = Math.cos(f.rot), s = Math.sin(f.rot), dx = p.x - f.x, dz = p.z - f.z, lx = Math.max(0, Math.abs(dx * c + dz * s) - 13), lz = Math.max(0, Math.abs(-dx * s + dz * c) - 4); return Math.hypot(lx, lz) < m; }
export function act(S, W, pid, p, m, emit) {
  if (!S.on || S.end || !p) return; const held = heldBy(S, pid), big = held.find(i => i.k !== 'buoy'), it = S.items.find(i => i.id === m.id), nearIt = it && d2(it, p) < 4.2 && Math.abs(it.y - p.y) < 3.4;
  if (m.a === 'pick' && it && it.st === 0 && nearIt && !big) { if (it.k === 'buoy') { if (held.length >= capOf(S.gear)) return; } else if (held.length) return; it.st = 1; it.by = pid; it.help = ''; if (it.k === 'jar') it.n = 1; emit({ k: 'pick', i: it.k, pid }); }
  else if (m.a === 'drop') { const q = m.all ? held : held.slice(-1); q.forEach((i, n) => { const a = (p.yaw || 0) + n * .6; release(i, { x: p.x + Math.sin(a) * .9, z: p.z + Math.cos(a) * .9, y: p.y }, W); }); if (q.length) emit({ k: 'drop', pid }); }
  else if (m.a === 'tie' && it && GEAR[it.k] && it.st === 0 && nearIt && it.n < GEAR[it.k].need && held[0]?.k === 'buoy') { held[0].st = 3; held[0].by = ''; it.n++; emit({ k: 'tie', pid, x: it.x, z: it.z, full: it.n >= GEAR[it.k].need }); }
  else if (m.a === 'moor' && held[0]?.k === 'buoy' && S.ferry.got < S.ferry.need && ferryNear(S, p) && seaLevel(S.tide) < W.sites.ferry.y + 6.5) { held[0].st = 2; held[0].by = ''; S.ferry.got++; emit({ k: 'moor', pid, got: S.ferry.got, need: S.ferry.need }); }
  else if (m.a === 'shell' && !S.shells.includes(m.i) && W.shells[m.i] && Math.hypot(W.shells[m.i][0] - p.x, W.shells[m.i][1] - p.z) < 3.5) { S.shells.push(m.i); emit({ k: 'shell', pid, i: m.i }); }
  else if (m.a === 'board' && S.ferry.got >= S.ferry.need && S.ferry.st < 2 && ferryNear(S, p, 9) && !S.ferry.aboard.includes(pid)) { S.ferry.aboard.push(pid); emit({ k: 'board', pid }); }
  else if (m.a === 'pull') emit({ k: 'pull', pid, to: m.to });
}
// 전송용 요약: 물건은 정수 배열로 줄인다
const q = v => Math.round(v * 20), KI = ['buoy', 'sled', 'pot', 'baleen', 'lens', 'helmet', 'jar'];
export const pack = S => ({ t: [S.tide.n, S.tide.ph, +S.tide.t.toFixed(2)], i: S.items.filter(i => i.st !== 3).map(i => [i.id, KI.indexOf(i.k), q(i.x), q(i.y), q(i.z), i.st, i.by, i.n]), g: Object.keys(S.gear), s: S.shells, p: S.places, f: { ...S.ferry, x: +S.ferry.x.toFixed(2), y: +S.ferry.y.toFixed(2), z: +S.ferry.z.toFixed(2) }, c: [q(S.crab.x), q(S.crab.z), +S.crab.yaw.toFixed(2), S.crab.home === 'pot' ? 1 : 0, S.crab.mv || 0], e: S.end, m: +S.time.toFixed(1), x: S.fast, n: S.nid });
export function unpack(S, d) { [S.tide.n, S.tide.ph, S.tide.t] = d.t; S.items = d.i.map(a => ({ id: a[0], k: KI[a[1]], x: a[2] / 20, y: a[3] / 20, z: a[4] / 20, st: a[5], by: a[6], n: a[7] })); S.gear = Object.fromEntries(d.g.map(k => [k, 1])); S.shells = d.s; S.places = d.p; S.ferry = d.f; Object.assign(S.crab, { x: d.c[0] / 20, z: d.c[1] / 20, yaw: d.c[2], home: d.c[3] ? 'pot' : 'jar', mv: d.c[4] }); S.end = d.e; S.time = d.m; S.fast = d.x; S.nid = d.n; }
