// 바다 밑 지형과 장소. 씨앗 하나로 모두가 똑같은 바닥을 만든다. (그림 없음, 순수 계산)
export const SIZE = 840, N = 257, CELL = SIZE / (N - 1), HALF = SIZE / 2;
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// 섬에서 멀어질수록 깊어진다: [거리, 높이]
const PROFILE = [[0, 6.4], [20, 5.4], [33, 1.1], [41, -.7], [85, -2.5], [145, -5.1], [205, -8.2], [265, -11.5], [325, -15], [375, -19], [430, -27], [700, -40]];
export function profile(r) { for (let i = 1; i < PROFILE.length; i++) if (r <= PROFILE[i][0]) { const [a, h] = PROFILE[i - 1], [b, k] = PROFILE[i]; return lerp(h, k, (r - a) / (b - a)); } return -40; }
// 물때 다섯 번. low 까지 빠졌다가 0 으로 돌아온다.
export const TIDES = [
  { name: '첫째 날', sub: '새벽', low: -2.8, ebb: 20, hold: 70, flood: 50 },
  { name: '둘째 날', sub: '한낮', low: -5.5, ebb: 24, hold: 88, flood: 62 },
  { name: '셋째 날', sub: '해 질 녘', low: -8.6, ebb: 28, hold: 104, flood: 72 },
  { name: '넷째 날', sub: '달밤', low: -11.9, ebb: 32, hold: 118, flood: 82 },
  { name: '다섯째 날', sub: '사리', low: -15.6, ebb: 36, hold: 134, flood: 92 }];
export const HIGH = 12, YARD = 17;
export const PLACES = {
  weir: { name: '대나무 어살', line: '물길을 읽는 사람이 세운 덫. 고기 대신 뻘배가 걸려 있다.', r: 72, rad: 15 },
  wreck: { name: '두 동강 난 통통배', line: '뱃머리는 집 쪽을 보고 있다.', r: 112, rad: 11 },
  village: { name: '잠긴 마을', line: '지붕마다 따개비가 앉았다. 우물에는 아직 두레박이 걸려 있다.', r: 136, rad: 27 },
  basalt: { name: '주상절리', line: '꼭대기에서 뭔가 반짝인다. 걸어서는 못 오른다.', r: 176, rad: 17 },
  whale: { name: '고래 무덤', line: '갈비뼈 사이로 바람이 지나가면 낮은 소리가 난다.', r: 206, rad: 24 },
  kelp: { name: '눕는 숲', line: '물이 없으면 눕고, 물이 오면 일어선다.', r: 250, rad: 26 },
  ferry: { name: '새벽호', line: '19년 전 이 섬을 떠난 마지막 배.', r: 298, rad: 24 },
};
export const PLACE_IDS = Object.keys(PLACES);
export function makeWorld(seed) {
  const R = rng(seed), rnd = (a = 1, b = 0) => b + R() * (a - b);
  const perm = new Uint8Array(512); { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
  const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), g = (a, b) => perm[perm[a & 255] + (b & 255)] / 255; return lerp(lerp(g(X, Y), g(X + 1, Y), u), lerp(g(X, Y + 1), g(X + 1, Y + 1), u), v) * 2 - 1; };
  // 장소: 서로 다른 방향으로 흩어 놓는다. 통통배는 새벽호 가는 길목에 있다.
  const base = rnd(Math.PI * 2), flip = R() < .5 ? 1 : -1, at = { ferry: 0, wreck: .22, weir: 1.55, village: 2.75, whale: 3.75, basalt: 4.75, kelp: 5.55 }, sites = {};
  for (const id of PLACE_IDS) { const a = base + flip * (at[id] + rnd(.16, -.16)), p = PLACES[id], r = p.r; sites[id] = { id, a, x: Math.cos(a) * r, z: Math.sin(a) * r, rad: p.rad, rot: a, y: profile(r) - (id === 'basalt' ? .4 : 0) }; }
  const list = Object.values(sites), creeks = [];
  for (let i = 0; i < 6; i++) creeks.push({ a: base + flip * (.62 + i * 1.047 + rnd(.12, -.12)), ph: rnd(6.28), w: rnd(8, 6), k: rnd(48, 34), amp: rnd(.24, .15) });
  const mudAt = (x, z) => { const r = Math.hypot(x, z); if (r < 48) return 0; const v = vn(x / 34 + 40, z / 34 + 9) * .7 + vn(x / 13, z / 13) * .3; let m = smooth(.3, .44, v); for (const s of list) m *= smooth(s.rad * .8, s.rad * 1.15, Math.hypot(x - s.x, z - s.z)); return m; };
  const h0 = (x, z) => {
    const r = Math.hypot(x, z), an = Math.atan2(z, x), out = smooth(36, 70, r);
    let h = profile(r + vn(x / 40 + 7, z / 40) * 9 * out) + (vn(x / 26, z / 26) * .85 + vn(x / 11 + 50, z / 11) * .28) * lerp(.35, 1, out);
    for (const c of creeks) { const ca = c.a + Math.sin(r / c.k + c.ph) * c.amp; let d = Math.atan2(Math.sin(an - ca), Math.cos(an - ca)) * r; if (Math.abs(d) < 30) h -= 2.5 * Math.exp(-(d * d) / (c.w * c.w)) * smooth(44, 74, r) * smooth(330, 280, r); }
    for (const s of list) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.rad * 1.5) h = lerp(s.y + vn(x / 9, z / 9) * .12, h, smooth(s.rad * .8, s.rad * 1.5, d)); }
    return h - mudAt(x, z) * .28;
  };
  const H = new Float32Array(N * N), M = new Float32Array(N * N);
  // 여: 만조에도 잠기지 않는 바위. 못 돌아온 사람이 버티는 곳.
  const solids = [], rocks = [], free = (x, z, m) => list.every(s => Math.hypot(x - s.x, z - s.z) > s.rad + m);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * CELL - HALF, z = j * CELL - HALF; H[j * N + i] = h0(x, z); M[j * N + i] = mudAt(x, z); }
  const bil = (A, x, z) => { const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + N] * (1 - a) + A[o + N + 1] * a) * b; };
  const height = (x, z) => bil(H, x, z), mud = (x, z) => bil(M, x, z);
  const cyl = (x, z, r, y0, y1, k) => solids.push({ x, z, r, y0, y1, k }), box = (x, z, hw, hd, rot, y0, y1, k) => solids.push({ x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot), rot, y0, y1, r: Math.hypot(hw, hd), k });
  for (let ring = 0, tries = 0; rocks.length < 11 && tries++ < 400;) { const r = 78 + ring * 22 + rnd(16), a = rnd(6.283), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 9) || rocks.some(q => Math.hypot(q.x - x, q.z - z) < 48) || height(x, z) < profile(r) - 1.2) continue;
    const g = height(x, z), steps = []; const top = 1.1 + rnd(.6), R0 = rnd(4.6, 3.6); let y = g + .75, aa = rnd(6.283), n = Math.max(3, Math.ceil((top - g) / .95));
    // 나선 계단처럼 돌며 오르는 바위
    for (let i = 0; i < n; i++) { const yy = lerp(g + .8, top, i / (n - 1)), rr = i === n - 1 ? R0 * .72 : 1.55, dd = i === n - 1 ? 0 : R0 * .95; const sx = x + Math.cos(aa) * dd, sz = z + Math.sin(aa) * dd; steps.push({ x: sx, z: sz, r: rr, y: yy }); cyl(sx, sz, rr, g - 2, yy, 'rock'); aa += 1.55 / (R0 * .95) * 1.12; }
    rocks.push({ x, z, g, top, r: R0, steps }); ring = (ring + 1) % 10; }
  const local = (s, lx, lz) => { const c = Math.cos(s.rot), n = Math.sin(s.rot); return [s.x + lx * c - lz * n, s.z + lx * n + lz * c]; };
  const gy = (x, z) => height(x, z);
  // 주상절리: 육각기둥 무리. 바깥은 계단, 가운데는 물이 차야 닿는다.
  const cols = []; { const s = sites.basalt; for (let q = -5; q <= 5; q++) for (let p = -5; p <= 5; p++) { const lx = (p + q / 2) * 2.5, lz = q * 2.165, d = Math.hypot(lx, lz); if (d > 11.5 || (d > 7 && R() < .28)) continue; const top = d < 3 ? .85 : d < 5.4 ? -.35 - rnd(.5) : s.y + clamp((11.8 - d) * .42, .3, 2.6) + rnd(.35); const [x, z] = local(s, lx, lz); cols.push({ x, z, top, r: 1.42 }); cyl(x, z, 1.34, s.y - 2, top, 'basalt'); } }
  // 마을
  const houses = []; { const s = sites.village, spots = [[-14, -9, .2], [0, -15, 1.4], [14, -7, 2.9], [13, 9, 3.4], [-1, 15, 4.6], [-15, 7, 5.9]]; for (const [lx, lz, r] of spots) { const [x, z] = local(s, lx, lz), rot = s.rot + r + rnd(.3, -.3), sink = rnd(1.5, .3), w = rnd(3.9, 3.2), d = rnd(2.6, 2.2), y = gy(x, z) - sink; houses.push({ x, z, rot, w, d, y, sink, tilt: rnd(.12, -.12) }); box(x, z, w, d, rot, y - 1, y + 2.5, 'house'); }
    const [wx, wz] = local(s, 0, 0); cyl(wx, wz, 1.5, s.y - 1, s.y + .95, 'well'); for (const m of [-1, 1]) { const [x, z] = local(s, 21.5, m * 2.2), y = gy(x, z); cyl(x, z, .55, y - 1, y + 3.5, 'post'); } }
  { const s = sites.whale; for (let i = 0; i < 9; i++) for (const m of [-1, 1]) { const [x, z] = local(s, -12 + i * 3.1, m * (4.4 - Math.abs(i - 3.5) * .28)); cyl(x, z, .42, s.y - 1, s.y + 4, 'rib'); } const [x, z] = local(s, 19, 0); box(x, z, 3.6, 2.7, s.rot, s.y - 1, s.y + 2.6, 'skull'); }
  { const s = sites.wreck; const [a, b] = local(s, -4.4, 0), [c, d] = local(s, 5, 1.4); box(a, b, 3.6, 1.8, s.rot, s.y - 1, s.y + 1.7, 'hullA'); box(c, d, 3, 1.7, s.rot + .5, s.y - 1, s.y + 1.4, 'hullB'); }
  { const s = sites.ferry; box(s.x, s.z, 13, 4, s.rot, s.y - 1, s.y + 4.4, 'ferry'); }
  // 어살: 넓게 벌린 두 팔과 가운데 통. 입구는 바다 쪽.
  const poles = []; { const s = sites.weir; for (const m of [-1, 1]) for (let i = 0; i < 15; i++) poles.push([...local(s, -2 + i * 1.05, m * (2.4 + i * .72))]); for (let i = 0; i < 17; i++) { const a = .75 + i / 16 * (6.283 - 1.5); poles.push([...local(s, -5.2 + Math.cos(a) * 4.1, Math.sin(a) * 4.1)]); } for (const [x, z] of poles) cyl(x, z, .34, s.y - 1, s.y + 3, 'pole'); }
  cyl(0, 0, 2.5, 0, 17, 'light'); box(-8.5, 3.5, 3.4, 2.4, .35, 0, 8.2, 'home');
  // 물건
  const items = []; let id = 1; const put = (k, x, z, extra) => { const g = groundTop(x, z, 99); items.push({ id: id++, k, x, y: g, z, st: 0, by: '', n: 0, ...extra }); };
  function groundTop(x, z, y) { let g = height(x, z); for (const s of solids) if (inside(s, x, z, 0) && y >= s.y1 - .5 && s.y1 > g) g = s.y1; return g; }
  const T = (k, id, lx, lz) => put(k, ...local(sites[id], lx, lz));
  T('sled', 'weir', -5.2, 0); T('lens', 'basalt', 0, 0); T('baleen', 'whale', 13.4, 0); T('helmet', 'kelp', 2, -3);
  T('jar', 'village', -6, 13); T('jar', 'village', 7, -13);
  T('buoy', 'weir', 7, 2.5); T('buoy', 'weir', 8, -3); T('buoy', 'weir', -5, 2); T('buoy', 'wreck', 0, 4.4); T('buoy', 'wreck', -5, -4.4); T('buoy', 'wreck', 9.4, 0);
  T('buoy', 'village', 2.6, 1.5); T('buoy', 'village', -8, -2); T('buoy', 'basalt', 13.5, 4); T('buoy', 'whale', -8, 0); T('buoy', 'whale', 4, 1); T('buoy', 'kelp', -9, 6); T('buoy', 'kelp', 11, 8);
  const spot = (r0, r1) => { for (let t = 0; t < 60; t++) { const r = rnd(r1, r0), a = rnd(6.283), x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z, 3) && mud(x, z) < .1 && solids.every(s => Math.hypot(s.x - x, s.z - z) > s.r + 1.2) && height(x, z) > profile(r) - 1.3) return [x, z]; } return [r0, 0]; };
  for (let i = 0; i < 5; i++) put('buoy', ...spot(...[[50, 78], [55, 82], [95, 135], [150, 195], [215, 260]][i]));
  const shells = []; for (const [n, a, b] of [[16, 46, 84], [18, 90, 142], [16, 148, 200], [14, 206, 262], [10, 268, 320]]) for (let i = 0; i < n; i++) { const [x, z] = spot(a, b); shells.push([x, z, Math.floor(rnd(4)), rnd(6.283)]); }
  const pools = []; for (let i = 0; i < 46; i++) { const [x, z] = spot(50, 310); pools.push([x, z, rnd(4.2, 1.4), rnd(6.283)]); }
  const scatter = []; for (let i = 0; i < 420; i++) { const [x, z] = spot(44, 345); scatter.push([x, z, rnd(), rnd(6.283), rnd(1.3, .5)]); }
  const kelps = []; { const s = sites.kelp; for (let i = 0; i < 330; i++) { const a = rnd(6.283), d = Math.sqrt(R()) * s.rad * 1.1; if (d < 4 || Math.hypot(Math.cos(a) * d - 2, Math.sin(a) * d + 3) < 3) continue; const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; kelps.push([x, height(x, z), z, rnd(10.5, 6), rnd(6.283), rnd(1.2, .7)]); } }
  const grid = new Map(); for (const s of solids) { const e = s.r + 1; for (let gx = Math.floor((s.x - e) / 12); gx <= Math.floor((s.x + e) / 12); gx++) for (let gz = Math.floor((s.z - e) / 12); gz <= Math.floor((s.z + e) / 12); gz++) { const k = gx * 1000 + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } }
  const near = (x, z) => grid.get(Math.floor(x / 12) * 1000 + Math.floor(z / 12)) || [];
  return { seed, sites, creeks, H, M, height, mud, solids, near, rocks, cols, houses, poles, items, shells, pools, scatter, kelps, local, spot,
    top(x, z, y) { let g = height(x, z); for (const s of near(x, z)) if (s.y1 > g && y >= s.y1 - .5 && !s.off && inside(s, x, z, 0)) g = s.y1; return g; } };
}
export function inside(s, x, z, pad) { const dx = x - s.x, dz = z - s.z; if (s.hw == null) return dx * dx + dz * dz < (s.r + pad) ** 2; const lx = dx * s.c + dz * s.s, lz = -dx * s.s + dz * s.c; return Math.abs(lx) < s.hw + pad && Math.abs(lz) < s.hd + pad; }
export function seaLevel(t) { const T = TIDES[t.n], e = v => .5 - .5 * Math.cos(Math.PI * clamp(v, 0, 1)); return t.ph === 0 ? T.low * e(t.t / T.ebb) : t.ph === 1 ? T.low : t.ph === 2 ? T.low * (1 - e(t.t / T.flood)) : 0; }
export const phaseLen = t => [TIDES[t.n].ebb, TIDES[t.n].hold, TIDES[t.n].flood, HIGH][t.ph];
