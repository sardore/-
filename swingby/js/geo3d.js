/* 3D 도형 도우미: 측지 구(icosphere)·다면체 메시, 회전, 정사영, 면 단위 명암.
 * 행성(draw-planet2.js)·별 조각(draw-fx2.js)·보스 표면(boss-art.js)이 같이 쓴다.
 * 카메라는 +z 쪽에서 화면을 본다(z 가 클수록 앞). 빛은 왼쪽 위 앞에서 온다. */
import { g } from './state.js';

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const LIGHT = norm([-.5, -.62, .6]);

/** 측지 구: 정이십면체를 sub 번 쪼갠다. 꼭짓점은 단위 구 위 */
const sphereCache = new Map();
export function icosphere(sub) {
  if (sphereCache.has(sub)) return sphereCache.get(sub);
  const t = (1 + Math.sqrt(5)) / 2;
  let vs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let fs = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < sub; s++) {
    const mid = new Map(), m = (a, b) => {
      const k = a < b ? a + ',' + b : b + ',' + a; if (mid.has(k)) return mid.get(k);
      const A = vs[a], B = vs[b]; vs.push(norm([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2])); mid.set(k, vs.length - 1); return vs.length - 1;
    };
    const nf = [];
    for (const [a, b, c] of fs) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
    fs = nf;
  }
  const mesh = { v: vs, f: fs, c: fs.map(([a, b, c]) => norm([vs[a][0] + vs[b][0] + vs[c][0], vs[a][1] + vs[b][1] + vs[c][1], vs[a][2] + vs[b][2] + vs[c][2]])) };
  sphereCache.set(sub, mesh);
  return mesh;
}

/** 작은 다면체(별 조각용): 꼭짓점과 면(다각형) */
export const SOLIDS = {
  gem: { v: [[0, -1.25, 0], [0, 1.25, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * Math.PI * 2) * .62, 0, Math.sin(i / 6 * Math.PI * 2) * .62])],   // 쌍뿔 결정
    f: Array.from({ length: 6 }, (_, i) => [[0, 2 + i, 2 + (i + 1) % 6], [1, 2 + (i + 1) % 6, 2 + i]]).flat() },
};

/** 회전 행렬: z 축 기울기(tilt) → x 축 기울기(lean) → y 축 자전(spin). 3x3 행 우선 배열 */
export function rotMat(spin, tilt = 0, lean = 0) {
  const cy = Math.cos(spin), sy = Math.sin(spin), cx = Math.cos(lean), sx = Math.sin(lean), cz = Math.cos(tilt), sz = Math.sin(tilt);
  // R = Rz(tilt) · Rx(lean) · Ry(spin)
  const a = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
  const b = [1, 0, 0, 0, cx, -sx, 0, sx, cx];
  const c = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
  return mul(c, mul(b, a));
}
function mul(A, B) {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return r;
}
export const rot = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];

/** 면 하나의 밝기(0~1+): 주변광 + 확산광 + 가장자리 반사광 */
export function shade(n, amb = .2, rim = .35) {
  const d = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  return amb + (1 - amb) * d + rim * Math.pow(1 - Math.max(0, n[2]), 3);
}

/** 색 [r,g,b](0~255) 에 밝기를 곱한 css 문자열 */
export const lit = (c, k, a) => 'rgba(' + Math.min(255, c[0] * k | 0) + ',' + Math.min(255, c[1] * k | 0) + ',' + Math.min(255, c[2] * k | 0) + ',' + (a == null ? 1 : a) + ')';

/** hsl(0~360, 0~100, 0~100) → [r,g,b] */
export function hslRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return 255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p); };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}

/** 3D 값 잡음(-1~1 근처). rough 가 작을수록 큰 덩어리만 남는다: 대륙·줄무늬·용암 무늬에 쓴다. seed 로 행성마다 다르다 */
export function noise3(x, y, z, seed, rough = 1) {
  return (Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 1.7) * Math.sin(z * 3.3 + seed * .6)
    + .55 * rough * Math.sin(x * 6.3 - y * 4.1 + seed * 2.3) * Math.sin(z * 5.7 + x * 2.2 + seed)
    + .3 * rough * Math.sin(y * 11.1 + z * 7.3 + seed * 3.1) * Math.sin(x * 9.7 - seed)) / (1 + .3 * rough);
}

/**
 * 메시를 그린다. mesh.v 꼭짓점(단위), mesh.f 면, M 회전, (x,y,R) 화면 위치와 크기.
 * color(i, n) 은 면 i 의 [r,g,b, emit?, alpha?] — n 은 회전 후 법선. 뒷면은 건너뛴다.
 * sort=true 면 앞뒤 순서로 정렬한다(볼록하지 않은 메시: 울퉁불퉁한 소행성). edge 는 모서리 선 색, seam 은 같은 색으로 면 사이 틈을 메운다(반투명일 때는 겹친 선이 보이므로 메우지 않는다)
 */
const scratch = [];
export function drawMesh(mesh, M, x, y, R, color, { sort = false, amb = .2, rim = .35, edge = null, ew = .6, seam = false, ctx = g, back = false } = {}) {
  const V = mesh.v, n = V.length;
  for (let i = 0; i < n; i++) { const v = V[i]; scratch[i] = rot(M, v); }
  const list = [];
  for (let i = 0; i < mesh.f.length; i++) {
    const f = mesh.f[i], a = scratch[f[0]], b = scratch[f[1]], c = scratch[f[2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nm = norm([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
    if (back ? nm[2] > 0 : nm[2] <= 0) continue;
    let zc = 0; for (const k of f) zc += scratch[k][2];
    list.push({ i, nm, z: zc / f.length });
  }
  if (sort) list.sort((p, q) => p.z - q.z);
  ctx.lineJoin = 'round';
  const bt = faceBatch(ctx, sort), sk = !edge && seam && ctx.globalAlpha === 1;
  for (const { i, nm } of list) {
    const col = color(i, nm); if (!col) continue;
    const k = col[3] ? col[3] + shade(nm, amb, rim) * (1 - col[3]) : shade(nm, amb, rim), s = lit(col, qk(k), col[4]);
    const f = mesh.f[i], pts = [];
    for (const vi of f) pts.push(x + scratch[vi][0] * R, y + scratch[vi][1] * R);
    bt.face(pts, s, edge || (sk ? s : null), edge ? ew : .7);   // seam: 같은 색으로 면 사이 틈을 메운다
  }
  bt.end();
}

/** 면 밝기를 1/32 단계로 맞춘다: 로우폴리라 눈에 띄지 않고, 같은 색 면이 많아져 한 번에 칠할 수 있다 */
export const qk = k => Math.round(k * 32) / 32;
/** 면을 칠하는 붓: 같은 채움·테두리의 면을 한 경로로 모아 fill/stroke 호출 수를 줄인다.
 *  ordered(뒤→앞 순서가 중요한 겹치는 면)면 이웃한 같은 색끼리만 묶고, 아니면(겹치지 않는 앞면) 색마다 다 모은다 */
export function faceBatch(ctx, ordered) {
  const groups = new Map(); let cur = null;
  const draw = gr => { ctx.fillStyle = gr.fill; ctx.fill(gr.path); if (gr.stroke) { ctx.strokeStyle = gr.stroke; ctx.lineWidth = gr.lw; ctx.stroke(gr.path); } };
  return {
    face(pts, fill, stroke, lw) {
      const key = fill + '|' + stroke + '|' + lw;
      let gr = ordered ? (cur && cur.key === key ? cur : null) : groups.get(key);
      if (!gr) { if (ordered && cur) draw(cur); gr = { key, fill, stroke, lw, path: new Path2D() }; if (ordered) cur = gr; else groups.set(key, gr); }
      const P = gr.path; P.moveTo(pts[0], pts[1]); for (let j = 2; j < pts.length; j += 2) P.lineTo(pts[j], pts[j + 1]); P.closePath();
    },
    end() { if (ordered) { if (cur) draw(cur); cur = null; } else { for (const gr of groups.values()) draw(gr); groups.clear(); } }
  };
}

/** 기울어진 고리(가스행성 고리): 띠를 seg 조각으로 나눠 앞쪽(front) 또는 뒤쪽 절반만 한 경로로 채운다(조각 사이 이음선이 없다).
 * 고리는 평면이라 빛을 받는 정도 l 이 하나뿐이다 — color(l) 이 채울 색을 돌려준다 */
export function drawBand(M, x, y, r0, r1, seg, front, color, ctx = g) {
  const nm = rot(M, [0, 1, 0]), l = Math.abs(nm[0] * LIGHT[0] + nm[1] * LIGHT[1] + nm[2] * LIGHT[2]);
  const pt = (a, r) => { const q = rot(M, [Math.cos(a) * r, 0, Math.sin(a) * r]); return [x + q[0], y + q[1]]; };
  ctx.beginPath();
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
    if ((rot(M, [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)])[2] > 0) !== front) continue;
    const p = [pt(a0, r0), pt(a1, r0), pt(a1, r1), pt(a0, r1)];
    ctx.moveTo(p[0][0], p[0][1]); for (let j = 1; j < 4; j++) ctx.lineTo(p[j][0], p[j][1]); ctx.closePath();
  }
  ctx.fillStyle = color(l); ctx.fill('nonzero');
}
