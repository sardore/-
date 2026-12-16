/* 베일 성운 미궁(maze.js)의 그림: 초신성 충격파가 쓸고 간 성운 먼지 벽과 그 사이의 굽은 회랑.
 * 벽 깊이(maze.js 의 E: 회랑 가장자리에서 벽 속으로 들어간 거리) 하나로 모든 것을 칠한다.
 *  · 먼지: 벽 속은 어두운 먼지가 뒤 하늘을 가린다(구름 무늬로 짙고 옅다)
 *  · 가장자리: 실제 베일 성운처럼 회랑 쪽(충격파 앞)에 이온화된 산소(청록), 한 겹 안쪽에 수소 알파(분홍)가 비켜 빛난다
 *  · 결: 가장자리와 나란히 겹겹이 흐르는 가는 필라멘트가 벽 속으로 들어갈수록 옅어진다(잡음으로 굽이친다)
 *  · 벽 깊은 곳: 옅은 분홍·청록 구름
 * 이 두 장(먼지 · 빛)은 미궁이 생길 때 몇 프레임에 나눠 한 줄씩 픽셀로 칠한다(아래쪽부터, 화면 위 밖에 있는 동안 끝난다).
 * 매 프레임에는 두 장을 얹고, 숨 쉬는 밝기 · 가장자리를 타고 흐르는 빛 · 벽 속에서 반짝이는 별 · 부딪힌 자리의 번쩍임 · 자라며 닫히는 입구 · 출구의 빛만 더 그린다 */
import { G, g, V } from './state.js';
import { TAU, clamp, rnd, W0, lerp } from './util.js';
import { fs } from './stats.js';
import { GIM } from './data.js';
import { sealK } from './maze.js';

/* ---------- 빛 점: 색마다 한 장씩 만들어 돌려 쓴다 ---------- */
const SPR = {};
function sprite(rgb) {
  if (SPR[rgb]) return SPR[rgb];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.16, 'rgba(' + rgb + ',.85)'); gr.addColorStop(.45, 'rgba(' + rgb + ',.22)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return (SPR[rgb] = c);
}
const O3 = '110,245,228', HA = '255,120,160', WH = '255,232,240';
const dot = (c, rgb, x, y, r, a) => { if (a <= .003) return; c.globalAlpha = Math.min(1, a); c.drawImage(sprite(rgb), x - r, y - r, r * 2, r * 2); };

/* ---------- 값 잡음 ---------- */
function noiseOf(seed) {
  const h = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 17.3) * 43758.5453; return v - Math.floor(v); };
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
  return { n, fbm: (x, y) => n(x, y) * .55 + n(x * 2.07, y * 2.07) * .3 + n(x * 4.3, y * 4.3) * .15 };
}

/* ---------- 미리 칠하기 ---------- */
const PAD = 50;
function artOf(M) {
  if (M.art) return M.art;
  const fk = fs(), pad = PAD * fk, vz = W0 / M.view;
  const TS = clamp(V.S * vz * V.DPR, .5, .8), ox = -pad, oy = M.top - pad, ww = M.w + pad * 2, hh = M.bot - M.top + pad * 2;
  const mk = () => { const cv = document.createElement('canvas'); cv.width = Math.ceil(ww * TS); cv.height = Math.ceil(hh * TS); const c = cv.getContext('2d'); return { cv, c, img: c.createImageData(cv.width, 1) }; };
  const art = M.art = { dust: mk(), glow: mk(), TS, ox, oy, ww, hh, row: 0, nz: noiseOf(M.seed), tw: [] };
  art.row = art.dust.cv.height - 1;
  for (let k = 0; k < 400 && art.tw.length < M.cells.length * 3; k++) {   // 벽 속 얕은 곳에 박힌 별
    const x = rnd(0, M.w), y = rnd(M.top, M.bot), e = M.E(x, y);
    if (e > 4 * fk && e < 26 * fk) art.tw.push({ x, y, r: rnd(2, 4.2) * fk, ph: rnd(0, TAU), f: rnd(1.2, 3), col: Math.random() < .45 ? WH : Math.random() < .5 ? O3 : HA });
  }
  return art;
}
/** 한 프레임에 rows 줄씩 아래에서 위로 */
function bake(M, art, rows) {
  const fk = fs(), { TS, ox, oy } = art, W = art.dust.cv.width, D = art.dust.img.data, L = art.glow.img.data, nz = art.nz, k = 1 / fk;
  for (; rows > 0 && art.row >= 0; rows--, art.row--) {
    const py = art.row, wy = oy + (py + .5) / TS;
    for (let px = 0; px < W; px++) {
      const wx = ox + (px + .5) / TS, o = px * 4;
      let r = 0, gg = 0, b = 0, a = 0;
      const sd = M.sd(wx, wy) * k, side = Math.min(wx, M.w - wx) * k;   // 미궁 띠 안쪽 거리 · 필드 옆 벽까지(fk 단위)
      const e = sd > -60 && side > -60 ? Math.min(M.Ec(wx, wy) * k, 60) : 999;   // e: 회랑 가장자리에서 벽 속으로 들어간 거리(fk 단위)
      if (e < 999) {
        const n1 = nz.fbm(wx * .011 * k, wy * .011 * k), n2 = nz.n(wx * .043 * k + 7, wy * .043 * k);
        const out = clamp((sd + 8 + 16 * n1) / 18, 0, 1) * clamp((side + 30 * n2 + 20) / 40, 0, 1), mask = out * out * (3 - 2 * out);   // 미궁 띠 바깥(판정이 없는 곳)에서 구름 끝처럼 들쭉날쭉 옅어진다
        const wall = clamp((e + 2) / 12, 0, 1), ww = wall * wall * (3 - 2 * wall);
        a = lerp(.6, .76 + .22 * n1, ww) * mask;   // 먼지는 뒤 하늘·발밑 행성을 거의 가리고, 회랑도 옅은 먼지 그늘이라 발밑 행성이 비치지 않는다
      }
      if (e > -16 && e < 999) {
        const n1 = nz.fbm(wx * .011 * k, wy * .011 * k), n2 = nz.n(wx * .043 * k + 7, wy * .043 * k);
        const out = clamp((sd + 8 + 16 * n1) / 18, 0, 1) * clamp((side + 30 * n2 + 20) / 40, 0, 1), mask = out * out * (3 - 2 * out);
        const halo = Math.exp(-(((e + 7) / 8) ** 2)) * .22 * n1 * mask;   // 회랑 쪽으로 번지는 옅은 빛
        r += 60 * halo; gg += 170 * halo; b += 165 * halo;
        const n3 = nz.n(wx * .02 * k - 3, wy * .02 * k + 5);   // 가장자리 밝기가 군데군데 끊기고 이어지는 무늬
        const o3 = Math.exp(-(((e + 1) / 3) ** 2)) * (.1 + .9 * n1 * n3) * .8, ha = Math.exp(-(((e - 5) / 5.5) ** 2)) * (.08 + .92 * n2 * (1 - n3 * .5)) * .85;   // 가장자리: 앞쪽 청록 · 안쪽 분홍
        r += (70 * o3 + 190 * ha) * mask; gg += (220 * o3 + 55 * ha) * mask; b += (205 * o3 + 105 * ha) * mask;
        if (e > 0) {
          const st = Math.pow(.5 + .5 * Math.sin(e * .55 + n1 * 14 + n2 * 4), 10) * Math.exp(-e / 22) * Math.min(1, e / 3) * Math.pow(n3, 1.6) * .8, mix = clamp((n2 - .35) / .3, 0, 1);   // 결: 가장자리 가까이 나란히 흐르는 가는 필라멘트, 깊어지면 사라진다
          r += st * lerp(240, 110, mix) * .6 * mask; gg += st * lerp(110, 235, mix) * .6 * mask; b += st * lerp(160, 220, mix) * .6 * mask;
          const n4 = nz.fbm(wx * .006 * k + 11, wy * .006 * k - 4), deep = Math.min(1, e / 26) * Math.pow(n4, 2.2) * 1.5 * mask, dm = clamp((n1 - .4) / .3, 0, 1);   // 깊은 곳: 큰 결의 성운 구름(분홍 ↔ 보라)
          r += deep * lerp(150, 90, dm); gg += deep * lerp(38, 46, dm); b += deep * lerp(92, 140, dm);
        }
      }
      D[o] = 5; D[o + 1] = 3; D[o + 2] = 12; D[o + 3] = a * 255;
      L[o] = Math.min(255, r); L[o + 1] = Math.min(255, gg); L[o + 2] = Math.min(255, b); L[o + 3] = 255;
    }
    art.dust.c.putImageData(art.dust.img, 0, py); art.glow.c.putImageData(art.glow.img, 0, py);
  }
}

/* ---------- 매 프레임 ---------- */
export function drawMaze(top, bot) {
  const M = G.maze; if (!M) return;
  const art = artOf(M), T = G.T, fk = fs(), hw = M.hw;
  if (art.row >= 0) bake(M, art, Math.ceil(52000 / art.dust.cv.width));
  if (M.bot + PAD * fk < top || M.top - PAD * fk > bot) return;
  g.drawImage(art.dust.cv, art.ox, art.oy, art.ww, art.hh);
  g.save(); g.globalCompositeOperation = 'lighter';
  g.globalAlpha = .88 + .12 * Math.sin(T * .55); g.drawImage(art.glow.cv, art.ox, art.oy, art.ww, art.hh);
  // 가장자리를 타고 흐르는 빛: 회랑 양쪽 가장자리를 따라, 다른 회랑과 겹친 곳(가장자리가 아닌 곳)은 건너뛴다
  for (const e of M.edges) {
    if (e.y1 + hw < top - 30 || e.y0 - hw > bot + 30) continue;
    const per = 70 * fk, P = e.pts, sp = (16 + (e.L % 11)) * fk;
    for (const side of [-1, 1]) for (let s = ((T * sp * side + e.L * 3) % per + per) % per; s < e.L; s += per) {
      const f = s / e.L * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l * side, ny = (b.x - a.x) / l * side;
      const x = a.x + nx * a.hw, y = a.y + ny * a.hw;
      if (Math.abs(M.E(x, y)) > 5 * fk) continue;
      const k = Math.sin(Math.PI * s / e.L);
      dot(g, side < 0 ? O3 : HA, x, y, 11 * fk, .26 * k); dot(g, WH, x, y, 3.5 * fk, .3 * k);
    }
  }
  for (const t of art.tw) { if (t.y < top - 10 || t.y > bot + 10) continue; const tw = .5 + .5 * Math.sin(T * t.f + t.ph); dot(g, t.col, t.x, t.y, t.r * (.7 + .5 * tw), .15 + .5 * tw * tw); }
  for (const h of M.hits) { const k = h.t, a = (1 - k) * (1 - k); dot(g, WH, h.x, h.y, (12 + 30 * k) * fk, .6 * a); dot(g, k < .5 ? O3 : HA, h.x, h.y, (20 + 40 * k) * fk, .35 * a); }
  // 출구: 위로 열린 회랑 끝에서 빛이 새어 나온다(세로로 늘린 빛 점)
  const pu = .75 + .25 * Math.sin(T * 2.2), gh = GIM.maze.gap * fk;
  g.globalAlpha = .2 * pu; g.drawImage(sprite(O3), M.vt.x - hw * .7, M.top - gh, hw * 1.4, gh * 1.3);
  dot(g, WH, M.vt.x, M.top + 4 * fk, hw * .5, .3 * pu);
  g.restore();
  drawSeal(M, fk);
}

/* ---------- 입구: 들어선 뒤 양쪽 벽에서 필라멘트가 자라 가운데서 맞물린다 ---------- */
function band(P, i0, i1, o, hw) {
  g.beginPath();
  for (let i = i0; i <= i1; i++) { const p = P[i], k = p.w; g.lineTo(p.x + p.nx * (o + hw) * k, p.y + p.ny * (o + hw) * k); }
  for (let i = i1; i >= i0; i--) { const p = P[i], k = p.w; g.lineTo(p.x + p.nx * (o - hw) * k, p.y + p.ny * (o - hw) * k); }
  g.closePath(); g.fill();
}
function strand(P, i0, i1, amp, lam, ph, dr) {
  g.beginPath();
  for (let i = i0; i <= i1; i++) { const p = P[i], o = (amp * Math.sin(p.s / lam * TAU + ph) + dr) * p.w; i === i0 ? g.moveTo(p.x + p.nx * o, p.y + p.ny * o) : g.lineTo(p.x + p.nx * o, p.y + p.ny * o); }
  g.stroke();
}
function drawSeal(M, fk) {
  const k = sealK(M); if (k <= 0) return;
  const w = M.seal, P = w.pts, n = P.length - 1, m = Math.round(n * k / 2);
  if (m < 1) return;
  const parts = k >= 1 ? [[0, n]] : [[0, m], [n - m, n]], wr = 7 * fk;
  g.save();
  for (const [a, b] of parts) for (const f of [1, .7, .45]) { g.fillStyle = 'rgba(4,2,12,.22)'; band(P, a, b, 0, wr * 1.9 * f); }
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const [a, b] of parts) {
    for (const [o, rgb, al] of [[wr * .7, '70,230,215', .14], [-wr * .6, '255,85,135', .17]]) for (const [f, q] of [[1, .35], [.6, .45]]) { g.fillStyle = 'rgba(' + rgb + ',' + al * q + ')'; band(P, a, b, o, wr * f); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? 'rgba(255,140,176,.4)' : 'rgba(130,242,228,.36)'; g.lineWidth = .8 * fk; strand(P, a, b, wr * (.3 + .1 * i), 40 * fk * (1 + .3 * i), w.seed + i * 1.7, wr * (i - 2.5) * .12); }
  }
  if (k < 1) for (const i of [m, n - m]) { dot(g, WH, P[i].x, P[i].y, wr * 2.2, .8); dot(g, O3, P[i].x, P[i].y, wr * 5, .45); }
  else { const f = clamp((M.sealT - GIM.maze.seal) / .5, 0, 1); if (f < 1) dot(g, WH, P[n >> 1].x, P[n >> 1].y, wr * (3 + 8 * f), .8 * (1 - f)); }
  g.restore();
}
