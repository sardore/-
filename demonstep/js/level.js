// 맵. 한 마디 = 16칸(빠른 구간은 24칸) = 4박. 위에서 아래로 그린 그림이고 맨 아랫줄이 땅(y 0)이다.
// # 블록  % 가짜 블록  - 얇은 발판  M 괴물 블록  ^ v 가시  , 작은 가시  * 톱니  o 노란 구슬  c 파란 구슬  p P 노란 발판(땅/천장)  g G 파란 발판(땅/천장)  C 별
import { Level } from './sim.js'; import { SPICE } from './spice.js';
const objs = [], portals = [], rhythm = []; let bar = 0, X = 0, K = 1, coin = 0; const starts = [];
const next = () => { starts.push(X); X += 16 * K; bar++; };
const B = (...rows) => { const W = 16 * K; if (rows.some(r => r.length !== W)) throw Error(`마디 ${bar}: ${W}칸이 아님 ${rows.map(r => r.length)}`); rows.forEach((r, i) => { const y = rows.length - 1 - i; for (let c = 0; c < W; c++) { const k = r[c]; if (k !== '.') objs.push({ k, x: X + c, y, ...(k === 'C' ? { n: coin++ } : {}) }); } }); next(); };
const R = s => { if (s.length !== 16 * K) throw Error(`마디 ${bar}: 박자 ${s.length}칸`); [...s].forEach((k, c) => { if (k === 'x') rhythm.push(X + c); }); }; // 누르면 좋은 때
// 받침 짜기: [칸, 너비, 윗면 높이, 두께(없으면 땅까지)], 구슬 등은 [글자, 칸, 높이]
const S = (rh, list, extra = []) => { R(rh); for (const [c, w, top, th] of list) for (let i = 0; i < w; i++) for (let y = th ? top - th : 0; y < top; y++) add('#', X + c + i, y); for (const [k, c, y, w = 1] of extra) for (let i = 0; i < w; i++) add(k, X + c + i, y); next(); };
// 비행 문: [칸, 가운데, 폭, 너비, 갓] 아래 기둥과 위에 매달린 기둥
const G = list => { for (const [c, m, g, w = 2, cap = 1] of list) { const lo = Math.round(m - g / 2), up = lo + g; for (let i = 0; i < w; i++) { for (let y = 0; y < lo; y++) add('#', X + c + i, y); for (let y = up; y < 10; y++) add('#', X + c + i, y); } if (cap) for (const i of [-1, w]) { if (lo > 0) add('#', X + c + i, lo - 1); if (up < 10) add('#', X + c + i, up); } } next(); };
const portal = (m, o = {}) => { portals.push({ x: X, m, ...o }); }, speed = k => { K = k; portals.push({ x: X, k }); }, add = (k, x, y) => objs.push(k === 'C' ? { k, x, y, n: coin++ } : { k, x, y });
export const PARTS = []; const part = name => PARTS.push({ bar, x: X, name });
// 통로: 가운데 길 f(칸) 과 폭으로 위아래를 채운다
const tunnel = (bars, hi, f, gap, deco) => { const x0 = X; for (let c = 0; c < bars * 16; c++) { const [m, w] = [f(c), typeof gap === 'function' ? gap(c) : gap]; if (m === null || w === null) continue; const lo = Math.round(m - w / 2), up = lo + w; for (let y = 0; y < lo; y++) add('#', x0 + c, y); for (let y = up; y < hi; y++) add('#', x0 + c, y); deco?.(c, x0 + c, lo, up); } for (let i = 0; i < bars; i++) next(); };

// 웨이브 길. 글자 하나가 16분음표: U 위로, D 아래로, - 곧게, u d 반만 꺾기. 폭은 마디마다 정한다.
const waves = []; let cy = 5; const V = (s, gap, o = {}) => { const st = K; [...s].forEach((k, i) => { const x0 = X + i * st, d = { U: st, D: -st, '-': 0, u: st / 2, d: -st / 2 }[k], g0 = typeof gap === 'number' ? gap : gap[0] + (gap[1] - gap[0]) * i / 16, g1 = typeof gap === 'number' ? gap : gap[0] + (gap[1] - gap[0]) * (i + 1) / 16; if (d === undefined || s.length !== 16) throw Error(`마디 ${bar}: 길 ${s}`); waves.push([x0, x0 + st, cy - g0 / 2, cy + d - g1 / 2, cy + g0 / 2, cy + d + g1 / 2, 12]); cy += d; if (cy < 1.4 || cy > 10.6) throw Error(`마디 ${bar} 칸 ${i}: 길이 벗어남 ${cy}`); }); if (o.C) add('C', X + o.C[0], Math.round(cy0(o.C[0]) + o.C[1] - 0.5)); next(); }, cy0 = x => { const w = waves.find(w => X + x >= w[0] && X + x < w[1]); return (w[2] + w[4]) / 2; }, H12 = 12;
// 넓은 방: 마름모 섬을 위나 아래로 비켜 간다. list 는 [칸, 높이, 반지름]
const isles = [], room = list => { waves.push([X, X + 16 * K, 0, 0, 12, 12, 12]); for (const [c, y, r] of list) isles.push([X + c, y, r]); next(); };
// 비행선 굴: 매끈하게 휘는 벽. f(칸) 이 가운데, g(칸) 이 폭
const cave = (bars, f, g, hi = 10) => { const n = bars * 16; for (let c = 0; c < n; c++) waves.push([X + c, X + c + 1, f(c) - g(c) / 2, f(c + 1) - g(c + 1) / 2, f(c) + g(c) / 2, f(c + 1) + g(c + 1) / 2, hi]); for (let i = 0; i < bars; i++) next(); };
part('들머리'); // 0
B('................');
R('..x.....x....x..'); B('................');
S('...x...x....x...', [[5, 3, 1], [9, 4, 3, 1]]);
S('.x...x...x...x..', [[0, 3, 2], [4, 2, 4], [8, 3, 4, 1], [12, 2, 5]]);
S('..x...x....x...x', [[1, 2, 3, 1], [5, 3, 4], [10, 3, 2]], [['^', 7, 4]]);
S('...x..x....x..x.', [[0, 4, 2], [9, 3, 2]], [['o', 6, 4], ['o', 14, 4]]);
S('.x..x..x...x....', [[0, 2, 4], [10, 2, 5], [14, 2, 6]], [['o', 4, 6], ['o', 7, 7]]);
S('..x..x...x..x...', [[0, 4, 5, 1]], [['o', 5, 7], ['%', 9, 4, 3], ['o', 12, 6]]);
part('첫 웨이브'); // 8  빠르다
speed(1.5); portal('wave', { hi: H12 }); cy = 4;
V('------UUUUDDDDUU', [8, 3.8]);
V('UUDDDDUUDDUUUUDD', 3.8);
V('DDUUUUDD--------', [3.6, 11]);
room([[6, 6, 4], [15, 12.4, 4.6], [15, -0.4, 4.6], [24, 6, 4.2]]);
room([[9, 12.4, 4.6], [9, -0.4, 4.6], [18, 6, 4.2]]); cy = 4;
V('--UUDDUUUUDDDDUU', [11, 3.5]);
V('DDUUDDUUDD----UU', [3.5, 3.1]);
V('DDUUDD----------', [3.2, 8]);
part('비행'); // 16
speed(1); portal('ship', { hi: 10 });
G([[6, 5, 4], [12, 7, 4]]);
G([[2, 4, 4], [8, 6, 4], [13, 3, 4]]);
G([[3, 5, 4], [8, 7, 4], [14, 5, 4]]);
G([[4, 3, 4], [10, 6, 4]]); add('C', X - 11, 4);
cave(2, c => 5 + Math.min(1, c / 6) * 1.7 * Math.sin((c - 2) / 9 * Math.PI) * Math.min(1, (32 - c) / 5), c => c < 7 ? 9 - c * 0.7 : c > 27 ? 4.1 + (c - 27) : 4.1);
part('굴러라'); // 22
portal('ball', { hi: 4 });
R('....x..x..x..x..'); B('................');
R('x..x..x...x..x..'); B('................');
R('x...x..x..x...x.'); B('................', '................', '................', '.....##.....##..');
R('.x..x...x..x..x.'); B('................', '................', '................', '................');
R('.x...x..x..x...x'); B('....##......##..', '................', '................', '................');
R('..x..x..x..x....'); B('................');
part('어둠'); // 28
portal('cube');
R('....x....x...x..'); B('................');
S('.x....x...x..x..', [[3, 3, 2], [11, 2, 2]], [['%', 7, 0, 2], ['%', 7, 1, 2]]);
R('.x...x..x..x....'); B('.......C........', '................', '................', '.....o..o..o....', '###%%%%%%%%%%###', '###..........###', '###..........###');
R('..x..x....x...x.'); B('................', '................', '............MM..', '....MM..##..MM..', '....MM..##..MM..');
part('접시'); // 32
portal('ufo', { hi: 9 });
{ const P = [4, 4, 5, 6, 5, 4, 3, 4, 6, 5, 4, 3, 4, 5, 4, 4]; tunnel(4, 9, c => (c < 8 || c > 58 || c % 4 !== 2 ? null : P[(c / 4 | 0) % 16]), 3); }
part('아홉 고리'); // 36  빠르다
speed(1.5); portal('wave', { hi: H12, s: 1 }); cy = 4;
V('----UUUUDDDDUUDD', [8, 3.3]);
V('UUDDUUDDUUUUDDDD', 3.2);
V('UUDD--UUDDUUUU--', 3, { C: [21, 0.7] });
V('DDUDUDUUDDDD----', [3.1, 11]);
portal('wave', { hi: H12, s: -1 });
room([[10, 6, 4.2], [19, 12.4, 4.7], [19, -0.4, 4.7]]);
room([[4, 6, 4.3], [13, 12.4, 4.7], [13, -0.4, 4.7], [22, 6, 4]]);
portal('wave', { hi: H12, s: 1 }); cy = 7;
V('----DDUUDDUUDDUU', [11, 3.1]);
V('DDUUDD----------', [3, 8]);
part('목구멍'); // 44
speed(1); portal('ship', { hi: 10, s: 1 });
{ const e = (c, a, b) => Math.max(0, Math.min(1, (c - a) / (b - a))), f = c => 5 + e(c, 6, 14) * (1.9 * Math.sin((c - 8) / 11 * Math.PI)) * (1 - e(c, 24, 32)); cave(2, f, c => 10 - 5.9 * e(c, 4, 13)); }
portal('ship', { hi: 10, s: -1 });
cave(2, c => 5 - 1.9 * Math.sin(c / 32 * 3 * Math.PI) * Math.min(1, c / 6), c => 4.1 - 0.3 * Math.sin(c / 32 * Math.PI));
portal('ship', { hi: 10, s: 1 });
cave(2, c => 5 + 1.6 * Math.sin(c / 32 * 4 * Math.PI) * Math.min(1, c / 6) * Math.min(1, (32 - c) / 6), c => c > 26 ? 3.9 + (c - 26) * 0.9 : 4.1 - Math.min(0.2, c / 40));
part('톱니'); // 50
portal('ball', { hi: 3 });
R('....x..x..x.x...'); B('................');
R('x..x..x.x..x..x.'); B('................');
R('x..x..x.x.x...x.'); B('................');
R('..x..x..x.x.x...'); B('................');
part('심장'); // 54  빠르다가 더 빠르다
speed(1.5); portal('cube');
S('......x.....x.....x.....', [[10, 2, 2], [16, 2, 4], [22, 2, 5]]);
S('x..x..x...........x.....', [[0, 2, 6]], [['o', 3, 8], ['o', 6, 9], ['%', 13, 2, 3], ['%', 13, 3, 3]]);
speed(2); portal('wave', { hi: H12 }); cy = 3;
V('----UUUDDDUUUDDD', [7, 4]);
V('UUDDUUUDDUDDUU--', 3.8);
V('DDUUUDDDUUDUDDUU', [3.8, 3.5]);
V('UDDD------------', [3.6, 9]);
part('끝'); // 60
export const BARS = bar, STARTS = starts, RHYTHM = rhythm; for (const [k, x, y] of SPICE) add(k, x, y);
export const LEVEL = new Level(objs, portals, X); LEVEL.waves(waves); LEVEL.islands(isles); LEVEL.steps = BARS * 384;
