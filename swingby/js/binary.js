/* 쌍성의 춤: 두 행성이 공통 중심을 큰 원으로 마주 돌다가, 점점 가까워지며 빨라져(처프) 끝내 부딪혀 터진다.
 * 특수 행성 'binary'(special.js)와 V1309 전갈자리의 패턴 'dance'(star-dance.js)가 같은 장치를 쓴다. 그림은 draw-binary.js
 *   간격은 중력파 나선처럼 D(t) = D0·((tc − t)/tc)^¼ 로 줄고(끝에 갈수록 급격히), 각속도는 케플러처럼 ω ∝ D^−1.5 로 빨라진다.
 *   두 행성 사이가 (R1 + R2)·merge 이하가 되면 합쳐지며 터진다. */
import { G } from './state.js';
import { TAU, rnd } from './util.js';
import { fs } from './stats.js';
import { burst, sparks, ringFx, shakeAdd, flashScreen, punch, hitstop } from './fx.js';
import { beep, thump, noise, vibe } from './audio.js';

export const DANCE = {
  w0: .85,       // 처음 각속도(rad/s)
  tc: 8,         // 시작부터 합쳐질 때까지(초)
  merge: .5,     // 두 행성 중심 거리가 (R1+R2)·merge 이하면 합쳐진다
  wmax: 9,       // 각속도 상한
  trail: .7,     // 빛 꼬리가 남는 시간(초)
  blast: 125     // 폭발 반지름(fk 배)
};

/** 두 행성 a·b 로 쌍을 만든다. 중심 (cx, cy), 중심에서 각 행성까지 D. o 로 tc·w0·색을 바꾼다 */
export function mkPair(a, b, cx, cy, D, o = {}) {
  const q = { a: [a, b], cx, cy, D0: D, D, ph: o.ph ?? rnd(0, TAU), dir: o.dir ?? (Math.random() < .5 ? 1 : -1), w0: o.w0 || DANCE.w0, tc: o.tc || DANCE.tc,
    t: o.start ? 0 : -1, tr: [[], []], tick: 0, done: false, cols: o.cols || ['#ffd27a', '#8ec0ff'] };
  placePair(q); return q;
}
/** 지금 간격·각도대로 두 행성을 놓는다 */
export function placePair(q) {
  const [a, b] = q.a, c = Math.cos(q.ph), s = Math.sin(q.ph);
  a.x = q.cx + c * q.D; a.y = q.cy + s * q.D; b.x = q.cx - c * q.D; b.y = q.cy - s * q.D;
}
/** 0(막 시작) ~ 1(합쳐지기 직전): 얼마나 조여 들었는가 */
export const pairF = q => q.t < 0 ? 0 : Math.min(1, q.t / q.tc);
/** 합쳐질 간격 */
const mergeD = q => (q.a[0].R + q.a[1].R) * DANCE.merge / 2;

/** 한 프레임: 돌리고 조이고 빛 꼬리를 남긴다. 합쳐질 때가 되면 true */
export function stepPair(q, dt) {
  if (q.done) return false;
  if (q.t >= 0) {
    q.t += dt;
    const k = Math.max(0, (q.tc - q.t) / q.tc);
    q.D = Math.max(mergeD(q), q.D0 * Math.pow(k, .25));
    // 조여 드는 소리: 남은 시간이 줄수록 째깍이 빨라지고 높아진다(처프)
    q.tick -= dt;
    if (q.tick <= 0) { const f = pairF(q); q.tick = .07 + .5 * Math.pow(1 - f, 1.6); beep(300 + 1100 * f * f, .035, 'triangle', .02 + .03 * f); }
  }
  const w = Math.min(DANCE.wmax, q.w0 * Math.pow(q.D0 / q.D, 1.5));
  q.ph += q.dir * w * dt;
  placePair(q);
  const T = G.T;
  q.a.forEach((p, i) => {
    const tr = q.tr[i]; tr.push({ x: p.x, y: p.y, t: T });
    while (tr.length && T - tr[0].t > DANCE.trail) tr.shift();
  });
  if (q.t >= 0 && q.D <= mergeD(q) + .5) { q.done = true; return true; }
  return false;
}

/** 합쳐지며 터지는 연출(판정은 부르는 쪽이 한다). 중심 좌표를 돌려준다 */
export function pairBlast(q, big = 1) {
  const fk = fs(), x = q.cx, y = q.cy, R = DANCE.blast * fk * big, [c1, c2] = q.cols;
  // 눈부신 섬광 → 흰 충격파 → 금빛·푸른 두 겹 고리 → 오래 남는 성운 껍질
  ringFx(x, y, '#ffffff', 6 * fk, R * 1.15, .32, 9);
  G.fxr.push({ x, y, c: c1, r0: 10 * fk, r1: R * 1.9, t: -.06, dur: .75, w: 6 });
  G.fxr.push({ x, y, c: c2, r0: 10 * fk, r1: R * 1.45, t: -.12, dur: .6, w: 4 });
  G.fxr.push({ x, y, c: c1, r0: R * .3, r1: R * 1.25, t: 0, dur: 1.8, w: 14, fill: .22 });
  burst(x, y, c1, 46, 460); burst(x, y, c2, 30, 380); burst(x, y, '#fff', 22, 260);
  sparks(x, y, '#fff', 26, 640, 0, Math.PI);
  for (let i = 0; i < 22; i++) {   // 금빛 r-과정 알갱이: 천천히 퍼지며 오래 남는다
    const an = i / 22 * TAU + rnd(-.08, .08), v = rnd(70, 120) * fk;
    G.parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 0, l: rnd(1.2, 1.8), c: i % 3 ? c1 : '#fff2c8', s: rnd(3, 4.5) });
  }
  q.tr = [[], []];
  hitstop(.07); punch(.08); shakeAdd(17 * big); flashScreen(.42, '#fff4dc'); vibe([50, 30, 90]);
  thump(48, 18, 1, .55); noise(1.2, .38, 3400, 120); beep(1600, .25, 'sine', .05);
  return { x, y, R };
}
