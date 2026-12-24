/* 진입점: 초기화와 메인 루프 */
import { resize, g } from './state.js';
import { startRun, loadMap } from './progress.js';
import { step, pauseGame } from './game.js';
import { draw } from './draw.js';
import { bindInput } from './input.js';
import { installDebug } from './debug.js';
import { startOpsFromUrl } from './ops.js';
import { openOpsMap } from './ops-map-ui.js';
import { isDead } from './util.js';
import { measure, restartMeasure } from './quality.js';

if (isDead()) throw new Error('swingby: halted');   // 저장 조작으로 멈췄다(util.js ban)

window.addEventListener('resize', () => { resize(); restartMeasure(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
window.addEventListener('blur', pauseGame);
resize();
loadMap();
startRun();
bindInput();
installDebug();
startOpsFromUrl(new URLSearchParams(location.search));   // ?ops 로 블랙쉽 바로 시작
if (new URLSearchParams(location.search).has('opsmap')) openOpsMap(+new URLSearchParams(location.search).get('opsmap') || Date.now());   // 작전 지도 미리보기(시안)

let last = 0;
const seen = new Set();
/** 한 프레임의 예외가 게임 전체를 멈추지 않게 한다: 다음 프레임을 먼저 예약하고, 갱신·그리기를 따로 감싸 같은 오류는 한 번만 남긴다 */
function fail(where, e) {
  const k = where + ':' + (e && e.message);
  if (!seen.has(k)) { seen.add(k); console.error('[swingby] ' + where + ' 오류', e); }
}
function frame(now) {
  if (isDead()) return;   // 판 도중 조작을 만났다: 루프를 끊는다
  requestAnimationFrame(frame);
  if (last && measure(now - last)) resize();   // 느린 기기: 화질 단계를 바꾼다(quality.js)
  const dt = Math.min(.033, (now - last) / 1000 || 0); last = now;
  try { step(dt); } catch (e) { fail('step', e); }
  try { draw(); } catch (e) { fail('draw', e); if (g.reset) g.reset(); }   // 그리다 만 save() 가 쌓이지 않게 캔버스 상태를 처음으로 되돌린다
}
requestAnimationFrame(frame);
