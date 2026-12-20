/* 기체 비행 보정: 보스전·격파 직후의 눈에 안 보이는 안전장치. 둘 다 속도는 그대로 두고 방향만 슬쩍 꺾는다 */
import { G } from './state.js';
import { viewBot } from './camera.js';
import { clamp, angDiff } from './util.js';
import { capOf, fs, arenaK, o2max } from './stats.js';

/** 두 보정 공용 꺾는 세기(rad/s): 기본 + 위험도 u(0~1)² × gain. 보스 충돌 뒤 추락사가 있어 1.3배로 올렸다(net .35→.45 · rescue .6→.8 · gain 4.2→5.5) */
export const STEER = { net: .45, rescue: .8, gain: 5.5 };
/** 안전망이 겨누지 않는 바닥 띠의 높이(아레나 단위): 이보다 아래 행성은 곧 밀려난다 */
const NET_LOW = 200;
/** 속도는 그대로 두고 진행 방향만 want 쪽으로 base + gain·u² 만큼(초당) 꺾는다 */
function steer(s, want, base, u, dt) {
  const v = Math.hypot(s.vx, s.vy), cur = Math.atan2(s.vy, s.vx), r = (base + STEER.gain * u * u) * dt, a = cur + clamp(angDiff(want, cur), -r, r);
  s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v;
}

/** 보스에 부딪히거나(보스전) 독 행성·소형함·넉백 공격에 부딪혀(`s.bumped`, 벽은 제외) 튕긴 비행에만 붙는 눈에 안 보이는 안전망: 아래로 내려가 화면 밑이 가까워질수록 비행 방향을 가장 가까운 행성 쪽으로 슬쩍 꺾는다.
 * 속도는 그대로고 방향만 돌리며, 바닥에서 멀 때는 거의 손대지 않는다. 꺾는 세기는 비행 산소를 쓴 비율에 따라 커진다. 행성에 붙거나 다시 발사하면 꺼진다(s.net) */
export function netAssist(dt) {
  const s = G.ship, K = arenaK(), bot = G.boss ? G.arenaBot : viewBot(), u = clamp((s.y - (bot - 340 * K)) / (300 * K), 0, 1);   // 보스전이 아니면 화면 아래(viewBot)가 바닥
  if (u <= 0 && s.vy <= 0) return;
  // 바닥 가까이의 행성은 고르지 않는다: 곧 화면 밖으로 밀려나 붙어도 함께 떠내려가고, 그쪽으로 꺾으면 기체를 더 아래로 끈다(위쪽에 행성이 없을 때만 가장 높은 행성)
  let best = null, bd = 1e9, top = null;
  for (const p of G.planets) {
    if (p.dead || p.ghost || p.y > bot - 30 * K) continue;
    if (!top || p.y < top.y) top = p;
    if (p.y > bot - NET_LOW * K) continue;
    const d = Math.hypot(p.x - s.x, p.y - s.y) - capOf(p);
    if (d < bd) { bd = d; best = p; }
  }
  best = best || top; if (!best) return;
  steer(s, Math.atan2(best.y - s.y, best.x - s.x), STEER.net, u, dt);
}

/** 눈에 안 보이는 구조(보스 격파 직후): 행성이 없는 곳으로 날아가 산소가 다 닳거나 화면 밖으로 사라지지 않도록,
 * 지금 항로가 어느 행성의 포획 범위도 지나지 않으면 비행 방향을 가까운 행성 쪽으로 슬쩍 꺾는다. 속도는 그대로고, 시간이 갈수록 조금씩 더 꺾는다.
 * 꺾는 세기는 비행 산소를 쓴 비율에 따라 커진다. 행성에 붙거나 다시 발사하면 꺼진다(s.net) */
export function rescueAssist(dt) {
  const s = G.ship, v = Math.hypot(s.vx, s.vy); if (v < 1) return;
  const pad = s.net ? 2.5 : 0, u = clamp((s.air + pad) / (o2max() + pad), 0, 1);   // 비행 시간(산소)을 쓴 비율: 많이 쓸수록 더 꺾는다
  const hx = s.vx / v, hy = s.vy / v, cur = Math.atan2(s.vy, s.vx), look = 420 * fs();
  let best = null, bc = 1e9;
  for (const p of G.planets) {
    if (p.dead || p.ghost || p === s.last) continue;
    const dx = p.x - s.x, dy = p.y - s.y, along = dx * hx + dy * hy, cap = capOf(p);
    if (along > 0 && along < look && Math.abs(dx * hy - dy * hx) < cap * .8) return;   // 이미 붙을 항로다
    const c = Math.hypot(dx, dy) - cap + 180 * Math.abs(angDiff(Math.atan2(dy, dx), cur)) * fs();   // 가깝고 진행 방향에 가까운 행성을 고른다
    if (c < bc) { bc = c; best = p; }
  }
  if (!best) return;
  steer(s, Math.atan2(best.y - s.y, best.x - s.x), STEER.rescue, u, dt);
}
