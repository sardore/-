/* 동료 위성(장비 '위성' 칸)의 한 판 동안의 동작: 기체 둘레를 돌며 종류마다 다른 일을 한다. 세기·글은 shop-data.js SAT
 *   grab 수집 드론: 위성이 닿은 별을 대신 줍는다 · aegis 방패 위성: 보스 공격 1회를 막고 다시 충전 · zap 포탑 위성: 보스전에서 몇 초마다 레이저
 *   scout 탐사 위성: 화물 캡슐이 더 자주 뜬다(cargo.js) · air 산소 위성: 보스전 산소가 차오른다 · mine 채굴 위성: 별 조각 획득(shop.js gearTotals 로 합산)
 *   lens 렌즈 위성: 별 하나의 점수가 오른다(player.js grabStar) · anchor 닻 위성: 궤도가 느리게 줄어든다(stats.js decRate)
 * 그림은 장비 아이콘(gear-art.js ART.sat) 그대로, 등급 색. 투명(SHOP.satHide)이면 몸만 안 그리고 기능과 기능 연출(레이저·막기)은 그대로다. 튜토리얼·블랙쉽에는 장비를 쓰지 않으니 위성도 없다 */
import { G, g } from './state.js';
import { TAU } from './util.js';
import { fs } from './stats.js';
import { SAT } from './shop-data.js';
import { SHOP, gearById, gearFx } from './shop.js';
import { grabStar } from './player.js';
import { zapBoss } from './boss.js';
import { drawGearIcon } from './gear-art.js';
import { beep, thump } from './audio.js';
import { sparks, ringFx, popText } from './fx.js';

/** 새 판(progress.js startRun): 장착한 위성 → G.sat. 없으면 null */
export function satRun() {
  const it = gearById(SHOP.gear.on.sat); if (!it) return null;
  const f = gearFx(it);
  return { k: it.k, g: it.g, fn: f.fn, v: f.sat, a: 0, x: 0, y: 0, cd: 0, fire: 0, zap: null };
}
export function satStep(dt) {
  const S = G.sat, s = G.ship; if (!S) return;
  S.a += dt * SAT.spin; const R = SAT.orbit * fs();
  S.x = s.x + Math.cos(S.a) * R; S.y = s.y + Math.sin(S.a) * R;
  if (S.zap) { S.zap.t += dt; if (S.zap.t > .3) S.zap = null; }
  const b = G.boss, bf = b && b.state === 'fight';
  switch (S.fn) {
    case 'grab': { const r = SAT.grab(S.v) * fs(); for (const t of G.stars) if (!t.got && Math.hypot(S.x - t.x, S.y - t.y) < r) grabStar(t); break; }
    case 'aegis': S.cd = Math.max(0, S.cd - dt); break;
    case 'zap':
      if (!bf) { S.fire = 0; break; }
      if ((S.fire += dt) >= SAT.zap.gap) {
        const hit = zapBoss(SAT.zap.dmg(S.v)); if (!hit) break;
        S.fire = 0; S.zap = { t: 0, x: hit.x, y: hit.y };
        beep(1400, .05, 'square', .05); beep(900, .08, 'sawtooth', .03);
      }
      break;
    case 'air': if (bf) G.bo2 = Math.min(G.bo2max, G.bo2 + SAT.air(S.v) * dt); break;
  }
}
/** 보스 공격이 기체에 맞으려 한다(boss-attacks.js hurt): 방패 위성이 충전돼 있으면 막고 true */
export function satBlock(x, y) {
  const S = G.sat, s = G.ship; if (!S || S.fn !== 'aegis' || S.cd > 0) return false;
  S.cd = SAT.aegis(S.v); s.inv = .6;
  ringFx(s.x, s.y, '#bfe4ff', 8, 54, .4, 4); ringFx(s.x, s.y, '#fff', 4, 30, .25, 3); sparks(s.x, s.y, '#bfe4ff', 14, 300, Math.atan2(y - s.y, x - s.x), .9);
  thump(420, 120, .15, .3, 'triangle'); beep(1200, .1, 'triangle', .06);
  popText(s.x, s.y - 26, '막음!', '#bfe4ff', 16);
  return true;
}
/** 렌즈 위성: 별 점수 배율(player.js grabStar) */
export const satStarMul = () => G.sat && G.sat.fn === 'lens' ? 1 + SAT.lens(G.sat.v) / 100 : 1;
/** 닻 위성: 궤도 붕괴 속도 배율(stats.js decRate) */
export const satDecMul = () => G.sat && G.sat.fn === 'anchor' ? 1 - SAT.anchor(G.sat.v) / 100 : 1;
/** 탐사 위성: 화물 캡슐 출현 배율(cargo.js) */
export const satCargoMul = () => G.sat && G.sat.fn === 'scout' ? 1 + SAT.scout(G.sat.v) / 100 : 1;

/** 월드: 위성 몸(투명이면 생략) · 포탑 레이저 · 방패 충전 표시 */
export function drawSatWorld() {
  const S = G.sat; if (!S) return;
  const T = G.T, k = fs(), ready = S.fn === 'aegis' ? 1 - S.cd / SAT.aegis(S.v) : 1;
  if (S.zap) {   // 레이저: 굵은 빛 + 흰 심이 0.3초에 사라진다
    const q = 1 - S.zap.t / .3;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [w, c] of [[7, 'rgba(255,110,80,' + .5 * q + ')'], [2.2, 'rgba(255,240,230,' + q + ')']]) { g.strokeStyle = c; g.lineWidth = w * k * q + .5; g.beginPath(); g.moveTo(S.x, S.y); g.lineTo(S.zap.x, S.zap.y); g.stroke(); }
    g.restore();
  }
  if (SHOP.satHide) return;
  g.save(); g.translate(S.x, S.y);
  if (S.fn === 'aegis' && ready >= 1) { g.strokeStyle = 'rgba(190,228,255,' + (.25 + .2 * Math.sin(T * 5)) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 11 * k, 0, TAU); g.stroke(); }
  g.restore();
  drawGearIcon(S.x, S.y, 8 * k, 'sat', S.g, S.k);
}
