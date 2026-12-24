/* 화질 단계: 실제 프레임 간격을 재서, 느린 기기에서만 화면을 덜 촘촘하게 그린다. 빠른 기기는 0단계(원래 화질)에 머문다.
 * 그리기 시간의 대부분은 화면 전체를 덮는 배경의 그라데이션이라, 단계마다 화면 해상도를 낮추고 배경은 더 낮은 해상도의 판에 몇 프레임에 한 번만 그린다(draw.js) */
import { load, save } from './util.js';

/** res 화면 해상도 배율 · back 배경 판의 해상도 배율(0 이면 판을 쓰지 않고 화면에 바로) · every 배경을 다시 그리는 프레임 간격 · bloom 빛 번짐 */
const LEVELS = [
  { res: 1, back: 0, every: 1, bloom: true },
  { res: .85, back: .6, every: 2, bloom: true },
  { res: .7, back: .45, every: 2, bloom: true },
  { res: .55, back: .35, every: 3, bloom: false }
];
const LAST = LEVELS.length - 1, KEY = 'swingby_quality';
const MAX_PX = 2560 * 1440;   // 화면 픽셀 상한: 4K 전체 화면이 폰의 몇 배를 칠하지 않게 한다
const MIN_DPR = .5;
const SLOW = 21.5, SHARE = .4, WIN = 45, WIN_MS = 800, MIN_N = 12, SKIP = 8, GAP = 250;   // 느린 프레임(ms) · 그 비율 · 재는 프레임 수(아주 느리면 WIN_MS 가 지났을 때 MIN_N 개로도 판단한다) · 단계를 바꾼 뒤 건너뛸 프레임(판을 새로 굽는 동안) · 멈춤으로 보고 버릴 간격
const GAIN = .88;   // 끝 단계까지 낮춰도 간격이 이 배율 아래로 줄지 않으면 해상도 탓이 아니다(절전 모드의 30fps 제한 등)

let saved = Math.max(0, Math.min(LAST, +load(KEY, 0) | 0)), level = Math.max(0, saved - 1);   // 지난번보다 한 단계 높게 시작해 본다(한때 느렸던 기기가 낮은 화질에 갇히지 않게)
let n = 0, slow = 0, sum = 0, skip = SKIP, from = null, locked = false;
export const quality = () => LEVELS[level];
/** 이 창 크기에서 쓸 픽셀 비율 */
export function pixelRatio(cw, ch) {
  const full = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PX / Math.max(1, cw * ch)));
  return level ? Math.min(full, Math.max(MIN_DPR, full * LEVELS[level].res)) : full;
}
/** 창을 잠깐 떠났다 왔거나 화면 크기가 바뀌었다: 재던 것을 버린다 */
export function restartMeasure() { n = slow = sum = 0; skip = SKIP; }
/** 프레임 간격(ms)을 넣는다. 단계가 바뀌었으면 true */
export function measure(ms) {
  if (locked || !(ms > 0)) return false;
  if (ms > GAP) { restartMeasure(); return false; }
  if (skip > 0) { skip--; return false; }
  n++; sum += ms; if (ms > SLOW) slow++;
  if (n < WIN && (n < MIN_N || sum < WIN_MS)) return false;
  const avg = sum / n, late = slow / n >= SHARE; restartMeasure();
  if (!late) { from = null; if (saved !== level) keepLevel(); return false; }
  if (level < LAST) { if (!from) from = { level, avg }; return setLevel(level + 1); }
  locked = true;   // 더 낮출 곳이 없다
  return from && avg > from.avg * GAIN ? setLevel(from.level) : false;
}
const keepLevel = () => { saved = level; save(KEY, String(level)); };
function setLevel(v) { level = v; keepLevel(); return true; }
