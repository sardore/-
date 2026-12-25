/* 하루 한 번 받는 것들의 저장 상태와 규칙(현지 날짜 기준).
 * 출석 보상: 며칠 거르더라도 순서는 이어지고(받은 날 수), 7칸을 다 받으면 1일째로 돌아간다. 보상표는 shop-data.js DAILY, 화면은 draw-daily.js
 * 무료 열기: 상자 1개를 공짜로 여는 횟수. 보급 상자(GEAR_BOXES 의 free)는 하루 1회 + 스테이지에서 가져온 화물 캡슐 수(cargo.js → SHOP.cargo),
 * 그 밖에 기간 한정 선물(shop-data.js FREE_GIFTS: 그날 하루만, 계정마다 한 번)이 그 상자에 더해진다. 모두 같은 '무료 열기' 단추로 연다. 화면은 shop-gear-ui.js */
import { load, save } from './util.js';
import { ITEMS, LIST, DAILY, GEAR_BOXES, FREE_GIFTS } from './shop-data.js';
import { grantFirstCos, owned, grantShards, SHOP, useCargo } from './shop.js';

const KEY = 'swingby_daily';
/** n 지금까지 받은 날 수 · last 마지막으로 받은 날(현지 날짜 'y-m-d') · box 일일 상자를 마지막으로 연 날 · gift 이미 쓴 기간 한정 선물 id */
export const DAY = { n: 0, cos: '', last: '', box: '', gift: [] };
(function restore() {
  let o; try { o = JSON.parse(load(KEY, '{}')) || {}; } catch (e) { o = {}; }
  DAY.cos = typeof o.cos === 'string' ? o.cos : '';
  DAY.n = Math.max(0, o.n | 0); DAY.last = typeof o.last === 'string' ? o.last : ''; DAY.box = typeof o.box === 'string' ? o.box : ''; DAY.gift = Array.isArray(o.gift) ? o.gift.filter(s => typeof s === 'string') : [];
  // 6일차 보상이 바뀐 날 이미 조각을 받은 경우, 다음 접속이 늦어도 출석 기록을 기준으로 보충한다.
  const reward = DAILY[(DAY.n - 1) % DAILY.length];
  if (DAY.last === '2026-12-20' && reward?.firstCos === 'trail_tetris' && grantFirstCos(ITEMS[reward.firstCos])) {
    DAY.cos = reward.firstCos;
    save(KEY, JSON.stringify(DAY));
  }
})();

const dayKey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
/** 오늘 아직 안 받았나 */
export const dailyReady = () => DAY.last !== dayKey(new Date());
/** 이번 7일 줄에서 받은 칸 수(0~7). 오늘 받을 칸은 이 번호 */
export const dailyDone = () => dailyReady() ? DAY.n % DAILY.length : (DAY.n - 1) % DAILY.length + 1;
/** 다음 날(현지 자정)까지 남은 밀리초 */
export function msToMidnight() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d; }
/** 자정까지 남은 시간 'hh:mm:ss' */
export function untilMidnight() {
  const s = Math.ceil(msToMidnight() / 1000), p = v => String(v).padStart(2, '0');
  return p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
}
/** 오늘 무료 1회를 아직 안 썼나 */
const dailyBoxReady = () => DAY.box !== dayKey(new Date());
/** 상자 box 에 오늘 걸려 있고 아직 안 쓴 기간 한정 선물 */
const giftsFor = box => FREE_GIFTS.filter(q => q.box === box.k && q.day === dayKey(new Date()) && !DAY.gift.includes(q.id));
/** 상자 box 를 지금 공짜로 열 수 있는 횟수(보급 상자: 오늘 1회 + 화물 캡슐, 그리고 기간 한정 선물) */
export const freeBoxes = box => (box.free ? (dailyBoxReady() ? 1 : 0) + SHOP.cargo : 0) + giftsFor(box).length;
/** 지금 공짜로 받을 수 있는 기간 한정 장식(shop-data.js 의 until: 그날 현지 자정까지). 없거나 이미 받았으면 undefined */
export const cosGift = () => LIST.find(it => {
  if (!it.until || owned(it)) return false;
  const [y, m, d] = it.until.split('-');
  return new Date() < new Date(y, m - 1, +d + 1);
});
/** 기간 한정 장식을 받는다. 그 사이 기간이 끝났으면 null */
export function claimCosGift() { const it = cosGift(); return it && grantFirstCos(it) ? it : null; }
/** 어느 상자든 무료 열기가 남았나(보급 칸 금빛 마름모) */
export const freeAny = () => GEAR_BOXES.some(b => freeBoxes(b) > 0);
/** 상자 box 의 무료 열기 하나를 쓴다: 오늘이 지나면 사라지는 선물 → 오늘 1회 → 화물 캡슐 순. 남은 게 없으면 false */
export function claimFreeBox(box) {
  const gf = giftsFor(box)[0];
  if (gf) { DAY.gift.push(gf.id); save(KEY, JSON.stringify(DAY)); return true; }
  if (!box.free) return false;
  if (dailyBoxReady()) { DAY.box = dayKey(new Date()); save(KEY, JSON.stringify(DAY)); return true; }
  return useCargo();
}
// 수령한 칸은 이번 주기에 실제 받은 장식을 유지한다.
export function dailyReward(i, done = dailyDone()) {
  const r = DAILY[i], it = ITEMS[r.firstCos];
  return it && (i < done ? DAY.cos === it.id : !owned(it)) ? { cos: it } : r;
}
/** 오늘 보상 칸 번호와 보상. 별 조각은 바로 들어가고, 상자는 {box} 로 돌려준다(여는 연출은 화면 쪽). 이미 받았으면 null */
export function claimDaily() {
  if (!dailyReady()) return null;
  const i = dailyDone(), r = dailyReward(i, i);
  if (i === 0) DAY.cos = '';
  if (r.cos && grantFirstCos(r.cos)) DAY.cos = r.cos.id;
  DAY.n++; DAY.last = dayKey(new Date()); save(KEY, JSON.stringify(DAY));
  if (r.shards) grantShards(r.shards);
  return { i, cos: r.cos, shards: r.shards || 0, box: r.box ? GEAR_BOXES.find(b => b.k === r.box) : null };
}
