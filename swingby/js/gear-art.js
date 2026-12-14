/* 장비 그림: 장비 아이콘(칸 6 × 종류 3)과 보급 상자. 상점 장비 탭(shop-gear-ui.js)·장비 창(shop-gear-pop.js)·보상창(draw-ui.js)이 쓴다.
 * 그림체는 기체·별 조각과 같은 로우폴리 결정: 면마다 밝기가 다르고(빛은 왼쪽 위), 빛 받는 면의 테두리만 흰 선. 색은 등급 색 */
import { G, g } from './state.js';
import { TAU } from './util.js';
import { poly } from './gfx.js';
import { GEAR_GRADES } from './shop-data.js';

/* ---------- 면 음영 도우미 ---------- */
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
/** 색 c 를 밝기 t(-1 그늘 … 0 … 1 빛)로 */
export const tone = (c, t) => { const to = t >= 0 ? 255 : 10, k = Math.abs(t) * (t >= 0 ? .75 : .78); return 'rgb(' + rgb(c).map(v => Math.round(v + (to - v) * k)).join(',') + ')'; };
/** 면 목록 F = [[점들, 밝기], …] 을 반지름 r 로 그린다 */
export function faces(c, F, r, rim = .5) {
  for (const [pts, t] of F) {
    g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r)); g.closePath();
    g.fillStyle = tone(c, t); g.fill(); g.strokeStyle = 'rgba(255,255,255,' + rim * (t > .2 ? .55 : .22) + ')'; g.lineWidth = Math.max(.6, r * .045); g.stroke();
  }
}
/** 다각형 고리의 뒤쪽 반(front=false)이나 앞쪽 반 */
function ring(c, r, rx, ry, rot, front, w, cy = 0) {
  const n = 14;
  g.save(); g.translate(0, cy * r); g.rotate(rot); g.beginPath();
  for (let i = 0; i <= n / 2; i++) { const a = (front ? 0 : Math.PI) + i / (n / 2) * Math.PI, px = Math.cos(a) * rx * r, py = Math.sin(a) * ry * r; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.strokeStyle = front ? tone(c, .35) : tone(c, -.45); g.lineWidth = r * w; g.lineJoin = 'miter'; g.stroke();
  if (front) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = r * w * .28; g.stroke(); }
  g.restore();
}
/** 그 자리(x, y)·배율(k)로 옮겨 그린다 */
const at = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); };
const P = (a, R) => [Math.cos(a) * R, Math.sin(a) * R];
/** 육각 바깥 면 여섯 + 안쪽 판 (방패·구) */
const hexShell = (R, q, tones, inner) => [...[0, 1, 2, 3, 4, 5].map(i => { const a0 = -Math.PI / 2 + i * Math.PI / 3, a1 = a0 + Math.PI / 3; return [[P(a0, R), P(a1, R), P(a1, q), P(a0, q)], tones[i]]; }),
  [[0, 1, 2, 3, 4, 5].map(i => P(-Math.PI / 2 + i * Math.PI / 3, q)), inner]];
const flame = (c, r, x0, x1, y0, len) => { const f = g.createLinearGradient(0, y0 * r, 0, (y0 + len) * r); f.addColorStop(0, '#fff'); f.addColorStop(.4, tone(c, .5)); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(x0 * r, y0 * r); g.lineTo((x0 + x1) / 2 * r, (y0 + len) * r); g.lineTo(x1 * r, y0 * r); g.closePath(); g.fill(); };
const spark = (r, x, y, s = .07) => { g.fillStyle = 'rgba(255,255,255,.92)'; poly(x * r, y * r, r * s, 4); g.fill(); };

/* ---------- 기본 모양 ---------- */
const M = {
  nozzle: [
    [[[-.42, -.92], [.42, -.92], [.5, -.66], [-.5, -.66]], .55], [[[-.5, -.66], [.5, -.66], [.42, -.5], [-.42, -.5]], -.35],
    [[[-.42, -.5], [-.16, -.5], [-.26, .42], [-.82, .42]], .5], [[[-.16, -.5], [.16, -.5], [.26, .42], [-.26, .42]], 0], [[[.16, -.5], [.42, -.5], [.82, .42], [.26, .42]], -.55],
    [[[-.82, .42], [.82, .42], [.62, .56], [-.62, .56]], -.75]
  ],
  wedge: [
    [[[0, -1], [-.2, -.05], [-.78, .6]], .6], [[[0, -1], [-.2, -.05], [0, .12]], .25], [[[0, -1], [0, .12], [.2, -.05]], -.2], [[[0, -1], [.2, -.05], [.78, .6]], -.55],
    [[[-.78, .6], [-.2, -.05], [0, .12], [0, .42]], -.1], [[[.78, .6], [.2, -.05], [0, .12], [0, .42]], -.7]
  ],
  drill: [
    [[[0, -1.02], [-.36, .1], [0, .3]], .55], [[[0, -1.02], [0, .3], [.36, .1]], -.45],
    [[[-.36, .1], [0, .3], [0, .62], [-.3, .5]], -.1], [[[0, .3], [.36, .1], [.3, .5], [0, .62]], -.7],
    [[[-.16, .6], [.16, .6], [.12, .98], [-.12, .98]], -.5]
  ],
  hammer: [
    [[[-.66, -.86], [.5, -.86], [.66, -.72], [-.5, -.72]], .6], [[[-.66, -.86], [-.5, -.72], [-.5, -.12], [-.66, -.26]], .25],
    [[[-.5, -.72], [.66, -.72], [.66, -.12], [-.5, -.12]], -.15], [[[-.5, -.12], [.66, -.12], [.5, .02], [-.66, .02]], -.75],
    [[[-.17, -.02], [0, -.02], [0, .98], [-.17, .9]], .35], [[[0, -.02], [.17, -.02], [.17, .9], [0, .98]], -.5]
  ],
  gem: [[[[0, -.74], [-.5, 0], [0, .1]], .65], [[[0, -.74], [0, .1], [.5, 0]], .05], [[[-.5, 0], [0, .74], [0, .1]], -.2], [[[0, .1], [0, .74], [.5, 0]], -.65]],
  orb: [
    ...[0, 1, 2, 3, 4, 5].map(i => { const a0 = -Math.PI / 2 + i * Math.PI / 3, a1 = a0 + Math.PI / 3, R = .66, q = .3; return [[P(a0, R), P(a1, R), [Math.cos((a0 + a1) / 2) * q - .06, Math.sin((a0 + a1) / 2) * q - .06]], [.15, -.35, -.7, -.55, .05, .55][i]]; }),
    [[[-.06, -.36], [-.32, .09], [.2, .09]], .4], [[[-.32, .09], [.2, .09], [-.06, .24]], -.25]
  ],
  tank: [
    [[[-.46, -.56], [-.16, -.56], [-.16, .64], [-.46, .64]], .45], [[[-.16, -.56], [.16, -.56], [.16, .64], [-.16, .64]], 0], [[[.16, -.56], [.46, -.56], [.46, .64], [.16, .64]], -.55],
    [[[-.46, -.56], [0, -.86], [-.16, -.56]], .7], [[[-.16, -.56], [0, -.86], [.16, -.56]], .3], [[[.16, -.56], [0, -.86], [.46, -.56]], -.2],
    [[[-.46, .64], [-.16, .64], [0, .9]], -.3], [[[-.16, .64], [.16, .64], [0, .9]], -.55], [[[.16, .64], [.46, .64], [0, .9]], -.8]
  ],
  shield: hexShell(.92, .58, [.2, -.3, -.65, -.5, .1, .6], -.1),
  pod: [
    [[[0, -.9], [-.5, -.42], [-.18, -.3]], .65], [[[0, -.9], [-.18, -.3], [.18, -.3]], .3], [[[0, -.9], [.18, -.3], [.5, -.42]], -.25],
    [[[-.5, -.42], [-.18, -.3], [-.2, .5], [-.56, .36]], .3], [[[-.18, -.3], [.18, -.3], [.2, .5], [-.2, .5]], -.05], [[[.18, -.3], [.5, -.42], [.56, .36], [.2, .5]], -.55],
    [[[-.56, .36], [-.2, .5], [0, .8]], -.35], [[[-.2, .5], [.2, .5], [0, .8]], -.6], [[[.2, .5], [.56, .36], [0, .8]], -.8]
  ]
};

/* ---------- 칸 × 종류별 그림 ---------- */
const ART = {
  engine: [
    (c, r) => { faces(c, M.nozzle, r); flame(c, r, -.5, .5, .56, .52); },                                          // 이온 추진기
    (c, r) => { for (const x of [-.36, .36]) at(x * r, .08 * r, .62, () => { faces(c, M.nozzle, r); flame(c, r, -.5, .5, .56, .6); }); faces(c, [[[[-.6, -.66], [.6, -.66], [.5, -.48], [-.5, -.48]], .45]], r); },   // 플라즈마 분사기: 쌍발
    (c, r) => { ring(c, r, 1, .3, 0, false, .12, .05); faces(c, M.nozzle, r); flame(c, r, -.5, .5, .56, .5); ring(c, r, 1, .3, 0, true, .12, .05); }   // 워프 드라이브: 노즐을 두른 고리
  ],
  ram: [
    (c, r) => { faces(c, M.wedge, r); spark(r, -.06, -.5); },                                                       // 강철 충각
    (c, r) => { g.scale(1.3, 1); faces(c, M.drill, r); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r * .06; for (const y of [-.55, -.25, .05]) { const w = .36 * (y + 1.02) / 1.12; g.beginPath(); g.moveTo(-w * r, (y + .08) * r); g.lineTo(w * r, (y - .06) * r); g.stroke(); } },   // 결정 송곳: 나선 띠
    (c, r) => { g.rotate(-.55); faces(c, M.hammer, r); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = r * .05; for (const x of [-.2, .2]) { g.beginPath(); g.moveTo(x * r, -.66 * r); g.lineTo(x * r, -.18 * r); g.stroke(); } spark(r, -.42, -.62, .06); }                                                    // 중력 망치
  ],
  coil: [
    (c, r) => { ring(c, r, .95, .34, -.45, false, .13); ring(c, r, .7, .25, .5, false, .1); faces(c, M.gem, r); ring(c, r, .95, .34, -.45, true, .13); ring(c, r, .7, .25, .5, true, .1); spark(r, -.1, -.24); },   // 자석 코일
    (c, r) => { ring(c, r, 1, .4, -.2, false, .11); for (const x of [-.38, .38]) at(x * r, 0, .55, () => faces(c, M.gem, r)); ring(c, r, 1, .4, -.2, true, .11); },   // 쌍성 코일: 두 결정
    (c, r) => { ring(c, r, 1, .3, -.3, false, .16); const gd = g.createRadialGradient(0, 0, 0, 0, 0, .5 * r); gd.addColorStop(0, '#000'); gd.addColorStop(.75, '#05030c'); gd.addColorStop(1, tone(c, .6)); g.fillStyle = gd; poly(0, 0, .5 * r, 8, Math.PI / 8); g.fill(); g.strokeStyle = tone(c, .7); g.lineWidth = r * .07; g.stroke(); ring(c, r, 1, .3, -.3, true, .16); }   // 특이점 코일: 검은 핵과 강착 고리
  ],
  gyro: [
    (c, r) => { ring(c, r, 1, .3, -.38, false, .12); faces(c, M.orb, r); ring(c, r, 1, .3, -.38, true, .12); },   // 기계식 자이로
    (c, r) => { faces(c, M.orb, r); g.fillStyle = '#fff'; poly(.06 * r, .04 * r, .3 * r, 8); g.fill(); g.fillStyle = tone(c, -.2); poly(.06 * r, .04 * r, .2 * r, 8); g.fill(); g.fillStyle = '#05040c'; poly(.06 * r, .04 * r, .09 * r, 6); g.fill(); spark(r, -.02, -.06, .05); },   // 광학 자이로: 렌즈 눈
    (c, r) => { ring(c, r, .98, .26, .55, false, .1); ring(c, r, .98, .26, -.55, false, .1); at(0, 0, .78, () => faces(c, M.orb, r)); ring(c, r, .98, .26, .55, true, .1); ring(c, r, .98, .26, -.55, true, .1);
      const a = G.T * 2; for (const k of [0, Math.PI]) { g.fillStyle = '#fff'; poly(Math.cos(a + k) * .98 * r * Math.cos(.55) - Math.sin(a + k) * .26 * r * Math.sin(.55), Math.cos(a + k) * .98 * r * Math.sin(.55) + Math.sin(a + k) * .26 * r * Math.cos(.55), r * .08, 4); g.fill(); } }   // 양자 자이로: 엇갈린 고리
  ],
  tank: [
    (c, r) => { faces(c, M.tank, r); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-.46 * r, -.06 * r, .92 * r, .1 * r); g.fillStyle = tone(c, -.85); g.fillRect(-.1 * r, -1 * r, .2 * r, .16 * r); },   // 압축 탱크
    (c, r) => { g.strokeStyle = tone(c, .2); g.lineWidth = r * .1; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(-.38 * r, -.6 * r); g.lineTo(-.38 * r, -.92 * r); g.lineTo(.38 * r, -.92 * r); g.lineTo(.38 * r, -.6 * r); g.stroke();
      for (const x of [-.38, .38]) at(x * r, .1 * r, .7, () => faces(c, M.tank, r)); },                                   // 재순환기: 관으로 이은 쌍둥이 탱크
    (c, r) => { faces(c, M.tank, r); g.strokeStyle = '#fff'; g.lineWidth = r * .08; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(-.46 * r, .08 * r); g.lineTo(-.18 * r, .08 * r); g.lineTo(-.06 * r, -.24 * r); g.lineTo(.08 * r, .34 * r); g.lineTo(.2 * r, .08 * r); g.lineTo(.46 * r, .08 * r); g.stroke(); }   // 생명 유지 장치: 심박 선
  ],
  module: [
    (c, r) => { faces(c, M.shield, r); g.fillStyle = '#fff'; g.fillRect(-.1 * r, -.36 * r, .2 * r, .72 * r); g.fillRect(-.36 * r, -.1 * r, .72 * r, .2 * r); },   // 비상 추진기
    (c, r) => { g.strokeStyle = tone(c, .5); g.lineWidth = r * .08; for (const k of [1, .78]) { g.globalAlpha = k === 1 ? .55 : .9; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI, px = Math.cos(a) * r * k, py = Math.sin(a) * r * k * .95 + .2 * r; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } g.globalAlpha = 1;
      at(0, .3 * r, .62, () => faces(c, M.shield, r)); },                                                               // 보호막 발생기: 육각 판 위 각진 막
    (c, r) => { faces(c, M.pod, r); g.fillStyle = '#e6f6ff'; poly(-.02 * r, -.2 * r, .2 * r, 6); g.fill(); g.fillStyle = tone(c, -.8); poly(-.02 * r, -.2 * r, .12 * r, 6); g.fill(); spark(r, -.08, -.26, .05); flame(c, r, -.22, .22, .78, .3); }   // 탈출 포드
  ]
};
/** 장비 아이콘: 칸 s · 등급 gr · 종류 k */
export function drawGearIcon(x, y, r, s, gr, k = 0) {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  (ART[s] || ART.module)[k | 0](GEAR_GRADES[gr].c, r);
  g.restore();
}

/* ---------- 보급 상자: 로우폴리 상자, 상자마다 색·장식이 다르다. open 0 → 1 이면 뚜껑이 들리고 빛이 솟는다 ---------- */
export function drawCrate(x, y, r, box, open = 0, glowK = 1) {
  const T = G.T, C = box.c, B = box.band, lift = open * r * .9;
  g.save(); g.translate(x, y);
  const glow = g.createRadialGradient(0, -.2 * r, 1, 0, -.2 * r, 1.6 * r); glow.addColorStop(0, B + Math.round((.25 + .12 * Math.sin(T * 4) + open * .5) * glowK * 255).toString(16).padStart(2, '0').slice(0, 2)); glow.addColorStop(1, B + '00');
  g.fillStyle = glow; g.fillRect(-1.8 * r, -1.9 * r, 3.6 * r, 3.4 * r);
  if (open > 0) { // 열린 틈에서 솟는 빛줄기
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .24 + Math.sin(T * 2 + i) * .04, L = r * (1.6 + .5 * Math.sin(T * 5 + i * 2)) * open; g.fillStyle = B + '55'; g.beginPath(); g.moveTo(-.12 * r, -.25 * r); g.lineTo(Math.cos(a - .06) * L, -.25 * r + Math.sin(a - .06) * L); g.lineTo(Math.cos(a + .06) * L, -.25 * r + Math.sin(a + .06) * L); g.lineTo(.12 * r, -.25 * r); g.closePath(); g.fill(); }
    g.restore();
  }
  // 몸통(윗면은 뚜껑이 덮는다)
  faces(C, [[[[-.92, -.6], [0, -.18], [0, .98], [-.92, .52]], -.05], [[[0, -.18], [.92, -.6], [.92, .52], [0, .98]], -.6]], r, .8);
  if (open > 0) { g.fillStyle = B; g.globalAlpha = open; g.beginPath(); g.moveTo(0, -1.02 * r); g.lineTo(.92 * r, -.6 * r); g.lineTo(0, -.18 * r); g.lineTo(-.92 * r, -.6 * r); g.closePath(); g.fill(); g.globalAlpha = 1; }
  g.strokeStyle = B; g.lineWidth = r * .16; g.lineJoin = 'miter';   // 띠
  g.beginPath(); g.moveTo(.46 * r, -.39 * r); g.lineTo(.46 * r, .75 * r); g.moveTo(-.46 * r, -.39 * r); g.lineTo(-.46 * r, .75 * r); g.stroke();
  if (box.k === 'adv') { g.fillStyle = '#dff1ff'; for (const [px, py] of [[-.92, .52], [.92, .52], [0, .98]]) { poly(px * r, py * r, r * .12, 4); g.fill(); } }   // 고급: 금속 모서리 못
  if (box.k === 'myth') { g.save(); g.globalAlpha = .6 + .4 * Math.sin(T * 3); g.fillStyle = B; poly(-.46 * r, .2 * r, r * .2, 4); g.fill(); poly(.46 * r, .2 * r, r * .2, 4); g.fill(); g.restore(); }   // 전설: 빛나는 문양
  // 뚜껑
  g.save(); g.translate(0, -lift); g.rotate(-open * .25);
  faces(C, [[[[0, -1.02], [.92, -.6], [0, -.18], [-.92, -.6]], .55], [[[-.92, -.6], [0, -.18], [0, -.02], [-.92, -.44]], .1], [[[0, -.18], [.92, -.6], [.92, -.44], [0, -.02]], -.45]], r, .8);
  g.strokeStyle = B; g.lineWidth = r * .16; g.beginPath(); g.moveTo(-.46 * r, -.81 * r); g.lineTo(.46 * r, -.39 * r); g.stroke();
  g.fillStyle = '#fff6c8'; poly(0, -.6 * r, r * .2, 4); g.fill();
  g.restore();
  g.restore();
}
/** 등급 색 빛 바탕(카드·칸 뒤) */
export function gradeGlow(x, y, rad, gr, a = 1) {
  const c = GEAR_GRADES[gr].c, gl = g.createRadialGradient(x, y, 1, x, y, rad);
  gl.addColorStop(0, c + Math.round(Math.min(1, a) * (gr >= 3 ? 112 : 72)).toString(16).padStart(2, '0')); gl.addColorStop(1, c + '00');
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
}
