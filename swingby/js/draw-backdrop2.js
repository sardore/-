/* 배경 v2: 예전 배경(하늘·구름·먼지) 위에 깜빡이는 별 층, 먼 삼각 격자와 천천히 도는 다면체를 얹고, 보스전 스크롤에는 속도선을, 필드 양옆에는 빛 번짐을 더한다 */
import { G, V, g } from './state.js';
import { TAU } from './util.js';
import { BIOMES } from './data.js';
import { viewTop, viewBot } from './camera.js';
import { drawBackdrop } from './draw-backdrop.js';
import { drawOpsBackdrop } from './draw-backdrop-ops.js';
import { SOLIDS, rotMat, drawMesh, drawWire } from './geo3d.js';

const TINT = ['255,255,255', '200,225,255', '255,240,210', '215,205,255'];
// 별 배치는 고정 시드로 만든다(Math.random 을 쓰지 않아 다른 난수 흐름을 건드리지 않는다)
let seed = 20261013; const R = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const stars = [];
for (let i = 0; i < 130; i++) stars.push({ x: R(), y: R() * 4000, z: i < 70 ? .06 : i < 118 ? .14 : .26, s: .6 + R() * .8, ph: R() * TAU, sp: .8 + R() * 1.8, c: TINT[Math.floor(R() * TINT.length)], big: i >= 118 });
// 먼 곳에 떠 있는 기하 구조물: 천천히 도는 다면체의 반투명 면과 모서리. 멀수록 작고 느리게 지나간다
const SHAPES = ['ico', 'oct', 'cube', 'tet', 'gem', 'ico', 'oct'];
const solids = SHAPES.map((k, i) => ({ k, x: .1 + .8 * R(), y: i * 640 + R() * 300, z: .02 + .04 * R(), s: 26 + 46 * R(), sp: (.06 + .1 * R()) * (R() < .5 ? -1 : 1), tl: R() * 3, ln: R() * 3 }));
// 아주 먼 격자: 점과 가는 선으로 이은 삼각 격자가 깊이감을 준다
const LAT = 92, LATZ = .035;

export function drawBackdrop2() {
  drawBackdrop();
  if (G.ops) drawOpsBackdrop();   // 블랙쉽: 지역별 먼 풍경
  const { VW, VH } = V, T = G.T, dm = VH + 20;
  for (const s of stars) {
    const tw = .5 + .5 * Math.sin(T * s.sp + s.ph), a = Math.min(1, (.28 + s.z * 2) * (.45 + .55 * tw));
    const x = s.x * VW, y = (((s.y - G.camY * s.z) % dm) + dm) % dm - 10, sz = s.s * (.8 + s.z * 3);
    g.fillStyle = 'rgba(' + s.c + ',' + a + ')';
    if (!s.big) { g.fillRect(x, y, sz, sz); continue; }
    g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(' + s.c + ',' + a * .55 + ')'; g.lineWidth = 1; const L = 3 + 5 * tw;
    g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke();
  }
  drawFar(VW, VH, T);
  const b = G.boss;
  if (b && b.state === 'fight' && b.sv > 1) { // 맵이 밀려나는 속도선
    const v = b.sv * G.vz;
    for (let i = 0; i < 18; i++) {
      const z = .3 + (i % 4) * .2, len = 10 + z * v * 1.6, x = (i * .6180339 % 1) * VW, y = ((i * 137.5 + T * v * z * 4) % (VH + 80)) - 40;
      g.strokeStyle = 'rgba(190,220,255,' + (.07 + .08 * z) + ')'; g.lineWidth = 1 + z; g.beginPath(); g.moveTo(x, y - len); g.lineTo(x, y); g.stroke();
    }
  }
}

/** 먼 격자와 다면체. 색은 지금 바이옴 색을 따른다 */
function drawFar(VW, VH, T) {
  const rgb = biomeRgb().join(',');
  const h = LAT * .866, per = h * 2, oy = ((-G.camY * LATZ) % per + per) % per;
  g.lineWidth = 1; g.strokeStyle = 'rgba(' + rgb + ',.045)'; g.beginPath();
  for (let r = 0, y = oy - per; y < VH + h; r++, y += h) {
    const sh = (r & 1) * LAT / 2;
    g.moveTo(0, y); g.lineTo(VW, y);
    for (let x = -LAT + sh; x < VW + LAT; x += LAT) { g.moveTo(x, y); g.lineTo(x + LAT / 2, y + h); g.moveTo(x, y); g.lineTo(x - LAT / 2, y + h); }
  }
  g.stroke();
  const m = 640 * SHAPES.length;
  for (const o of solids) {
    const y = (((o.y - G.camY * o.z) % m) + m) % m - 200;
    if (y < -200 || y > VH + 200) continue;
    const M = rotMat(T * o.sp, o.tl, o.ln + T * o.sp * .4), sh = SOLIDS[o.k];
    drawMesh(sh, M, o.x * VW, y, o.s, () => FAR, { amb: .3, rim: .3 });
    drawWire(sh, M, o.x * VW, y, o.s, rgb, .14);
  }
}
const FAR = [120, 130, 170, 0, .035];
const biomeRgb = () => { const hex = BIOMES[G.biome].c; return G.biome === 'normal' ? [125, 211, 255] : [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); };

/** 필드 양옆 벽: 선 안쪽으로 번지는 빛 (월드 좌표) */
export function drawWalls2() {
  const rgb = biomeRgb();
  const top = viewTop() - 20, h = viewBot() - top + 20, bw = 26, c = rgb.join(','), step = 46, off = (G.T * 30) % step;
  for (const side of [0, 1]) {
    const x = side ? G.w : 0, d = side ? -1 : 1, gr = g.createLinearGradient(x, 0, x + d * bw, 0);
    gr.addColorStop(0, 'rgba(' + c + ',.22)'); gr.addColorStop(1, 'rgba(' + c + ',0)');
    g.fillStyle = gr; g.fillRect(side ? G.w - bw : 0, top, bw, h);
    // 역장 마디: 벽을 따라 위로 흐르는 쐐기 모양 마디
    g.fillStyle = 'rgba(' + c + ',.16)';
    for (let y = Math.floor(top / step) * step - off; y < top + h; y += step) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * 7, y + 6); g.lineTo(x + d * 7, y + 22); g.lineTo(x, y + 28); g.closePath(); g.fill();
    }
  }
}
