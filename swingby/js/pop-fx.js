/* 상점 창의 결과 연출: 강화 성공(up) · 등급 상승(grade) · 실패(fail) · 합성(셋이 모여 하나로 → 등급 상승).
 * 큰 그림 자리에서 섬광 · 충격파 · 빛살 · 불꽃이 터지고, 그림이 튕기고 창이 흔들린다. 소리도 여기서 낸다.
 * 장비 강화 · 글로우 강화 · 이펙트 티켓 · 장비 합성 · 이펙트 합성(shop-gear-pop.js)이 같이 쓴다.
 * 그리는 쪽은 그림 자리(x, y)만 넘긴다: popPunch() 그림 크기 배율 · popShake() 창 흔들림 · popHidden() 합성 중 그림 숨김 · drawPopFx(x, y) 연출 */
import { G, V, g } from './state.js';
import { TAU, easeOut } from './util.js';
import { beep, thump, noise } from './audio.js';
import { glintPath } from './draw-fx2.js';
import { poly } from './gfx.js';

/** 종류별 세기: 길이(초) · 빛살 수·길이 · 충격파 수 · 불꽃 수 · 그림 튕김 · 흔들림(px) · 화면 섬광 */
const KIND = {
  up:    { dur: 1,   rays: 10, ray: 130, rings: 2, sparks: 30, punch: .28, shake: 6,  flash: .3 },
  grade: { dur: 1.6, rays: 18, ray: 230, rings: 3, sparks: 64, punch: .45, shake: 13, flash: .85 },
  fail:  { dur: .9,  rays: 0,  ray: 0,   rings: 1, sparks: 16, punch: -.12, shake: 10, flash: .35 }
};
export const MERGE_T = .6;   // 합성: 셋이 모여드는 시간
let F = null;

const rnd = (a, b) => a + Math.random() * (b - a);
/** 불꽃: 사방으로 튀고 공기에 느려지며 떨어진다(fail 은 아래로 흩어지는 파편) */
function mkSparks(k, n) {
  return Array.from({ length: n }, () => {
    const a = k === 'fail' ? rnd(.15, Math.PI - .15) : rnd(0, TAU), v = k === 'fail' ? rnd(60, 180) : rnd(160, k === 'grade' ? 520 : 380);
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - (k === 'fail' ? 40 : 60), l: rnd(.45, k === 'grade' ? 1.3 : .9), s: rnd(1.6, k === 'grade' ? 4.6 : 3.4), gl: Math.random() < .35, r: rnd(0, TAU) };
  });
}
/** 연출을 시작한다. c 지금 색, c2 바뀐 색(등급 상승) */
export function popBurst(k, c, c2 = c) {
  F = { k, t0: G.T, c, c2, sp: mkSparks(k, KIND[k].sparks) };
  if (k === 'up') { thump(320, 90, .16, .45); beep(880, .08); setTimeout(() => beep(1320, .14), 70); noise(.18, .12, 5000, 1500); }
  else if (k === 'grade') { thump(220, 40, .4, .7); noise(.6, .22, 6000, 700); [660, 880, 1100, 1320, 1760].forEach((f, i) => setTimeout(() => beep(f, i === 4 ? .35 : .09, 'triangle', .12), i * 55)); }
  else { thump(150, 45, .3, .6, 'sawtooth'); noise(.3, .2, 900, 150); beep(170, .3, 'sawtooth', .06); }
}
/** 합성: from 의 그림들(draw(x, y, s))이 소용돌이치며 가운데로 모였다가 바뀐 색으로 터진다 */
export function popMerge(from, c, c2) { F = { k: 'merge', t0: G.T, c, c2, from }; beep(420, .5, 'sine', .07); noise(MERGE_T, .1, 400, 3000); }
export const popHidden = () => !!F && F.k === 'merge';
const age = () => G.T - F.t0;
/** 그림 크기 배율: 터질 때 크게 튀었다가 출렁이며 돌아온다 */
export function popPunch() {
  if (!F || F.k === 'merge') return 1;
  const t = age(); return 1 + KIND[F.k].punch * Math.exp(-t * 7) * Math.cos(t * 24);
}
/** 창 흔들림 [dx, dy] */
export function popShake() {
  if (!F) return [0, 0];
  const t = age(), m = F.k === 'merge' ? 3 * t / MERGE_T : KIND[F.k].shake * Math.max(0, 1 - t / .45);
  return [Math.sin(t * 83) * m, Math.cos(t * 67) * m * .6];
}
/** 모여드는 셋: 바깥에서 소용돌이치며 들어오고, 가운데 빛이 차오른다 */
function drawConverge(x, y, t) {
  const k = Math.min(1, t / MERGE_T), e = k * k * k, n = F.from.length;
  g.save(); g.globalCompositeOperation = 'lighter';
  const R = 18 + 60 * k, gl = g.createRadialGradient(x, y, 0, x, y, R); gl.addColorStop(0, 'rgba(255,255,255,' + .9 * k + ')'); gl.addColorStop(.4, F.c2 + 'aa'); gl.addColorStop(1, F.c2 + '00');
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
  g.restore();
  F.from.forEach((draw, i) => {
    const a = -Math.PI / 2 + i * TAU / n + e * 4, r = 120 * (1 - e), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * .8;
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = F.c + '88'; g.lineWidth = 3 * (1 - k) + 1; g.lineCap = 'round';   // 지나온 호(끝이 둥글다)
    g.beginPath(); for (let j = 0; j <= 8; j++) { const aa = a - j * .09, rr = 120 * (1 - Math.max(0, e - j * .03)); j ? g.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr * .8) : g.moveTo(px, py); } g.globalAlpha = .6; g.stroke(); g.restore();
    draw(px, py, .55 * (1 - e * .6));
  });
}
/** 터지는 연출 */
function drawBurst(x, y, t) {
  const K = KIND[F.k], c = F.c2, fail = F.k === 'fail';
  g.save(); g.globalCompositeOperation = 'lighter';
  if (t < .3) { g.fillStyle = fail ? 'rgba(255,60,40,' + (1 - t / .3) * K.flash * .5 + ')' : 'rgba(255,255,255,' + (1 - t / .3) * K.flash * .6 + ')'; g.fillRect(0, 0, V.VW, V.VH); }   // 화면 섬광
  if (!fail && t < .5) { const r = 30 + 90 * easeOut(t / .5), cg = g.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, 'rgba(255,255,255,' + (1 - t / .5) + ')'); cg.addColorStop(.35, c + 'cc'); cg.addColorStop(1, c + '00'); g.fillStyle = cg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }   // 그림 자리 섬광
  if (K.rays) {   // 빛살: 가운데서 멀어질수록 가늘고 옅어진다. 등급 상승은 끝까지 천천히 돈다
    const grow = easeOut(Math.min(1, t / .22)), fade = Math.max(0, 1 - Math.max(0, t - K.dur * .35) / (K.dur * .65)), L = K.ray * grow, rg = g.createRadialGradient(x, y, 8, x, y, L + 1);
    rg.addColorStop(0, 'rgba(255,255,255,' + .9 * fade + ')'); rg.addColorStop(.25, c + Math.round(200 * fade).toString(16).padStart(2, '0')); rg.addColorStop(1, c + '00');
    g.fillStyle = rg; g.beginPath();
    for (let i = 0; i < K.rays; i++) { const an = i * TAU / K.rays + t * .6, l = L * (i % 2 ? .6 : 1), w = i % 2 ? .07 : .11, m = l * .45; g.moveTo(x, y); g.lineTo(x + Math.cos(an - w) * m, y + Math.sin(an - w) * m); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.lineTo(x + Math.cos(an + w) * m, y + Math.sin(an + w) * m); g.closePath(); }   // 연 모양: 끝이 뾰족하다
    g.fill();
  }
  for (let i = 0; i < K.rings; i++) {   // 충격파: 첫 고리는 흰빛, 다음은 바뀐 색 · 지금 색
    const tt = t - i * .09; if (tt <= 0) continue; const e = easeOut(Math.min(1, tt / .6)), a = 1 - Math.min(1, tt / .6);
    g.strokeStyle = i === 0 ? (fail ? 'rgba(255,120,100,' + a + ')' : 'rgba(255,255,255,' + a + ')') : (i === 1 ? c : F.c) + Math.round(a * 255).toString(16).padStart(2, '0');
    g.lineWidth = 2 + 9 * a; poly(x, y, 30 + (fail ? 60 : K.ray * .75) * e, 6, i * .3 + t * .4); g.stroke();
  }
  for (const p of F.sp) {   // 불꽃: 공기에 느려지며(지수) 떨어진다(중력)
    if (t > p.l) continue; const d = (1 - Math.exp(-t * 3)) / 3, px = x + p.vx * d, py = y + p.vy * d + 260 * t * t, a = 1 - t / p.l;
    g.fillStyle = fail ? 'rgba(' + (160 + 60 * a | 0) + ',' + (90 * a | 0) + ',80,' + a + ')' : (p.gl ? 'rgba(255,255,255,' + a + ')' : c + Math.round(a * 255).toString(16).padStart(2, '0'));
    g.beginPath(); if (p.gl && !fail) glintPath(px, py, p.s * 3, p.s * .45, p.r + t * 3); else poly(px, py, p.s * (fail ? 1.3 : 1), fail ? 3 : 4, p.r + t * 6); g.fill();
  }
  g.restore();
}
/** 연출을 그림 자리 (x, y) 에 그린다. 합성은 모인 뒤 등급 상승으로 이어진다 */
export function drawPopFx(x, y) {
  if (!F) return;
  const t = age();
  if (F.k === 'merge') { if (t < MERGE_T) { drawConverge(x, y, t); return; } popBurst('grade', F.c, F.c2); return drawBurst(x, y, 0); }
  if (t > KIND[F.k].dur) { F = null; return; }
  drawBurst(x, y, t);
}
export const popFxEnd = () => { F = null; };
