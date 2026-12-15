/* 목적지 표시(공용): 가야 할 행성 둘레에서 맥동하는 고리와, 위에서 내려 꽂히며 통통 튀는 화살표.
 * 행성이 화면 위로 벗어나 있으면 위쪽 가장자리에 그쪽을 가리키는 삼각형을 띄운다.
 * 베텔게우스 외피 탈출의 목적지(draw-escape.js)와 길잡이 별(draw-star-tricks.js)이 같이 쓴다 */
import { G, g } from './state.js';
import { TAU, W0, clamp, hexA } from './util.js';
import { fs } from './stats.js';
import { viewTop, viewL, viewR, viewW } from './camera.js';

/** p: 행성 · col: 화살표 색 · ringCol: 고리와 가장자리 삼각형 색 */
export function goalMark(p, col, ringCol = col) {
  const T = G.T, fk = fs(), pul = .5 + .5 * Math.sin(T * 5), top = viewTop();
  g.strokeStyle = hexA(ringCol, .6 + .4 * pul); g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, p.R + 10 * fk + 6 * pul, 0, TAU); g.stroke();
  if (p.y > top + 70 * fk) arrowDown(p.x, p.y - p.R - 34 * fk - 8 * Math.abs(Math.sin(T * 4)) * fk, col);
  else {   // 화면 위로 벗어났으면: 위쪽 가장자리(진행 막대 아래)에 방향 표시
    const x = clamp(p.x, viewL() + 40 * fk, viewR() - 40 * fk), y = top + 110 * viewW() / W0 + 4 * Math.sin(T * 5) * fk;
    g.fillStyle = hexA(ringCol, .9); g.beginPath(); g.moveTo(x, y - 16 * fk); g.lineTo(x + 14 * fk, y + 6 * fk); g.lineTo(x - 14 * fk, y + 6 * fk); g.closePath(); g.fill();
  }
}
function arrowDown(x, y, col) {
  const fk = fs(), w = 16 * fk, h = 26 * fk;
  g.fillStyle = hexA(col, .95); g.strokeStyle = 'rgba(255,240,220,.9)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - w * .45, y - h); g.lineTo(x + w * .45, y - h); g.lineTo(x + w * .45, y - h * .35); g.lineTo(x + w, y - h * .35); g.lineTo(x, y + h * .2); g.lineTo(x - w, y - h * .35); g.lineTo(x - w * .45, y - h * .35); g.closePath(); g.fill(); g.stroke();
}
