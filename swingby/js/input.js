/* 입력: 터치/마우스/키보드를 게임 동작으로 연결한다.
 * 누르는 동안 차지하고 떼면 발사. */
import { G, V, cv } from './state.js';
import { audioUnlock, toggleMute, beep } from './audio.js';
import { beginAim, turnInAir, cycleSkill } from './endless-skills.js';
import { pressStart, pressEnd, cancelCharge } from './player.js';
import { choose, startRun, hasUnlock } from './progress.js';
import { startTutorial, tutoPress } from './tutorial.js';
import { startOps, MODE, toggleMode } from './ops.js';
import { pickLayout } from './draw-pick.js';
import { dailyShown, dailyTap, openDaily, closeDaily } from './draw-daily.js';
import { MUTE_HIT, rewardShown } from './draw-ui.js';
import { openMap, mapDown, mapMove, mapUp, mapWheel, mapKey, closeMap } from './map-ui.js';
import { opsMapDown, opsMapMove, opsMapUp, opsMapWheel, closeOpsMap } from './ops-map-ui.js';
import { pressDown, pressMove, pressUp } from './press.js';
import { openShop, closeShop, shopDown, shopMove, shopUp, shopWheel, moveTitlePointer, titleMenuHit, deadShopHit, deadModeHit } from './shop-ui.js';

/** 눌렀을 때. screen 좌표(px,py)는 화면 픽셀, key 가 true 면 키보드 입력 */
// 누른 화면에만 뗌을 전달한다. 즉시 처리하는 버튼은 등록하지 않는다.
const owners = new Map();
export function pointerDown(px, py, key, id = key ? 'key' : 'pointer') {
  if (owners.has(id)) pointerUp(null, null, true, id);
  audioUnlock();
  const x = px / V.S, y = py / V.S;
  if (G.tuto && !key && (G.st === 'play' || G.st === 'pick') && tutoPress(x, y)) return;   // 나가기·건너뛰기 버튼
  const muteHit = !key && x > V.VW - MUTE_HIT && y > V.VH - MUTE_HIT;
  if (muteHit) { toggleMute(); return; }
  if (G.st === 'pause') { G.st = 'play'; return; }   // 일시정지: 누르면 이어 간다(이 누름으로는 발사하지 않는다). 음소거 단추는 그대로 음소거
  if (G.st === 'play' && G.held) return;
  owners.set(id, G.st);
  if (G.st === 'play') G.held = true;
  else if (!key) pressDown(x, y);   // UI 화면의 누름 반응(press.js)
  switch (G.st) {
    case 'title': {
      if (dailyShown()) { if (!key) dailyTap(x, y); break; }   // 출석 창이 떠 있으면 탭은 창으로
      const mk = key ? null : titleMenuHit(x, y);
      if (mk === 'shop') openShop();
      else if (mk === 'daily') openDaily();
      else if (mk === 'ops') { if (hasUnlock('ops') || MODE.ops) toggleMode(); else beep(160, .12, 'square', .05); }   // 블랙쉽은 2-1 을 깨야 열린다
      else if (MODE.ops) startOps(); else { openMap(); beep(520, .08); }   // 일반 모드: 성도에서 스테이지를 고른다
      break;
    }
    case 'map': if (key) mapKey(); else mapDown(x, y); break;
    case 'opsmap': if (!key) opsMapDown(x, y); break;
    case 'shop': if (!key) shopDown(x, y); break;
    case 'play': beginAim(); pressStart(); break;
    case 'pick': {
      if (G.pickMode === 'rescue') { if (G.pickT > .8) choose(0); return; }   // 구출 안내: 어디를 눌러도(키 포함) 넘어간다
      if (G.pickT < .45 || key) return;
      pickLayout().rects.forEach((r, i) => { if (x < r.x || x > r.x+r.w || y < r.y || y > r.y+r.h) return;
        const c = G.pickMode === 'card' && G.cards[i];
        if (c?.skill && c.options.length > 1 && (x < r.x+48 || x > r.x+r.w-48)) cycleSkill(c, x < r.x+48 ? -1 : 1);
        else choose(i); });
      break;
    }
    case 'clear': // 튜토리얼·스테이지 클리어는 성도로(새로 닿은 스테이지로 카메라가 간다), 블랙쉽은 타이틀로
      if (G.chClear) { if (rewardShown()) { const { node, next } = G.reward; startRun(); openMap(node, next); } }
      else if (G.clearT > 1) startRun();
      break;
    case 'dead': if (G.deadT > .7) { if (G.tuto) startTutorial(); else if (!key && deadShopHit(x, y)) openShop(); else if (!key && deadModeHit(x, y)) { if (G.ops) { startRun(); toggleMode(); G.st = 'title'; } else { startRun(); openMap(); } } else if (G.ops) { if (!startOps()) startRun(); } else { startRun(); G.st = 'play'; } } break;
  }
}
/** 뗐을 때. 상점에서는 탭·드래그 판정에 위치가 필요하다(위치가 없으면 취소). cancel: 터치 취소·창 전환이라 충전 중이던 발사도 쏘지 않는다 */
export function pointerUp(px, py, cancel, id = px === undefined ? 'key' : 'pointer') {
  const owner = owners.get(id);
  if (!owners.delete(id)) return;
  if (owner === 'play') {
    G.held = false;
    if (cancel || G.st !== owner) cancelCharge();
    else if (!turnInAir(px, py)) pressEnd();
    return;
  }
  pressUp();
  if (owner !== G.st) return;
  const x = cancel || px == null ? null : px / V.S, y = cancel || py == null ? null : py / V.S;
  if (owner === 'shop') shopUp(x, y);
  else if (owner === 'map') mapUp(x, y);
  else if (owner === 'opsmap') opsMapUp(x, y);
}

export function bindInput() {
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); pointerDown(e.clientX, e.clientY, false, e.pointerId); });
  cv.addEventListener('pointerup', e => pointerUp(e.clientX, e.clientY, false, e.pointerId));
  cv.addEventListener('pointercancel', e => pointerUp(null, null, true, e.pointerId));
  cv.addEventListener('pointermove', e => {
    if (e.buttons && owners.get(e.pointerId) !== G.st) return;
    pressMove(e.clientX / V.S, e.clientY / V.S);
    if (G.st === 'shop') shopMove(e.clientY / V.S);
    if (G.st === 'map') mapMove(e.clientY / V.S);
    if (G.st === 'opsmap') opsMapMove(e.clientY / V.S);
    if (G.st === 'title' && e.pointerType === 'mouse') moveTitlePointer(e.clientX / V.S, e.clientY / V.S);
  });
  cv.addEventListener('pointerleave', () => moveTitlePointer(-1, -1));
  cv.addEventListener('wheel', e => { if (G.st === 'shop') shopWheel(e.deltaY); else if (G.st === 'map') mapWheel(e.deltaY); else if (G.st === 'opsmap') opsMapWheel(e.deltaY); }, { passive: true });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', () => { for (const id of owners.keys()) pointerUp(null, null, true, id); });
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if (G.st === 'pick' && G.pickMode === 'card' && G.pickT > .45 && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      cycleSkill(G.cards.find(c=>c.skill), e.key === 'ArrowLeft' ? -1 : 1); return;
    }
    if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
    if (G.st === 'shop') { if (e.key === 'Escape') closeShop(); return; }
    if (G.st === 'title' && dailyShown() && e.key === 'Escape') { closeDaily(); return; }
    if (G.st === 'map' && e.key === 'Escape') { closeMap(); return; }
    if (G.st === 'opsmap' && e.key === 'Escape') { closeOpsMap(); return; }
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); pointerDown(0, 0, true, e.code); }
    else if (G.st === 'pick' && G.pickT > .45 && '123'.includes(e.key)) choose(+e.key - 1);
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') pointerUp(null, null, false, e.code); });
}
