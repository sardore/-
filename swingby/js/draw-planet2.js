/* 행성 그리기 v2: 면마다 빛을 받는 로우폴리 3D 구가 기울어진 축으로 자전한다(geo3d.js). 대기 테두리, 가스행성 고리의 앞뒤.
 * 예전 렌더러(draw-planet.js)는 그대로 있고, 죽은(부서진) 행성 표시는 그쪽을 쓴다. */
import { G, g } from './state.js';
import { PI, TAU, easeOut } from './util.js';
import { capOf } from './stats.js';
import { hash, drawPlanet } from './draw-planet.js';
import { icosphere, rotMat, drawMesh, drawBand, noise3, hslRgb } from './geo3d.js';
import { drawOpsPlanet } from './ops-planet-art.js';
import { OPS_PLANET_TYPES } from './ops-data.js';

const hsl = (h, s, l, a) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

/* ---------- 일반 행성의 겉모습: 지대(BIOMES.skin)마다 다르다 ----------
 * pal(h) 쓰는 색 몇 가지 · col(C, 면 중심 x·y·z, 잡음, 씨앗, 면 번호) 면 색([r,g,b, 스스로 빛남?]) · mesh 모양(없으면 매끈한 구) · draw 그리기 옵션(edge 는 hue 를 받아 모서리 색) */
const SKINS = {
  sea: {   // 바다 · 대륙 · 극지 얼음
    pal: h => [hslRgb(h, 60, 46), hslRgb(h - 95, 34, 52), hslRgb(h, 18, 94)],
    col: (C, x, y, z, n) => Math.abs(y) > .92 ? C[2] : n > .25 ? C[1] : C[0] },
  rock: {  // 크레이터가 팬 맨 암석(공용 지대·거대 암석행성)
    pal: h => [hslRgb(h, 26, 50), hslRgb(h, 22, 36)],
    col: (C, x, y, z, n, sd) => noise3(x * 2, y * 2, z * 2, sd + 3, .3) > .45 ? C[1] : C[0] },
  dune: {  // 바람이 깎은 모래 능선 줄무늬와 검은 암반
    pal: h => [hslRgb(h + 4, 70, 64), hslRgb(h - 2, 62, 50), hslRgb(h - 10, 34, 30)],
    col: (C, x, y, z, n) => n > .5 ? C[2] : Math.sin(y * 11 + n * 3.2) > .1 ? C[0] : C[1] },
  ice: {   // 하얀 얼음 판 사이로 푸르게 빛나는 균열
    pal: h => [hslRgb(h, 30, 90), hslRgb(h, 48, 74), [...hslRgb(h + 12, 85, 56), .55]],
    col: (C, x, y, z, n, sd) => Math.abs(noise3(x * 1.3, y * 1.3, z * 1.3, sd + 5, .2)) < .1 ? C[2] : n > .15 ? C[0] : C[1] },
  bog: {   // 어두운 이끼 땅과 스스로 빛나는 독 웅덩이
    pal: h => [hslRgb(h + 10, 42, 24), hslRgb(h - 18, 38, 34), [...hslRgb(h - 8, 100, 56), .75]],
    col: (C, x, y, z, n) => n > .38 ? C[2] : n > -.05 ? C[1] : C[0] },
  lava: {  // 식은 현무암과 갈라진 틈의 용암
    pal: h => [hslRgb(h + 14, 14, 20), hslRgb(h + 10, 12, 30), [...hslRgb(h + 14, 100, 56), .95]],
    col: (C, x, y, z, n, sd) => Math.abs(noise3(x * 1.2, y * 1.2, z * 1.2, sd + 9, .2)) < .12 ? C[2] : n > .1 ? C[1] : C[0] },
  crystal: {   // 꼭짓점이 솟은 보석: 면마다 밝기가 갈리고 몇 면은 빛난다
    pal: h => [hslRgb(h, 70, 72), hslRgb(h + 12, 62, 54), hslRgb(h - 12, 78, 38), [...hslRgb(h + 20, 90, 78), .6]],
    col: (C, x, y, z, n, sd, i) => { const r = frac(Math.sin(i * 91.7 + sd) * 4375.5); return r < .14 ? C[3] : C[r * 3 | 0] || C[2]; },
    mesh: p => spiky(p, 1, .32), draw: { sort: true, edge: h => hsl(h + 20, 90, 86, .22) } },
  ember: {     // 불타는 띠와 빛나는 폭풍 소용돌이
    pal: h => [hslRgb(h, 80, 66), hslRgb(h + 28, 88, 56), hslRgb(h - 18, 58, 36), [...hslRgb(h + 40, 100, 66), .8]],
    col: (C, x, y, z, n) => (x - .35) ** 2 + (y - .25) ** 2 + (z - .85) ** 2 < .12 ? C[3] : ((b => b > .35 ? C[0] : b < -.35 ? C[2] : C[1])(Math.sin(y * 8 + n * 1.6))) },
  void: {      // 흑요석 덩어리: 어두운 면 사이로 보랏빛 모서리
    pal: h => [hslRgb(h, 24, 13), hslRgb(h + 10, 30, 20), [...hslRgb(h, 90, 58), .5]],
    col: (C, x, y, z, n) => n > .45 ? C[2] : n > 0 ? C[1] : C[0],
    mesh: p => spiky(p, 1, .12), draw: { sort: true, edge: h => hsl(h, 100, 74, .32) } }
};
const frac = v => v - Math.floor(v);

/** 행성마다 한 번 만드는 3D 모양: 기울기·자전 속도와 면마다의 바탕색.
 * 색은 종류마다 두세 가지뿐이고 면마다 흔들지 않는다 — 입체감은 면이 받는 빛으로만 낸다 */
function geo(p) {
  if (p.geo) return p.geo;
  const t = p.t, h = p.hue, seed = p.ph * 7.13, sk = t === 'n' ? SKINS[p.skin] || SKINS.sea : t === 'm' ? SKINS.rock : null;
  const mesh = t === 'a' ? roughMesh(p) : sk && sk.mesh ? sk.mesh(p) : icosphere(2);
  const C = sk ? sk.pal(h) : {
    g: [hslRgb(h + 6, 78, 76), hslRgb(h, 68, 62), hslRgb(h - 10, 58, 48)], // 밝은 띠 · 중간 · 어두운 띠
    r: [[...hslRgb(28, 100, 66), .6], [...hslRgb(10, 100, 54), .55]],       // 스스로 빛나는 적색왜성: 뜨거운 곳 · 바탕
    a: [hslRgb(h, 28, 48)],
  }[t] || [hslRgb(h, 50, 50)];
  const cols = mesh.c.map(([cx, cy, cz], i) => {
    const n = noise3(cx, cy, cz, seed, .3);
    if (sk) return sk.col(C, cx, cy, cz, n, seed, i);
    switch (t) {
      case 'g': { const b = Math.sin(cy * 7 + .5 * Math.sin(cy * 3 + seed)); return b > .4 ? C[0] : b < -.4 ? C[2] : C[1]; }
      case 'r': return n > .3 ? C[0] : C[1];
      default: return C[0];
    }
  });
  const d = sk && sk.draw;
  return (p.geo = { mesh, cols, sort: !!(d && d.sort), edge: d && d.edge ? d.edge(h) : null,
    tilt: (hash(p, 3) - .5) * .8, lean: .25 + hash(p, 4) * .3, sp: (t === 'g' ? .3 : t === 'r' ? .2 : t === 'a' ? .8 : .38) * (hash(p, 5) < .5 ? -1 : 1) });
}
/** 각진 다면체: sub 번 쪼갠 구의 꼭짓점 몇 개를 행성마다 다르게 밖으로 뽑아 낸다(결정·흑요석) */
function spiky(p, sub, k) {
  const b = icosphere(sub), v = b.v.map((q, i) => { const r = hash(p, i + 200), m = 1 + (r > .6 ? k * (r - .6) / .4 : -k * .25 * r); return [q[0] * m, q[1] * m, q[2] * m]; });
  return { v, f: b.f, c: b.c };
}
/** 소행성: 꼭짓점을 행성마다 다르게 안팎으로 밀어 낸 울퉁불퉁한 다면체 */
function roughMesh(p) {
  const b = icosphere(1), v = b.v.map((q, i) => { const k = .78 + .34 * hash(p, i + 100); return [q[0] * k, q[1] * k * .88, q[2] * k]; });
  return { v, f: b.f, c: b.c };
}

/** 가스행성 고리: 기울어진 띠 한 겹. front=false 는 본체 뒤쪽 절반 */
function gasRing(p, R, M, front) {
  drawBand(M, p.x, p.y, R * 1.35, R * 1.75, 64, front, l => hsl(p.hue + 4, 55, 58 + 24 * l, front ? .72 : .45));
}

export function drawPlanet2(p) {
  if (p.dead) { drawPlanet(p); return; }
  const s = G.ship, cur = s.mode === 'orb' && s.p === p, T = G.T, h = p.hue, t = p.t;
  const sc = easeOut(p.born) * (1 + .12 * Math.sin(p.sq * PI * 2) * p.sq), R = p.R * sc, x = p.x, y = p.y;
  // 포획 범위: 점선 + 지금 도는 행성은 안쪽이 살짝 차오른다. cap 이 없는 행성(성도의 노드 그림)은 본체만
  const cr = p.cap ? capOf(p) : 0;
  if (cr) { g.setLineDash([5, 7]); g.lineDashOffset = -T * 14; g.lineWidth = t === 'm' ? 2 : 1.5; g.strokeStyle = hsl(h, 85, 70, (cur ? .55 : p.seen ? .16 : .34) + p.pulse * .4); circle(x, y, cr); g.stroke(); g.setLineDash([]); }
  if (cur && cr) { const f = g.createRadialGradient(x, y, R, x, y, cr); f.addColorStop(0, hsl(h, 90, 65, 0)); f.addColorStop(1, hsl(h, 90, 65, .1)); g.fillStyle = f; circle(x, y, cr); g.fill(); }
  if (R < 2) return;                    // 막 생겨나는 중
  // 빛무리 + 대기 테두리
  const gl = g.createRadialGradient(x, y, R * .6, x, y, R * 2.1);
  gl.addColorStop(0, hsl(h, 90, 60, (t === 'm' ? .2 : .32) + p.pulse * .4)); gl.addColorStop(1, hsl(h, 90, 60, 0)); g.fillStyle = gl; circle(x, y, R * 2.1); g.fill();
  if (t !== 'a') {
    const at = g.createRadialGradient(x, y, R * .86, x, y, R * 1.25);
    at.addColorStop(0, hsl(h, 90, 75, 0)); at.addColorStop(.42, hsl(h, 90, 72, t === 'r' ? .55 : t === 'm' ? .2 : .42)); at.addColorStop(1, hsl(h, 90, 70, 0));
    g.globalCompositeOperation = 'lighter'; g.fillStyle = at; circle(x, y, R * 1.25); g.fill(); g.globalCompositeOperation = 'source-over';
  }
  if (OPS_PLANET_TYPES.includes(t)) { drawOpsPlanet(p, R); return; }   // 블랙쉽 전용 행성은 본체를 따로 그린다
  const G3 = geo(p), M = rotMat(T * G3.sp + p.ph, G3.tilt, G3.lean);
  const RM = rotMat(0, G3.tilt * .6 - .3, -.38);   // 고리는 자전하지 않고, 위에서 살짝 내려다본다(아래쪽 절반이 앞)
  if (t === 'g') gasRing(p, R, RM, false);
  // 본체: 면마다 빛을 받는 로우폴리 구. 적색왜성은 스스로 빛나서 어두운 면이 거의 없다
  drawMesh(G3.mesh, M, x, y, R, i => G3.cols[i], { sort: t === 'a' || G3.sort, edge: G3.edge, ew: Math.max(.5, R * .02), amb: t === 'r' ? .6 : .3, rim: t === 'r' ? .1 : .22, seam: true });
  if (t === 'a') { // 균열: 떠나면 부서진다는 표시
    g.strokeStyle = 'rgba(255,235,200,.6)'; g.lineWidth = 1.2; g.beginPath();
    g.moveTo(x - R * .5, y - R * .3); g.lineTo(x, y + R * .05); g.lineTo(x + R * .45, y - R * .35); g.moveTo(x, y + R * .05); g.lineTo(x + R * .1, y + R * .6); g.stroke();
  } else { // 빛 쪽 가장자리의 얇은 대기 테두리
    g.strokeStyle = hsl(h, 90, 88, t === 'r' ? .3 : .5); g.lineWidth = Math.max(1, R * .04); g.beginPath(); g.arc(x, y, R * 1.01, PI * .95, PI * 1.6); g.stroke();
  }
  if (t === 'g') gasRing(p, R, RM, true);
  if (t === 'r') { // 코로나가 맥동한다
    const pl = .5 + .5 * Math.sin(T * 9 + p.ph), co = g.createRadialGradient(x, y, R, x, y, R * (1.7 + .25 * pl));
    co.addColorStop(0, 'rgba(255,120,90,' + (.3 + .2 * pl) + ')'); co.addColorStop(1, 'rgba(255,120,90,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = co; circle(x, y, R * 2); g.fill(); g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(255,120,90,' + (.35 + .3 * Math.sin(T * 9 + p.ph)) + ')'; g.lineWidth = 2; circle(x, y, R + 4 + 2 * Math.sin(T * 9 + p.ph)); g.stroke();
  }
}
