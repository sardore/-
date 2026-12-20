/* 기체가 보스·독 행성 같은 "맞서는 몸"에 부딪혔을 때의 공통 계산: 충돌 피해와 튕겨 나가기 */
import { G } from './state.js';
import { ramMul, shipR, spd, curDef } from './stats.js';

export const DASH_MIN = 1.15;                       // 이 배율을 넘으면 "돌격 중"
export const isDashing = () => G.ship.boost > DASH_MIN;
/** 돌격이 셀수록 충돌이 아프다 */
const dashMul = () => isDashing() ? 1 + curDef().pow * (G.ship.boost - 1) : 1;   // 돌진형 기체는 계수가 더 크다

/** 충돌 한 번의 피해: 기본 26 × 충돌 능력치 × 돌격 보너스 × 호출한 쪽의 추가 배율(콤보·열기 등), ±10% 흔들림 */
export const impactDamage = (extra = 1) => Math.round(26 * ramMul() * dashMul() * extra * (.9 + Math.random() * .2));

/** 도는 기체를 궤도에서 떼어 (vx, vy) 로 날려 보낸다(분화구 용암 줄기·폭발 행성). 잠깐 무적이고 출발 행성에 바로 다시 붙지 않는다 */
export function flingShip(vx, vy) {
  const s = G.ship;
  s.mode = 'free'; s.vx = vx; s.vy = vy; s.last = s.p; s.air = 0; s.fallT = .4; s.boost = 1;
  s.charging = false; s.charge = 0; s.gd = 0; s.gSkip = null; s.net = false; s.bumped = true; s.inv = .4;
}
/** 법선 (nx, ny) 으로 기체를 반사시키고 몸 바깥(중심 (cx, cy)에서 reach 만큼)으로 옮긴다. 속도는 minSpeed 밑으로 떨어지지 않는다 */
export function bounceShip(cx, cy, nx, ny, reach, minSpeed) {
  const s = G.ship; s.gd = 0; endWorm(s);   // 무엇에든 튕기면 웜홀 비행은 끝난다(출구만 붙잡던 제한이 풀린다)
  const dot = s.vx * nx + s.vy * ny, vx = s.vx - 2 * dot * nx, vy = s.vy - 2 * dot * ny;
  const len = Math.hypot(vx, vy) || 1, v = Math.max(minSpeed, len * .85);
  s.vx = vx / len * v; s.vy = vy / len * v; s.x = cx + nx * reach; s.y = cy + ny * reach;
}
/** 웜홀로 쏘아진 비행을 끝낸다: 다시 아무 행성이나 붙잡을 수 있다 */
export function endWorm(s = G.ship) { s.worm = false; s.wormTo = null; }
/** 단단한 몸(외피 회랑의 벽·보스의 방어막)에 날다 닿았다: 튕겨 나오고, 바닥 쪽으로 서서히 끌려가는 안전망이 켜진다(assist.js) */
export function bumpOff(cx, cy, nx, ny, reach) {
  const s = G.ship; s.bumped = true; s.last = null;
  bounceShip(cx, cy, nx, ny, reach, bounceSpeed());
}
/** 몸 표면에서 기체가 놓일 거리 */
export const standoff = (bodyR, gap) => bodyR + shipR() + gap;
export const bounceSpeed = (mul = 1) => spd() * .75 * mul;
