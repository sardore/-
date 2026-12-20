/* 별 조각 상점의 저장 상태와 규칙: 보유 별 조각·구매·장착·장비(획득·장착·강화·합성), 판이 끝날 때의 정산.
 * 그리기는 shop-ui.js, 장착한 이펙트를 실제로 쓰는 쪽은 cos.js. */
import { G } from './state.js';
import { load, save, ban } from './util.js';
import { shardMul } from './stats.js';
import { endlessReward } from './endless.js';
import { STAT_INFO } from './data.js';
import { ITEMS, COS_POOL, COS_TOP, COS_TK_TOP, COS_MERGE, GEAR_SLOTS, SAT, satText, GEAR_GRADES, GEAR_MERGE, gearBonus, gearLvCost, GEAR_DROP_W, GEAR_DROP, GEAR_SUBS, SUB_N, GEAR_BAG, GEAR_SALVAGE, LEGACY_SPEC_PRICE, LEGACY_SHIELD_PRICE, SHARD_RATE, LEGACY_REFUND, LEGACY_PAINT, LEGACY_GLOW, PAINT_TARGETS, UPGRADES, PAINT_PRICE, isPaint, TICKETS, TICKET_TRIES, TICKET_P } from './shop-data.js';

/** 장비 칸 표 · 무작위 하나 (장비를 불러오는 restore() 보다 먼저 있어야 한다) */
const GS = Object.fromEntries(GEAR_SLOTS.map(q => [q.k, q]));
const pick = (a, r = Math.random()) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const ALL = /[?&]allshop\b/.test(location.search);   // 테스트용: 주소에 ?allshop 이 있으면 전부 구매된 상태(저장 안 함)
const KEY = 'swingby_shop', KEY_SHARDS = 'swingby_shards';

/** 저장되는 상태. own 보유 상품(값은 가진 개수: 장식 상자로 같은 장식을 또 얻으면 늘어나고, 1 을 넘는 만큼이 합성 재료인 여분) · eq 칸별 장착 상품 · up 강화 트랙별 {max 도달한 최고 단계, use 적용 중인 단계}
 * · gear 장비 {bag 가진 장비 [{id, s 칸, g 등급, lv 단계}], on 칸별 장착 장비 id, n 다음 id}.
 * ver 는 바뀔 때마다 오른다(캐시 무효화) */
export const SHOP = { own: {}, eq: {}, up: {}, gear: { bag: [], on: {}, n: 1 }, tk: TICKETS.map(() => 0), tkRun: null, cargo: 0, satHide: false, ver: 0 };   // satHide: 위성을 투명하게(기능은 그대로, sat.js)   // cargo: 스테이지에서 가져온 화물 캡슐 수(보급 상자 무료 열기, daily.js freeBoxes)
/* 별 조각의 진짜 값은 이 파일 안에만 있다. SHOP.shards 는 읽기 전용 창이고, 바깥(콘솔 등)에서 값을 써 넣으면 조작으로 보고 게임을 멈춘다(util.js ban) */
let bank = 0;
const wallet = n => { bank = Math.max(0, bank + n); };
Object.defineProperty(SHOP, 'shards', { get: () => bank, set: () => ban('shards'), enumerable: true });
for (const k in UPGRADES) SHOP.up[k] = { max: 0, use: 0 };
const upTop = k => UPGRADES[k].levels.length - 1;

(function restore() {
  bank = Math.max(0, Math.floor(+load(KEY_SHARDS, 0) || 0));
  let o; try { o = JSON.parse(load(KEY, '{}')) || {}; } catch (e) { o = {}; }
  let refund = 0, dirty = false;
  for (const id of o.own || []) {
    if (ITEMS[id]) SHOP.own[id] = 1;
    else if (LEGACY_PAINT[id]) { SHOP.own[LEGACY_PAINT[id]] = 1; dirty = true; }   // 예전 기체 도색 → 같은 색 페인트
    else if (LEGACY_GLOW[id]) { SHOP.up.glow.max = Math.max(SHOP.up.glow.max, LEGACY_GLOW[id]); dirty = true; }   // 예전 글로우 상품 → 같은 값의 강화 단계
    else if (LEGACY_REFUND[id]) refund += LEGACY_REFUND[id];                       // 없어진 부품별 색 상품 → 별 조각으로
  }
  if (refund) wallet(refund);
  for (const id in o.cnt || {}) if (SHOP.own[id]) SHOP.own[id] = Math.max(1, o.cnt[id] | 0);   // 여분
  if (!o.pv) { // 페인트가 소모품이 되기 전에 산 페인트: 낸 값만큼의 통으로 (원래 값 ÷ 한 통 값, 올림)
    for (const id in SHOP.own) { const it = ITEMS[id]; if (it && isPaint(it)) SHOP.own[id] *= Math.ceil(it.val / PAINT_PRICE[it.g]); }
    dirty = true;
  }
  for (const k in o.up || {}) if (SHOP.up[k]) { const u = o.up[k], mx = clampLv(u.max, upTop(k)); SHOP.up[k] = { max: Math.max(SHOP.up[k].max, mx), use: clampLv(u.use, mx) }; }
  if (o.eq && LEGACY_GLOW[o.eq.glow]) SHOP.up.glow.use = Math.min(SHOP.up.glow.max, LEGACY_GLOW[o.eq.glow]);   // 장착하던 예전 글로우는 그 단계로 적용
  if (o.eq && o.eq.trailcol) { if (!o.eq.flame) o.eq.flame = o.eq.trailcol; delete o.eq.trailcol; dirty = true; }   // 꼬리 색 부위는 불꽃과 합쳐졌다
  if (o.eq && o.eq.heat) { if (!o.eq.flame) o.eq.flame = o.eq.heat; delete o.eq.heat; dirty = true; }   // 열기 색 부위도 불꽃과 합쳐졌다
  for (const slot in o.eq || {}) {
    const sl = slot === 'paint' ? 'hull' : slot, id = slot === 'paint' ? LEGACY_PAINT[o.eq[slot]] || o.eq[slot] : o.eq[slot], it = ITEMS[id];
    if (it && (SHOP.own[it.id] || isPaint(it)) && (it.slot === sl || (isPaint(it) && PAINT_TARGETS.some(t => t.k === sl)))) SHOP.eq[sl] = it.id;   // 칠한 색은 통이 없어도 남는다
  }
  for (const k in o.spec || {}) { // 예전 초기 스펙 → 산 값만큼 별 조각 (장비로 바뀌었다)
    const lv = Math.max(0, o.spec[k] | 0);
    wallet(k === 'shield' ? Math.min(1, lv) * LEGACY_SHIELD_PRICE : LEGACY_SPEC_PRICE.slice(0, lv).reduce((a, b) => a + b, 0)); dirty = true;
  }
  restoreGear(o.gear) && (dirty = true);
  SHOP.cargo = Math.max(0, o.cargo | 0); SHOP.satHide = !!o.satHide;
  if (Array.isArray(o.tk)) SHOP.tk = TICKETS.map((_, i) => Math.max(0, o.tk[i] | 0));
  const R = o.tkRun; if (R && R.g >= 0 && R.g <= COS_TK_TOP) SHOP.tkRun = { g: R.g | 0, left: clampLv(R.left, TICKET_TRIES), log: Array.isArray(R.log) ? R.log.slice(0, TICKET_TRIES).map(Boolean) : [] };
  if (ALL) { // ?allshop: 모든 상품 보유 + 전설 50단계 장비 한 벌 + 별 조각 넉넉히 (저장하지 않으니 진짜 기록은 그대로다)
    for (const id in ITEMS) SHOP.own[id] = isPaint(ITEMS[id]) ? 99 : 1;
    GEAR_SLOTS.forEach((q, i) => { const it = addGear(q.k, 4, i % 3); it.lv = GEAR_GRADES[4].cap; SHOP.gear.on[q.k] = it.id; });
    bank = 999999; return;   // 강화 트랙은 0 단계에서 시작한다(강화를 직접 해 볼 수 있게)
  }
  if (refund || dirty) persist();   // 장비까지 불러온 뒤에 저장한다
})();

function persist() {
  SHOP.ver++;
  if (ALL) return;
  const cnt = {}; for (const id in SHOP.own) if (SHOP.own[id] > 1) cnt[id] = SHOP.own[id];
  save(KEY, JSON.stringify({ own: Object.keys(SHOP.own).filter(id => SHOP.own[id] > 0), cnt, eq: SHOP.eq, up: SHOP.up, gear: SHOP.gear, tk: SHOP.tk, tkRun: SHOP.tkRun, cargo: SHOP.cargo, satHide: SHOP.satHide, pv: 1 }));
  save(KEY_SHARDS, SHOP.shards);
}

function clampLv(v, top) { return Math.max(0, Math.min(top, v | 0)); }

/* ---------- 강화 (단계표는 shop-data.js 의 UPGRADES) ---------- */
/** 다음 단계 {lv, cost, p}. 이미 최고 단계면 null */
export function upNext(k) {
  const L = UPGRADES[k].levels, s = SHOP.up[k], n = s.max + 1;
  return n < L.length ? { lv: n, cost: L[n].cost, p: L[n].p } : null;
}
/** 강화 시도: 비용을 내고 확률대로 한 단계 오른다. 'ok' 성공(새 단계를 바로 적용) · 'fail' 실패(별 조각만 소모) · 'poor' 조각 부족 · 'max' 최고 단계 */
export function upTry(k, roll = Math.random()) {
  const nx = upNext(k); if (!nx) return 'max';
  if (SHOP.shards < nx.cost) return 'poor';
  wallet(-nx.cost);
  const ok = roll < nx.p;
  if (ok) SHOP.up[k] = { max: nx.lv, use: nx.lv };
  persist(); return ok ? 'ok' : 'fail';
}
/** 도달한 단계 중 하나를 적용한다. 바뀌었으면 true */
export function upUse(k, lv) {
  const s = SHOP.up[k]; if (lv < 0 || lv > s.max || lv === s.use) return false;
  s.use = lv; persist(); return true;
}

/** 지금 사야 하는 가격 */
export const priceOf = it => it.price;
export const owned = it => !!SHOP.own[it.id];
/** 출석 등에서 지정한 장식은 처음 한 번만 지급한다. */
export function grantFirstCos(it) {
  if (!it || it.tab !== 'fx' || owned(it)) return false;
  SHOP.own[it.id] = 1;
  persist(); return true;
}
/** 페인트는 부위(target)마다 따로 칠한다: 그 부위에 칠해져 있는지. 다른 상품은 자기 칸에 장착돼 있는지 */
export const equipped = (it, target) => it.slot === 'pt' ? SHOP.eq[target] === it.id : SHOP.eq[it.slot] === it.id;
/** 이 페인트가 칠해진 부위들 */
export const paintedOn = it => PAINT_TARGETS.filter(t => SHOP.eq[t.k] === it.id).map(t => t.k);

/** 구매: 페인트만 산다(몇 번이든, 가방에 한 통씩). 이펙트는 상자·티켓으로 얻는다. 결과: 'ok' · 'poor'(별 조각 부족) · 'no' */
export function buy(it) {
  if (!isPaint(it)) return 'no';
  if (SHOP.shards < it.price) return 'poor';
  wallet(-it.price); SHOP.own[it.id] = (SHOP.own[it.id] || 0) + 1;
  persist(); return 'ok';
}

/* ---------- 이펙트 티켓 (값은 shop-data.js 의 TICKET*) ---------- */
export function buyTicket(i) { const t = TICKETS[i]; if (!t || SHOP.shards < t.price) return 'poor'; wallet(-t.price); SHOP.tk[i]++; persist(); return 'ok'; }
/** 티켓 하나를 쓴다(진행 중인 티켓이 없을 때만) */
export function startTicket(i) { if (SHOP.tkRun || !SHOP.tk[i]) return null; SHOP.tk[i]--; SHOP.tkRun = { g: TICKETS[i].g, left: TICKET_TRIES, log: [] }; persist(); return SHOP.tkRun; }
/** 강화 기회 하나: 성공하면 한 희귀도 위. 결과 true/false, 못 하면 null */
export function ticketTry() {
  const R = SHOP.tkRun; if (!R || !R.left || R.g >= COS_TK_TOP) return null;
  const ok = Math.random() < TICKET_P[R.g]; R.left--; if (ok) R.g++; R.log.push(ok); persist(); return ok;
}
/** 지금 희귀도의 이펙트 하나를 골라 받는다 → {g, cos, dup} */
export function ticketPick(id) {
  const R = SHOP.tkRun, it = ITEMS[id]; if (!R || !it || !COS_POOL[R.g].includes(it)) return null;
  const dup = !!SHOP.own[id]; SHOP.own[id] = (SHOP.own[id] || 0) + 1; SHOP.tkRun = null; persist();
  return { g: it.g, cos: id, dup };
}
/** 장착. 페인트는 고른 부위에 칠하고 가방에서 한 통을 쓴다 */
export function equip(it, target) {
  if (!SHOP.own[it.id]) return;
  if (isPaint(it)) { if (SHOP.eq[target] === it.id) return; useOne(it); SHOP.eq[target] = it.id; } else SHOP.eq[it.slot] = it.id;
  persist();
}
const useOne = it => { if (--SHOP.own[it.id] <= 0) delete SHOP.own[it.id]; };
export function unequip(it, target) { delete SHOP.eq[it.slot === 'pt' ? target : it.slot]; persist(); }

/* ---------- 장비 (값은 shop-data.js 의 GEAR_*) ---------- */
/** 부가능력을 등급 수(SUB_N)만큼 채우고 값을 그 등급 값으로 맞춘다. 첫 번째는 종류의 고유 능력, 나머지는 주 능력치와 겹치지 않게 무작위 */
function fillSubs(it) {
  const n = SUB_N[it.g], sig = GS[it.s].kinds[it.k].sig, main = GS[it.s].stat;
  it.sub = (it.sub || []).filter(q => GEAR_SUBS[q.k]).slice(0, n);
  if (n && !it.sub.some(q => q.k === sig)) it.sub.unshift({ k: sig, v: 0 }), it.sub.length = Math.min(it.sub.length, n);
  while (it.sub.length < n) { const pool = Object.keys(GEAR_SUBS).filter(k => k !== main && !it.sub.some(q => q.k === k)); it.sub.push({ k: pick(pool), v: 0 }); }
  for (const q of it.sub) q.v = GEAR_SUBS[q.k].v[it.g - 2];
  return it;
}
/** 저장된 장비를 읽는다. 처음이면 일반 장비 한 벌을 장착해 준다. 종류·부가능력이 없는 예전 장비는 채워 준다. 저장할 것이 생겼으면 true */
function restoreGear(v) {
  const G2 = SHOP.gear;
  if (!v || !Array.isArray(v.bag)) { GEAR_SLOTS.forEach(q => { G2.on[q.k] = addGear(q.k, 0, 0).id; }); return true; }
  let dirty = false;
  for (const it of v.bag) {
    if (!it || !GS[it.s] || !GEAR_GRADES[it.g | 0] || !(it.id > 0)) continue;
    const g = it.g | 0, nk = GS[it.s].kinds.length, k = it.k == null ? (it.id | 0) % nk : Math.max(0, Math.min(nk - 1, it.k | 0));
    const was = Array.isArray(it.sub) ? it.sub.map(q => q && q.k) : null, nu = fillSubs({ id: it.id | 0, s: it.s, k, g, lv: Math.max(1, Math.min(GEAR_GRADES[g].cap, it.lv | 0)), sub: was ? was.map(q => ({ k: q })) : [] });
    if (it.k == null || !was || was.join() !== nu.sub.map(q => q.k).join()) dirty = true;   // 없어진 부가능력(예전 보스전 산소)은 다른 것으로 바뀐다
    G2.bag.push(nu);
  }
  G2.n = Math.max(v.n | 0, ...G2.bag.map(it => it.id + 1), 1);
  for (const k in v.on || {}) { const it = gearById(v.on[k]); if (it && it.s === k) G2.on[k] = it.id; }
  return dirty;
}
export function gearById(id) { return SHOP.gear.bag.find(it => it.id === id) || null; }   // 함수 선언: 맨 위의 restore() 가 먼저 부른다
export function gearOn(it) { return SHOP.gear.on[it.s] === it.id; }
/** 가방에 장비를 넣는다(저장은 부른 쪽이). 종류 k 를 안 주면 무작위. 가방이 차 있으면 넣지 않고 null */
function addGear(s, g, k) {
  if (SHOP.gear.bag.length >= GEAR_BAG) return null;
  const it = fillSubs({ id: SHOP.gear.n++, s, k: k == null ? Math.floor(Math.random() * GS[s].kinds.length) : k, g, lv: 1, sub: [] }); SHOP.gear.bag.push(it); return it;
}
/** 등급 가중치 w 대로 등급 하나를 뽑는다 (장비·장식 상자 공용) */
function rollGrade(w) {
  const sum = w.reduce((a, b) => a + b, 0);
  let g = 0, x = Math.random() * sum; while (g < w.length - 1 && x >= w[g]) x -= w[g++];
  while (!w[g]) g--;   // 가중치 0 등급에 걸리지 않게(부동소수 끝자락)
  return g;
}
/** 등급 가중치 w 대로 장비 하나를 뽑아 가방에 넣는다. 가방이 차 있으면 등급 값만큼 별 조각으로 바꾼다. {s, g, it(넣었으면), shards(바꿨으면)} */
function rollGear(w, box) {
  const g = rollGrade(w), s = box && box.sat ? (Math.random() < box.sat ? 'sat' : pick(GEAR_SLOTS.filter(q => !q.sat)).k) : pick(GEAR_SLOTS).k, it = addGear(s, g);   // 위성 상자는 위성이 잘 나온다
  if (!it) wallet(GEAR_SALVAGE[g]);
  return { s, g, k: it ? it.k : 0, it, shards: it ? 0 : GEAR_SALVAGE[g] };
}
/** 보스를 잡았다: 확률(또는 반드시)로 장비를 얻는다 */
export function dropGear(sure) { if (!sure && Math.random() >= GEAR_DROP * endlessReward()) return null; const r = rollGear(GEAR_DROP_W); persist(); return r; }
/** 상자 n 개(1 또는 10)를 연다. free 면 값을 받지 않는다(출석 보상). 'poor' 또는 얻은 것 목록:
 *  장비 상자는 장비 {s, g, it | shards}, 장식 상자(box.cos)는 장식 {g, cos 상품 id, dup 이미 있던 것} */
export function openBox(box, n, free) {
  const cost = free ? 0 : n === 10 ? box.ten : box.price;
  if (SHOP.shards < cost) return 'poor';
  wallet(-cost);
  const out = []; for (let i = 0; i < n; i++) out.push(box.cos ? grantCos(rollGrade(box.w)) : rollGear(box.w, box));
  persist(); return out;
}

/* ---------- 장식 상자 · 합성 (희귀도는 shop-data.js 의 COS_*) ---------- */
/** 희귀도 gi 의 장식 하나를 얻는다. 아직 없는 것(그리고 avoid 에 없는 것)을 먼저 고른다. 이미 있으면 여분이 하나 는다 */
function grantCos(gi, avoid) {
  const pool = COS_POOL[gi], fresh = pool.filter(it => !SHOP.own[it.id] && !(avoid && avoid.has(it.id))), other = pool.filter(it => !(avoid && avoid.has(it.id)));
  const it = pick(fresh.length ? fresh : other.length ? other : pool), dup = !!SHOP.own[it.id];
  SHOP.own[it.id] = (SHOP.own[it.id] || 0) + 1;
  return { g: gi, cos: it.id, dup };
}
/** 희귀도 gi 의 여분 수 (가진 개수에서 하나씩 뺀 것의 합) */
export const cosSpares = gi => COS_POOL[gi].reduce((n, it) => n + Math.max(0, (SHOP.own[it.id] || 0) - 1), 0);
/** 희귀도 gi 의 여분 COS_MERGE 개를 합쳐 한 단계 위 희귀도의 다른 장식 하나로. 여분이 많은 것부터 쓴다. 못 하면 null */
export function cosMerge(gi) {
  if (gi >= COS_TOP || cosSpares(gi) < COS_MERGE) return null;
  const src = COS_POOL[gi].filter(it => SHOP.own[it.id] > 1).sort((a, b) => SHOP.own[b.id] - SHOP.own[a.id]);
  let need = COS_MERGE; const from = [];   // from: 쓴 여분(합성 연출에서 모여드는 그림)
  for (const it of src) while (need && SHOP.own[it.id] > 1) { useOne(it); from.push(it.id); need--; }
  const r = grantCos(gi + 1, new Set(src.map(it => it.id)));
  persist(); return Object.assign(r, { from });
}
/** 장착 장비와 이펙트 원본은 보존한다. 가방 초과 시와 같은 등급별 환산가를 쓴다. */
export function salvageInfo(it) {
  const cos = COS_POOL[it.g]?.includes(it);
  const max = cos ? Math.max(0, (SHOP.own[it.id] || 0) - 1)
    : gearById(it.id) === it && !gearOn(it) ? 1 : 0;
  return { cos, max, unit: GEAR_SALVAGE[it.g] };
}
export function salvage(it, count) {
  const { cos, max, unit } = salvageInfo(it);
  if (!Number.isInteger(count) || count < 1 || count > max || !unit) return 0;
  if (cos) SHOP.own[it.id] -= count;
  else SHOP.gear.bag.splice(SHOP.gear.bag.indexOf(it), 1);
  const amount = count * unit;
  wallet(amount); persist();
  return amount;
}

export function gearEquip(it) { SHOP.gear.on[it.s] = it.id; persist(); }
export function gearUnequip(it) { if (gearOn(it)) { delete SHOP.gear.on[it.s]; persist(); } }
/** 다음 단계 비용. 최대 단계면 null */
export const gearNextCost = it => it.lv < GEAR_GRADES[it.g].cap ? gearLvCost(it.lv) : null;
/** 한 단계 강화. 'ok' · 'poor' · 'max' */
export function gearLvUp(it) {
  const c = gearNextCost(it); if (c == null) return 'max';
  if (SHOP.shards < c) return 'poor';
  wallet(-c); it.lv++; persist(); return 'ok';
}
/** 합성 재료: 이 장비와 같은 칸·같은 등급인 다른 장비 GEAR_MERGE − 1 개(장착 안 한 것·낮은 단계부터). 최고 등급(신화)이거나 모자라면 null */
export function mergeMates(it) {
  if (it.g >= GEAR_GRADES.length - 1) return null;
  const m = SHOP.gear.bag.filter(q => q !== it && q.s === it.s && q.g === it.g).sort((a, b) => gearOn(a) - gearOn(b) || a.lv - b.lv).slice(0, GEAR_MERGE[it.g] - 1);
  return m.length === GEAR_MERGE[it.g] - 1 ? m : null;
}
/** 재료를 합쳐 다음 등급 하나로: 종류·부가능력은 고른 장비를 잇고(값은 새 등급 값, 모자란 칸은 새로 붙는다), 단계는 재료 중 가장 높은 것.
 *  재료 중 하나를 장착하고 있었으면 새 장비를 장착한다 */
export function gearMerge(it) {
  const m = mergeMates(it); if (!m) return null;
  const all = [it, ...m], wasOn = all.some(gearOn);
  SHOP.gear.bag = SHOP.gear.bag.filter(q => !all.includes(q));
  const nu = fillSubs({ id: SHOP.gear.n++, s: it.s, k: it.k, g: it.g + 1, lv: Math.max(...all.map(q => q.lv)), sub: it.sub.map(q => ({ k: q.k })) });
  SHOP.gear.bag.push(nu);
  if (wasOn) SHOP.gear.on[it.s] = nu.id;
  persist(); return nu;
}
/** 장비 하나의 주 효과: {stat, v(%p), shield(개)} */
export const gearFx = it => {
  const q = GS[it.s], v = gearBonus(it.s, it.g, it.lv);
  if (q.sat) { const fn = q.kinds[it.k].fn, as = { mine: 'shard', anchor: 'decay' }[fn]; return { stat: as || null, v: as ? SAT[fn](v) : 0, sat: v, fn, shield: 0 }; }   // 위성: 능력치 대신 기능(채굴 위성은 별 조각 획득, 닻 위성은 궤도 능력치로 합산)
  return { stat: q.stat, v, shield: q.shield ? q.shield[it.g] : 0 };
};
/** 장비의 주 효과 한 줄(장비 창·장비 칸·개봉 연출 공용). short: 장비 칸 옆 짧은 글 */
export const gearMain = (it, short) => { const f = gearFx(it); return f.fn ? satText(f.fn, f.sat, short) : STAT_INFO[f.stat].n + ' +' + f.v + (short ? '' : '%p' + (f.shield ? ' · 비상 추진기 +' + f.shield : '')); };
/** 위성 투명 켜고 끄기 */
export function satToggle() { SHOP.satHide = !SHOP.satHide; persist(); }
/** 장착한 장비 전체의 효과 {능력치·부가능력: 값, shield: 개} */
export function gearTotals() {
  const t = {}, add = (k, v) => { t[k] = (t[k] || 0) + v; };
  for (const k in SHOP.gear.on) {
    const it = gearById(SHOP.gear.on[k]); if (!it) continue;
    const f = gearFx(it); if (f.stat) add(f.stat, f.v); if (f.shield) add('shield', f.shield);
    for (const q of it.sub) add(q.k, q.v);
  }
  return t;
}

/** 판이 끝났다(사망·클리어): 이번 판 별 점수(배율·체인 반영 후)의 절반(SHARD_RATE .5, 장비의 별 조각 획득만큼 더)을 별 조각으로 저장한다. 같은 판에서 두 번 불러도 중복 지급하지 않는다.
 * 디버그판은 저장하지 않는다. TON 618 을 쓰러뜨린 뒤(무한 모드)에도 계속 쌓인다. 이번에 얻은 개수를 돌려준다 */
export function settleRun() {
  if (G.debug || G.tuto) return 0;
  const gain = Math.max(0, Math.floor(G.starScore * SHARD_RATE * shardMul() * endlessReward()) - G.starPaid);
  if (!gain) return 0;
  G.starPaid += gain; G.shardGain += gain; wallet(gain); persist();
  return gain;
}

/** 별 조각을 직접 지급한다 (튜토리얼·출석 보상) */
/** 화물 캡슐 n 개를 들여온다 / 하나 쓴다(없으면 false) */
export function addCargo(n) { SHOP.cargo += n; persist(); }
export function useCargo() { if (SHOP.cargo <= 0) return false; SHOP.cargo--; persist(); return true; }
export function grantShards(n) { wallet(n); persist(); }


/** 새 판의 시작 능력치에 장착한 장비의 효과를 얹는다 (디버그판은 applyDebugRun 이 덮어쓴다) */
export function applyGear(stats) {
  const t = gearTotals(); for (const k in t) stats[k] += t[k];
}

/** 별 조각을 쓴다(블랙쉽 티켓 같은 내부 결제용). 모자라면 false */
export function spendShards(n) {
  if (SHOP.shards < n) return false;
  wallet(-n); persist(); return true;
}
