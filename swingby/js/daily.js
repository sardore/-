/* 하루 한 번 받는 것들의 저장 상태와 규칙(현지 날짜 기준).
 * 출석 보상: 며칠 거르더라도 순서는 이어지고(받은 날 수), 7칸을 다 받으면 1일째로 돌아간다. 보상표는 shop-data.js DAILY, 화면은 draw-daily.js
 * 일일 상자: 상점 보급 화면의 첫 상자(GEAR_BOXES 의 daily)를 하루 한 번 공짜로 연다. 화면은 shop-gear-ui.js */
import { load, save } from './util.js';
import { DAILY, GEAR_BOXES } from './shop-data.js';
import { grantShards } from './shop.js';

const KEY = 'swingby_daily';
/** n 지금까지 받은 날 수 · last 마지막으로 받은 날(현지 날짜 'y-m-d') · box 일일 상자를 마지막으로 연 날 */
export const DAY = { n: 0, last: '', box: '' };
(function restore() {
  let o; try { o = JSON.parse(load(KEY, '{}')) || {}; } catch (e) { o = {}; }
  DAY.n = Math.max(0, o.n | 0); DAY.last = typeof o.last === 'string' ? o.last : ''; DAY.box = typeof o.box === 'string' ? o.box : '';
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
/** 오늘 일일 상자를 아직 안 열었나 */
export const dayBoxReady = () => DAY.box !== dayKey(new Date());
/** 일일 상자를 연 것으로 적는다. 이미 열었으면 false */
export function claimDayBox() {
  if (!dayBoxReady()) return false;
  DAY.box = dayKey(new Date()); save(KEY, JSON.stringify(DAY)); return true;
}
/** 오늘 보상 칸 번호와 보상. 별 조각은 바로 들어가고, 상자는 {box} 로 돌려준다(여는 연출은 화면 쪽). 이미 받았으면 null */
export function claimDaily() {
  if (!dailyReady()) return null;
  const i = dailyDone(), r = DAILY[i];
  DAY.n++; DAY.last = dayKey(new Date()); save(KEY, JSON.stringify(DAY));
  if (r.shards) grantShards(r.shards);
  return { i, shards: r.shards || 0, box: r.box ? GEAR_BOXES.find(b => b.k === r.box) : null };
}
