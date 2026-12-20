/* 성장: 기체 진화(테크트리), 강화 카드, 보스 격파 후 진행 규칙 */
import { G, newRun } from './state.js';
import { CARDS, STAT_INFO, TIER_MAX, TUTO_EVO, CARD_EVERY, MAP, nodeById, nodeBosses, MONSTER_ZONE, BOSS_GAP, GUEST, THEMES, BIOMES } from './data.js';
import { SHIPS } from './ships.js';
import { GEAR_GRADES, gearFull } from './shop-data.js';
import { ENDLESS } from './endless.js';
import { beep, thump, noise, vibe } from './audio.js';
import { burst, ringFx, flashScreen, punch, slowmo, shakeAdd, popText } from './fx.js';
import { startBoss } from './boss-arena.js';
import { save, load } from './util.js';
import { applyDebugRun } from './debug-run.js';
import { satRun } from './sat.js';
import { applyGear, settleRun, grantShards, dropGear } from './shop.js';
import { bankCargo } from './cargo.js';
import { opsCheck, closeRescue } from './ops.js';
import { tutoClears } from './sun.js';
import { eagleRoute } from './eagle.js';

/* ---------- 강화 카드 (4단 진화 이후) ---------- */
const canTake = c => G.stats[c.k] < c.cap;
/** 비상 추진기 카드(사망 방지)는 쌓이면 죽질 않아서 보스를 쓰러뜨렸을 때(bossClear)만 후보에 든다 */
export function offer(title, bossClear) {
  const pool = CARDS.filter(c => canTake(c) && (bossClear || c.k !== 'shield')); G.cards = [];
  while (G.cards.length < 3 && pool.length) G.cards.push(pool.splice(Math.random() * pool.length | 0, 1)[0]);
  if (!G.cards.length) return;
  G.st = 'pick'; G.pickMode = 'card'; G.pickTitle = title || '강화 선택'; G.pickT = 0;
  beep(660, .12); setTimeout(() => beep(880, .14), 90);
}
function pickCard(c) {
  const was = G.stats[c.k]; G.stats[c.k] = Math.min(c.cap, was + c.step); G.st = 'play'; beep(780, .1);
  if (G.ops) G.ops.bonus[c.k] = (G.ops.bonus[c.k] || 0) + G.stats[c.k] - was;   // 승계한 함선에게도 이어지도록 카드로 얻은 몫을 적어 둔다
  const info = STAT_INFO[c.k]; popText(G.ship.x, G.ship.y - 24, c.n, info.c, 16); ringFx(G.ship.x, G.ship.y, info.c, 6, 70, .5, 3);
}

/* ---------- 기체 진화 ---------- */
export function startEvo() {
  G.evoOpts = SHIPS[G.shipId].kids.map(k => SHIPS[k]);
  if (!G.evoOpts.length) { offer(); return; }
  G.st = 'pick'; G.pickMode = 'evo'; G.pickT = 0;
  beep(520, .12, 'sine'); setTimeout(() => beep(780, .12, 'sine'), 100); setTimeout(() => beep(1040, .2, 'sine'), 200);
}
export function evolveTo(d) {
  for (const k in d.delta) G.stats[k] = (G.stats[k] || 0) + d.delta[k];
  G.tier = d.t; G.shipId = d.id; G.st = 'play'; G.path.push(d.id);
  const s = G.ship, col = 'hsl(' + d.L.h + ',95%,66%)'; s.evoT = 1;
  G.banner = { t: 0, dur: 2.4, a: '기체 진화  Lv ' + d.t, b: d.n, c: col };
  flashScreen(.7, '#fff'); punch(.07); slowmo(.45, .9); shakeAdd(10); vibe([30, 30, 70]);
  burst(s.x, s.y, col, 40, 320); burst(s.x, s.y, '#fff', 22, 240); ringFx(s.x, s.y, '#fff', 6, 170, .7, 5); ringFx(s.x, s.y, col, 6, 120, .55, 3);
  thump(90, 30, .5, .4); noise(.6, .25, 6000, 200); [0, 1, 2, 3].forEach(i => setTimeout(() => beep(520 * Math.pow(1.26, i), .16, 'triangle', .1), i * 90));
  if (G.tier >= tierMax() && !G.ops && curNode().kind === 'fog') G.nextOffer = G.hops + CARD_EVERY;   // 무한 모드는 끝 단계에 닿으면 CARD_EVERY 행성마다 카드. 스테이지는 보스마다 진화나 카드 하나, 블랙쉽은 보스를 쓰러뜨릴 때만
  else midCard();
}
/** 무한 모드에서 진화한 뒤 바로 다음 보스에서 또 진화한다면, 그 사이 가운데 행성에 강화 카드 한 장(진화 · 카드 · 진화 · 카드로 번갈아 받는다).
 *  다음 보스가 카드를 주면(진화가 보스 둘 뒤) 이미 번갈아 받으므로 더 넣지 않는다 */
function midCard() {
  if (G.ops || curNode().kind !== 'fog' || ENDLESS.evolve[G.tier] !== G.ckills + 1) return;
  const gap = G.nextBoss - G.hops;
  if (gap > 1) G.nextOffer = G.hops + Math.ceil(gap / 2);
}

/* ---------- 성도(지도) ---------- */
/** 깬 노드 · 열쇠로 연 노드 · 남은 열쇠 · 노드별 최고 점수 · 고른 노드 · 연 기능. swingby_map 에 저장하고, 시작할 때 loadMap() 이 채운다 */
export const MS = { v: 2, done: [], used: [], keys: 0, best: {}, sel: '1', un: [] };
const saveMap = () => save('swingby_map', JSON.stringify(MS));
/** 예전 성도의 노드 → 지금 노드. 깬 노드·연 자물쇠·최고 점수를 옮긴다(뒤 노드를 깼으면 앞 노드도 깬 것이라 빠진 것은 없다).
 *  스테이지당 보스 하나이던 성도(1-1 …)와, 12단계로 늘리기 전의 4A·4B·5(지금 5A·5B·7), 6B 와 짝인데 이름만 6 이던 고리 성운(지금 6A) */
const RENAME = { '1-1': '1', '1-2': '1', '1-3A': '2A', '1-3B': '2B', '2-1': '3', '2-2A': '5A', '2-2B': '5A', '2-2C': '5B', '5-1': '7', '5-2': '7', '4A': '5A', '4B': '5B', '5': '7', '6': '6A' };
/** 성도 판 2(v 2): 8 청색 거성 · 9 중성자별 쌍성이 같은 단계의 이지선다 8A · 8B 가 되고, 빈 9 에 북극성 항구가 들어왔다. 판 1 저장에만 적용한다 */
const RENAME2 = { '8': '8A', '9': '8B' };
const renamed = id => RENAME[id] || id;
/** 저장된 성도를 읽는다. 처음이면 아무 스테이지도 깨지 않은 성도로 시작한다(직접 깬 스테이지만 깬 것이다) */
export function loadMap() {
  let v = null;
  try { v = JSON.parse(load('swingby_map', 'null')); } catch (e) { v = null; }   // 저장값이 깨졌으면 예전 기록에서 다시 옮긴다
  if (v && Array.isArray(v.done)) {
    const old = !(v.v >= 2);
    const ren = old ? id => RENAME2[renamed(id)] || renamed(id) : renamed;
    const ids = a => Array.isArray(a) ? [...new Set(a.map(ren))].filter(nodeById) : [], best = {};
    if (v.best && typeof v.best === 'object') for (const k in v.best) { const id = ren(k); if (nodeById(id)) best[id] = Math.max(best[id] || 0, +v.best[k] || 0); }
    Object.assign(MS, { v: 2, done: ids(v.done), used: ids(v.used), keys: Math.max(0, v.keys | 0), best, sel: nodeById(ren(v.sel)) ? ren(v.sel) : '1', un: Array.isArray(v.un) ? v.un : [] });
    if (old) {   // 판 1 에서 깬 8·9 는 자물쇠 없이 지나간 길이니 연 것으로 친다. 7 을 깼으면 그때 받았을 열쇠를 준다(8A·8B 가 막히지 않게)
      for (const id of ['8A', '8B']) if (MS.done.includes(id) && !MS.used.includes(id)) MS.used.push(id);
      if (MS.done.includes('7') && !MS.used.includes('8A') && !MS.used.includes('8B')) MS.keys++;
      saveMap();
    }
    if (MS.done.includes('7') && !MS.un.includes('siege')) {
      MS.un.push('siege');   // 기존 7스테이지 클리어 기록에는 모드만 소급 지급
      saveMap();
    }
    MS.keys = Math.min(MS.keys, locksAhead());   // 예전 규칙으로 쌓인 열쇠: 보이는 잠긴 노드 수까지만(모자라면 갈래 앞 노드가 준다)
    return;
  }
  if (!MS.un.includes('ops') && (+load('swingby_ops_best', 0) > 0 || load('swingby_mode', '') === 'ops')) MS.un.push('ops');   // 블랙쉽을 해 본 플레이어는 그대로 연다
  MS.sel = '1';
  saveMap();
}
/** 깼는가. 태양은 튜토리얼을 한 번이라도 깼는가 */
export const isDone = n => n.kind === 'tuto' ? tutoClears() > 0 : MS.done.includes(n.id);
/** 닿았는가: 처음부터 열린 노드이거나, 이 노드로 이어진 앞 노드 하나를 깼다 */
export const reached = n => !!n.root || n.kind === 'tuto' || MAP.some(m => m.links.includes(n.id) && isDone(m));
/** 출발할 수 있는가: 닿았고, 자물쇠가 있으면 열쇠로 열었다 */
export const nodeOpen = n => reached(n) && (!n.lock || MS.used.includes(n.id));
/** 닿은 자물쇠 노드를 열쇠 1개로 연다 */
export function unlockNode(n) {
  if (!reached(n) || nodeOpen(n) || MS.keys < 1) return false;
  MS.keys--; MS.used.push(n.id); saveMap(); return true;
}
/** 지금 보이는(닿은) 아직 안 연 자물쇠 수. n 을 주면 n 을 깨서 새로 닿을 자물쇠도 센다 */
const locksAhead = n => MAP.filter(m => m.lock && !MS.used.includes(m.id) && (reached(m) || (n && n.links.includes(m.id)))).length;
/** 처음 깼을 때 받는 열쇠 수: 열쇠가 보이는 잠긴 노드 수보다 많아지지 않게 준다(갈래 앞 노드가 열쇠를 준다). 지도의 보상 아이콘도 이 값 */
export const keyGain = n => Math.max(0, Math.min((n.reward || {}).key || 0, locksAhead(n) - MS.keys));
/** 이번 판에서 오를 수 있는 마지막 진화 단계: 무한 모드는 4단까지, 스테이지는 TIER_MAX */
export const tierMax = () => curNode().kind === 'fog' ? 4 : TIER_MAX;
export const hasUnlock = k => MS.un.includes(k);
export function selectNode(id) { MS.sel = id; saveMap(); }
/** 이번 판의 노드 */
export const curNode = () => MAP[G.node];
/** 이번 판의 스테이지 테마(THEMES). 튜토리얼은 태양, 블랙쉽은 없음(바이옴 풍경) */
export const stageTheme = () => G.ops ? null : THEMES[G.tuto ? 'sun' : curNode().id];
/** 이번 스테이지에서 다음에 나올 보스(BOSSES 인덱스). 셋을 다 잡았거나 무한 모드(안개)면 undefined */
export const stageBoss = () => { const n = curNode(); return n.boss && nodeBosses(n)[G.kills - n.stage]; };
/** 이번 스테이지의 보스 셋을 다 잡았는가. 무한 모드(안개)는 끝이 없다 */
export const nodeEnds = () => { const n = curNode(); return !!n.boss && G.kills - n.stage >= nodeBosses(n).length; };
/** 보스 차례 표기: STAGE 2A  BOSS 1/3 (블랙홀 스테이지는 FINAL) */
export const bossTag = () => { const n = curNode(); return (n.kind === 'hole' ? 'FINAL' : 'STAGE ' + n.id) + '  BOSS ' + (G.kills - n.stage + 1) + '/' + nodeBosses(n).length; };
/** 스테이지의 다음 보스를 건다: 보스를 잡은 뒤 BOSS_GAP 행성을 더 지나면 나온다 */
export function nextStageBoss() {
  const n = curNode();
  G.nextBi = stageBoss(); G.nextBoss = G.hops + BOSS_GAP;
  eagleRoute(G.kills - n.stage);   // 독수리 성운: 보스까지 정해진 항로(eagle.js)
  G.guest = n.guest ? n.guest[G.kills - n.stage - 1] || null : null; G.guestAt = G.genI + GUEST.from;   // 이 구간 가운데에 끼어드는 공용 지대
}
/** 판이 끝났다(사망·클리어): 이번 노드의 최고 점수를 적는다 */
export function recordNode() {
  if (G.debug || G.tuto || G.ops) return;
  const id = curNode().id;
  if (G.score > (MS.best[id] || 0)) MS.best[id] = G.score;
  saveMap();
}
/** 새 판 시작: 고른 노드의 항로에서 1단 기체에 장착한 장비의 효과를 얹어 시작한다. 디버그판이면 초고스펙 설정으로 덮어쓴다.
 * 안개(무한 모드)는 1단으로 기존 보스 단계 뒤에서 시작해 처음부터 무한 보스를 만난다 */
export function startRun() {
  newRun(); applyGear(G.stats); G.sat = satRun();   // 장착한 동료 위성(sat.js)
  let n = nodeById(MS.sel);
  if (!n || n.kind === 'tuto' || !nodeOpen(n)) n = nodeById('1');
  enterNode(n);
  applyDebugRun();
}
/** 노드 n 의 처음에 선다: 첫 보스 차례·지대·첫 보스까지의 길(판 시작, ?stage 체험 공용) */
export function enterNode(n) {
  G.node = MAP.indexOf(n); G.kills = n.stage;
  if (n.kind === 'fog') { G.nextBi = -1; G.endHop = null; G.endBag = null; return; }
  G.nextBi = stageBoss();
  G.biome = n.zone; if (BIOMES[n.zone].mons) G.nextBoss = MONSTER_ZONE.len;   // 독 행성이 떠다니는 지대는 지대를 다 지나야 보스
  eagleRoute(0);   // 독수리 성운: 정해진 항로(eagle.js)
}

export function choose(i) {
  if (G.pickMode === 'rescue') { closeRescue(); return; }
  if (G.pickMode === 'evo') { if (G.evoOpts[i]) evolveTo(G.evoOpts[i]); }
  else if (G.cards[i]) pickCard(G.cards[i]);
}

/* ---------- 진행 규칙 ---------- */
/** 첫 보스 전 다음 진화의 행성 차례. 첫 보스 전 진화를 다 했으면 null */
const preEvoHop = () => (G.tuto ? TUTO_EVO : curNode().evo.at)[G.tier - 1] ?? null;
/** 방금 잡은 보스 뒤에 진화하는가: 스테이지는 노드의 evo.boss, 무한 모드는 이번 판 격파 수(ENDLESS.evolve) */
function evolvesNow() {
  const n = curNode();
  if (G.tier >= tierMax() || !SHIPS[G.shipId].kids.length) return false;
  return n.kind === 'fog' ? G.ckills >= (ENDLESS.evolve[G.tier] || Infinity) : !!n.evo.boss[G.kills - n.stage - 1];
}
/** HUD 의 다음 진화 안내 */
export function evoHint() {
  const hop = preEvoHop();
  if (hop != null) return '진화까지 ' + Math.max(0, hop - G.hops) + '행성';
  const n = curNode(), i = G.tier < tierMax() && n.kind !== 'fog' ? n.evo.boss.indexOf(1, G.kills - n.stage) : -1, k = n.kind === 'fog' && G.tier < tierMax() ? ENDLESS.evolve[G.tier] : 0;
  if (i >= 0) return '다음 진화: 보스 ' + (i + 1) + ' 격파';
  if (k) return '다음 진화: 보스 ' + k + ' 격파';
  return isFinite(G.nextOffer) ? '다음 강화 ' + Math.max(0, G.nextOffer - G.hops) + '행성' : '다음 강화: 보스 격파';   // 스테이지는 끝 단계 뒤 보스마다 카드, 무한 모드는 CARD_EVERY 행성마다
}
/** 오빗 중 매 프레임: 진화·강화·보스 등장 조건 확인 */
export function checkProgress() {
  if (G.ops) { if (!opsCheck() && G.hops >= G.nextBoss && G.st === 'play') startBoss(); return; }   // 블랙쉽: 진화는 보스 격파·보급 부두, 카드 주기는 없다
  const hop = preEvoHop();
  if (hop != null && G.hops >= hop) startEvo();          // 첫 보스 전 진화: 스테이지마다 한두 번(MAP 의 evo.at)
  else if (G.hops >= G.nextOffer) { G.nextOffer = G.tier >= tierMax() ? G.nextOffer + CARD_EVERY : Infinity; offer('강화 선택'); }   // 진화가 남은 동안의 카드는 진화 사이에 한 장만(midCard)
  else if (G.hops >= G.nextBoss && G.st === 'play') startBoss();
}

/** 보스를 쓰러뜨린 직후: 기체가 자란다(진화할 차례면 진화, 아니면 강화 카드). 스테이지의 마지막 보스면 판이 끝나 키워도 쓸 데가 없으니 고르지 않고 바로 보상창(clearNode)으로 */
export function afterBoss() {
  G.ckills++;
  if (!G.debug) { // 장비: 스테이지의 마지막 보스는 반드시, 나머지는 확률. 가방이 차 있으면 별 조각으로
    const d = dropGear(nodeEnds());
    if (d) { G.gearGain.push(d); popText(G.ship.x, G.ship.y - 54, d.it ? '장비 · ' + gearFull(d) : '별 조각 +' + d.shards, d.it ? GEAR_GRADES[d.g].c : '#ffe27a', 17); }
  }
  if (nodeEnds()) clearNode();
  else if (evolvesNow()) startEvo();
  else offer('보스 격파 — 강화 선택', true);
}
/** 스테이지의 세 번째 보스를 잡았다: 기록하고, 처음 깼으면 보상(별 조각·열쇠·새 기능)을 주고, 새로 닿은 노드를 보상창에 보여 준다 */
function clearNode() {
  const n = curNode(), first = !G.debug && !isDone(n), r = first ? n.reward || {} : {}, key = first ? keyGain(n) : 0;
  G.chClear = true; G.st = 'clear'; G.clearT = 0;
  if (G.score > G.best && !G.debug) { G.best = G.score; G.newBest = true; save('swingby_best', G.best); }
  const before = MAP.filter(reached);
  if (first) {
    MS.done.push(n.id); MS.keys += key;
    if (r.unlock && !MS.un.includes(r.unlock)) MS.un.push(r.unlock);
    if (r.shards) grantShards(r.shards);
  }
  bankCargo(); recordNode(); settleRun();
  const opened = MAP.filter(m => reached(m) && !before.includes(m));
  if (opened.length) selectNode(opened[0].id);
  G.reward = { node: n.id, next: opened.length ? opened[0].id : undefined, first, bonus: r.shards || 0, key, unlock: r.unlock || null, opened: opened.map(m => m.id) };
}
