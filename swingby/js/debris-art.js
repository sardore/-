/* 우주 잔해 스프라이트: 작은 3D 모형을 빛을 받게 칠해 여러 각도로 미리 그려 둔다(무한 모드 심연 배경, draw-theme-deep.js).
 * 종류: 바위(현무암·녹슨 철·탄소질·모래빛) · 얼음 덩이(반투명) · 선체 판(칠이 벗겨진 판, 불 켜진 창) · 위성(금박 몸통과 태양전지판) ·
 *       철골 트러스 · 부서진 함선 통(창문 불빛이 남은 원통 조각). 모형은 면 목록 { p: [[x,y,z]…], c: [r,g,b], e: 발광 0~1, a: 불투명도 }.
 * 그리기: 면을 깊이 순서로 칠하고(뒤 → 앞), 면 법선과 빛(왼쪽 위 앞)으로 밝기, 반사광, 뒤쪽 푸른 테두리 빛을 얹는다.
 * 한 변형을 FR 각도로 한 줄 스프라이트에 굽고, 처음 쓸 때 프레임마다 하나씩 만든다(첫 장면이 끊기지 않게) */
import { TAU, h01 } from './util.js';
import { keep } from './sprite-keep.js';
import { noise3 } from './geo3d.js';

export const FR = 16, CELL = 88, BLUR = 2.2;   // 각도 수 · 칸 크기(px, 모형 반지름 1 → CELL*.36)
const L = norm([-.55, -.6, .58]), RIM = norm([.5, .35, -.4]);
function norm(v) { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---------- 모형 도우미 ---------- */
/** 상자: 가운데 c, 반 크기 s, 면마다 색(col(면 번호 0~5)) */
function box(F, c, s, col, e = 0) {
  const [x, y, z] = c, [a, b, d] = s, P = (i, j, k) => [x + i * a, y + j * b, z + k * d];
  [[P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)],
    [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)]]
    .forEach((p, i) => F.push({ p, o: c, c: typeof col === 'function' ? col(i) : col, e: typeof e === 'function' ? e(i) : e }));
}
/** 울퉁불퉁한 덩이: 정이십면체를 잘게 나눠 잡음으로 부풀린다 */
function lump(F, seed, sq, pal, vein, o = {}) {   // vein 무늬 면 색 · o: a 불투명도 · off 가운데 · sc 크기 · ve 무늬 발광 · vk 무늬 문턱 · amp 울퉁불퉁함 · rc 뒤쪽 테두리 빛 색
  const { a = 1, off = [0, 0, 0], sc = 1, ve = .55, vk = .86, amp = .5, rc } = o;
  const t = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const mid = new Map(), m = (i, j) => { const k = i < j ? i + ',' + j : j + ',' + i; if (!mid.has(k)) { v.push(norm(v[i].map((c, n) => (c + v[j][n]) / 2))); mid.set(k, v.length - 1); } return mid.get(k); };
  f = f.flatMap(([i, j, k]) => { const a2 = m(i, j), b2 = m(j, k), c2 = m(k, i); return [[i, a2, c2], [j, b2, a2], [k, c2, b2], [a2, b2, c2]]; });
  v = v.map(p => { const r = (1.22 - amp + amp * noise3(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6, seed, .7)) * sc; return [off[0] + p[0] * r * sq[0], off[1] + p[1] * r * sq[1], off[2] + p[2] * r * sq[2]]; });
  f.forEach((q, i) => { const c = v[q[0]], n = noise3(c[0] * 3, c[1] * 3, c[2] * 3, seed + 7, 1); const vn = vein && n > vk && h01(i + seed * 3) > .5; F.push({ p: q.map(k => v[k]), c: vn ? vein : pal[Math.min(pal.length - 1, Math.max(0, Math.floor((n * .5 + .5 + h01(i + seed) * .25) * pal.length)))], e: vn ? ve : 0, a, rc }); });
}
/** 원통 조각: 반지름 r, 길이 h(z 축), 각 a0~a1 만 남은 껍데기 + 안쪽 */
function tube(F, r, h, a0, a1, n, col, win) {
  for (let i = 0; i < n; i++) {
    const u0 = a0 + (a1 - a0) * i / n, u1 = a0 + (a1 - a0) * (i + 1) / n, cut = h * (.5 + .5 * h01(i * 7.3)), P = (u, z, rr) => [Math.cos(u) * rr, Math.sin(u) * rr, z];
    for (let j = 0; j < 3; j++) {
      const z0 = -h + j * 2 * h / 3, z1 = Math.min(cut, z0 + 2 * h / 3); if (z1 <= z0) continue;
      const w = win && j === 1 && i % 2 === 0;
      F.push({ p: [P(u0, z0, r), P(u1, z0, r), P(u1, z1, r), P(u0, z1, r)], o: [0, 0, (z0 + z1) / 2], c: w ? [255, 200, 120] : col[(i + j) % col.length], e: w ? (h01(i + 31) > .35 ? .95 : .2) : 0 });
      F.push({ p: [P(u1, z0, r * .86), P(u0, z0, r * .86), P(u0, z1, r * .86), P(u1, z1, r * .86)], o: P((u0 + u1) / 2, (z0 + z1) / 2, r * 2), c: [40, 42, 52], e: 0 });   // 안쪽 벽
    }
  }
}

/* ---------- 변형 ---------- */
const ROCKS = [[[52, 52, 58], [72, 70, 74], [96, 92, 94], [124, 118, 116]], [[74, 42, 30], [108, 62, 40], [140, 86, 56], [170, 120, 84]], [[30, 34, 46], [46, 52, 70], [66, 74, 96], [96, 104, 128]], [[110, 92, 70], [140, 120, 92], [170, 150, 116], [200, 184, 150]]];
const VEIN = [[255, 200, 90], [120, 230, 220], [255, 120, 80], [200, 160, 255]];
const KBO = [   // [톨린 빛깔(어두움 → 밝음), 드러난 얼음]
  [[[70, 34, 28], [104, 52, 38], [140, 76, 52], [170, 104, 76]], [226, 214, 206]],
  [[[86, 44, 30], [126, 66, 42], [160, 96, 62], [188, 132, 96]], [236, 228, 220]],
  [[[60, 38, 40], [92, 58, 56], [126, 84, 72], [158, 118, 98]], [214, 220, 232]],
  [[[96, 52, 36], [138, 80, 52], [176, 116, 78], [204, 150, 112]], [240, 236, 226]]
];
export const KBO_FROM = 15;   // VARIANTS 에서 카이퍼 천체가 시작하는 자리(바위 4·얼음 2·판 3·위성 2·철골 2·통 2 = 15)
export const VARIANTS = [
  ...ROCKS.map((pal, i) => ({ k: 'rock', make: F => lump(F, 11 + i * 5, [1, .78 + .1 * i, .9 - .08 * i], pal, VEIN[i]) })),
  { k: 'ice', make: F => lump(F, 41, [1.15, .6, .75], [[150, 200, 230], [180, 225, 245], [215, 240, 255], [240, 250, 255]], null, { a: .78 }) },
  { k: 'ice', make: F => lump(F, 53, [.7, 1.2, .7], [[120, 170, 220], [160, 205, 240], [200, 230, 255]], [255, 255, 255], { a: .72 }) },
  ...[[[214, 216, 222], [230, 110, 50]], [[40, 60, 110], [200, 200, 210]], [[120, 70, 50], [180, 150, 90]]].map((pc, v) => ({ k: 'plate', make: F => {   // 선체 판: 겹친 판 둘, 이음 띠, 몇몇 창은 아직 불이 켜져 있다
    box(F, [0, 0, 0], [1, .62, .08], i => i < 2 ? pc[0] : [60, 62, 70]);
    box(F, [.35, -.1, .12], [.5, .4, .05], i => i < 2 ? pc[1] : [70, 70, 78]);
    for (let w = 0; w < 4; w++) box(F, [-.7 + w * .28, .38, .1], [.08, .1, .03], [255, 210, 140], h01(w + v * 9) > .4 ? .95 : .1);
    box(F, [-.95, -.3, 0], [.08, .45, .12], [48, 50, 58]);   // 찢어진 골조
  } })),
  ...[[220, 170, 60], [200, 200, 210]].map((body, v) => ({ k: 'sat', make: F => {   // 위성: 금박 몸통, 양쪽 태양전지판(칸마다 푸른빛이 다르다), 안테나
    box(F, [0, 0, 0], [.32, .32, .4], i => i % 2 ? body : body.map(c => c * .8));
    for (const sd of [-1, 1]) for (let c = 0; c < 3; c++) box(F, [sd * (.55 + c * .32), 0, 0], [.15, .5, .02], i => i < 2 ? (c % 2 ? [40, 70, 150] : [60, 100, 190]) : [150, 150, 160], i => i < 2 ? .12 : 0);
    box(F, [0, 0, .62], [.03, .03, .24], [210, 210, 220]); box(F, [0, 0, .9], [.16, .16, .03], [230, 230, 236]);
    if (v) box(F, [.2, .2, -.5], [.05, .05, .1], [255, 90, 70], .9);   // 남은 표시등
  } })),
  ...[[150, 156, 170], [190, 150, 60]].map(col => ({ k: 'girder', make: F => {   // 철골 트러스: 세 기둥과 사선 버팀대, 한쪽 끝이 휘었다
    for (const [y, z] of [[-.18, -.12], [.18, -.12], [0, .18]]) box(F, [0, y, z], [1.1, .035, .035], col);
    for (let i = 0; i < 7; i++) { const x = -1 + i * .33; box(F, [x, 0, 0], [.025, .2, .03], col.map(c => c * .85)); box(F, [x + .16, 0, .03], [.17, .02, .02], col.map(c => c * .7)); }
    box(F, [1.2, .25, -.12], [.2, .035, .035], col.map(c => c * .9));
  } })),
  ...[[[120, 124, 136], [96, 100, 112]], [[150, 120, 100], [110, 90, 80]]].map(col => ({ k: 'tube', make: F => { tube(F, .55, .9, .3, 4.9, 12, col, true); for (let i = 0; i < 3; i++) box(F, [Math.cos(1 + i * 1.6) * .6, Math.sin(1 + i * 1.6) * .6, -.2 + i * .3], [.05, .05, .5], [90, 92, 104]); } })),
  // 카이퍼 띠 천체(draw-theme.js kuiper): 톨린으로 붉게 탄 얼음 덩이. 군데군데 하얀 얼음이 드러나고, 둘은 아로코스처럼 두 덩이가 붙은 접촉 쌍성
  ...KBO.map(([pal, ice], i) => ({ k: 'kbo', make: F => {
    const o = { ve: 0, vk: .45, amp: .2, rc: [255, 150, 110] };   // 매끈한 편이고, 뒤쪽 테두리는 태양 빛이 아닌 붉은 먼지 빛
    if (i % 2) { lump(F, 71 + i * 4, [1, .85, .8], pal, ice, { ...o, off: [-.34, 0, 0], sc: .66 }); lump(F, 73 + i * 4, [1, .9, .85], pal, ice, { ...o, off: [.36, .04, 0], sc: .5 }); }
    else lump(F, 71 + i * 4, [1.1, .8 + .08 * i, .85], pal, ice, o);
  } }))
];

/* ---------- 굽기 ---------- */
function render(ctx, F, M, cx, cy, R) {
  const T = F.map(f => {
    const p = f.p.map(q => [M[0] * q[0] + M[1] * q[1] + M[2] * q[2], M[3] * q[0] + M[4] * q[1] + M[5] * q[2], M[6] * q[0] + M[7] * q[1] + M[8] * q[2]]);
    let n = norm(cross(sub(p[1], p[0]), sub(p[2], p[0]))); const zc = p.reduce((s, q) => s + q[2], 0) / p.length;
    const o = f.o ? [M[0] * f.o[0] + M[1] * f.o[1] + M[2] * f.o[2], M[3] * f.o[0] + M[4] * f.o[1] + M[5] * f.o[2], M[6] * f.o[0] + M[7] * f.o[1] + M[8] * f.o[2]] : [0, 0, 0];
    const ctr = sub(p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length, s[2] + q[2] / p.length], [0, 0, 0]), o);
    if (n[0] * ctr[0] + n[1] * ctr[1] + n[2] * ctr[2] < 0) n = n.map(c => -c);   // 기준점(상자 가운데·원통 축)에서 바깥을 향하게
    return { f, p, n, z: zc };
  }).sort((a, b) => a.z - b.z);
  ctx.lineJoin = 'round';
  for (const { f, p, n } of T) {
    const face = n[2] > 0 ? 1 : .45, dif = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
    const h = norm([L[0], L[1], L[2] + 1]), spec = Math.pow(Math.max(0, n[0] * h[0] + n[1] * h[1] + n[2] * h[2]), 18) * .6, rim = Math.max(0, n[0] * RIM[0] + n[1] * RIM[1] - n[2] * RIM[2]) * .35;
    const k = (.16 + .95 * dif) * face, e = f.e || 0;
    const col = f.c.map((c, i) => Math.min(255, c * (k * (1 - e) + e * 1.15) + 255 * spec + (f.rc || [90, 140, 255])[i] * rim) | 0);
    ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(cx + q[0] * R, cy + q[1] * R) : ctx.moveTo(cx + q[0] * R, cy + q[1] * R)); ctx.closePath();
    ctx.fillStyle = 'rgba(' + col + ',' + (f.a ?? 1) + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(' + col + ',' + (f.a ?? 1) * .9 + ')'; ctx.lineWidth = .6; ctx.stroke();
    if (e > .5) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const c0 = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), gl = ctx.createRadialGradient(cx + c0[0] * R, cy + c0[1] * R, 0, cx + c0[0] * R, cy + c0[1] * R, R * .16); gl.addColorStop(0, 'rgba(' + f.c + ',' + .3 * e + ')'); gl.addColorStop(1, 'rgba(' + f.c + ',0)'); ctx.fillStyle = gl; ctx.fillRect(cx + c0[0] * R - R * .16, cy + c0[1] * R - R * .16, R * .32, R * .32); ctx.restore(); }   // 불빛 번짐
  }
}
const rotM = (a, ax) => {   // 축 ax 둘레로 a 만큼
  const [x, y, z] = ax, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
};
const SPR = [];
/** 변형 vi 의 스프라이트(없으면 하나씩 만든다: 한 프레임에 하나) */
let madeThisFrame = -1;
export function sprite(vi, frameNo) {
  if (SPR[vi] && SPR[vi].ok()) return SPR[vi].c;   // 폰에서 그림만 비면 다시 굽는다(sprite-keep.js)
  if (madeThisFrame === frameNo) return null;
  madeThisFrame = frameNo;
  const V = VARIANTS[vi], F = []; V.make(F);
  const c = document.createElement('canvas'); c.width = CELL * FR; c.height = CELL; const ctx = c.getContext('2d');
  const ax = norm([h01(vi + 900) - .5, h01(vi + 901) - .5, .6 + h01(vi + 902)]), tilt = rotM(.6 + vi * .4, norm([1, .3, 0]));
  for (let i = 0; i < FR; i++) {
    const A = rotM(i / FR * TAU, ax), M = [0, 1, 2].flatMap(r => [0, 1, 2].map(cc => A[r * 3] * tilt[cc] + A[r * 3 + 1] * tilt[3 + cc] + A[r * 3 + 2] * tilt[6 + cc]));
    render(ctx, F, M, i * CELL + CELL / 2, CELL / 2, CELL * .36);
  }
  const out = document.createElement('canvas'); out.width = c.width; out.height = c.height; const ox = out.getContext('2d');
  ox.filter = 'blur(' + BLUR + 'px)'; ox.drawImage(c, 0, 0);   // 배경임이 드러나게 초점을 흐린다(크게 그리는 가까운 층일수록 더 흐려 보인다)
  SPR[vi] = { c: out, ok: keep(out) };
  return out;
}
