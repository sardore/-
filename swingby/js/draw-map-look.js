/* 성도 노드의 상징 천체: 후반 스테이지 몇 곳은 지대 행성 대신 그 지대를 나타내는 천체로 그린다(map-ui.js drawNode).
 * 지대 키(MAP[].zone)로 고르고, 없는 지대는 지금처럼 지대 행성이다. 중심 몸체는 다른 노드 행성과 같은 크기(R)이고,
 * 고리·껍질·나선팔 같은 겉장식은 그 바깥에 더 그린다. 별 몸체는 행성과 같은 로우폴리 구(geo3d.js)이고 스스로 빛난다.
 * 새 파일인 이유: 성도 그림 중 행성(draw-planet2.js)·보스(draw-boss.js) 어느 쪽도 이 천체들을 그리지 않는다. */
import { g } from './state.js';
import { TAU, PI } from './util.js';
import { icosphere, rotMat, rot, drawMesh, hslRgb, noise3 } from './geo3d.js';
import { hsl, circlePath } from './gfx.js';
import { pillars, PILLARS } from './eagle-art.js';

const BALL = icosphere(2);
/** 겉장식이 이름 줄에 닿지 않게 이름을 이만큼 내린다(map-ui.js). 더 큰 천체는 따로 */
const DROP = { horizon: 46 };
export const lookDrop = zone => LOOKS[zone] ? DROP[zone] || 22 : 0;

/** 점마다 고정된 0~1 값 */
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** 가운데로 몰린 -1~1 값(셋의 평균) */
const bell = i => (rnd(i) + rnd(i + 7.3) + rnd(i + 13.9)) / 1.5 - 1;

/** 빛무리 */
function glow(x, y, r, h, s, l, a) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, hsl(h, s, l, a)); f.addColorStop(1, hsl(h, s, l, 0));
  g.globalCompositeOperation = 'lighter'; g.fillStyle = f; circlePath(x, y, r); g.fill(); g.globalCompositeOperation = 'source-over';
}
/** 기울어진 타원에 색 띠를 겹겹이 칠한다. stops = [[위치 0~1, 색], …] */
function ovalStops(x, y, rx, ry, a, stops, op = 'lighter') {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, ry / rx);
  const f = g.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [p, c] of stops) f.addColorStop(p, c);
  g.globalCompositeOperation = op; g.fillStyle = f; circlePath(0, 0, rx); g.fill(); g.restore();
}
/** 스스로 빛나는 로우폴리 별. tones 는 잡음 높이 순서의 면 색 [[h,s,l], …] */
function starBall(x, y, R, T, sp, tones, emit = .62) {
  const C = tones.map(t => hslRgb(...t)), n = C.length;
  drawMesh(BALL, rotMat(T * sp, .35, -.2), x, y, R, i => {
    const c = BALL.c[i], v = n > 1 ? noise3(c[0] * 2.4, c[1] * 2.4, c[2] * 2.4, 7, .45) * .5 + .5 : 0;
    return [...C[Math.min(n - 1, Math.max(0, v * n | 0))], emit];
  }, { amb: .5, rim: .12, seam: true });
}
/* 별 표면 무늬: 구 위에 고르게 흩은 점(쌀알 무늬 칸)과 흑점 자리. 자전에 맞춰 돌고, 가장자리로 갈수록 납작하고 흐려진다 */
const GRAN = Array.from({ length: 420 }, (_, i) => { const z = 1 - 2 * (i + .5) / 420, r = Math.sqrt(1 - z * z), a = i * 2.39996; return [Math.cos(a) * r, z, Math.sin(a) * r, rnd(i + 9000)]; });
const SPOTS = [[.5, -.25, .83, 1], [.62, -.1, .78, .6], [-.4, .3, .87, .8], [-.7, -.45, .55, .5], [.1, .55, .83, .7]];
/** 별 표면: 몸체(starBall) 위에 덧칠한다. pal = { cell 밝은 칸 [h,s,l], lane 칸 사이 [h,s,l], spot 흑점 여부, hot 밝은 쪽 색 } */
function surface(x, y, R, T, sp, pal) {
  const M = rotMat(T * sp, .35, -.2);
  g.save(); circlePath(x, y, R * .99); g.clip();
  // 칸 사이 어두운 결
  const lane = g.createRadialGradient(x, y, 0, x, y, R); lane.addColorStop(0, hsl(...pal.lane, .0)); lane.addColorStop(1, hsl(...pal.lane, .35));
  g.fillStyle = lane; g.fillRect(x - R, y - R, R * 2, R * 2);
  if (pal.blob) { // 플라스마: 크고 흐린 밝은 덩어리가 자전을 따라 흐른다
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const v = GRAN[i * 16 + 3], q = rot(M, v); if (q[2] < 0) continue;
      const px = x + q[0] * R, py = y + q[1] * R, r = R * (.22 + .16 * v[3]) * (.5 + .5 * q[2]), [h, s2, l] = pal.cell;
      const f = g.createRadialGradient(px, py, 0, px, py, r); f.addColorStop(0, hsl(h + v[3] * 10, s2, l, .32 * q[2])); f.addColorStop(1, hsl(h, s2, l, 0));
      g.fillStyle = f; circlePath(px, py, r); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }
  // 쌀알 무늬: 밝은 칸, 크기·밝기가 조금씩 끓는다
  const L = [[], [], []], gs = pal.grain || 1;
  for (let i = 0; i < GRAN.length; i++) {
    const v = GRAN[i], q = rot(M, v); if (q[2] < .05) continue;
    const boil = .5 + .5 * Math.sin(T * 1.7 + v[3] * 40), r = R * (.03 + .04 * v[3] + .015 * boil) * (.45 + .55 * q[2]) * gs;
    L[v[3] < .45 ? 0 : v[3] < .85 ? 1 : 2].push([x + q[0] * R, y + q[1] * R, r]);
  }
  g.globalCompositeOperation = 'lighter';
  const [h, s2, l] = pal.cell;
  const ga = pal.ga || 1; dots(L[0], hsl(h, s2, l, .18 * ga)); dots(L[1], hsl(h + 6, s2, l + 8, .22 * ga)); dots(L[2], hsl(h + 12, s2, l + 18, .34 * ga));
  g.globalCompositeOperation = 'source-over';
  // 흑점: 검은 속과 반그림자, 가장자리에서는 납작해진다
  if (pal.spot) for (const v of SPOTS) {
    const q = rot(M, v); if (q[2] < .15) continue;
    const px = x + q[0] * R, py = y + q[1] * R, rr = R * .11 * v[3], fl = q[2], an = Math.atan2(q[1], q[0]);
    g.save(); g.translate(px, py); g.rotate(an); g.scale(fl, 1);
    g.fillStyle = hsl(...pal.lane, .55); circlePath(0, 0, rr * 1.8); g.fill();
    g.fillStyle = 'rgba(30,6,2,.75)'; circlePath(0, 0, rr); g.fill(); g.restore();
  }
  // 가장자리 어두움 + 빛 쪽 밝음
  const limb = g.createRadialGradient(x, y, R * .5, x, y, R);
  limb.addColorStop(0, hsl(...pal.lane, 0)); limb.addColorStop(.8, hsl(...pal.lane, .25)); limb.addColorStop(1, hsl(...pal.lane, .7));
  g.fillStyle = limb; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.globalCompositeOperation = 'lighter';
  const hot = g.createRadialGradient(x - R * .28, y - R * .32, 0, x - R * .28, y - R * .32, R * .9);
  hot.addColorStop(0, hsl(...pal.hot, .5)); hot.addColorStop(1, hsl(...pal.hot, 0)); g.fillStyle = hot; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.restore(); g.globalCompositeOperation = 'source-over';
  // 테두리 빛
  g.strokeStyle = hsl(...pal.hot, .4); g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, R, PI * .9, PI * 1.65); g.stroke();
}
/** 가늘고 긴 빛살(마름모) */
function spike(x, y, a, len, w, col) {
  const c = Math.cos(a), s = Math.sin(a);
  g.fillStyle = col; g.beginPath(); g.moveTo(x + c * len, y + s * len); g.lineTo(x - s * w, y + c * w); g.lineTo(x - c * len, y - s * len); g.lineTo(x + s * w, y - c * w); g.closePath(); g.fill();
}
/** 원반 위의 점(r, a)을 화면으로. [x, y, 깊이] */
const onDisk = (M, x, y, r, a) => { const q = rot(M, [Math.cos(a) * r, 0, Math.sin(a) * r]); return [x + q[0], y + q[1], q[2]]; };
/** 작은 점 여럿을 한 번에(같은 색끼리 모아 그린다) */
function dots(list, col) { g.fillStyle = col; g.beginPath(); for (const [px, py, r] of list) { g.moveTo(px + r, py); g.arc(px, py, r, 0, TAU); } g.fill(); }

/* ---------- 은하·성운의 별 구름: 한 번 만들어 두고 그릴 때 회전만 한다 ---------- */
// 나선 은하: 두 팔을 따라 몰린 별(t 안쪽 0 → 바깥 1), 팔 사이 먼지, 팔 위 별 탄생 구역
const SPIRAL = Array.from({ length: 1500 }, (_, i) => {
  const arm = i % 2, t = Math.pow(rnd(i * 3 + 1), .85), off = bell(i * 5 + 2) * (.25 + .35 * t);
  return { r: .22 + 1.55 * t + bell(i + 4000) * .14, a: arm * PI + t * 4.4 + off, t, s: rnd(i + 900) > .965 ? 1.3 : rnd(i + 1900) > .55 ? .8 : .55 };
});
const SPIRAL_DUST = Array.from({ length: 160 }, (_, i) => { const t = .12 + .55 * rnd(i + 5000); return { r: .25 + 1.4 * t, a: (i % 2) * PI + t * 4.4 - .38 + bell(i + 5100) * .08, s: .9 + rnd(i + 5200) * 1.4 }; });
const SPIRAL_HII = Array.from({ length: 16 }, (_, i) => { const t = .35 + .55 * rnd(i + 6000); return { r: .2 + 1.55 * t, a: (i % 2) * PI + t * 4.4 + bell(i + 6100) * .1, s: .08 + .07 * rnd(i + 6200) }; });
// 시리우스 쌍성계: 별을 감싸는 세 갈래 나선팔. 팔은 선이 아니라 가루 구름이다 — 팔 폭 안에 가운데로 몰리게(bell) 흩뿌리고,
// 팔 사이에도 옅은 가루를 깐다. r 은 R 단위, a 는 원반 위 각, k 는 색(0 팔 가장자리 · 3 팔 가운데 · 2 팔 사이 · 1 밝은 별)
const SIR_ARMS = 3;
const sirArm = r => Math.log(r / 1.15) * 2.3;
const SIR_DUST = Array.from({ length: 2600 }, (_, i) => {
  if (i < 2000) {
    const arm = i % SIR_ARMS, t = Math.pow(rnd(i + 7000), .8), r = 1.15 + 2 * t + bell(i + 7100) * .08, off = bell(i + 7200), w = .12 + .3 * t;   // 바깥으로 갈수록 팔이 넓어진다
    const star = rnd(i + 7300) > .985;
    return { r, a: arm * TAU / SIR_ARMS + sirArm(r) + off * w, s: star ? 1.1 : rnd(i + 7400) > .7 ? .6 : .42, k: star ? 1 : Math.abs(off) < .35 ? 3 : 0 };
  }
  return { r: 1.15 + 2.1 * Math.sqrt(rnd(i + 7500)), a: rnd(i + 7600) * TAU, s: .4, k: 2 };   // 팔 사이 옅은 가루
});
// 막대 은하(대마젤란): 막대에 몰린 별과 둘레의 울퉁불퉁한 별 구름
const BARRED = Array.from({ length: 1700 }, (_, i) => {
  if (i < 450) return { x: bell(i) * .95, z: bell(i + 3000) * .3, s: rnd(i + 700) > .9 ? 1.5 : .8, k: 0 };
  if (i < 1100) { const a = rnd(i + 40) * TAU, r = Math.sqrt(rnd(i + 90)) * 1.75; return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: rnd(i + 800) > .95 ? 1.1 : rnd(i + 850) > .5 ? .65 : .45, k: 1 }; }   // 고르게 퍼진 별 구름
  const cl = i % 9, ca = rnd(cl + 50) * TAU, cr = .45 + 1.05 * rnd(cl + 60);   // 덩어리 아홉 곳에 몰린다
  return { x: Math.cos(ca) * cr + bell(i + 1000) * .35, z: Math.sin(ca) * cr + bell(i + 2000) * .35, s: rnd(i + 800) > .95 ? 1.2 : rnd(i + 850) > .5 ? .75 : .5, k: 1 };
});
// 고리 성운: 고리를 이루는 가스 덩어리(r 반지름 비, a 각도)
const RING = Array.from({ length: 800 }, (_, i) => ({ r: .78 + bell(i + 7000) * .3, a: rnd(i + 7100) * TAU, s: 1.2 + rnd(i + 7200) * 2.6 }));
// 독수리 성운: 가스 덩이(x, y 노드 반지름 비 · r 크기 · h 색 · l 밝기 · a 세기)와 그 덩이에 몰린 가스 알갱이(k 색 띠: 0 금빛 1 주황 2 붉은)
const EAGLE_BLOB = Array.from({ length: 11 }, (_, i) => { const a = rnd(i + 8000) * TAU, d = .25 + 1.05 * rnd(i + 8010); return { x: Math.cos(a) * d * 1.15, y: Math.sin(a) * d * .85, r: .55 + .45 * rnd(i + 8020), h: 8 + 32 * (1 - d / 1.3), l: 52 + 14 * (1 - d / 1.3), a: .16 + .12 * rnd(i + 8030), ph: rnd(i + 8040) * TAU }; });
const EAGLE_GAS = Array.from({ length: 900 }, (_, i) => { const b = EAGLE_BLOB[i % EAGLE_BLOB.length], x = b.x + bell(i + 8100) * b.r * .9, y = b.y + bell(i + 8200) * b.r * .8, d = Math.hypot(x, y); return { x, y, s: .6 + rnd(i + 8300) * 1.4, k: d < .7 ? 0 : d < 1.2 ? 1 : 2 }; });
const KNOTS = Array.from({ length: 46 }, (_, i) => ({ r: .58 + rnd(i + 7300) * .14, a: rnd(i + 7400) * TAU, s: .8 + rnd(i + 7500) * .9 }));

const LOOKS = {
  /** 쌍성의 춤: 기울어진 궤도를 마주 도는 금빛 별과 푸른 별. 지나온 궤도에 빛 꼬리를 남기고, 둘 사이로 조석 다리가 늘어진다 */
  binary(x, y, R, T) {
    const tilt = -.35, sq = .42, a = T * .9, rx = R * 1.05, c = Math.cos(tilt), s = Math.sin(tilt);
    const at = (an, k) => { const ex = Math.cos(an) * rx * k, ey = Math.sin(an) * rx * sq * k; return [x + ex * c - ey * s, y + ex * s + ey * c]; };
    ovalStops(x, y, R * 1.7, R * 1.1, tilt, [[0, 'rgba(255,230,190,.16)'], [.5, 'rgba(150,170,255,.08)'], [1, 'rgba(120,140,255,0)']]);
    g.strokeStyle = 'rgba(255,230,180,.18)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= 48; i++) { const [px, py] = at(i / 48 * TAU, 1); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [col, off, kr] of [['255,200,110', 0, 1], ['140,190,255', PI, 1.08]]) {   // 빛 꼬리: 별 뒤로 1/3 바퀴
      for (let i = 0; i < 18; i++) {
        const u = i / 18, [x0, y0] = at(a + off - u * 2.1, kr), [x1, y1] = at(a + off - (u + 1 / 18) * 2.1, kr);
        g.strokeStyle = 'rgba(' + col + ',' + (.55 * (1 - u) * (1 - u)) + ')'; g.lineWidth = R * .26 * (1 - u * .8);
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      }
    }
    const [ax, ay] = at(a, 1), [bx, by] = at(a + PI, 1.08), gr = g.createLinearGradient(ax, ay, bx, by);   // 조석 다리
    gr.addColorStop(0, 'rgba(255,210,130,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(150,190,255,.35)');
    g.strokeStyle = gr; g.lineWidth = R * .1; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(x - Math.sin(a) * R * .3, y + Math.cos(a) * R * .2, bx, by); g.stroke();
    g.globalCompositeOperation = 'source-over';
    const st = [[ax, ay, R * .44, 0, [[36, 100, 60], [44, 100, 72], [50, 100, 86]], 40], [bx, by, R * .34, 1, [[214, 90, 62], [208, 95, 76], [200, 80, 92]], 212]].sort((u, v) => u[1] - v[1]);
    for (const [px, py, r, , tones, h] of st) { glow(px, py, r * 2.4, h, 100, 70, .45); starBall(px, py, r, T, .5, tones); }
  },
  /** 고리 성운 M57: 청록 속 → 노랑 → 주황 → 붉은 겉으로 짙어지는 두꺼운 가스 고리, 안쪽 가장자리의 검은 혜성 매듭,
   *  바깥의 희미한 꽃잎 껍질, 가운데 백색왜성.
   *  움직임: 고리 가스가 천천히 돌고(안쪽이 더 빠르다) 숨 쉬듯 부풀며, 백색왜성이 뿜은 껍질이 고리 밖으로 퍼져 사라진다 */
  ringneb(x, y, R, T) {
    const tilt = -.42, sq = .8, sh = .5 + .5 * Math.sin(T * 1.1), br = 1 + .04 * Math.sin(T * .9);
    // 퍼져 나가는 껍질: 고리 가장자리에서 태어나 바깥으로 번지며 흐려진다
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const k = (T * .16 + i / 3) % 1, rr = R * (1.05 + .95 * k), al = Math.sin(k * PI) * .22;
      g.save(); g.translate(x, y); g.rotate(tilt); g.scale(1, sq);
      for (const [lw, a2] of [[R * .16, .35], [R * .05, 1]]) { g.strokeStyle = 'rgba(255,' + Math.round(120 - 50 * k) + ',' + Math.round(130 - 40 * k) + ',' + al * a2 + ')'; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke(); }
      g.restore();
    }
    g.globalCompositeOperation = 'source-over';
    // 겉장식: 희미한 바깥 껍질과 꽃잎 고리
    ovalStops(x, y, R * 1.85, R * 1.6, tilt, [[0, 'rgba(255,70,80,0)'], [.62, 'rgba(255,70,80,.06)'], [.82, 'rgba(255,90,90,.14)'], [1, 'rgba(255,90,90,0)']]);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const a = tilt + i / 7 * TAU + .2 * Math.sin(T * .2 + i), px = x + Math.cos(a) * R * 1.32, py = y + Math.sin(a) * R * 1.32 * .86;
      ovalStops(px, py, R * .55, R * .3, a, [[0, 'rgba(255,110,120,.16)'], [1, 'rgba(255,110,120,0)']]);
    }
    g.globalCompositeOperation = 'source-over';
    // 본체: 겹겹의 색 띠(크기는 노드 행성과 같다)
    ovalStops(x, y, R * 1.3 * br, R * 1.3 * sq * br, tilt, [[0, 'rgba(70,150,255,.35)'], [.32, 'rgba(60,220,210,.5)'], [.5, 'rgba(150,255,170,.55)'], [.62, 'rgba(255,240,120,.6)'],
      [.76, 'rgba(255,150,60,.62)'], [.88, 'rgba(240,60,60,.5)'], [1, 'rgba(200,30,50,0)']]);
    // 가스 덩어리: 고리를 따라 빽빽하게, 반지름에 따라 색이 바뀐다
    const c = Math.cos(tilt), s = Math.sin(tilt), at = (r, a) => { const ex = Math.cos(a) * r * R * 1.15 * br, ey = Math.sin(a) * r * R * 1.15 * sq * br; return [x + ex * c - ey * s, y + ex * s + ey * c]; };
    const spin = r => T * (.28 - .16 * r);   // 고리 가스가 도는 각: 안쪽이 빠르다
    const band = [[], [], [], []];
    RING.forEach((p, i) => { const [px, py] = at(p.r, p.a + spin(p.r) + .015 * Math.sin(T * .7 + i)); band[p.r < .68 ? 0 : p.r < .8 ? 1 : p.r < .92 ? 2 : 3].push([px, py, p.s * (.8 + .2 * Math.sin(T * 2 + i))]); });
    g.globalCompositeOperation = 'lighter';
    dots(band[0], 'rgba(90,240,220,.16)'); dots(band[1], 'rgba(220,255,140,.16)'); dots(band[2], 'rgba(255,170,70,.17)'); dots(band[3], 'rgba(255,70,70,.16)');
    g.globalCompositeOperation = 'source-over';
    // 혜성 매듭: 안쪽 가장자리의 검은 알갱이와 바깥으로 끌리는 꼬리
    g.strokeStyle = 'rgba(60,20,30,.16)'; g.lineWidth = .6; g.beginPath();
    for (const k of KNOTS) { const a = k.a + spin(k.r), [ax, ay] = at(k.r, a), [bx, by] = at(k.r + .12, a - .05); g.moveTo(ax, ay); g.lineTo(bx, by); }
    g.stroke();
    dots(KNOTS.map(k => [...at(k.r, k.a + spin(k.r)), k.s]), 'rgba(60,18,30,.3)');
    // 가운데: 푸른 공동과 백색왜성
    ovalStops(x, y, R * .55, R * .55 * sq, tilt, [[0, 'rgba(150,210,255,' + (.35 + .15 * sh) + ')'], [1, 'rgba(120,190,255,0)']]);
    glow(x, y, R * .3, 210, 80, 92, .7);
    g.globalCompositeOperation = 'lighter';   // 백색왜성의 반짝임: 네 갈래 빛이 천천히 돌며 깜빡인다
    for (let i = 0; i < 4; i++) { const a = T * .25 + i * PI / 2, l = R * (.32 + .1 * Math.sin(T * 2.3 + i)); spike(x, y, a, l, R * .035, 'rgba(200,230,255,' + (.35 + .25 * sh) + ')'); }
    g.globalCompositeOperation = 'source-over';
    starBall(x, y, R * .1, T, .8, [[205, 30, 96]]);
  },

  /** 초거성의 끝: 쌀알 무늬와 흑점이 끓는 붉은 초거성, 바깥으로 뻗는 코로나 줄기, 겹겹이 솟는 홍염 고리,
   *  떨어져 나간 바깥 껍질과 불티 */
  flare(x, y, R, T) {
    // 겉장식: 떨어져 나간 바깥 껍질(맥동하며 부푼다)
    const pu = .5 + .5 * Math.sin(T * .8), shellR = R * (1.62 + .06 * pu);
    glow(x, y, R * 2.1, 14, 90, 45, .28);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a0 = i / 9 * TAU + rnd(i + 30) * .4 + T * .03, len = .35 + .3 * rnd(i + 40);
      for (const [w, al] of [[5, .07], [2.2, .16], [.9, .32]]) { g.strokeStyle = hsl(18, 95, 62, al); g.lineWidth = w; g.beginPath(); g.arc(x, y, shellR + bell(i + 50) * R * .06, a0, a0 + len); g.stroke(); }
    }
    // 코로나 줄기
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU + rnd(i) * .25, l = R * (1.25 + .35 * rnd(i + 10) + .12 * Math.sin(T * 1.5 + i));
      spike(x + Math.cos(a) * R * .9, y + Math.sin(a) * R * .9, a, l - R * .9, R * .07, hsl(26, 100, 62, .14));
    }
    g.globalCompositeOperation = 'source-over';
    glow(x, y, R * 1.45, 22, 100, 58, .5);
    // 본체: 쌀알 무늬(밝은 칸)와 흑점(어두운 칸)이 섞인 로우폴리 구, 가장자리는 어둡고 붉게
    starBall(x, y, R, T, .08, [[6, 85, 30], [12, 90, 44], [18, 95, 54], [24, 100, 60], [34, 100, 70]], .68);
    surface(x, y, R, T, .08, { cell: [26, 100, 62], lane: [4, 90, 18], spot: true, hot: [36, 100, 75], blob: true, grain: .75, ga: .6 });
    g.globalCompositeOperation = 'lighter';
    // 홍염: 다리 둘이 가장자리에 박힌 플라스마 고리. 넓고 흐린 겉불 → 밝은 심지, 가닥 셋
    for (let i = 0; i < 4; i++) {
      const a = -PI / 2 + (i - 1.5) * .95 + .12 * Math.sin(T * .35 + i), w = .2 + .06 * i % .12, k = .5 + .5 * Math.sin(T * 1.1 + i * 1.9), hh = R * (1.35 + .3 * k);
      for (let st = 0; st < 3; st++) {
        const d = (st - 1) * .035, ax = x + Math.cos(a - w + d) * R * .97, ay = y + Math.sin(a - w + d) * R * .97, bx = x + Math.cos(a + w + d) * R * .97, by = y + Math.sin(a + w + d) * R * .97;
        const cx = x + Math.cos(a + d) * (hh + st * R * .05), cy = y + Math.sin(a + d) * (hh + st * R * .05);
        for (const [lw, al, l] of [[7, .08, 52], [3.2, .2, 60], [1.2, .55, 78]]) {
          g.strokeStyle = hsl(22 + st * 6, 100, l, al * (.6 + .4 * k)); g.lineWidth = lw; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(cx, cy, bx, by); g.stroke();
        }
      }
      glow(x + Math.cos(a) * R * .98, y + Math.sin(a) * R * .98, R * .3, 30, 100, 70, .35);
    }
    // 불티: 바깥으로 흩어지며 꺼진다
    const sp = [];
    for (let i = 0; i < 26; i++) { const k = (T * .3 + rnd(i)) % 1, a = rnd(i + 20) * TAU, r = R * (1.02 + .8 * k); if (k < .9) sp.push([x + Math.cos(a) * r, y + Math.sin(a) * r, 1.4 * (1 - k) + .3]); }
    dots(sp, 'rgba(255,200,110,.6)');
    g.lineCap = 'butt'; g.globalCompositeOperation = 'source-over';
  },

  /** 중성자별 쌍성: 보랏빛 공동 외피 속에서 두 별이 서로를 돌며 저마다 강착 원반을 두르고, 극에서 빛줄기를 뿜고,
   *  중력파 고리가 번져 나간다 */
  neutron(x, y, R, T) {
    const M = rotMat(0, .3, 1.05), a = T * 2;
    // 겉장식: 중력파
    for (let i = 0; i < 5; i++) {
      const k = (T * .35 + i / 5) % 1, al = .5 * (1 - k) * Math.min(1, k * 6);
      for (const [w, f] of [[4, .25], [1.4, 1]]) {
        g.strokeStyle = hsl(272, 85, 76, al * f); g.lineWidth = w; g.beginPath();
        for (let j = 0; j <= 56; j++) { const p = onDisk(M, x, y, R * (1 + .95 * k) * (1 + .03 * Math.sin(j / 56 * TAU * 2 - a * 2)), j / 56 * TAU); j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
        g.stroke();
      }
    }
    // 공동 외피: 노드 행성 크기의 보랏빛 가스 공
    const env = g.createRadialGradient(x - R * .25, y - R * .3, R * .1, x, y, R * 1.05);
    env.addColorStop(0, 'rgba(200,170,255,.5)'); env.addColorStop(.6, 'rgba(120,70,220,.42)'); env.addColorStop(.92, 'rgba(70,30,160,.4)'); env.addColorStop(1, 'rgba(70,30,160,0)');
    g.fillStyle = env; circlePath(x, y, R * 1.05); g.fill();
    g.strokeStyle = 'rgba(220,200,255,.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, R * .98, PI * .95, PI * 1.6); g.stroke();
    // 두 별: 강착 원반(뒤) → 별 → 원반(앞), 사이를 잇는 가스 다리
    const st = [0, PI].map(o => onDisk(M, x, y, R * .48, a + o));
    g.globalCompositeOperation = 'lighter';
    const br = g.createLinearGradient(st[0][0], st[0][1], st[1][0], st[1][1]); br.addColorStop(0, 'rgba(230,200,255,.6)'); br.addColorStop(.5, 'rgba(255,140,230,.25)'); br.addColorStop(1, 'rgba(230,200,255,.6)');
    g.strokeStyle = br; g.lineWidth = 5; g.beginPath(); g.moveTo(st[0][0], st[0][1]); g.lineTo(st[1][0], st[1][1]); g.stroke();
    const up = rot(M, [0, -1, 0]), ja = Math.atan2(up[1], up[0]);
    for (const p of st) for (const s of [1, -1]) {
      spike(p[0] + Math.cos(ja) * s * R * .55, p[1] + Math.sin(ja) * s * R * .55, ja, R * .55, R * .06, 'rgba(160,220,255,.35)');
      spike(p[0] + Math.cos(ja) * s * R * .5, p[1] + Math.sin(ja) * s * R * .5, ja, R * .5, R * .025, 'rgba(230,250,255,.8)');
    }
    g.globalCompositeOperation = 'source-over';
    const disk = (p, front, i) => {
      const D = rotMat(T * 3 + i, .3, 1.05);
      for (let r = 0; r < 3; r++) {
        g.strokeStyle = hsl(285 - r * 20, 90, 72 + r * 6, .55 - r * .12); g.lineWidth = 2.2 - r * .5; g.beginPath(); let on = false;
        for (let j = 0; j <= 30; j++) { const q = onDisk(D, p[0], p[1], R * (.28 + r * .08), j / 30 * TAU); if ((q[2] > 0) !== front) { on = false; continue; } on ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); on = true; }
        g.stroke();
      }
    };
    st.map((p, i) => [p, i]).sort((p, q) => p[0][2] - q[0][2]).forEach(([p, i]) => {
      disk(p, false, i); glow(p[0], p[1], R * .55, 268, 85, 78, .6); starBall(p[0], p[1], R * .26, T, 1.6, [[262, 40, 88], [250, 50, 96]]); disk(p, true, i);
    });
  },

  /** 북극성 항구: 노드 행성만 한 금빛 북극성, 둘레를 도는 두꺼운 정박 고리와 깜빡이는 신호등, 여덟 갈래 빛살, 머리별이 이끄는 별자취 */
  harbor(x, y, R, T) {
    // 겉장식: 별자취(머리별 + 흐려지는 꼬리)
    g.lineCap = 'round';
    const heads = [];
    for (let i = 0; i < 9; i++) {
      const r = R * (1.58 + i * .05), a1 = -T * (.25 - i * .015) + rnd(i) * TAU, len = .5 + rnd(i + 7) * .9;
      for (let j = 0; j < 10; j++) { g.strokeStyle = hsl(i % 3 ? 48 : 200, 70, 82, .32 * (1 - j / 10)); g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, r, a1 - len * (j + 1) / 10, a1 - len * j / 10); g.stroke(); }
      heads.push([x + Math.cos(a1) * r, y + Math.sin(a1) * r, 1.3]);
    }
    dots(heads, 'rgba(255,250,225,.9)');
    g.lineCap = 'butt';
    glow(x, y, R * 1.7, 46, 90, 60, .3);
    // 정박 고리: 윗면·안쪽 벽이 있는 두꺼운 마디 + 마디 사이 기둥 + 신호등
    const M = rotMat(T * .25, -.22, 1.15), r0 = R * 1.2, r1 = R * 1.42;
    const seg = (a0, a1, rA, rB, dy, col) => {
      g.beginPath();
      for (let j = 0; j <= 6; j++) { const p = onDisk(M, x, y + dy, rA, a0 + (a1 - a0) * j / 6); j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
      for (let j = 6; j >= 0; j--) { const p = onDisk(M, x, y + dy, rB, a0 + (a1 - a0) * j / 6); g.lineTo(p[0], p[1]); }
      g.closePath(); g.fillStyle = col; g.fill();
    };
    const ring = front => {
      for (let i = 0; i < 10; i++) {
        const a0 = i / 10 * TAU + .05, a1 = (i + 1) / 10 * TAU - .05, mid = onDisk(M, x, y, R, (a0 + a1) / 2);
        if ((mid[2] > 0) !== front) continue;
        const lt = .55 + .45 * Math.max(0, Math.cos((a0 + a1) / 2 + T * .25 - 2.4));   // 빛 쪽 마디가 밝다
        seg(a0, a1, r0, r0, 0, 'rgba(0,0,0,0)');
        seg(a0, a1, r1, r1 + 1, 4, front ? 'rgba(70,58,36,.9)' : 'rgba(40,34,24,.6)');   // 바깥 옆벽
        seg(a0, a1, r0, r1, 0, front ? hsl(44, 40, 52 + 26 * lt, .95) : hsl(44, 25, 30 + 10 * lt, .7));   // 윗면
        seg(a0 + .06, a1 - .06, r0 + R * .07, r1 - R * .07, 0, front ? hsl(42, 30, 40 + 18 * lt, .9) : 'rgba(60,52,36,.5)');   // 윗면 홈
        const b = onDisk(M, x, y, r1 + R * .05, a0 - .05), on = Math.sin(T * 3 - i * .9) > .2;
        if (front && on) glow(b[0], b[1], R * .2, i % 2 ? 190 : 48, 100, 70, .9);
        dots([[b[0], b[1], 1.6]], on ? (i % 2 ? '#bff2ff' : '#fff0b0') : 'rgba(255,255,255,.3)');
      }
    };
    ring(false);
    // 빛살 여덟 갈래
    const pl = .9 + .1 * Math.sin(T * 2.4);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { spike(x, y, i * PI / 2, R * (i % 2 ? 1.55 : 1.95) * pl, R * .1, hsl(50, 100, 80, .35)); spike(x, y, i * PI / 2, R * (i % 2 ? 1.5 : 1.9) * pl, R * .04, hsl(52, 100, 92, .85)); }
    for (let i = 0; i < 4; i++) spike(x, y, PI / 4 + i * PI / 2, R * 1.05 * pl, R * .05, hsl(46, 100, 80, .45));
    g.globalCompositeOperation = 'source-over';
    // 본체: 노드 행성 크기의 별
    glow(x, y, R * 1.25, 50, 100, 72, .55);
    starBall(x, y, R, T, .25, [[38, 85, 58], [44, 90, 66], [48, 95, 74], [52, 100, 82]], .7);
    surface(x, y, R, T, .25, { cell: [50, 100, 82], lane: [30, 80, 32], spot: false, hot: [55, 100, 94], blob: true, grain: .6, ga: .5 });
    ring(true);
  },

  /** 대마젤란 은하: 빽빽한 금빛 막대, 둘레의 울퉁불퉁한 푸른 별 구름, 한쪽 끝에서 타오르는 독거미 성운과 분홍 별 탄생 구역 */
  magellan(x, y, R, T) {
    const M = rotMat(T * .05, -.4, .62), ba = rot(M, [1, 0, 0]), bang = Math.atan2(ba[1], ba[0]);
    // 겉 별 구름의 빛
    ovalStops(x, y, R * 2.05, R * 1.5, bang, [[0, 'rgba(170,175,255,.42)'], [.55, 'rgba(120,130,235,.22)'], [1, 'rgba(90,90,200,0)']]);
    for (let i = 0; i < 9; i++) { const ca = rnd(i + 50) * TAU, cr = .45 + 1.05 * rnd(i + 60), u = Math.cos(ca) * cr * R, w = Math.sin(ca) * cr * R * .72; glow(x + u * Math.cos(bang) - w * Math.sin(bang), y + u * Math.sin(bang) + w * Math.cos(bang), R * .7, 222, 70, 72, .2); }
    // 막대: 노드 행성 크기의 몸통
    ovalStops(x, y, R * 1.2, R * .5, bang, [[0, 'rgba(255,240,200,.85)'], [.35, 'rgba(255,215,150,.5)'], [.7, 'rgba(240,180,140,.18)'], [1, 'rgba(240,180,140,0)']]);
    const P = [[], [], []];
    const cb = Math.cos(bang), sb = Math.sin(bang);   // 별 구름은 기울이지 않은 납작한 타원, 막대 방향으로 돌린다
    BARRED.forEach((b, i) => { const u = b.x * R, w = b.z * R * .72, q = [u * cb - w * sb, u * sb + w * cb], tw = .75 + .25 * Math.sin(T * 2.2 + i); P[b.k ? (i % 5 ? 1 : 2) : 0].push([x + q[0], y + q[1], b.s * tw]); });
    g.globalCompositeOperation = 'lighter';
    dots(P[0], 'rgba(255,232,190,.55)'); dots(P[1], 'rgba(185,205,255,.42)'); dots(P[2], 'rgba(255,255,255,.7)');
    // 별 탄생 구역: 분홍 덩어리, 독거미 성운은 크고 가닥이 뻗는다
    for (let i = 0; i < 8; i++) {
      const big = i === 0, q = rot(M, big ? [R * .7, 0, R * .45] : [bell(i + 700) * R * 1.3, 0, bell(i + 730) * R * 1]), px = x + q[0], py = y + q[1];
      glow(px, py, R * (big ? .62 : .2 + .14 * rnd(i + 760)), 330, 95, 62, big ? .7 : .5);
      if (big) {
        g.strokeStyle = 'rgba(255,120,200,.35)'; g.lineWidth = 1.1; g.beginPath();
        for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + .3 * Math.sin(T * .6 + j), l = R * (.3 + .2 * rnd(j + 780)); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a + .5) * l * .6, py + Math.sin(a + .5) * l * .6, px + Math.cos(a) * l, py + Math.sin(a) * l); }
        g.stroke(); glow(px, py, R * .2, 300, 50, 95, .9);
      }
    }
    g.globalCompositeOperation = 'source-over';
  },

  /** 독수리 성운 M16: 젊은 별 무리(NGC 6611, 오른쪽 위)의 빛을 받아 금빛으로 타는 덩어리진 가스 구름. 그 한가운데 밝은 공동 앞에
   *  창조의 기둥 셋이 검게 서 있고 별 무리 쪽 가장자리가 빛난다. 기둥 머리에서 증발한 가스가 위로 흩날린다.
   *  움직임: 가스 덩이가 천천히 일렁이고, 별 무리가 반짝인다 */
  eagle(x, y, R, T) {
    const sx = x + R * .95, sy = y - R * .95;   // 별 무리
    for (const b of EAGLE_BLOB) glow(x + b.x * R + Math.sin(T * .3 + b.ph) * R * .04, y + b.y * R, b.r * R, b.h, 90, b.l, b.a);   // 덩어리진 가스 구름
    const band = [[], [], []];
    EAGLE_GAS.forEach((p, i) => band[p.k].push([x + (p.x + .02 * Math.sin(T * .4 + i)) * R, y + p.y * R, p.s * (.8 + .2 * Math.sin(T * 1.6 + i))]));
    g.globalCompositeOperation = 'lighter';
    dots(band[0], 'rgba(255,225,160,.14)'); dots(band[1], 'rgba(255,140,70,.12)'); dots(band[2], 'rgba(220,60,50,.1)');
    g.globalCompositeOperation = 'source-over';
    glow(x + R * .05, y - R * .15, R * .9, 36, 100, 80, .5);   // 기둥 뒤의 밝은 공동
    pillars(x - R * .1, y + R * 1.15, R * 1.9, { body: [10, 55, 8], rim: [38, 100, 70], a: .97, knots: 3, lit: 1 });
    g.globalCompositeOperation = 'lighter';
    const ev = [], h = R * 1.9;   // 기둥 머리에서 증발하는 가스: 위로 흩날리며 꺼진다
    PILLARS.forEach((q, k) => {
      const tx = x - R * .1 + q.x * h + q.lean * q.h * h, ty = y + R * 1.15 - q.h * h;
      for (let i = 0; i < 8; i++) { const u = (T * .3 + rnd(k * 20 + i)) % 1, a = -PI / 2 - .4 + bell(k * 20 + i + 3) * .5; ev.push([tx + Math.cos(a) * u * R * .45, ty + Math.sin(a) * u * R * .45, 1.1 * (1 - u) + .2]); }
    });
    dots(ev, 'rgba(255,220,170,.45)');
    glow(sx, sy, R * .8, 205, 80, 80, .35);   // NGC 6611
    const st = [[], []];
    for (let i = 0; i < 40; i++) { const a = rnd(i + 870) * TAU, d = Math.sqrt(rnd(i + 880)) * R * .5, tw = .6 + .4 * Math.sin(T * (1.5 + rnd(i + 890) * 2) + i); st[i % 5 ? 0 : 1].push([sx + Math.cos(a) * d, sy + Math.sin(a) * d * .8, (.5 + .7 * rnd(i + 900)) * tw]); }
    dots(st[0], 'rgba(200,225,255,.75)'); dots(st[1], 'rgba(255,245,225,.85)');
    for (let i = 0; i < 3; i++) {
      const px = sx + bell(i + 910) * R * .28, py = sy + bell(i + 920) * R * .22, tw = .6 + .4 * Math.sin(T * 2.2 + i * 2);
      glow(px, py, R * .25, 210, 80, 90, .6 * tw);
      for (let j = 0; j < 2; j++) spike(px, py, j * PI / 2, R * (.3 + .08 * tw), R * .022, 'rgba(225,238,255,' + .6 * tw + ')');
    }
    g.globalCompositeOperation = 'source-over';
  },
  /** 시리우스 쌍성계: 푸른 흰 시리우스 A(로우폴리 별, 쌀알 무늬 표면)와 겹겹의 빛무리 고리 · 네 갈래 회절 빛살과 무지개 번짐.
   *  기울어진 타원 궤도를 바늘 끝처럼 작고 날카로운 백색 왜성 시리우스 B 가 돌며 빛 꼬리를 끈다(A 뒤로 갈 때는 B 의 몸만 가려지고 빛은 겹쳐 보인다).
   *  B 둘레에는 휘어진 별빛의 가는 고리(아인슈타인 고리). 둘레에 큰개자리의 별 몇이 옅은 선으로 이어진다.
   *  움직임: B 가 궤도를 돌고, 빛살이 숨 쉬며, A 의 표면이 천천히 자전하고, 빛무리 고리가 바깥으로 퍼진다 */
  sirius(x, y, R, T) {
    const tilt = -.4, sq = .38, a = T * .55, rx = R * 1.6, c = Math.cos(tilt), s = Math.sin(tilt);
    const at = (an, k = 1) => { const ex = Math.cos(an) * rx * k, ey = Math.sin(an) * rx * sq * k; return [x + ex * c - ey * s, y + ex * s + ey * c]; };
    const [bx, by] = at(a), front = Math.sin(a) > 0;
    // 뒤 배경: 별을 감싸는 나선 가루 원반(쌍성 궤도와 같은 기울기로 아주 느리게 돈다)
    { const tl = -.4, sk = .5, ro = T * .05, ct = Math.cos(tl), st = Math.sin(tl);
      const on = (r, an) => { const ex = Math.cos(an + ro) * r * R, ey = Math.sin(an + ro) * r * R * sk; return [x + ex * ct - ey * st, y + ex * st + ey * ct]; };
      ovalStops(x, y, R * 3.2, R * 3.2 * sk, tl, [[0, 'rgba(150,185,255,.22)'], [.55, 'rgba(130,140,245,.08)'], [1, 'rgba(100,110,230,0)']]);
      for (let arm = 0; arm < SIR_ARMS; arm++) for (let i = 1; i < 8; i++) { const r = 1.15 + 2 * i / 8, [px, py] = on(r, arm * TAU / SIR_ARMS + sirArm(r)); glow(px, py, R * (.42 + .03 * i), i % 3 ? 214 : 255, 75, 70, .1); }   // 팔을 따라 번진 성운 빛
      const D = [[], [], [], []];
      for (const d of SIR_DUST) { const [px, py] = on(d.r, d.a); D[d.k].push([px, py, d.s]); }
      g.globalCompositeOperation = 'lighter';
      dots(D[2], 'rgba(185,175,255,.14)'); dots(D[0], 'rgba(175,200,255,.3)'); dots(D[3], 'rgba(190,225,255,.45)');
      dots(D[1], 'rgba(240,248,255,' + (.65 + .3 * Math.sin(T * 2.3)) + ')');
      g.globalCompositeOperation = 'source-over'; }
    g.strokeStyle = 'rgba(200,220,255,.14)'; g.lineWidth = .8; g.setLineDash([2, 4]); g.beginPath();   // 큰개자리(시리우스가 개의 심장)
    const CMA = [[0, 0], [-1.9, .35], [.7, -.85], [.35, -1.6], [.25, 2.2], [-.35, 2.9], [1.25, 2.6]], P = k => [x + CMA[k][0] * R, y + CMA[k][1] * R];
    for (const [u, v] of [[3, 2], [2, 0], [0, 1], [0, 4], [4, 5], [4, 6]]) { const [x0, y0] = P(u), [x1, y1] = P(v), d = Math.hypot(x1 - x0, y1 - y0), p0 = u ? 3 : R * 1.3, p1 = v ? 3 : R * 1.3; g.moveTo(x0 + (x1 - x0) / d * p0, y0 + (y1 - y0) / d * p0); g.lineTo(x1 - (x1 - x0) / d * p1, y1 - (y1 - y0) / d * p1); }
    g.stroke(); g.setLineDash([]);
    for (let k = 1; k < CMA.length; k++) { const [px, py] = P(k), tw = .7 + .3 * Math.sin(T * (1.4 + k * .4) + k); glow(px, py, R * .16, 212, 70, 90, .5 * tw); dots([[px, py, 1.1]], 'rgba(240,246,255,' + tw + ')'); }
    glow(x, y, R * 2.8, 208, 90, 78, .32);
    for (let i = 0; i < 3; i++) { const k = (T * .25 + i / 3) % 1; g.strokeStyle = hsl(208, 100, 88, .22 * (1 - k)); g.lineWidth = 1.6 * (1 - k) + .4; g.beginPath(); g.arc(x, y, R * (1.2 + 1.3 * k), 0, TAU); g.stroke(); }   // 바깥으로 퍼지는 빛무리 고리
    const orbit = (a0, a1) => { g.strokeStyle = 'rgba(200,225,255,.18)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, rx, rx * sq, tilt, a0, a1); g.stroke(); };
    orbit(PI, TAU);   // 궤도의 뒤쪽 반은 A 밑으로
    const core = () => { g.fillStyle = '#fff'; circlePath(bx, by, R * .085); g.fill(); };
    /** B 의 빛: 꼬리 · 광휘 · 아인슈타인 고리 · 빛살은 A 뒤에 있어도 A 위에 겹쳐 보인다(가려지는 건 B 의 몸뿐) */
    const shine = () => {
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (let k = 0; k < 16; k++) { const [x0, y0] = at(a - k * .045), [x1, y1] = at(a - (k + 1) * .045); g.strokeStyle = 'rgba(220,236,255,' + .5 * (1 - k / 16) + ')'; g.lineWidth = R * .07 * (1 - k / 16) + .3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }   // 빛 꼬리
      const tw = .8 + .2 * Math.sin(T * 6);
      glow(bx, by, R * .55, 210, 60, 92, .7 * tw);
      g.strokeStyle = 'rgba(225,240,255,' + .55 * tw + ')'; g.lineWidth = .9; g.beginPath(); g.arc(bx, by, R * .2, 0, TAU); g.stroke();   // 아인슈타인 고리
      for (let j = 0; j < 3; j++) spike(bx, by, j * PI / 3 + PI / 6, R * (j ? .3 : .48) * tw, R * .022, 'rgba(235,245,255,' + .75 * tw + ')');
      g.globalCompositeOperation = 'source-over';
    };
    if (!front) core();
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 2; j++) {
      const an = j * PI / 2 + PI / 4 + .04 * Math.sin(T * .3), L = R * (2.7 + .15 * Math.sin(T * 1.2 + j));
      spike(x, y, an, L, R * .05, 'rgba(225,240,255,.55)');
      for (const [hh, o] of [[0, -1], [215, 1]]) { const ox = -Math.sin(an) * R * .09 * o, oy = Math.cos(an) * R * .09 * o; spike(x + ox, y + oy, an, L * .45, R * .02, hsl(hh, 100, 72, .14)); }   // 무지개 번짐
    }
    g.globalCompositeOperation = 'source-over';
    const Rb = R * .78;   // 몸체는 둘레 장식보다 조금 작게
    starBall(x, y, Rb, T, .2, [[218, 70, 62], [212, 75, 72], [206, 70, 82], [200, 50, 92]], .55);
    surface(x, y, Rb, T, .2, { cell: [205, 90, 88], lane: [218, 75, 45], spot: false, hot: [200, 60, 97], blob: true, grain: .6, ga: .45 });
    glow(x - Rb * .2, y - Rb * .25, Rb * .55, 205, 60, 96, .3);
    orbit(0, PI);   // 앞쪽 반은 A 위로
    shine();
    if (front) core();
  },
  /** 은하 중심: 노드 행성만 한 금빛 팽대부, 그 앞을 지나는 먼지띠, 빽빽한 두 나선팔과 팔 위의 푸른 별 무리·분홍 별 탄생 구역 */
  galcenter(x, y, R, T) {
    const M = rotMat(T * .12, .28, 1.08), ax = rot(M, [1, 0, 0]), ang = Math.atan2(ax[1], ax[0]);
    // 원반의 빛
    ovalStops(x, y, R * 2, R * .85, ang, [[0, 'rgba(255,200,120,.35)'], [.4, 'rgba(170,170,255,.18)'], [1, 'rgba(120,140,255,0)']]);
    // 팔을 따라 번진 빛
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 12; i++) {
      const t = i / 12, p = onDisk(M, x, y, R * (.25 + 1.55 * t), arm * PI + t * 4.4);
      glow(p[0], p[1], R * (.5 - .25 * t), t < .3 ? 36 : 218, 75, 68, .2);
    }
    // 별: 안쪽은 금빛, 바깥은 푸른빛
    const P = [[], [], [], []];
    for (const s of SPIRAL) { const p = onDisk(M, x, y, R * s.r, s.a); P[s.t < .22 ? 0 : s.t < .5 ? 1 : s.s > 1.2 ? 3 : 2].push([p[0], p[1], s.s]); }
    g.globalCompositeOperation = 'lighter';
    dots(P[0], 'rgba(255,215,150,.45)'); dots(P[1], 'rgba(230,225,255,.4)'); dots(P[2], 'rgba(150,190,255,.38)'); dots(P[3], 'rgba(235,245,255,.8)');
    for (const h of SPIRAL_HII) { const p = onDisk(M, x, y, R * h.r, h.a); glow(p[0], p[1], R * h.s * 1.6, 330, 95, 66, .55); }
    g.globalCompositeOperation = 'source-over';
    // 먼지: 팔 안쪽 가장자리의 어두운 띠
    dots(SPIRAL_DUST.map(d => { const p = onDisk(M, x, y, R * d.r, d.a); return [p[0], p[1], d.s]; }), 'rgba(20,10,8,.22)');
    // 팽대부(노드 행성 크기) + 앞을 지나는 먼지띠
    ovalStops(x, y, R * 1.05, R * .85, ang, [[0, 'rgba(255,250,225,1)'], [.18, 'rgba(255,225,150,.9)'], [.5, 'rgba(255,170,80,.45)'], [1, 'rgba(255,140,60,0)']]);
    ovalStops(x, y, R * .95, R * .12, ang, [[0, 'rgba(40,18,8,.35)'], [.7, 'rgba(40,18,8,.2)'], [1, 'rgba(40,18,8,0)']], 'source-over');
    glow(x, y, R * .28, 45, 100, 92, .9);
  },

  /** 블랙홀 TON 618(최종): 검은 그림자 · 그 둘레의 가는 광자 고리 · 기울어진 강착 원반(다가오는 왼쪽이 더 밝고 줄무늬가 돈다).
   *  원반의 뒤쪽은 그림자에 가려지는 대신 중력에 휘어 그림자 위로 둥글게 넘어 보이고, 아래로도 가는 상이 맺힌다. 원반에 수직으로 옅은 보랏빛 제트.
   *  고리·원반은 원뿔 그라디언트 한 번으로 칠해 조각 경계가 보이지 않는다 */
  horizon(x, y, R, T) {
    const S = R * .84, tilt = .27, ang = -.14, ca = Math.cos(ang), sa = Math.sin(ang);
    const dop = th => .3 + .7 * (.5 - .5 * Math.cos(th));   // 왼쪽(θ = π)이 다가와 밝다
    /** 원뿔 그라디언트: 각도 θ 마다 색 f(θ) */
    const conic = (cx, cy, f) => { const cg = g.createConicGradient(0, cx, cy); for (let i = 0; i <= 48; i++) cg.addColorStop(i / 48, f(i / 48 * TAU)); return cg; };
    /** 원반 띠: 원반 평면(기울여 납작하게)에서 r0~r1 고리. front 는 앞쪽 반(아래), 아니면 뒤쪽 반 */
    const BANDS = [[1.2, 1.45, 48, 92, 1, 2.6], [1.45, 1.75, 38, 78, .95, 2.2], [1.75, 2.1, 24, 64, .8, 1.8], [2.1, 2.5, 350, 58, .6, 1.4], [2.5, 3, 300, 56, .42, 1.1], [3, 3.7, 268, 55, .22, .8]];   // r0 · r1(S 배) · 색상 · 밝기 · 세기 · 줄무늬 도는 빠르기
    const disk = front => {
      g.save(); g.translate(x, y); g.rotate(ang); g.scale(1, tilt);
      g.beginPath(); g.rect(-S * 4, front ? 0 : -S * 4, S * 8, S * 4); g.clip();
      g.globalCompositeOperation = 'lighter';
      for (const [r0, r1, h, l, a, sp] of BANDS) {
        g.fillStyle = conic(0, 0, th => hsl(h, 95, l, a * dop(th) * (.7 + .3 * Math.sin(th * 6 - T * sp))));
        g.beginPath(); g.arc(0, 0, S * r1, 0, TAU); g.arc(0, 0, S * r0, 0, TAU, true); g.fill();
      }
      g.restore();
    };
    glow(x, y, R * 3.6, 272, 80, 40, .32); glow(x, y, R * 1.9, 30, 90, 55, .22);
    // 아인슈타인 고리: 뒤편 별빛이 휘어 고리 자리에 모여 반짝인다
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const a = rnd(i + 500) * TAU + T * .05, rr = S * (2.05 + (rnd(i + 520) - .5) * .12), tw = .5 + .5 * Math.sin(T * (2 + rnd(i + 540) * 3) + i); g.fillStyle = 'rgba(235,225,255,' + .7 * tw + ')'; circlePath(x + Math.cos(a) * rr, y + Math.sin(a) * rr, .7 + 1.1 * rnd(i + 560)); g.fill(); }
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';   // 제트: 원반에 수직, 끝으로 가늘어지며 사라진다
    for (const sd of [-1, 1]) {   // 아래 제트는 이름 줄에 닿지 않게 짧게
      const L = R * (sd > 0 ? 2.5 : 3.4), ex = x - sa * L * sd, ey = y + ca * L * sd, jg = g.createLinearGradient(x, y, ex, ey), w = S * .2;
      jg.addColorStop(0, 'rgba(215,175,255,.55)'); jg.addColorStop(1, 'rgba(160,110,255,0)'); g.fillStyle = jg;
      g.beginPath(); g.moveTo(x - ca * w, y - sa * w); g.lineTo(ex, ey); g.lineTo(x + ca * w, y + sa * w); g.closePath(); g.fill();
    }
    g.restore();
    disk(false);
    // 휘어 보이는 뒤쪽 원반: 그림자 위로 넘어가는 두꺼운 호와 아래의 가는 상
    g.save(); g.globalCompositeOperation = 'lighter';
    const lens = (r0, r1, f) => { g.fillStyle = conic(x, y, f); g.beginPath(); g.arc(x, y, r1, 0, TAU); g.arc(x, y, r0, 0, TAU, true); g.fill(); };
    const up = th => Math.max(0, -Math.sin(th - ang)), dn = th => Math.max(0, Math.sin(th - ang));   // 위쪽 반 · 아래쪽 반에서만, 가장자리로 갈수록 옅게
    lens(S * 1.04, S * 1.42, th => hsl(34, 100, 70, .9 * dop(th) * Math.pow(up(th), .6)));
    lens(S * 1.04, S * 1.16, th => hsl(45, 100, 85, .8 * dop(th) * Math.pow(up(th), .4)));
    lens(S * 1.04, S * 1.13, th => hsl(30, 100, 70, .55 * dop(th) * Math.pow(dn(th), .8)));
    g.restore();
    // 그림자와 광자 고리
    const sh = g.createRadialGradient(x, y, S * .85, x, y, S * 1.04); sh.addColorStop(0, '#000'); sh.addColorStop(1, 'rgba(0,0,0,.9)');
    g.fillStyle = sh; circlePath(x, y, S * 1.04); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = conic(x, y, th => hsl(44, 100, 90, .95 * dop(th))); g.lineWidth = 1.6; circlePath(x, y, S * 1.05); g.stroke(); g.restore();
    disk(true);
    // 빨려 드는 물질: 원반을 따라 돌며 안쪽으로 감겨 드는 밝은 점(앞쪽 반만, 뒤쪽은 그림자에 가린다)
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) {
      const ph = (T * (.12 + rnd(i + 600) * .1) + rnd(i + 620)) % 1, r = S * (3.4 - 2.2 * ph), th = rnd(i + 640) * TAU + ph * 9;
      if (Math.sin(th) < 0) continue;
      const u = Math.cos(th) * r, v = Math.sin(th) * r * tilt, px = x + u * ca - v * sa, py = y + u * sa + v * ca;
      g.fillStyle = hsl(40 - ph * 20, 100, 80, (.3 + .6 * ph) * dop(th)); circlePath(px, py, .8 + ph * 1.4); g.fill();
    }
    g.restore();
  }
};

/** 그 지대에 상징 천체가 있는가 */
export const hasLook = zone => !!LOOKS[zone];
/** 상징 천체를 (x, y)에 그린다. R 은 노드 행성 반지름(중심 몸체가 이 크기다) */
export function drawLook(zone, x, y, R, T) { LOOKS[zone](x, y, R, T); }
