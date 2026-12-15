/* 캔버스 그리기 도우미 */
import { g } from './state.js';
import { FONT, TAU } from './util.js';


const TELEMETRY_FONT = '"Swingby Telemetry", ui-monospace, monospace';
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motionPreference.matches;

/** 숫자와 영문 계기판 표기는 같은 폭을 유지한다 */
export function telemetry(text, x, y, size, color, align = 'center', maxWidth) {
  g.font = `700 ${size}px ${TELEMETRY_FONT}`;
  const width = g.measureText(text).width;
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(text, x, y, maxWidth ?? width);
  return width;
}

/* ---------- 도형 한 획: 지금 g 의 채우기·선 색으로 그린다 ---------- */
export const hsl = (h, s, l, a = 1) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')';
/** 원 경로만 만든다(채우기·선은 부른 쪽에서) */
export const circlePath = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
export const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
export const ring = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
export const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
export const dashed = (on, off, o) => { g.setLineDash([on, off]); g.lineDashOffset = o || 0; };
export const solid = () => g.setLineDash([]);

/** 각진 판 경로(UI 공용): 왼쪽 위·오른쪽 아래 모서리는 c 만큼, 나머지 둘은 조금만 깎는다. 행성처럼 날카로운 기하 모양 */
export function cut(x, y, w, h, c) {
  c = Math.max(0, Math.min(c, w / 2, h / 2)); const d = c * .3;
  g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + w - d, y); g.lineTo(x + w, y + d); g.lineTo(x + w, y + h - c); g.lineTo(x + w - c, y + h);
  g.lineTo(x + d, y + h); g.lineTo(x, y + h - d); g.lineTo(x, y + c); g.closePath();
}
/** 정다각형 경로: 중심 (x,y) · 반지름 r · n 각 · 회전 rot. UI 의 점·단추를 원 대신 마름모(4)·육각형(6)으로 그린다 */
export function poly(x, y, r, n, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2 - Math.PI / 2; i ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.closePath();
}
/** 둥근 사각형 경로(그림용: 고철선 등) */
export function rr(x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
/** 별 조각 아이콘 (상점·강화 창). c 를 주면 그 색으로(금빛 버튼 위) */
export function shardIcon(x, y, r, c) {
  g.fillStyle = c || '#ffe27a'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .72, y - r * .15); g.lineTo(x + r * .4, y + r); g.lineTo(x - r * .4, y + r); g.lineTo(x - r * .72, y - r * .15); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .72, y - r * .15); g.lineTo(x, y + r * .1); g.closePath(); g.fill();
}
/** 글자 한 줄 */
export function txt(s, x, y, size, c, al, wt) {
  g.font = (wt || 700) + ' ' + size + 'px ' + FONT; g.textAlign = al || 'center'; g.fillStyle = c || '#fff'; g.fillText(s, x, y);
}
/** 칩의 가로 길이 */
export function chipWidth(t, size = 11) { g.font = '700 ' + size + 'px ' + FONT; return g.measureText(t).width + 12; }
/** 알약 모양 칩. 그린 너비를 돌려준다 */
export function chip(t, x, y, color, size = 11) {
  g.font = '700 ' + size + 'px ' + FONT;
  const w = g.measureText(t).width + 12, h = size + 6;
  rr(x, y - h + 4, w, h, h / 2); g.fillStyle = hexRgba(color, .18); g.fill(); g.strokeStyle = hexRgba(color, .7); g.lineWidth = 1; g.stroke();
  txt(t, x + 6, y, size, color, 'left', 700);
  return w;
}
function hexRgba(h, a) {
  if (h[0] !== '#') return h;
  const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
}
