/* 디버그판: 주소에 ?debug 를 붙이면 초고스펙 기체로 바로 보스전을 시작한다. (예: index.html?debug)
 *   ?debug            TON 618 (마지막 보스)
 *   ?debug&boss=3     BOSSES 인덱스로 다른 보스
 *   ?debug&zone=bog   보스 없이 그 지대(BIOMES 키)에서 시작해 지형을 구경한다
 *   ?escape           베텔게우스의 외피 탈출을 바로 체험한다: 그 보스를 만날 즈음의 평범한 3단 기체로 시작해, 싸움이 시작되면 곧바로 외피 탈출
 *   ?stage=8          그 스테이지(MAP id)를 잠금과 상관없이 처음부터 체험한다: 같은 평범한 마지막 단계 기체로 시작
 * 이 판의 기록은 저장하지 않는다. 죽으면 같은 조건으로 다시 시작한다. */
import { G } from './state.js';
import { BOSSES, BIOMES, TIER_MAX, baseStats, bossSlot, MAP, nodeBosses } from './data.js';
import { SHIPS, statsAfter } from './ships.js';

const q = new URLSearchParams(location.search);
const DEBUG = q.has('debug'), ESCAPE = q.has('escape'), STAGE = MAP.find(n => n.id === q.get('stage') && n.boss);
const zone = q.get('zone');
const TON = BOSSES.findIndex(b => b.kind === 'quasar');
const target = q.has('boss') ? Math.min(BOSSES.length - 1, Math.max(0, +q.get('boss') || 0)) : TON;

/** 새 판 직후 호출: 디버그 전용 기체('dbg')로 시작하고 보스 등장 조건을 즉시 만족시킨다 */
export function applyDebugRun() {
  if (ESCAPE) { escapeRun(); return; }
  if (STAGE) { stageRun(); return; }
  if (!DEBUG) return;
  G.debug = true;
  if (!pickShip()) { G.tier = 4; G.shipId = 'dbg'; G.stats = statsAfter(baseStats(), SHIPS.dbg); }
  if (zone && BIOMES[zone] && !q.has('boss')) { G.biome = zone; G.stats.ram = 100; return; }   // 지형 구경: 보스 조건은 건드리지 않는다
  const sl = bossSlot(target); G.node = sl.node; G.kills = sl.kills; G.nextBi = target;   // 그 보스가 나오는 노드와 그 차례
  G.hops = 1; G.nextBoss = 0; G.nextOffer = Infinity;
}

/** 체험판 기체: 첫 기체에서 첫 갈래로만 진화한 마지막 단계(TIER_MAX) 기체(그 무렵의 평범한 기체) */
function plainShip() {
  G.debug = true;
  if (pickShip()) return;
  let d = SHIPS[G.shipId], st = G.stats;
  while (d.t < TIER_MAX && d.kids.length) { d = SHIPS[d.kids[0]]; st = statsAfter(st, d); }
  G.tier = d.t; G.shipId = d.id; G.stats = st;
}
/** ?ship=id: 첫 기체에서 그 기체까지 진화 갈래를 따라간 능력치로 시작한다(디버그 보스·스테이지·탈출 공용). 그런 기체가 없으면 false */
function pickShip() {
  const id = q.get('ship'); if (!id || !SHIPS[id]) return false;
  const path = (d, st) => { st = d.id === G.shipId ? st : statsAfter(st, d); if (d.id === id) return { d, st }; for (const k of d.kids) { const r = path(SHIPS[k], st); if (r) return r; } return null; };
  const r = path(SHIPS[G.shipId], G.stats); if (!r) return false;
  G.tier = r.d.t; G.shipId = id; G.stats = r.st; return true;
}
/** ?stage=id: 그 스테이지를 처음부터 */
function stageRun() {
  plainShip();
  G.node = MAP.indexOf(STAGE); G.kills = STAGE.stage; G.nextBi = nodeBosses(STAGE)[0]; G.biome = STAGE.zone;
}
/** ?escape: 평범한 마지막 단계 기체로 베텔게우스 앞에 선다 */
function escapeRun() {
  plainShip();
  const bi = BOSSES.findIndex(b => b.escape), sl = bossSlot(bi);
  G.node = sl.node; G.kills = sl.kills; G.nextBi = bi; G.hops = 1; G.nextBoss = 0; G.nextOffer = Infinity; G.tryEscape = true;
}
