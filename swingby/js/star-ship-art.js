/* 항성 모함: 세력이 붙잡은 별을 원자로로 삼은 적 우주선 그림.
 * 기체(ship-art.js)와 같은 그림 언어(위아래 명암 선체·흰 테두리·강조선·엔진 불꽃)를 쓰되 쇳빛 선체에 별빛 원자로가 박혀 있다.
 * 보스 그림(boss-art.js)이 이미 300줄이 넘고 블랙쉽 함선(ops-boss-art.js)처럼 따로 묶이는 그림 무리라 파일을 나눴다.
 * 좌표: 기수가 +x, 길이 약 ±22. 호출하는 쪽이 보스 중심으로 옮겨 놓는다 */
import { G, g } from './state.js';
import { TAU, PI } from './util.js';

const hsl = (h, s, l, a = 1) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')';
let H = 0, T = 0, C = null, HEAT = 0;   // 그리는 동안의 색상·시각·별빛·충전

/** 위쪽 반만 준 꼭짓점을 x 축으로 뒤집어 닫힌 선체를 만든다 */
function hull(half, w, l = 0) {
  const pts = half.concat(half.slice(1, -1).reverse().map(q => [q[0], -q[1]]));
  const gr = g.createLinearGradient(0, -w, 0, w);
  gr.addColorStop(0, hsl(H, 12, 62 + l)); gr.addColorStop(.5, hsl(H, 14, 34 + l)); gr.addColorStop(1, hsl(H, 18, 14 + l));
  g.fillStyle = gr; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .8;
  g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.stroke();
}
/** 좌우 대칭 판(날개·뿔): pts 는 위쪽(-y) 기준 */
function wings(pts, l = 0) {
  for (const sg of [-1, 1]) {
    g.fillStyle = hsl(H, 14, 30 + l); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = .7;
    g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], sg * q[1]) : g.moveTo(q[0], sg * q[1])); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = hsl(H, 95, 62, .9); g.lineWidth = .6;   // 강조선
    g.beginPath(); g.moveTo(pts[0][0] - 1, sg * (pts[0][1] - .6)); g.lineTo(pts[1][0], sg * pts[1][1] * .92); g.stroke();
  }
}
/** 꼬리 엔진 불꽃 */
function flames(x, ys, len, w) {
  ys.forEach((y, i) => {
    const l = len * (1 + .25 * Math.sin(T * 36 + i * 2)), gr = g.createLinearGradient(x, 0, x - l, 0);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.35, hsl(H, 100, 68, .85)); gr.addColorStop(1, hsl(H, 100, 60, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - w); g.lineTo(x - l, y); g.lineTo(x, y + w); g.closePath(); g.fill();
  });
}
/** 별빛 원자로: 쇠 테두리 안에서 붙잡힌 별이 끓는다. 테두리에 빛이 새는 통풍구를 낸다 */
function core(x, y, r, vents = 6) {
  const p = 1 + .08 * Math.sin(T * 5) + .15 * HEAT;
  g.fillStyle = hsl(H, 20, 12); g.beginPath(); g.arc(x, y, r * 1.35, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = .7; g.stroke();
  g.save(); g.globalCompositeOperation = 'lighter';
  const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.6 * p);
  gl.addColorStop(0, C[1]); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .55; g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.6 * p, 0, TAU); g.fill(); g.globalAlpha = 1;
  g.restore();
  const gr = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r * p);
  gr.addColorStop(0, C[0]); gr.addColorStop(.6, C[1]); gr.addColorStop(1, C[2]);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * p, 0, TAU); g.fill();
  g.strokeStyle = hsl(H, 100, 75, .5 + .4 * Math.sin(T * 7)); g.lineWidth = .9;
  for (let i = 0; i < vents; i++) {   // 통풍구
    const a = i * TAU / vents + T * .4;
    g.beginPath(); g.arc(x, y, r * 1.18, a, a + .45); g.stroke();
  }
}
/** 적의 눈: 기수 쪽 가느다란 관측창 */
function eye(x, w = 2.6) {
  g.fillStyle = hsl((H + 180) % 360, 100, 60); g.beginPath(); g.ellipse(x, 0, w, w * .38, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x + w * .25, -w * .1, w * .35, w * .14, 0, 0, TAU); g.fill();
}

/** 보스 종류(kind)마다 실루엣이 다른 모함 */
const SHIP = {
  dwarf() {   // 프록시마: 작고 단단한 쐐기형 돌격정
    flames(-13, [-3, 3], 7, 1.6);
    wings([[4, -4], [-9, -15], [-13, -14], [-8, -4]]);
    hull([[18, 0], [8, -5], [-6, -7.5], [-13, -5], [-13, 0]], 7.5);
    core(-2, 0, 3.6); eye(11);
  },
  spike() {   // 시리우스: 긴 창 끝에 별빛 가시 넷
    flames(-17, [0], 9, 2);
    for (const a of [-.5, .5, -.22, .22]) { g.save(); g.rotate(a); g.fillStyle = hsl(H, 60, 82); g.strokeStyle = hsl(H, 100, 65); g.lineWidth = .7; g.beginPath(); g.moveTo(6, -1.4); g.lineTo(26 - Math.abs(a) * 12, 0); g.lineTo(6, 1.4); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    wings([[-4, -3], [-15, -11], [-17, -9], [-12, -3]]);
    hull([[24, 0], [10, -2.6], [-6, -4.4], [-17, -3], [-17, 0]], 4.4, 6);
    core(-3, 0, 3.2, 4); eye(14, 2);
  },
  ring() {   // 베가: 원반을 두른 고리 선체가 빠르게 돈다
    flames(-15, [-6, 6], 6, 1.4);
    g.save(); g.rotate(T * 1.6); g.lineWidth = 3.2;
    for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? hsl(H, 14, 40) : hsl(H, 90, 66, .9); g.beginPath(); g.arc(0, 0, 15, i * TAU / 6, (i + .82) * TAU / 6); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = .6; g.beginPath(); g.arc(0, 0, 16.8, 0, TAU); g.stroke();
    hull([[20, 0], [9, -4], [-3, -9], [-14, -7], [-14, 0]], 9);
    core(0, 0, 4.4, 8); eye(14);
  },
  bull() {   // 알데바란: 넓은 장갑 선체에 앞으로 뻗은 두 뿔
    flames(-15, [-6, -2, 2, 6], 7, 1.4);
    wings([[8, -6], [24, -14], [20, -9], [6, -3]], 8);   // 뿔
    wings([[-2, -8], [-12, -17], [-16, -15], [-12, -8]]);
    hull([[14, 0], [12, -7], [0, -10], [-15, -8], [-15, 0]], 10);
    g.strokeStyle = hsl(H, 40, 20); g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-6 - i * 3.4, -7); g.lineTo(-4 - i * 3.4, 0); g.lineTo(-6 - i * 3.4, 7); g.stroke(); }
    core(4, 0, 4.2); eye(12, 2.2);
  },
  pulse() {   // 안타레스: 갈비뼈 같은 판이 원자로를 감싸고 맥박마다 벌어진다
    flames(-16, [-3, 3], 8, 1.6);
    const o = 1.2 + 1.4 * Math.max(0, Math.sin(T * 3.2));
    for (let i = 0; i < 4; i++) wings([[6 - i * 5, -6 - o], [2 - i * 5, -14 - o - (i === 1 || i === 2 ? 3 : 0)], [-2 - i * 5, -13 - o], [-1 - i * 5, -6 - o]], -4 + i * 3);
    hull([[20, 0], [10, -4], [-6, -6.5], [-16, -4], [-16, 0]], 6.5);
    core(-2, 0, 5, 10); eye(14);
  },
  super() {   // 베텔게우스: 엔진 둑이 늘어선 거대 전함
    flames(-20, [-10, -6, -2, 2, 6, 10], 9, 1.5);
    wings([[6, -8], [-10, -21], [-20, -21], [-16, -8]]);
    wings([[14, -5], [4, -12], [-2, -11], [4, -5]], 6);
    hull([[24, 0], [16, -5], [4, -9], [-12, -12], [-20, -11], [-20, 0]], 12);
    for (const sg of [-1, 1]) { g.fillStyle = hsl(H, 14, 22); g.fillRect(-18, sg * 10 - 1.4, 10, 2.8); }
    core(-4, 0, 6, 12); eye(18, 2.4);
  },
  swirl() {   // 아크투루스: 원자로를 도는 휘어진 칼날 셋
    flames(-15, [0], 9, 2);
    g.save(); g.rotate(-T * 2.2);
    for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.fillStyle = hsl(H, 16, 36); g.strokeStyle = hsl(H, 95, 62); g.lineWidth = .7; g.beginPath(); g.moveTo(5, -2); g.quadraticCurveTo(16, -4, 20, 6); g.quadraticCurveTo(13, 1, 4, 2); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
    hull([[19, 0], [9, -3.4], [-6, -5], [-15, -3.5], [-15, 0]], 5);
    core(0, 0, 4.4, 6); eye(13);
  },
  twin() {   // 폴라리스: 다리로 이은 쌍동선, 작은 동반 원자로
    flames(-14, [-8, 8], 7, 1.6);
    for (const sg of [-1, 1]) { g.save(); g.translate(0, sg * 8); hull([[16, 0], [8, -3], [-6, -3.6], [-14, -2.6], [-14, 0]], 3.6, 4); g.restore(); }
    hull([[6, 0], [4, -8], [-6, -8], [-8, 0]], 8, -6);
    core(-1, 0, 4, 6); core(10, -8, 1.6, 3); eye(13.5, 1.8); g.save(); g.translate(0, 8); eye(13.5, 1.8); g.restore();
  },
  hex() {   // 리겔: 육각 틀에 여섯 기둥을 세운 요새
    flames(-18, [-4, 4], 8, 1.6);
    g.save(); g.rotate(T * .5);
    const P = [...Array(6)].map((_, i) => [Math.cos(i * PI / 3) * 16, Math.sin(i * PI / 3) * 16]);
    g.strokeStyle = hsl(H, 14, 44); g.lineWidth = 2.6; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.stroke();
    g.strokeStyle = hsl(H, 95, 66, .9); g.lineWidth = .7; g.stroke();
    for (const [x, y] of P) { g.fillStyle = hsl(H, 14, 26); g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); g.fillStyle = hsl(H, 100, 72); g.beginPath(); g.arc(x, y, 1, 0, TAU); g.fill(); }
    g.restore();
    hull([[22, 0], [12, -4], [-4, -6], [-18, -4.6], [-18, 0]], 6);
    core(0, 0, 5, 6); eye(16);
  },
  eta() {   // 에타 카리나: 앞뒤로 부푼 두 엽 사이에 불안한 원자로
    flames(-22, [-3, 3], 7, 1.5);
    for (const x of [12, -12]) { g.save(); g.translate(x, 0); hull([[9, 0], [6, -7], [-2, -9], [-9, -5], [-9, 0]], 9, x > 0 ? 2 : -4); g.restore(); }
    g.fillStyle = hsl(H, 14, 20); g.fillRect(-4, -3, 8, 6);
    const jit = .6 * Math.sin(T * 23);
    core(jit, 0, 4.6, 9); eye(19, 2);
  },
};

export const hasStarShip = kind => !!SHIP[kind];
/** 보스 b 를 항성 모함으로 그린다. 기수는 아래(기체 쪽)를 향한다 */
export function drawStarShip(b) {
  H = b.d.hue; T = G.T; C = b.d.col; HEAT = b.cast > 0 ? 1 : 0;
  g.save(); g.rotate(PI / 2); g.scale(b.R / 15, b.R / 15); g.lineJoin = 'round';
  SHIP[b.d.kind]();
  g.restore();
}
