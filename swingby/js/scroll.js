/* 끌기·관성 스크롤: 손가락을 따라가고, 떼면 속도가 남아 서서히 멈춘다. 휠은 칸마다 속도를 더해 연속으로 돌릴수록 빨라진다.
 * 상점 목록(shop-ui.js)과 성도(map-ui.js)가 같이 쓴다. pos 는 0 ~ max, dir 은 손가락을 아래로 끌 때 pos 가 줄면 -1(목록), 늘면 +1(성도) */
import { clamp } from './util.js';

const FRICTION = 2.3, FLING_MAX = 6500, FLING_GAIN = 1.5, TAP_SLOP = 8;   // 마찰이 작을수록 오래 미끄러진다
export const newScroll = (dir = -1) => ({ pos: 0, vel: 0, tick: 0, d: null, dir });
export function scrollDown(S, x, y) { S.vel = 0; S.d = { x, y, s0: S.pos, moved: false, ly: y, lt: performance.now(), v: 0 }; }
/** 손가락이 움직였다. canDrag 가 false 면 끌기로 판정만 하고 움직이지 않는다(목록 밖에서 시작한 끌기) */
export function scrollMove(S, y, max, canDrag = true) {
  const d = S.d; if (!d) return;
  if (Math.abs(y - d.y) > TAP_SLOP) d.moved = true;
  if (!d.moved || !canDrag) return;
  S.pos = clamp(d.s0 + S.dir * (y - d.y), 0, max);
  const now = performance.now(), dt = (now - d.lt) / 1000;
  if (dt > 0) { d.v = d.v * .55 + (S.dir * (y - d.ly) / dt) * .45; d.ly = y; d.lt = now; }
}
export const scrollWheel = (S, dy) => { S.vel = clamp(S.vel + dy * 4.5, -FLING_MAX, FLING_MAX); };
/** 한 프레임의 관성 */
export function scrollStep(S, max) {
  const now = performance.now(), dt = clamp((now - (S.tick || now)) / 1000, 0, .05); S.tick = now;
  S.pos = clamp(S.pos, 0, max);
  if (S.d && S.d.moved) { S.vel = 0; return; }
  if (Math.abs(S.vel) < 8) { S.vel = 0; return; }
  const nx = S.pos + S.vel * dt;
  S.pos = clamp(nx, 0, max); if (nx < 0 || nx > max) S.vel = 0;
  S.vel *= Math.exp(-dt * FRICTION);
}
/** 손가락을 뗐다: 멈칫하지 않고 뗐으면 속도가 남는다. 거의 움직이지 않았으면(탭) 누른 곳을, 아니면 null 을 돌려준다 (x 가 없으면 취소) */
export function scrollUp(S, x) {
  const d = S.d; S.d = null;
  if (d && d.moved && x != null && performance.now() - d.lt < 120) S.vel = clamp(d.v * FLING_GAIN, -FLING_MAX, FLING_MAX);
  return d && x != null && !d.moved ? d : null;
}
