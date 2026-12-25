// 맵. 한 마디 = 16칸(빠른 구간은 24칸) = 4박. 위에서 아래로 그린 그림이고 맨 아랫줄이 땅(y 0)이다.
// # 블록  % 가짜 블록  - 얇은 발판  M 괴물 블록  ^ v 가시  , 작은 가시  * 톱니  o 노란 구슬  c 파란 구슬  p P 노란 발판(땅/천장)  g G 파란 발판(땅/천장)  C 별
import { Level } from './sim.js'; import { SPICE } from './spice.js';
const objs = [], portals = [], rhythm = []; let bar = 0, X = 0, K = 1, coin = 0; const starts = [];
const next = () => { starts.push(X); X += 16 * K; bar++; };
const B = (...rows) => { const W = 16 * K; if (rows.some(r => r.length !== W)) throw Error(`마디 ${bar}: ${W}칸이 아님 ${rows.map(r => r.length)}`); rows.forEach((r, i) => { const y = rows.length - 1 - i; for (let c = 0; c < W; c++) { const k = r[c]; if (k !== '.') objs.push({ k, x: X + c, y, ...(k === 'C' ? { n: coin++ } : {}) }); } }); next(); };
const R = s => { if (s.length !== 16 * K) throw Error(`마디 ${bar}: 박자 ${s.length}칸`); [...s].forEach((k, c) => { if (k === 'x') rhythm.push(X + c); }); }; // 누르면 좋은 때
const portal = (m, o = {}) => { portals.push({ x: X, m, ...o }); }, speed = k => { K = k; portals.push({ x: X, k }); }, add = (k, x, y) => objs.push(k === 'C' ? { k, x, y, n: coin++ } : { k, x, y });
export const PARTS = []; const part = name => PARTS.push({ bar, x: X, name });
// 통로: 가운데 길 f(칸) 과 폭으로 위아래를 채운다
const tunnel = (bars, hi, f, gap, deco) => { const x0 = X; for (let c = 0; c < bars * 16; c++) { const [m, w] = [f(c), typeof gap === 'function' ? gap(c) : gap]; if (m === null || w === null) continue; const lo = Math.round(m - w / 2), up = lo + w; for (let y = 0; y < lo; y++) add('#', x0 + c, y); for (let y = up; y < hi; y++) add('#', x0 + c, y); deco?.(c, x0 + c, lo, up); } for (let i = 0; i < bars; i++) next(); };

// 웨이브 길. 글자 하나가 16분음표: U 위로, D 아래로, - 곧게, u d 반만 꺾기. 폭은 마디마다 정한다.
const waves = []; let cy = 5; const V = (s, gap, o = {}) => { const st = K; [...s].forEach((k, i) => { const x0 = X + i * st, d = { U: st, D: -st, '-': 0, u: st / 2, d: -st / 2 }[k], g0 = typeof gap === 'number' ? gap : gap[0] + (gap[1] - gap[0]) * i / 16, g1 = typeof gap === 'number' ? gap : gap[0] + (gap[1] - gap[0]) * (i + 1) / 16; if (d === undefined || s.length !== 16) throw Error(`마디 ${bar}: 길 ${s}`); waves.push([x0, x0 + st, cy - g0 / 2, cy + d - g1 / 2, cy + g0 / 2, cy + d + g1 / 2]); cy += d; if (cy < 1.4 || cy > 10.6) throw Error(`마디 ${bar} 칸 ${i}: 길이 벗어남 ${cy}`); }); if (o.C) add('C', X + o.C[0], Math.round(cy0(o.C[0]) + o.C[1] - 0.5)); next(); }, cy0 = x => { const w = waves.find(w => X + x >= w[0] && X + x < w[1]); return (w[2] + w[4]) / 2; }, H12 = 12;
part('들머리'); // 0
B('................');
R('..x.....x....x..'); B('................');
R('...x...x....x...'); B('................', '................', '................', '......##...##...', '......##...##...');
R('.x...x...x...x..'); B('................', '................', '...##..##...##..', '...##..##...##..');
R('..x...x...x....x'); B('................', '................', '.........##.....', '.....##..##..##.', '.....##..##..##.');
R('...x..x....x..x.'); B('................', '......o.......o.', '................', '###......##.....', '###......##.....');
R('.x..x..x...x....'); B('..............##', '....o..o......##', '..........##..##', '##........##..##', '##........##..##');
R('..x..x...x..x...'); B('................', '.....o......o...', '----.....%%%....', '................', '................', '................', '................');
part('첫 웨이브'); // 8  빠르다
speed(1.5); portal('wave', { hi: H12 }); cy = 4;
V('------UUUUDDDDUU', [8, 3.6]);
V('UUDDDDUUDDUUUUDD', 3.6);
V('DDUUUUDDUUDDDDUU', 3.4);
V('DDUU----DDUUUU--', [3.4, 3.2]);
V('DDUUDDUUDDDDUUUU', 3.4);
V('DDDDUUDDUUUUDDUU', 3.4);
V('DDUUDDUUDD----UU', [3.4, 3]);
V('DDDDUU----------', [3.2, 8]);
part('비행'); // 16
speed(1); portal('ship', { hi: 10 });
{ const P = [5, 6, 4, 6, 4, 3, 5, 7]; tunnel(2, 10, c => (c < 6 || c % 4 > 0 ? null : P[(c / 4 | 0) % 8]), 4, (c, x, lo, up) => { add('^', x, lo - 1); add('v', x, up); }); }
tunnel(2, 10, c => 5 + 2.2 * Math.sin(c / 16 * Math.PI * 2), 4, (c, x, lo, up) => { if (c % 8 === 4) add(',', x, lo); });
tunnel(2, 10, c => (c > 28 ? null : 5 - 1.8 * Math.sin(c / 14 * Math.PI * 2)), c => (c < 4 ? 4 : 3), (c, x, lo, up) => { if (c === 14) add('C', x, lo + 1); });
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
R('.x....x...x..x..'); B('................', '................', '................', '...###.%%..##...', '...###.%%..##...');
R('.x...x..x..x....'); B('.......C........', '................', '................', '.....o..o..o....', '###%%%%%%%%%%###', '###..........###', '###..........###');
R('..x..x....x...x.'); B('................', '................', '............MM..', '....MM..##..MM..', '....MM..##..MM..');
part('접시'); // 32
portal('ufo', { hi: 9 });
{ const P = [4, 4, 5, 6, 5, 4, 3, 4, 6, 5, 4, 3, 4, 5, 4, 4]; tunnel(4, 9, c => (c < 8 || c > 58 || c % 4 !== 2 ? null : P[(c / 4 | 0) % 16]), 3); }
part('아홉 고리'); // 36  빠르다
speed(1.5); portal('wave', { hi: H12, s: 1 }); cy = 4;
V('----UUUUDDDDUUDD', [8, 3.1]);
V('UUDDUUDDUUUUDDDD', 3);
V('UUDD--UUDDUUUU--', 2.9, { C: [21, 0.7] });
V('DDUDUDUUDDDDUUDD', [3, 2.8]);
portal('wave', { hi: H12, s: -1 });
V('----UUUUDDDDUUUU', [3.6, 3]);
V('DDUUDD--UUDDDDUU', 2.9);
portal('wave', { hi: H12, s: 1 });
V('----UUDDUUDDDDUU', [3.4, 2.9]);
V('UUDDUUDDDD------', [2.8, 8]);
part('목구멍'); // 44
speed(1); portal('ship', { hi: 10, s: 1 });
tunnel(2, 10, c => (c < 9 ? null : 5 + 2 * Math.sin((c - 5) / 12 * Math.PI)), c => (c < 13 ? 4 : 3), (c, x, lo, up) => { if (c % 8 === 1) add(',', x, lo); });
portal('ship', { hi: 10, s: -1 });
tunnel(2, 10, c => 5 - 2 * Math.sin((c + 5) / 13 * Math.PI), 3);
portal('ship', { hi: 10, s: 1 });
{ const P = [5, 7, 5, 3, 5, 7, 4, 5]; tunnel(2, 10, c => (c > 28 || c % 4 !== 2 ? null : P[c / 4 | 0]), 4, (c, x, lo, up) => { add('^', x, lo - 1); add('v', x, up); }); }
part('톱니'); // 50
portal('ball', { hi: 3 });
R('....x..x..x.x...'); B('................');
R('x..x..x.x..x..x.'); B('................');
R('x..x..x.x.x...x.'); B('................');
R('..x..x..x.x.x...'); B('................');
part('심장'); // 54  빠르다가 더 빠르다
speed(1.5); portal('cube');
R('......x.....x.....x.....'); B('........................', '................##....##', '..........##....##....##', '..........##....##....##');
R('x..x..x...........x.....'); B('........................', '......o.................', '...o....................', '........................', '##.........%%%..........', '##.........%%%..........');
speed(2); portal('wave', { hi: H12 }); cy = 3;
V('----UUUDDDUUUDDD', [7, 3.9]);
V('UUDDUUUDDUDDUU--', 3.7);
V('DDUUUDDDUUDUDDUU', [3.7, 3.4]);
V('UDDD------------', [3.6, 9]);
part('끝'); // 60
export const BARS = bar, STARTS = starts, RHYTHM = rhythm; for (const [k, x, y] of SPICE) add(k, x, y);
export const LEVEL = new Level(objs, portals, X); LEVEL.waves(waves); LEVEL.steps = BARS * 384;
