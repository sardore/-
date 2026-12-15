/* 장비 그림: 장비 아이콘(칸 6 × 종류 3 + 위성 6종)과 보급 상자. 상점 장비 탭(shop-gear-ui.js)·장비 창(shop-gear-pop.js)·보상창(draw-ui.js)이 쓴다.
 * 그림체는 기체·별 조각과 같은 로우폴리 결정: 면마다 밝기가 다르고(빛은 왼쪽 위), 빛 받는 면의 테두리만 흰 선. 색은 등급 색 */
import { G, g } from './state.js';
import { TAU } from './util.js';
import { poly } from './gfx.js';
import { GEAR_GRADES } from './shop-data.js';

/* ---------- 면 음영 도우미 ---------- */
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
/** 색 c 를 밝기 t(-1 그늘 … 0 … 1 빛)로 */
const toneA = (c, t) => { const to = t >= 0 ? 255 : 10, k = Math.abs(t) * (t >= 0 ? .75 : .78); return rgb(c).map(v => Math.round(v + (to - v) * k)); };
export const tone = (c, t) => 'rgb(' + toneA(c, t).join(',') + ')';
/** 신화 장비: 면 색에 무지갯빛이 살짝 섞이고(면 자리마다 다른 빛깔), 천천히 흐른다. drawGearIcon 이 켠다 */
let RAINBOW = false;
const RB_MIX = .3;
const hueRGB = h => [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return 255 * (.65 - .35 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); });
function faceFill(c, t, pts) {
  if (!RAINBOW) return tone(c, t);
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, h = ((cx - cy) * 110 + G.T * 45) % 360, rb = hueRGB((h + 360) % 360), b = toneA(c, t);
  return 'rgb(' + b.map((v, i) => Math.round(v + (rb[i] - v) * RB_MIX * (1 - Math.abs(t) * .4))).join(',') + ')';
}
/** 면 목록 F = [[점들, 밝기], …] 을 반지름 r 로 그린다 */
export function faces(c, F, r, rim = .5) {
  for (const [pts, t] of F) {
    g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r)); g.closePath();
    g.fillStyle = faceFill(c, t, pts); g.fill(); g.strokeStyle = 'rgba(255,255,255,' + rim * (t > .2 ? .55 : .22) + ')'; g.lineWidth = Math.max(.6, r * .045); g.stroke();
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
  ],
  /* 동료 위성: 다른 장비와 같은 로우폴리 면 · 등급 색. t: 희귀부터 1, 전설부터 2 — 등급이 오르면 부품이 는다 */
  sat: [
    (c, r, t) => at(0, -.1 * r, .86, () => {   // 수집 드론: 양팔 회전날개로 떠 있는 결정 몸통 아래에 말굽 자석, 자석 아래로 끌림 장이 퍼지고 별 부스러기가 빨려 든다 · 희귀부터 날개 고리, 전설부터 장 한 겹 더
      g.strokeStyle = tone(c, .25); g.lineWidth = r * .08; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.3 * r, -.32 * r); g.lineTo(-.78 * r, -.5 * r); g.moveTo(.3 * r, -.32 * r); g.lineTo(.78 * r, -.5 * r); g.stroke();
      for (const x of [-.78, .78]) at(x * r, 0, 1, () => {   // 회전날개: 빠르게 도는 납작한 날 두 장(앞뒤 길이가 바뀐다)
        const a = G.T * 14 + x * 3, L = .3 * Math.abs(Math.cos(a)) + .06;
        if (t >= 1) ring(c, r, .32, .09, 0, false, .05, -.56);
        faces(c, [[[[-L, -.6], [0, -.64], [0, -.56]], .55], [[[0, -.64], [L, -.6], [0, -.56]], -.3]], r);
        faces(c, [[[[-.07, -.56], [.07, -.56], [.05, -.44], [-.05, -.44]], -.2]], r);
        if (t >= 1) ring(c, r, .32, .09, 0, true, .05, -.56);
      });
      at(0, -.2 * r, .62, () => faces(c, M.orb, r));
      faces(c, [   // 아래를 향한 말굽 자석(위 굽이 · 두 극 · 흰 극 끝)
        [[[-.36, .06], [-.2, .06], [-.12, -.04], [-.22, -.14]], .3], [[[-.22, -.14], [-.12, -.04], [.12, -.04], [.22, -.14]], .05], [[[.12, -.04], [.22, -.14], [.36, .06], [.2, .06]], -.45],
        [[[-.36, .06], [-.28, .06], [-.28, .66], [-.36, .66]], .5], [[[-.28, .06], [-.2, .06], [-.2, .66], [-.28, .66]], .1],
        [[[.2, .06], [.28, .06], [.28, .66], [.2, .66]], -.3], [[[.28, .06], [.36, .06], [.36, .66], [.28, .66]], -.65],
        [[[-.36, .66], [-.2, .66], [-.2, .8], [-.36, .8]], .85], [[[.2, .66], [.36, .66], [.36, .8], [.2, .8]], .6]
      ], r);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r * .045; g.lineCap = 'round';
      for (const rr of t >= 2 ? [.3, .48] : [.3]) { g.beginPath(); g.arc(0, .8 * r, rr * r, Math.PI * .12, Math.PI * .88); g.stroke(); }
      const q = (G.T * .9) % 1; spark(r, 0, 1.45 - q * .6, .07 * (1 - q) + .02);
    }),
    (c, r, t) => {   // 방패 위성: 방출 결정을 박은 육각 판 · 둘레 고리를 따라 도는 네 면 방패(일반 3 · 희귀 4 · 전설 6)
      const n = [3, 4, 6][t], a0 = G.T * .5, kite = a => { const T0 = P(a, 1.06), L = P(a - .22, .84), R = P(a + .22, .84), I = P(a, .64), C = P(a, .84); return [[[T0, L, C], .55], [[T0, C, R], .1], [[L, I, C], -.2], [[C, I, R], -.6]]; };
      const back = [], front = [];
      for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; (Math.sin(a) < 0 ? back : front).push(a); }
      ring(c, r, .84, .84, 0, false, .05); back.forEach(a => faces(c, kite(a), r));
      at(0, 0, .68, () => faces(c, M.shield, r));
      at(0, 0, .42, () => faces(c, M.gem, r));
      ring(c, r, .84, .84, 0, true, .05); front.forEach(a => faces(c, kite(a), r));
      spark(r, -.08, -.14, .07); if (t >= 2) spark(r, .3, -.3, .05);
    },
    (c, r, t) => {   // 포탑 위성: 결정 선체에 포신(희귀부터 쌍포신, 전설부터 포신 띠) · 양옆 전지판
      g.rotate(-.6);
      g.strokeStyle = tone(c, .3); g.lineWidth = r * .06; g.beginPath(); g.moveTo(-.1 * r, -.4 * r); g.lineTo(-.1 * r, -.56 * r); g.moveTo(-.1 * r, .4 * r); g.lineTo(-.1 * r, .56 * r); g.stroke();
      for (const [y0, y1] of [[-.94, -.56], [.56, .94]]) panelF(c, r, -.42, y0, .22, y1, 3);
      for (const y of t >= 1 ? [-.12, .12] : [0]) {
        const w = t >= 1 ? .075 : .1;
        faces(c, [[[[.2, y - w], [1, y - w], [1, y], [.2, y]], .45], [[[.2, y], [1, y], [1, y + w], [.2, y + w]], -.45], [[[1, y - w - .03], [1.12, y - w - .03], [1.12, y + w + .03], [1, y + w + .03]], .05]], r);
        if (t >= 2) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = r * .03; for (const x of [.5, .66]) { g.beginPath(); g.moveTo(x * r, (y - w) * r); g.lineTo(x * r, (y + w) * r); g.stroke(); } }
      }
      at(0, 0, .66, () => faces(c, M.orb, r)); spark(r, -.16, -.12, .07);
    },
    (c, r, t) => {   // 탐사 위성: 상자 몸통 · 양 날개 전지판(희귀부터 두 칸씩) · 위의 접시 안테나(전설부터 보조 안테나)
      g.strokeStyle = tone(c, .3); g.lineWidth = r * .05; g.beginPath(); g.moveTo(-.48 * r, .05 * r); g.lineTo(.48 * r, .05 * r); g.stroke();
      const segs = t >= 1 ? [[-1.08, -.76], [-.72, -.4], [.4, .72], [.76, 1.08]] : [[-.96, -.4], [.4, .96]];
      for (const [x0, x1] of segs) panelF(c, r, x0, -.22, x1, .32, 2);
      faces(c, [[[[0, -.32], [.34, -.15], [0, .02], [-.34, -.15]], .6], [[[-.34, -.15], [0, .02], [0, .44], [-.34, .27]], .1], [[[0, .02], [.34, -.15], [.34, .27], [0, .44]], -.55]], r);
      g.strokeStyle = tone(c, .3); g.lineWidth = r * .05; g.beginPath(); g.moveTo(0, -.3 * r); g.lineTo(0, -.46 * r); g.stroke();
      const d = t >= 2 ? 1.25 : 1;
      faces(c, [[[[-.42 * d, -.66], [0, -.54], [0, -.4], [-.24 * d, -.46]], .55], [[[0, -.54], [.42 * d, -.66], [.24 * d, -.46], [0, -.4]], -.25]], r);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = r * .035; g.beginPath(); g.moveTo(0, -.54 * r); g.lineTo(0, -.86 * r); g.stroke();
      if (t >= 2) { g.beginPath(); g.moveTo(.3 * r, .4 * r); g.lineTo(.56 * r, .78 * r); g.stroke(); spark(r, .56, .78, .06); }
      if ((G.T * 1.4) % 1 < .6) spark(r, 0, -.88, .08);
    },
    (c, r, t) => {   // 산소 위성: 위 덮개 · 양옆 기둥 · 아래 받침에 끼운 육각 유리 돔, 속에서 방울이 오른다 · 희귀부터 양옆 탱크, 전설부터 위 밸브에서 방울이 새어 나간다
      if (t >= 1) for (const x of [-.94, .94]) at(x * r, .08 * r, .32, () => faces(c, M.tank, r));
      faces(c, [[[[-.74, -.5], [-.64, -.5], [-.64, .36], [-.74, .36]], .35], [[[.64, -.5], [.74, -.5], [.74, .36], [.64, .36]], -.5]], r);   // 기둥
      faces(c, hexShell(.6, .4, [.3, -.2, -.55, -.4, .1, .6], .7).map(([q, tt]) => [q.map(([x, y]) => [x, y - .06]), tt]), r);   // 유리 돔(안쪽 판이 밝다)
      g.fillStyle = 'rgba(255,255,255,.9)';
      for (let i = 0; i < 3 + t; i++) { const q = (G.T * (.35 + i * .07) + i * .31) % 1, x = Math.sin(i * 2.1) * .2, y = .24 - q * .6; poly(x * r, y * r, r * (.045 + (i % 2) * .03) * Math.sin(q * Math.PI), 6); g.fill(); }
      faces(c, [
        [[[-.8, -.6], [.8, -.6], [.74, -.5], [-.74, -.5]], .15], [[[-.32, -.74], [.32, -.74], [.4, -.6], [-.4, -.6]], .55],   // 위 덮개
        [[[-.8, .34], [.8, .34], [.66, .44], [-.66, .44]], .4], [[[-.66, .44], [.66, .44], [.46, .68], [-.46, .68]], -.5], [[[-.18, .68], [.18, .68], [.1, .8], [-.1, .8]], -.75]   // 아래 받침과 분사구
      ], r);
      if (t >= 2) { faces(c, [[[[-.1, -.9], [.1, -.9], [.1, -.74], [-.1, -.74]], .3], [[[-.18, -.96], [.18, -.96], [.1, -.9], [-.1, -.9]], .6]], r); const q = (G.T * .8) % 1; g.fillStyle = 'rgba(255,255,255,' + (1 - q) + ')'; poly(Math.sin(q * 6) * .08 * r, (-1 - q * .5) * r, r * .06, 6); g.fill(); }
      spark(r, -.2, -.3, .06);
    },
    (c, r, t) => {   // 채굴 위성: 각진 바위 덩이에 박힌 결정(일반 2 · 희귀 3 · 전설 4)과 굴착 송곳
      at(-.56 * r, .56 * r, .42, () => { g.rotate(Math.PI * .75); faces(c, M.drill, r); });
      const V = [[0, -.66], [.42, -.5], [.66, -.08], [.54, .38], [.12, .62], [-.34, .54], [-.64, .16], [-.6, -.3], [-.28, -.58]], O = [.06, -.02];
      faces(c, V.map((v, i) => { const w = V[(i + 1) % V.length], a = Math.atan2((v[1] + w[1]) / 2, (v[0] + w[0]) / 2); return [[v, w, O], Math.max(-.85, Math.min(.35, Math.cos(a + Math.PI * .75) * .6 - .3))]; }), r, .35);   // 바위는 결정보다 한층 어둡게
      for (const [x, y, a, k] of [[.08, -.38, -.3, .5], [.36, .08, .9, .42], [-.28, -.12, -1, .4], [.06, .3, .3, .36]].slice(0, 2 + t)) at(x * r, y * r, k, () => { g.rotate(a); faces(c, M.gem, r); });
      spark(r, .04, -.46, .06);
    },
    (c, r, t) => {   // 렌즈 위성: 팔각 틀에 끼운 큰 결정 렌즈 · 왼쪽 위에서 들어온 별빛이 모여 오른쪽 아래로 맺힌다 · 희귀부터 아래 추진기 둘, 전설부터 바깥 고정쇠 넷
      if (t >= 1) for (const x of [-.34, .34]) at(x * r, .9 * r, .3, () => { faces(c, M.nozzle, r); flame(c, r, -.5, .5, .56, .5); });
      if (t >= 2) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; faces(c, [[[P(a - .2, .94), P(a, 1.1), P(a, .9)], .5], [[P(a, 1.1), P(a + .2, .94), P(a, .9)], -.4]], r); }
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = r * .03; for (const d of [-.18, 0, .18]) { g.beginPath(); g.moveTo((-1 + d) * r, (-1 - d) * r); g.lineTo(-.3 * r, -.3 * r); g.stroke(); }   // 들어오는 별빛
      faces(c, [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a0 = i * TAU / 8 + Math.PI / 8, a1 = a0 + TAU / 8, m = (a0 + a1) / 2; return [[P(a0, .92), P(a1, .92), P(a1, .7), P(a0, .7)], Math.cos(m + Math.PI * .75) * .6]; }), r);
      at(0, 0, .95, () => faces(c, M.gem, r));
      const q = (G.T * 1.2) % 1; spark(r, .3 + q * .5, .3 + q * .5, .08 * (1 - q) + .02); spark(r, -.1, -.24, .07);
    },
    (c, r, t) => {   // 닻 위성: 궤도에 박아 두는 결정 닻(고리 · 가로대 · 자루 · 두 팔과 갈고리) · 희귀부터 위 사슬 고리, 전설부터 닻을 두른 안정 고리
      if (t >= 2) ring(c, r, .98, .26, 0, false, .07, .36);
      if (t >= 1) { g.strokeStyle = tone(c, .2); g.lineWidth = r * .06; for (const [y, rx, ry] of [[-1.02, .08, .12], [-1.2, .12, .08]]) { g.beginPath(); g.ellipse(0, y * r, rx * r, ry * r, 0, 0, TAU); g.stroke(); } }
      g.strokeStyle = tone(c, .45); g.lineWidth = r * .09; g.beginPath(); g.arc(0, -.78 * r, .15 * r, 0, TAU); g.stroke();   // 위 고리
      const L = [[0, .7], [-.34, .62], [-.58, .42], [-.7, .16]], I = [[0, .54], [-.3, .48], [-.48, .32], [-.56, .12]], mir = q => q.map(([x, y]) => [-x, y]);
      const arm = (o, n, tt) => o.slice(0, 3).map((p, k) => [[p, o[k + 1], n[k + 1], n[k]], tt[k]]);
      faces(c, [
        ...arm(L, I, [.05, .3, .45]), ...arm(mir(L), mir(I), [-.35, -.5, -.65]),
        [[[-.7, .16], [-.78, -.12], [-.56, .12]], .65], [[[.7, .16], [.78, -.12], [.56, .12]], -.2],   // 갈고리 끝
        [[[-.08, -.62], [0, -.62], [0, .64], [-.08, .58]], .35], [[[0, -.62], [.08, -.62], [.08, .58], [0, .64]], -.45],   // 자루
        [[[-.46, -.5], [.46, -.5], [.46, -.42], [-.46, -.42]], .5], [[[-.46, -.42], [.46, -.42], [.4, -.36], [-.4, -.36]], -.5]   // 가로대
      ], r);
      if (t >= 2) ring(c, r, .98, .26, 0, true, .07, .36);
      spark(r, -.04, -.2, .06); spark(r, -.12, -.84, .05);
    }
  ]
};
/** 전지판: (x0, y0)~(x1, y1) 칸을 위 밝은 면 · 아래 그늘 면으로, n 칸 격자 */
function panelF(c, r, x0, y0, x1, y1, n) {
  const ym = (y0 + y1) / 2;
  faces(c, [[[[x0, y0], [x1, y0], [x1, ym], [x0, ym]], .25], [[[x0, ym], [x1, ym], [x1, y1], [x0, y1]], -.4]], r);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(.5, r * .025); g.beginPath();
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; g.moveTo(x * r, y0 * r); g.lineTo(x * r, y1 * r); }
  g.stroke();
}
/** 장비 아이콘: 칸 s · 등급 gr · 종류 k */
export function drawGearIcon(x, y, r, s, gr, k = 0) {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  RAINBOW = gr >= 5;
  (ART[s] || ART.module)[k | 0](GEAR_GRADES[gr].c, r, gr >= 4 ? 2 : gr >= 2 ? 1 : 0);
  RAINBOW = false;   // 셋째 값은 위성만 쓴다(등급이 오르면 부품이 는다)
  g.restore();
}

/* ---------- 보급 상자: 육각 화물 캡슐. 뚜껑과 몸통 사이 이음선이 상자 빛으로 숨 쉬고, 상자마다 장식이 다르다
 *  보급: 강철 + 경고 줄무늬·환기구·볼트 · 고급: 모서리 빛줄·모서리 덮개 · 전설: 검은 몸통 + 금 테두리·빛나는 문양·도는 결정
 *  고급 이펙트: 흑요석 + 가는 금 상감·금 밑단·앞면 금 문장·뚜껑의 깎인 자수정(도는 장식 없이 절제)
 *  open 0 → 1 이면 뚜껑이 들리고 빛이 솟는다 ---------- */
const HY = .5;   // 윗면 납작함
const hp = (i, y, R = .95) => [Math.cos(i * Math.PI / 3) * R, y + Math.sin(i * Math.PI / 3) * R * HY];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** 옆면 i(0 오른쪽 · 1 앞 · 2 왼쪽)의 (u 가로, v 세로) 점. 몸통 y0 ~ y1 */
const fp = (i, u, v, y0, y1) => mix(mix(hp(i, y0), hp(i + 1, y0), u), mix(hp(i, y1), hp(i + 1, y1), u), v);
const path = (pts, r) => { g.beginPath(); pts.forEach(([px, py], j) => j ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r)); g.closePath(); };
const SIDE_T = [-.58, -.2, .1];   // 빛은 왼쪽 위
const hexTop = (y, R) => [0, 1, 2, 3, 4, 5].map(i => hp(i, y, R));
const sides = (y0, y1, t = SIDE_T) => [0, 1, 2].map(i => [[hp(i, y0), hp(i + 1, y0), hp(i + 1, y1), hp(i, y1)], t[i]]);
/** 작은 결정 (전설 상자 둘레를 돈다) */
const shard = (c, r, x, y, s) => faces(c, [[[[x, y - s], [x + s * .55, y], [x, y]], .6], [[[x, y - s], [x, y], [x - s * .55, y]], .1], [[[x - s * .55, y], [x, y], [x, y + s * .8]], -.2], [[[x, y], [x + s * .55, y], [x, y + s * .8]], -.6]], r, .9);
const HI_GOLD = '#e9c97a';   // 고급 이펙트 상자의 금 장식
export function drawCrate(x, y, r, box, open = 0, glowK = 1) {
  const T = G.T, C = box.c, B = box.band, lift = open * r * .9, Y0 = -.2, Y1 = .6, pulse = .55 + .45 * Math.sin(T * 4);
  const hx = a => B + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
  g.save(); g.translate(x, y); g.lineJoin = 'miter';
  const glow = g.createRadialGradient(0, -.1 * r, 1, 0, -.1 * r, 1.6 * r); glow.addColorStop(0, hx((.22 + .1 * pulse + open * .5) * glowK)); glow.addColorStop(1, B + '00');
  g.fillStyle = glow; g.fillRect(-1.8 * r, -1.9 * r, 3.6 * r, 3.4 * r);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, (Y1 + .08) * r, r * 1.02, r * .52, 0, 0, TAU); g.fill();   // 바닥 그림자
  const hi = box.k === 'deco_hi', nOrb = box.k === 'myth' ? 3 : 0;
  const orbit = [...Array(nOrb)].map((_, j) => { const a = T * 1.1 + j * TAU / nOrb; return [Math.cos(a) * 1.32, -.15 + Math.sin(a) * .5 + Math.sin(T * 2 + j) * .06, Math.sin(a), B]; });
  orbit.filter(o => o[2] < 0).forEach(o => shard(o[3], r, o[0], o[1], .2));
  // 몸통 (윗면 = 열린 속)
  faces(C, [[hexTop(Y0, .95), -.7], ...sides(Y0, Y1)], r, hi ? 0 : .7);   // 고급 상자는 흰 테 대신 금 모서리로 윤곽을 잡는다
  if (open > 0) {   // 열린 속: 안쪽 뒷벽과 바닥이 보이고, 바닥에서 빛이 솟아 앞 테두리 뒤로 나온다
    const RI = .86, D = .5, FL = Y0 + D;
    g.save(); path(hexTop(Y0, RI), r); g.clip();
    faces(C, [[hexTop(FL, RI), -.3], ...[3, 4, 5].map(i => [[hp(i, Y0, RI), hp(i + 1, Y0, RI), hp(i + 1, FL, RI), hp(i, FL, RI)], [-.45, -.75, -.6][i - 3]])], r, .3);
    const fg = g.createRadialGradient(0, FL * r, 0, 0, FL * r, r * .9); fg.addColorStop(0, '#ffffff'); fg.addColorStop(.25, hx(.9 * open)); fg.addColorStop(1, B + '00');
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, open * 1.4); g.fillStyle = fg; g.fillRect(-r, (Y0 - .5) * r, 2 * r, 1.2 * r);
    g.restore();
    g.save(); g.beginPath(); [hp(0, Y0), hp(1, Y0), hp(2, Y0), hp(3, Y0), [-4, Y0], [-4, -6], [4, -6], [4, Y0]].forEach(([px, py], j) => j ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r)); g.closePath(); g.clip();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * .16 + Math.sin(T * 1.7 + i * 1.3) * .05, L = r * (1.5 + .45 * Math.sin(T * 3 + i * 2.1)) * open;
      for (const [w, al] of [[.09, .18], [.035, .42]]) {   // 넓고 흐린 빛 + 가늘고 밝은 심
        const ex = Math.cos(a) * L, ey = FL * r + Math.sin(a) * L, f = g.createLinearGradient(0, FL * r, ex, ey);
        f.addColorStop(0, hx(al * open)); f.addColorStop(.55, hx(al * .6 * open)); f.addColorStop(1, B + '00'); g.fillStyle = f;
        g.beginPath(); g.moveTo(0, FL * r); g.lineTo(Math.cos(a - w) * L, FL * r + Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, FL * r + Math.sin(a + w) * L); g.closePath(); g.fill();
      }
    }
    g.restore();
  }
  const dark = tone(C, -.82);
  if (box.k === 'basic') {
    for (let i = 0; i < 3; i++) {   // 경고 줄무늬 띠
      const v0 = .52, v1 = .8, bandQ = [fp(i, 0, v0, Y0, Y1), fp(i, 1, v0, Y0, Y1), fp(i, 1, v1, Y0, Y1), fp(i, 0, v1, Y0, Y1)];
      g.save(); path(bandQ, r); g.fillStyle = tone(B, SIDE_T[i] * .6); g.fill(); g.clip(); g.fillStyle = 'rgba(20,18,12,.85)';
      for (let k = -1; k < 6; k++) { const u = k / 5; path([fp(i, u, v0, Y0, Y1), fp(i, u + .1, v0, Y0, Y1), fp(i, u + .02, v1, Y0, Y1), fp(i, u - .08, v1, Y0, Y1)], r); g.fill(); }
      g.restore();
      g.fillStyle = tone(C, .5); for (const [u, v] of [[.12, .14], [.88, .14], [.12, .92], [.88, .92]]) { const [px, py] = fp(i, u, v, Y0, Y1); poly(px * r, py * r, r * .045, 4); g.fill(); }   // 볼트
    }
    g.strokeStyle = dark; g.lineWidth = r * .05; g.beginPath();   // 앞면 환기구
    for (const v of [.18, .29, .4]) { const [ax, ay] = fp(1, .28, v, Y0, Y1), [bx, by] = fp(1, .72, v, Y0, Y1); g.moveTo(ax * r, ay * r); g.lineTo(bx * r, by * r); }
    g.stroke();
  }
  if (box.k === 'adv') {
    for (let i = 0; i < 3; i++) for (const u of [0, .8]) { path([fp(i, u, .8, Y0, Y1), fp(i, u + .2, .8, Y0, Y1), fp(i, u + .2, 1, Y0, Y1), fp(i, u, 1, Y0, Y1)], r); g.fillStyle = tone(C, SIDE_T[i] + .35); g.fill(); }   // 모서리 덮개
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const lit = (a, b, w) => { g.beginPath(); g.moveTo(a[0] * r, a[1] * r); g.lineTo(b[0] * r, b[1] * r); g.strokeStyle = hx(.35 * pulse + .2); g.lineWidth = r * w * 2.4; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = r * w * .7; g.stroke(); };
    lit(hp(1, Y0 + .08), hp(1, Y1 - .26), .06); lit(hp(2, Y0 + .08), hp(2, Y1 - .26), .06);   // 앞 모서리 빛줄
    lit(fp(1, .22, .42, Y0, Y1), fp(1, .78, .42, Y0, Y1), .05);
    g.restore();
  }
  if (box.k === 'myth') {
    g.strokeStyle = B; g.lineWidth = r * .05;   // 금 테두리
    g.beginPath(); [1, 2].forEach(i => { const a = hp(i, Y0), b = hp(i, Y1); g.moveTo(a[0] * r, a[1] * r); g.lineTo(b[0] * r, b[1] * r); });
    for (let i = 0; i <= 3; i++) { const p = hp(i, Y1); i ? g.lineTo(p[0] * r, p[1] * r) : g.moveTo(p[0] * r, p[1] * r); }
    g.stroke();
    g.save(); g.globalAlpha = .55 + .45 * pulse; g.shadowColor = B; g.shadowBlur = r * .4; g.fillStyle = B;   // 빛나는 문양
    const [ex, ey] = fp(1, .5, .5, Y0, Y1); g.beginPath(); g.moveTo(ex * r, (ey - .26) * r); g.lineTo((ex + .15) * r, ey * r); g.lineTo(ex * r, (ey + .26) * r); g.lineTo((ex - .15) * r, ey * r); g.closePath(); g.fill();
    for (const i of [0, 2]) { const [qx, qy] = fp(i, .5, .5, Y0, Y1); poly(qx * r, qy * r, r * .08, 4); g.fill(); }
    g.restore();
  }
  if (box.k === 'sat') {   // 위성 상자: 옆면마다 태양 전지판(남색 칸 · 은 테 · 지나가는 광택)
    for (let i = 0; i < 3; i++) {
      const P = [fp(i, .12, .14, Y0, Y1), fp(i, .88, .14, Y0, Y1), fp(i, .88, .78, Y0, Y1), fp(i, .12, .78, Y0, Y1)];
      path(P, r); g.fillStyle = tone('#1d3a7a', SIDE_T[i] * .7); g.fill();
      g.save(); g.clip(); g.strokeStyle = 'rgba(150,200,255,.35)'; g.lineWidth = Math.max(.5, r * .018); g.beginPath();
      for (const u of [.33, .5, .67]) { const a = fp(i, u * .76 + .12, .14, Y0, Y1), b = fp(i, u * .76 + .12, .78, Y0, Y1); g.moveTo(a[0] * r, a[1] * r); g.lineTo(b[0] * r, b[1] * r); }
      for (const v of [.35, .57]) { const a = fp(i, .12, v, Y0, Y1), b = fp(i, .88, v, Y0, Y1); g.moveTo(a[0] * r, a[1] * r); g.lineTo(b[0] * r, b[1] * r); }
      g.stroke();
      const k = ((T * .35 + i * .2) % 1.6) - .3, a = fp(i, k, 0, Y0, Y1), b = fp(i, k - .25, 1, Y0, Y1); g.strokeStyle = 'rgba(210,235,255,.22)'; g.lineWidth = r * .12; g.beginPath(); g.moveTo(a[0] * r, a[1] * r); g.lineTo(b[0] * r, b[1] * r); g.stroke();
      g.restore(); path(P, r); g.strokeStyle = '#c9d3e6'; g.lineWidth = Math.max(.6, r * .03); g.stroke();
    }
  }
  if (box.k === 'deco') {   // 장식 상자: 옆면을 비스듬히 가로지르는 무지갯빛 띠와, 앞면의 빛나는 붓 자국 문양
    for (let i = 0; i < 3; i++) {
      g.save(); path([fp(i, 0, 0, Y0, Y1), fp(i, 1, 0, Y0, Y1), fp(i, 1, 1, Y0, Y1), fp(i, 0, 1, Y0, Y1)], r); g.clip();
      for (let k = 0; k < 5; k++) {
        const u = k / 4, h = (T * 40 + k * 64 + i * 30) % 360, q = [fp(i, u - .25, .3, Y0, Y1), fp(i, u - .1, .3, Y0, Y1), fp(i, u + .05, .62, Y0, Y1), fp(i, u - .1, .62, Y0, Y1)];
        path(q, r); g.fillStyle = 'hsla(' + h + ',90%,' + (62 + SIDE_T[i] * 18) + '%,.72)'; g.fill();
      }
      g.restore();
    }
    g.save(); g.globalAlpha = .6 + .4 * pulse; g.shadowColor = B; g.shadowBlur = r * .35; g.strokeStyle = '#fff'; g.lineWidth = r * .07; g.lineCap = 'round';
    const [ex, ey] = fp(1, .5, .82, Y0, Y1); g.beginPath(); g.moveTo((ex - .24) * r, (ey + .03) * r); g.quadraticCurveTo(ex * r, (ey - .1) * r, (ex + .24) * r, (ey - .02) * r); g.stroke();
    g.restore();
  }
  if (hi) {   // 고급 이펙트 상자: 군더더기 없는 흑요석 상자. 면마다 매끈한 음영 · 가는 금 상감선 · 금 모서리와 밑단 · 앞면 금 문장
    const Q = (i, u0, u1, v0, v1) => [fp(i, u0, v0, Y0, Y1), fp(i, u1, v0, Y0, Y1), fp(i, u1, v1, Y0, Y1), fp(i, u0, v1, Y0, Y1)];
    const line = (a, b) => { g.beginPath(); g.moveTo(a[0] * r, a[1] * r); g.lineTo(b[0] * r, b[1] * r); g.stroke(); };
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = fp(i, .5, 0, Y0, Y1), [bx, by] = fp(i, .5, 1, Y0, Y1), sh = g.createLinearGradient(ax * r, ay * r, bx * r, by * r);   // 면: 위는 빛을 받은 짙은 자줏빛 흑요석, 아래로 먹빛
      sh.addColorStop(0, tone('#2c2838', SIDE_T[i] * .8)); sh.addColorStop(1, '#07060b');
      path(Q(i, 0, 1, 0, 1), r); g.fillStyle = sh; g.fill();
      const hl = g.createLinearGradient(ax * r, ay * r, bx * r, by * r); hl.addColorStop(0, 'rgba(255,255,255,' + (.07 + (SIDE_T[i] + .6) * .06) + ')'); hl.addColorStop(.35, 'rgba(255,255,255,0)');   // 윗단 반사
      g.fillStyle = hl; g.fill();
      g.strokeStyle = 'rgba(233,201,122,.55)'; g.lineWidth = Math.max(.6, r * .012); path(Q(i, .1, .9, .12, .8), r); g.stroke();   // 가는 금 상감선
    }
    const gold = (a, b, w) => { const gr = g.createLinearGradient(a[0] * r, a[1] * r, b[0] * r, b[1] * r); gr.addColorStop(0, '#fff3cc'); gr.addColorStop(.45, HI_GOLD); gr.addColorStop(1, '#7d5a22');
      g.lineCap = 'round'; g.strokeStyle = gr; g.lineWidth = r * w; line(a, b); };
    for (let i = 0; i < 3; i++) {   // 밑단: 금 띠(위 빛 · 아래 그늘)
      const P = Q(i, 0, 1, .88, 1), bg = g.createLinearGradient(0, P[0][1] * r, 0, P[3][1] * r); bg.addColorStop(0, '#fbe6a8'); bg.addColorStop(.5, tone(HI_GOLD, SIDE_T[i] * .5)); bg.addColorStop(1, '#6e4e1c');
      path(P, r); g.fillStyle = bg; g.fill();
    }
    for (const i of [1, 2]) gold(hp(i, Y0 + .02), hp(i, Y1), .028);   // 앞 모서리 금
    for (const i of [0, 3]) gold(hp(i, Y0 + .02), hp(i, Y1), .02);
    for (let i = 0; i < 3; i++) gold(hp(i, Y0 + .01), hp(i + 1, Y0 + .01), .02);   // 윗단 금선
    // 앞면 문장: 금 원 테 안의 네 갈래 별, 가운데 자수정이 숨 쉰다
    const [ex, ey] = fp(1, .5, .46, Y0, Y1);
    g.save(); g.translate(ex * r, ey * r);
    const cg = g.createLinearGradient(0, -.2 * r, 0, .2 * r); cg.addColorStop(0, '#fff3cc'); cg.addColorStop(1, '#8a6526');
    g.strokeStyle = cg; g.lineWidth = r * .022; g.beginPath(); g.arc(0, 0, r * .17, 0, TAU); g.stroke();
    g.beginPath(); for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + k * Math.PI / 4, q = k % 2 ? r * .05 : r * .25; k ? g.lineTo(Math.cos(a) * q, Math.sin(a) * q) : g.moveTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath();
    g.fillStyle = cg; g.fill();
    g.shadowColor = B; g.shadowBlur = r * .18 * glowK * (.7 + .3 * pulse); g.fillStyle = '#6a3fc0'; poly(0, 0, r * .065, 4); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#d9c4ff'; g.beginPath(); g.moveTo(0, -r * .065); g.lineTo(-r * .065, 0); g.lineTo(0, 0); g.closePath(); g.fill();
    g.restore();
    g.save(); path(Q(1, 0, 1, 0, .88), r); g.clip();   // 앞면을 천천히 지나가는 광택
    const k = ((T * .3) % 1.8) - .4, [gx, gy] = fp(1, k, .5, Y0, Y1), sg = g.createLinearGradient((gx - .2) * r, 0, (gx + .05) * r, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.07)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg;
    g.beginPath(); g.moveTo((gx - .1) * r, (gy - .6) * r); g.lineTo((gx + .05) * r, (gy - .6) * r); g.lineTo((gx - .05) * r, (gy + .6) * r); g.lineTo((gx - .2) * r, (gy + .6) * r); g.closePath(); g.fill();
    g.restore();
  }
  // 이음선: 뚜껑 밑에서 상자 빛이 샌다
  if (open < 1) { g.save(); g.globalAlpha = 1 - open; g.globalCompositeOperation = 'lighter'; path([hp(0, Y0 - .02), hp(1, Y0 - .02), hp(2, Y0 - .02), hp(3, Y0 - .02), hp(3, Y0 + .05), hp(2, Y0 + .05), hp(1, Y0 + .05), hp(0, Y0 + .05)], r); g.fillStyle = hx(.45 + .5 * pulse); g.fill(); g.restore(); }
  // 뚜껑
  g.save(); g.translate(0, -lift); g.rotate(-open * .25);
  const L0 = -.42, L1 = Y0 - .03;
  faces(C, [...sides(L0, L1, SIDE_T.map(t => t + .15)), [hexTop(L0, .95), .5], [hexTop(L0, .62), .3]], r, hi ? 0 : .8);
  if (box.k === 'myth') { g.strokeStyle = B; g.lineWidth = r * .05; path(hexTop(L0, .95), r); g.stroke(); }
  if (hi) {   // 뚜껑: 흑요석 윗면 · 금 테 · 한 단 낮은 가운데 판에 가는 금선 · 금 받침에 박힌 자수정
    for (const [q, t] of sides(L0, L1, SIDE_T)) { const sg = g.createLinearGradient(0, L0 * r, 0, L1 * r); sg.addColorStop(0, tone('#2c2838', t * .8)); sg.addColorStop(1, '#0a0910'); path(q, r); g.fillStyle = sg; g.fill(); }
    g.strokeStyle = '#8a6526'; g.lineWidth = r * .018; g.lineCap = 'round'; g.beginPath(); [0, 1, 2, 3].forEach((q, j) => { const [px, py] = hp(q, L1); j ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r); }); g.stroke();   // 뚜껑 아랫단 금선
    const top = hexTop(L0, .95), tg = g.createLinearGradient(-r, (L0 - .5) * r, r, (L0 + .5) * r); tg.addColorStop(0, '#3a3546'); tg.addColorStop(1, '#121018');
    path(top, r); g.fillStyle = tg; g.fill();
    const gg = g.createLinearGradient(-r, (L0 - .4) * r, r, (L0 + .4) * r); gg.addColorStop(0, '#fff3cc'); gg.addColorStop(.5, HI_GOLD); gg.addColorStop(1, '#7d5a22');
    g.lineJoin = 'round'; path(top, r); g.strokeStyle = gg; g.lineWidth = r * .04; g.stroke();
    const inn = hexTop(L0, .68), ig = g.createLinearGradient(0, (L0 - .3) * r, 0, (L0 + .3) * r); ig.addColorStop(0, '#0b0a10'); ig.addColorStop(1, '#221e2c');   // 한 단 낮은 판: 윗변이 그늘
    path(inn, r); g.fillStyle = ig; g.fill(); g.strokeStyle = 'rgba(233,201,122,.6)'; g.lineWidth = Math.max(.6, r * .012); g.stroke();
    // 자수정: 금 받침 위 네 면으로 깎인 보석(면마다 밝기가 달라 입체가 보인다)
    g.save(); g.translate(0, L0 * r); g.scale(1, HY * 1.3);
    const S = r * .26; g.fillStyle = gg; poly(0, 0, S * 1.22, 4); g.fill(); g.fillStyle = '#5a3f12'; poly(0, 0, S * 1.06, 4); g.fill();
    g.shadowColor = B; g.shadowBlur = r * .3 * glowK * (.6 + .4 * pulse);
    for (const [a, b, c] of [[[0, -1], [-1, 0], '#d8c2ff'], [[0, -1], [1, 0], '#a57cf0'], [[-1, 0], [0, 1], '#7448c8'], [[1, 0], [0, 1], '#4b2a92']]) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(a[0] * S, a[1] * S); g.lineTo(b[0] * S, b[1] * S); g.closePath(); g.fillStyle = c; g.fill(); if (g.shadowBlur) g.shadowBlur = 0;
    }
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(-S * .18, -S * .62); g.lineTo(-S * .5, -S * .3); g.lineTo(-S * .36, -S * .26); g.closePath(); g.fill();   // 반짝임
    g.restore();
  }
  if (box.k === 'sat') {   // 뚜껑 위 접시 안테나와 깜빡이는 송신등(가운데 결정 대신)
    g.save(); g.translate(0, L0 * r);
    g.strokeStyle = '#c4ccd8'; g.lineWidth = r * .06; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * .28); g.stroke();
    const dr = r * .42, dy = -r * .3, dg = g.createLinearGradient(-dr, 0, dr, 0); dg.addColorStop(0, '#ffffff'); dg.addColorStop(.6, '#b6bfcc'); dg.addColorStop(1, '#6d7686');
    g.fillStyle = dg; g.beginPath(); g.ellipse(0, dy, dr, dr * .42, -.25, Math.PI, 0); g.quadraticCurveTo(0, dy + dr * .3, -dr * .97, dy + dr * .2); g.fill();
    g.strokeStyle = '#e8edf5'; g.lineWidth = r * .035; g.beginPath(); g.moveTo(0, dy); g.lineTo(r * .06, dy - r * .34); g.stroke();
    g.shadowColor = B; g.shadowBlur = r * .4 * glowK; g.fillStyle = (T * 1.4) % 1 < .5 ? '#ffffff' : B; g.beginPath(); g.arc(r * .06, dy - r * .36, r * .06, 0, TAU); g.fill();
    g.restore();
  }
  if (box.k === 'basic') { g.fillStyle = tone(B, .1); for (const i of [0, 3]) { const [px, py] = hp(i, L0, .78); poly(px * r, py * r, r * .07, 4); g.fill(); } }   // 손잡이 자리
  // 가운데 문장: 별 조각 같은 결정(고급 상자는 자수정이 대신한다)
  if (!hi && box.k !== 'sat') { g.save(); g.translate(0, L0 * r); g.scale(1, HY * 1.3);
  g.shadowColor = B; g.shadowBlur = r * .3 * glowK; g.fillStyle = B; poly(0, 0, r * .3, 4); g.fill(); g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(0, -.3 * r); g.lineTo(-.3 * r, 0); g.lineTo(0, 0); g.closePath(); g.fill();
  g.restore(); }
  g.restore();
  orbit.filter(o => o[2] >= 0).forEach(o => shard(o[3], r, o[0], o[1], .2));
  g.restore();
}
/** 등급 색 빛 바탕(카드·칸 뒤) */
export function gradeGlow(x, y, rad, gr, a = 1) {
  const c = GEAR_GRADES[gr].c, gl = g.createRadialGradient(x, y, 1, x, y, rad);
  gl.addColorStop(0, c + Math.round(Math.min(1, a) * (gr >= 3 ? 112 : 72)).toString(16).padStart(2, '0')); gl.addColorStop(1, c + '00');
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
}
