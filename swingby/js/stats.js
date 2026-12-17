/* 퍼센트 능력치 → 실제 게임 수치 변환. 규칙을 이 파일 하나에 모아 둔다.
 *   spd 비행·궤도 속도 ×  · ram 충돌 피해 ×  · grav 행성 포획 링 폭·별 수집 범위 ×  · decay 궤도 붕괴 ÷
 *   o2 비행 시간·보스전 산소 ×  · mult 점수 ×  · shield 개수
 *   장비 부가능력(%, 기본 0): guard 보스 공격 피해 − · shard 별 조각 획득 + */
import { G, hereZone } from './state.js';
import { W0, TAU } from './util.js';
import { SHIPS } from './ships.js';
import { PLANET_DEC, BIOMES, BOSS_MUL, GUARD_CAP, FIELD, MAP, STAGE_PRESS } from './data.js';
import { endlessGrav } from './endless.js';
import { fleetBonus } from './ops-data.js';

const pct = k => G.stats[k] / 100;

export const curDef = () => SHIPS[G.shipId];
/** 지형 배율: 필드가 넓어질수록 행성·기체·속도가 같이 조금씩 커져 체감 속도·난이도는 그대로 둔다 */
export const fs = () => Math.sqrt(G.w / W0);
/** 행성에 붙을 때의 최소 궤도 반지름. 한가운데로 파고들어도 이만큼은 바깥에서 돌게 한다 */
export const minOrbit = p => p.R + 20 * fs();
/** 아레나 배율(선형): 필드 폭 ÷ 기본 폭. 거리·길이처럼 필드 전체에 걸치는 값에 쓴다. 크기 배율은 fs() */
export const arenaK = () => G.w / W0;
export const shipR = () => (7 + (G.tier - 1) * 1.6) * fs();                 // 기체 충돌 반경

/** 장비를 감안한 강화 단계: 성도 노드 단계(튜토리얼·블랙쉽은 장비를 쓰지 않으니 1, 안개는 TON 618 과 같은 단계).
 *  보스 강화 배율(BOSS_GEAR)은 표 끝(12)에서 멈추고, 스테이지 견제(STAGE_PRESS)는 단계마다 그대로 이어진다 */
const TIER_TOP = MAP.find(n => n.kind === 'hole').tier;
export const gearTier = () => G.tuto || G.ops ? 1 : Math.min(MAP[G.node].tier, TIER_TOP);
/** 스테이지 견제 배율(data-boss.js STAGE_PRESS): 보스전 밖에서 단계마다 조금씩 */
const press = k => G.boss ? 1 : 1 + STAGE_PRESS[k] * (gearTier() - 1);
/** 진행에 따라 오르는 난이도(궤도 속도·붕괴 속도)의 반영 비율.
 * 일반 항해는 이 스테이지에서 보스 2 를 쓰러뜨린 뒤로 한 보스마다 17%p 씩 줄어 44% 까지 내려오고, 블랙쉽은 처음부터 훨씬 완만하게 오른다 */
const runKills = () => G.tuto || G.ops ? G.kills : G.kills - MAP[G.node].stage;
const relief = () => runKills() < 2 ? 1 : Math.max(.44, 1 - .17 * (runKills() - 1));
const rampSpd = () => G.ops ? Math.min(G.hops * 1.4, 80) : Math.min(G.hops * 3, 165) * relief();
const rampDec = () => G.ops ? Math.min(G.hops * .07, 4) : Math.min(G.hops * .22, 9) * relief();
const baseSpd = () => (235 + rampSpd()) * fs();
export const spd = () => baseSpd() * pct('spd') * press('spd');     // 비행 속도
export const orbSpd = () => baseSpd() * press('orb');  // 궤도 회전 속도: 속도 능력치의 영향을 받지 않는다
/** 포획 범위 배율. 인력이 높을수록 효과가 줄어든다: 너무 넓으면 원하는 행성을 고를 수 없어 오히려 답답해진다 */
const RING_KNEE = 1.5, RING_SLOPE = .4, ORBIT_MAX = 1.45;
const ringMul = () => { const g = pct('grav'); return g <= RING_KNEE ? g : RING_KNEE + (g - RING_KNEE) * RING_SLOPE; };
/** 급감광(star-tricks.js s_fade)으로 줄어든 포획 폭 배율, 평소 1 */
/** 행성의 포획 범위. TON 618 을 잡은 뒤(무한 모드)에는 진행도에 비례해 인력이 줄고, 급감광(star-tricks.js)이 걸리면 잠깐 줄지만, 궤도로 돌 최소한의 폭(minOrbit 근처)은 남는다 */
/** 행성 p 가 지대 효과 k(data.js FIELD) 를 받는가: 그 지대 행성이고 보스전이 아닐 때 */
const fieldOn = (p, k) => !G.boss && BIOMES[p.z] && BIOMES[p.z].field === k;
/** 초거성의 맥동 세기: + 부푸는 중 · − 오그라드는 중 */
export const pulseK = () => Math.sin(G.T / FIELD.pulse.per * TAU);
/** 중력 시간 지연: 행성마다 정해진 궤도 회전 배율(지대 밖이면 1) */
export const timeMul = p => {
  if (!fieldOn(p, 'dilate')) return 1;
  const [a, b] = FIELD.dilate.tf, h = Math.sin(p.i * 12.9898 + 4.1) * 43758.5453;
  return a + (b - a) * (h - Math.floor(h));
};
export const capOf = p => {
  const full = (p.cap - p.R) * ringMul() * press('grav') * (fieldOn(p, 'pulse') ? 1 + FIELD.pulse.cap * pulseK() : 1), gv = endlessGrav();
  return p.R + (gv >= 1 ? full : Math.max(full * gv, Math.min(full, 24 * fs())));
};
/** 궤도 반지름의 상한. 포획 범위가 아무리 넓어도 이보다 먼 궤도는 금방 안쪽으로 끌려 들어온다(큰 궤도는 회전이 느려 답답하다) */
export const maxOrbit = p => Math.min(capOf(p), p.R + (p.cap - p.R) * ORBIT_MAX);
export const decRate = p => (5 + rampDec()) * PLANET_DEC[p.t] * (p.sp ? p.sp.dec : 1) * press('decay') / pct('decay') * fs();   // 승강기·위성은 이것만 거쳐 가는 배치가 많아 붕괴가 느리다(special.js)
export const o2max = () => 2.6 * pct('o2') * press('o2');
export const magRange = () => 20 * pct('grav') * fs();
export const ramMul = () => pct('ram');
/** 보스전 산소 풀: 스테이지·루프에 따라 늘고 산소 능력치가 절반만큼 반영된다 */
export const bossO2 = (stage, loop) => (24 + 6 * stage + 2 * loop) * (1 + (G.stats.o2 - 100) / 200);
/** 보스 공격 피해 배율: 피해 감소(guard)는 GUARD_CAP 까지 */
export const guardMul = () => 1 - Math.min(GUARD_CAP, G.stats.guard || 0) / 100;
/** 별 조각 획득 배율 */
export const shardMul = () => 1 + (G.stats.shard || 0) / 100;
/** 점수 배율: 능력치 × 보스 격파 복리 × 바이옴(보스전 중에는 바이옴 무시) */
export const scoreMul = () => pct('mult') * Math.pow(BOSS_MUL, G.kills) * (G.boss ? 1 : BIOMES[hereZone()].sc) * (G.ops ? 1 + fleetBonus(G.ops.fol) : 1);   // 블랙쉽: 함께 있는 함선이 많을수록 점수 배율이 오른다   // 보스 격파마다 ×BOSS_MUL 복리
/** 기체 꼬리 길이(점 수, player.js pushTrail · 상점 미리보기). 꼬리 모양 상품(리본·번개·음표…)이 모양을 보이려면 이만큼은 길어야 한다 */
export const TRAIL_PTS = 40;
