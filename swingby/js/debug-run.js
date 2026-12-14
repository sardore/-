/* 디버그판: 주소에 ?debug 를 붙이면 초고스펙 기체로 바로 보스전을 시작한다. (예: index.html?debug)
 *   ?debug            TON 618 (마지막 보스)
 *   ?debug&boss=3     BOSSES 인덱스로 다른 보스
 *   ?debug&zone=bog   보스 없이 그 지대(BIOMES 키)에서 시작해 지형을 구경한다
 *   ?escape           베텔게우스의 외피 탈출을 바로 체험한다: 그 보스를 만날 즈음의 평범한 3단 기체로 시작해, 싸움이 시작되면 곧바로 외피 탈출
 * 이 판의 기록은 저장하지 않는다. 죽으면 같은 조건으로 다시 시작한다. */
import { G } from './state.js';
import { BOSSES, BIOMES, TIER_MAX, baseStats, bossSlot } from './data.js';
import { SHIPS, statsAfter } from './ships.js';

const q = new URLSearchParams(location.search);
const DEBUG = q.has('debug'), ESCAPE = q.has('escape');
const zone = q.get('zone');
const TON = BOSSES.findIndex(b => b.kind === 'quasar');
const target = q.has('boss') ? Math.min(BOSSES.length - 1, Math.max(0, +q.get('boss') || 0)) : TON;

/** 새 판 직후 호출: 디버그 전용 기체('dbg')로 시작하고 보스 등장 조건을 즉시 만족시킨다 */
export function applyDebugRun() {
  if (ESCAPE) { escapeRun(); return; }
  if (!DEBUG) return;
  G.debug = true;
  G.tier = 4; G.shipId = 'dbg';
  G.stats = statsAfter(baseStats(), SHIPS.dbg);
  if (zone && BIOMES[zone] && !q.has('boss')) { G.biome = zone; G.stats.ram = 100; return; }   // 지형 구경: 보스 조건은 건드리지 않는다
  const sl = bossSlot(target); G.node = sl.node; G.kills = sl.kills; G.nextBi = target;   // 그 보스가 나오는 노드와 그 차례
  G.hops = 1; G.nextBoss = 0; G.nextOffer = Infinity;
}

/** ?escape: 첫 기체에서 첫 갈래로만 진화한 마지막 단계(TIER_MAX) 기체(그 무렵의 평범한 기체)로 베텔게우스 앞에 선다 */
function escapeRun() {
  G.debug = true;
  let d = SHIPS[G.shipId], st = G.stats;
  while (d.t < TIER_MAX && d.kids.length) { d = SHIPS[d.kids[0]]; st = statsAfter(st, d); }
  G.tier = d.t; G.shipId = d.id; G.stats = st;
  const bi = BOSSES.findIndex(b => b.escape), sl = bossSlot(bi);
  G.node = sl.node; G.kills = sl.kills; G.nextBi = bi; G.hops = 1; G.nextBoss = 0; G.nextOffer = Infinity; G.tryEscape = true;
}
