/* 성장: 기체 진화(테크트리), 강화 카드, 보스 격파 후 진행 규칙 */
import { G, newRun } from './state.js';
import { CARDS, STAT_INFO, EVOLVE_AT, CARD_EVERY, MAP, nodeById, MONSTER_ZONE } from './data.js';
import { SHIPS, statsAfter } from './ships.js';
import { ENDLESS } from './endless.js';
import { scheduleFork } from './fork.js';
import { beep, thump, noise, vibe } from './audio.js';
import { burst, ringFx, flashScreen, punch, slowmo, shakeAdd, popText } from './fx.js';
import { startBoss } from './boss-arena.js';
import { save, load, pickOf } from './util.js';
import { applyDebugRun } from './debug-run.js';
import { applyStartSpecs, settleRun, grantShards } from './shop.js';
import { opsCheck, closeRescue } from './ops.js';
import { tutoClears } from './sun.js';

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
  else G.cardGain[c.k] = (G.cardGain[c.k] || 0) + G.stats[c.k] - was;   // 챕터 기체에 저장해 다음 스테이지로 잇는다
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
  if (G.tier >= tierCap() && !G.ops && curNode().kind === 'fog') G.nextOffer = G.hops + CARD_EVERY;   // 무한 모드는 끝 단계에 닿으면 CARD_EVERY 행성마다 카드. 스테이지는 보스마다 진화나 카드 하나, 블랙쉽은 보스를 쓰러뜨릴 때만
}

/* ---------- 성도(지도) ---------- */
/** 깬 노드 · 열쇠로 연 노드 · 남은 열쇠 · 노드별 최고 점수 · 고른 노드 · 연 기능. swingby_map 에 저장하고, 시작할 때 loadMap() 이 채운다 */
export const MS = { done: [], used: [], keys: 0, best: {}, sel: '1-1', un: [], ship: {} };   // ship: 챕터 번호 → 그 챕터의 기체 { path 진화 경로, cards 강화 카드로 얻은 몫, kills 잡은 보스 수 }
const saveMap = () => save('swingby_map', JSON.stringify(MS));
/** 성도 이전 기록(가장 멀리 간 보스 수)에 맞춰 지나온 스테이지를 깬 것으로 친다: [그만큼 잡았으면, 깬 것으로 칠 노드] */
const PASSED = [[1, ['1-1']], [2, ['1-2']], [3, ['1-3A', '1-4']], [4, ['2-1']], [6, ['2-2A', '2-3']], [8, ['5-1', '5-2']], [9, ['hole']]];
/** 저장된 성도를 읽는다. 처음이면 예전 기록에서 옮기고, 깬 것으로 친 스테이지의 첫 클리어 보상(열쇠·별 조각·기능)을 한꺼번에 준다 */
export function loadMap() {
  let v = null;
  try { v = JSON.parse(load('swingby_map', 'null')); } catch (e) { v = null; }   // 저장값이 깨졌으면 예전 기록에서 다시 옮긴다
  if (v && Array.isArray(v.done)) {
    const ids = a => Array.isArray(a) ? a.filter(nodeById) : [];
    Object.assign(MS, { done: ids(v.done), used: ids(v.used), keys: Math.max(0, v.keys | 0), best: v.best && typeof v.best === 'object' ? v.best : {}, sel: nodeById(v.sel) ? v.sel : '1-1', un: Array.isArray(v.un) ? v.un : [], ship: v.ship && typeof v.ship === 'object' ? v.ship : {} });
    return;
  }
  let shards = 0;
  for (const [k, ids] of PASSED) if (G.bestBoss >= k) MS.done.push(...ids);
  for (const id of MS.done) { const n = nodeById(id), r = n.reward || {}; if (n.lock) MS.used.push(id); MS.keys += r.key || 0; shards += r.shards || 0; if (r.unlock) MS.un.push(r.unlock); }
  MS.keys -= MS.used.length;
  if (!MS.un.includes('ops') && (+load('swingby_ops_best', 0) > 0 || load('swingby_mode', '') === 'ops')) MS.un.push('ops');   // 블랙쉽을 해 본 플레이어는 그대로 연다
  MS.sel = (MAP.find(n => n.kind !== 'tuto' && nodeOpen(n) && !isDone(n)) || nodeById(MS.done[MS.done.length - 1] || '1-1')).id;
  if (shards) grantShards(shards);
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
export const hasUnlock = k => MS.un.includes(k);
/** 이번 판에 갈 수 있는 마지막 진화 단계: 4단 진화를 열기 전에는 3단이 끝이다 */
export const tierCap = () => G.debug || hasUnlock('tier4') ? 4 : 3;
export function selectNode(id) { MS.sel = id; saveMap(); }
/** 이번 판의 노드 */
export const curNode = () => MAP[G.node];
/** 이번 노드의 보스를 잡았는가: 스테이지는 보스 하나로 끝나고, 무한 모드(안개)는 끝이 없다 */
export const nodeEnds = () => !!curNode().boss;
/** 판이 끝났다(사망·클리어): 이번 노드의 최고 점수를 적는다 */
export function recordNode() {
  if (G.debug || G.tuto || G.ops) return;
  const id = curNode().id;
  if (G.score > (MS.best[id] || 0)) MS.best[id] = G.score;
  saveMap();
}
/** 챕터에 저장된 기체를 이번 판에 입힌다: 진화 경로를 차례로 밟고 강화 카드 몫을 더한다 (상점 초기 스펙은 판마다 새로 얹힌 뒤) */
function restoreShip(cs) {
  for (const id of cs.path || []) {
    const d = SHIPS[id]; if (!d || !SHIPS[G.shipId].kids.includes(id)) break;   // 저장값이 어긋나면 거기서 멈춘다
    G.stats = statsAfter(G.stats, d); G.tier = d.t; G.shipId = id; G.path.push(id);
  }
  for (const k in cs.cards || {}) if (k in G.stats) { G.stats[k] += +cs.cards[k] || 0; G.cardGain[k] = +cs.cards[k] || 0; }
  G.ckills = cs.kills | 0;
}
/** 챕터 기체 요약(성도 시트): 단계 · 기체 이름. 아직 없으면 null */
export function chapterShip(ch) { const cs = MS.ship[ch], id = cs && cs.path && cs.path[cs.path.length - 1]; return id && SHIPS[id] ? SHIPS[id] : null; }

/** 새 판 시작: 고른 노드의 항로에서 시작하고, 상점의 영구 초기 스펙과 그 챕터의 기체를 얹는다. 디버그판이면 초고스펙 설정으로 덮어쓴다.
 * 안개(무한 모드)는 1단으로 기존 보스 단계 뒤에서 시작해 처음부터 무한 보스를 만난다 */
export function startRun() {
  newRun(); applyStartSpecs(G.stats);
  let n = nodeById(MS.sel);
  if (!n || n.kind === 'tuto' || !nodeOpen(n)) n = nodeById('1-1');
  G.node = MAP.indexOf(n); G.kills = n.stage;
  if (n.kind === 'fog') { G.nextBi = -1; G.endHop = null; }
  else {
    if (MS.ship[n.ch]) restoreShip(MS.ship[n.ch]);
    G.nextBi = pickOf(n.boss);
    if (Array.isArray(n.leg)) { G.nextBoss = 14; scheduleFork(); }   // 갈림길에서 바이옴(과 후보가 둘이면 보스)을 고른다
    else { G.biome = n.leg; if (n.leg === 'monster') G.nextBoss = MONSTER_ZONE.len; }   // 독 행성 지대는 지대를 다 지나야 보스
  }
  applyDebugRun();
}

export function choose(i) {
  if (G.pickMode === 'rescue') { closeRescue(); return; }
  if (G.pickMode === 'evo') { if (G.evoOpts[i]) evolveTo(G.evoOpts[i]); }
  else if (G.cards[i]) pickCard(G.cards[i]);
  if (G.pendClear && G.st === 'play') { G.pendClear = false; clearNode(); }   // 보스를 잡고 진화·카드를 골랐다: 보상창으로
}

/* ---------- 진행 규칙 ---------- */
/** 오빗 중 매 프레임: 진화·강화·보스 등장 조건 확인 */
export function checkProgress() {
  if (G.ops) { if (!opsCheck() && G.hops >= G.nextBoss && G.st === 'play') startBoss(); return; }   // 블랙쉽: 진화는 보스 격파·보급 부두, 카드 주기는 없다
  if (G.tier === 1 && G.hops >= (G.tuto ? 4 : 8)) startEvo();          // 첫 보스 직전에 2단 진화 (튜토리얼은 더 일찍)
  else if (G.hops >= G.nextOffer) { G.nextOffer += CARD_EVERY; offer('강화 선택'); }
  else if (G.hops >= G.nextBoss && G.st === 'play') startBoss();
}

/** 보스를 쓰러뜨린 직후: 기체가 자란다(진화할 차례면 진화, 아니면 강화 카드). 스테이지는 고른 뒤 보상창(clearNode)으로, 무한 모드는 계속 간다 */
export function afterBoss() {
  G.ckills++;
  const at = curNode().kind === 'fog' ? ENDLESS.evolve : EVOLVE_AT;
  if (at[G.tier] && G.tier < tierCap() && G.ckills >= at[G.tier] && SHIPS[G.shipId].kids.length) startEvo();
  else offer('보스 격파 — 강화 선택', true);
  if (!nodeEnds()) return;
  if (G.st === 'pick') G.pendClear = true; else clearNode();   // 더 받을 카드가 없으면 바로 보상창
}
/** 노드의 마지막 보스를 잡았다: 기록하고, 처음 깼으면 보상(별 조각·열쇠·새 기능)을 주고, 새로 닿은 노드를 보상창에 보여 준다 */
function clearNode() {
  const n = curNode(), first = !G.debug && !isDone(n), r = first ? n.reward || {} : {};
  G.chClear = true; G.st = 'clear'; G.clearT = 0;
  if (G.score > G.best && !G.debug) { G.best = G.score; G.newBest = true; save('swingby_best', G.best); }
  const before = MAP.filter(reached);
  if (first) {
    MS.done.push(n.id); MS.keys += r.key || 0;
    if (r.unlock && !MS.un.includes(r.unlock)) MS.un.push(r.unlock);
    if (r.shards) grantShards(r.shards);
  }
  if (!G.debug && n.ch) MS.ship[n.ch] = { path: G.path.slice(), cards: Object.assign({}, G.cardGain), kills: G.ckills };   // 이 챕터의 다음 스테이지로 잇는다
  recordNode(); settleRun();
  const opened = MAP.filter(m => reached(m) && !before.includes(m));
  if (opened.length) selectNode(opened[0].id);
  G.reward = { first, bonus: r.shards || 0, key: r.key || 0, unlock: r.unlock || null, opened: opened.map(m => m.id) };
}
