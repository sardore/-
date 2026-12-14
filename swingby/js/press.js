/* UI 누름 반응: 지금 누르고 있는 자리와 뗀 시각을 한 곳에 둔다.
 *  - 버튼은 pushed(r, 그리기) 로 그린다: 누르는 동안 살짝 들어가고 밝아지며, 떼면 짧게 번쩍인다. 판정은 지금 좌표계(스크롤·이동 포함) 기준이다.
 *  - 화면 어디를 눌러도(플레이 중 제외) 누른 자리에 육각 파문과 조각이 퍼진다(drawTaps).
 * 입력(input.js)이 pressDown/pressMove/pressUp 을 부르고, 그리기(draw.js)가 맨 위에 drawTaps 를 부른다. */
import { G, V, g } from './state.js';
import { cut, poly } from './gfx.js';

const P = { x: -1, y: -1, x0: 0, y0: 0, down: false, up: -9, ux: -1, uy: -1, taps: [] };
const MOVE_OFF = 10;   // 이만큼 끌면(스크롤) 누름을 푼다
const FLASH = .2;      // 뗀 뒤 번쩍임이 남는 시간(초)
const TAP = .42;       // 파문이 퍼지는 시간(초)

/** 좌표는 화면 논리 단위(px / V.S) */
export function pressDown(x, y) { Object.assign(P, { x, y, x0: x, y0: y, down: true }); P.taps.push({ x, y, t: G.T }); }
export function pressMove(x, y) { if (!P.down) return; P.x = x; P.y = y; if (Math.hypot(x - P.x0, y - P.y0) > MOVE_OFF) { P.down = false; P.up = -9; } }
export function pressUp() { if (!P.down) return; P.down = false; P.up = G.T; P.ux = P.x; P.uy = P.y; }

/** 지금 좌표계의 사각형 r 이 눌린 정도(0~1): 누르는 동안 1, 떼면 FLASH 동안 줄어든다 */
export function pressK(r) {
  const on = P.down, k = on ? 1 : Math.max(0, 1 - (G.T - P.up) / FLASH); if (k <= 0) return 0;
  const m = g.getTransform().inverse(), d = V.DPR * V.S, px = (on ? P.x : P.ux) * d, py = (on ? P.y : P.uy) * d;
  const lx = m.a * px + m.c * py + m.e, ly = m.b * px + m.d * py + m.f;
  return lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h ? k : 0;
}
/** 버튼 그리기: 눌리면 가운데로 살짝 줄고, 판 모양(c: 모서리 깎임)으로 밝은 막과 테두리가 덮인다 */
export function pushed(r, c, draw) {
  const k = pressK(r); if (!k) { draw(); return; }
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, sc = 1 - .045 * k;
  g.save(); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy); draw();
  cut(r.x, r.y, r.w, r.h, c); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,240,200,' + .16 * k + ')'; g.fill();
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(255,255,255,' + .75 * k + ')'; g.lineWidth = 1.6; g.stroke();
  g.restore();
}
/** 누른 자리의 파문: 돌며 퍼지는 육각 테 둘과 튀는 마름모 조각 */
export function drawTaps() {
  for (let i = P.taps.length - 1; i >= 0; i--) if (G.T - P.taps[i].t > TAP || G.T < P.taps[i].t) P.taps.splice(i, 1);
  if (!P.taps.length) return;
  g.save(); g.setTransform(V.DPR * V.S, 0, 0, V.DPR * V.S, 0, 0); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'miter';
  for (const t of P.taps) {
    const e = (G.T - t.t) / TAP, o = 1 - e, r = 8 + 30 * Math.sqrt(e);
    g.strokeStyle = 'rgba(255,236,180,' + .8 * o + ')'; g.lineWidth = 2 * o + .5; poly(t.x, t.y, r, 6, e * .9); g.stroke();
    g.strokeStyle = 'rgba(160,220,255,' + .5 * o + ')'; g.lineWidth = 1; poly(t.x, t.y, r * .6, 6, -e * 1.4 + .5); g.stroke();
    g.fillStyle = 'rgba(255,240,200,' + .9 * o + ')';
    for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2 + .3, d = r * 1.15; poly(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 2.4 * o + .4, 4, a); g.fill(); }
  }
  g.restore();
}
