/* 블랙쉽 작전 지도 화면: 아래(출격)에서 위(탈출)로 3막이 쌓인 세로 지도. 데이터는 ops-map.js, 스크롤은 성도와 같은 scroll.js.
 * 성도(천체 그림)와 달리 작전 도면처럼 보인다: 어두운 판에 격자, 막마다 구역 색, 노드는 모서리를 깎은 판 위의 선 아이콘, 보스는 그 함선 그림 */
import { G, V, g } from './state.js';
import { TAU, PI, hexA } from './util.js';
import { OPS_BIOMES } from './ops-data.js';
import { SHIPS } from './ships.js';
import { drawOpsShip } from './ops-ship-art.js';
import { drawOpsBoss } from './ops-boss-art.js';
import { cut, txt, telemetry } from './gfx.js';
import { pushed } from './press.js';
import { makeOpsMap, ACTS, LAYERS, KINDS, bossOf } from './ops-map.js';
import { newScroll, scrollDown, scrollMove, scrollWheel, scrollStep, scrollUp } from './scroll.js';

const LH = 92, ACT_GAP = 2.6, BASE = 170, TOPBAR = 96;   // 층 높이 · 막 사이 여백(층 단위) · 아래 여백 · 제목 줄
const NR = { nav: 15, rescue: 15, supply: 15, event: 15, elite: 17, start: 16, boss: 25, final: 40, escape: 24 };   // 노드 반지름
const OM = { map: null, sc: newScroll(1) };
const ROMAN = ['I', 'II', 'III'];

const LIFT = { final: .7, escape: 1.6 };   // 큰 노드(최종 보스·탈출)는 이름까지 들어가게 조금 더 띄운다
const rowOf = nd => nd.a * (LAYERS + ACT_GAP) + nd.l - 1 + (LIFT[nd.t] || 0);
const colW = () => Math.min(V.VW, 440) - 70;
const px = nd => V.VW / 2 + (nd.x - .5) * colW();
const py = nd => V.VH - BASE - rowOf(nd) * LH + OM.sc.pos;
const topRow = () => 2 * (LAYERS + ACT_GAP) + LAYERS + 2.2;
const maxPos = () => Math.max(0, topRow() * LH + BASE + TOPBAR + 110 - V.VH);
const backRect = () => ({ x: V.OX + 14, y: 14, w: 46, h: 46 });
const actCol = a => OPS_BIOMES[ACTS[a].zones[0]].c;

export function openOpsMap(seed) { OM.map = makeOpsMap(seed); OM.sc.pos = 0; G.st = 'opsmap'; }
export const opsMapDown = (x, y) => scrollDown(OM.sc, x, y);
export const opsMapMove = y => scrollMove(OM.sc, y, maxPos());
export const opsMapWheel = dy => scrollWheel(OM.sc, -dy);
export function opsMapUp(x, y) {
  if (!scrollUp(OM.sc, x)) return;
  const b = backRect(); if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) closeOpsMap();
}
export const closeOpsMap = () => { G.st = 'title'; };

const all = () => { const out = []; for (const A of OM.map.acts) for (const row of A.layers) out.push(...row); out.push(OM.map.escape); return out; };

export function drawOpsMap() {
  const { VW, VH } = V, T = G.T; scrollStep(OM.sc, maxPos());
  g.fillStyle = '#04060b'; g.fillRect(0, 0, VW, VH);
  drawGrid(T);
  OM.map.acts.forEach((A, a) => drawActBand(a));
  const nodes = all(), reach = new Set(OM.map.at.up);
  for (const nd of nodes) for (const u of nd.up) drawLink(nd, u, nd === OM.map.at && reach.has(u), T);
  for (const nd of nodes) drawNode(nd, T, reach.has(nd));
  drawHere(T);
  drawTopBar();
}

/* ---------- 판 ---------- */
/** 작전 도면 격자: 굵은 칸 + 가는 칸, 지도와 함께 흐른다 */
function drawGrid() {
  const { VW, VH } = V, off = OM.sc.pos % 48;
  g.lineWidth = 1;
  for (let k = 0; k < 2; k++) {
    const step = k ? 48 : 12, a = k ? .07 : .025, o = k ? off : OM.sc.pos % 12;
    g.strokeStyle = 'rgba(150,190,230,' + a + ')'; g.beginPath();
    for (let x = (VW / 2) % step; x < VW; x += step) { g.moveTo(x, 0); g.lineTo(x, VH); }
    for (let y = o - step; y < VH; y += step) { g.moveTo(0, y); g.lineTo(VW, y); }
    g.stroke();
  }
  const vg = g.createRadialGradient(VW / 2, VH / 2, VH * .2, VW / 2, VH / 2, VH * .75);   // 가장자리가 어두운 화면
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
}
/** 막마다: 구역 색으로 물든 띠, 막 머리글(아래 경계), 막 사이 구분선 */
function drawActBand(a) {
  const { VW } = V, c = actCol(a), y0 = V.VH - BASE - (a * (LAYERS + ACT_GAP) - .9) * LH + OM.sc.pos, y1 = y0 - (LAYERS + 1.1) * LH;
  if (y0 < -40 || y1 > V.VH + 40) return;
  const gr = g.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, c + '00'); gr.addColorStop(.35, c + '0c'); gr.addColorStop(.85, c + '16'); gr.addColorStop(1, c + '00');
  g.fillStyle = gr; g.fillRect(0, y1, VW, y0 - y1);
  // 머리글: 가운데 글, 양옆으로 뻗는 선과 눈금
  const hy = y0 + LH * .42;
  g.strokeStyle = c + '66'; g.lineWidth = 1; g.beginPath(); g.moveTo(14, hy); g.lineTo(VW / 2 - 92, hy); g.moveTo(VW / 2 + 92, hy); g.lineTo(VW - 14, hy); g.stroke();
  g.fillStyle = c + '99'; for (let x = 20; x < VW / 2 - 96; x += 14) g.fillRect(x, hy - 3, 1, x % 70 < 14 ? 6 : 3);
  for (let x = VW - 20; x > VW / 2 + 96; x -= 14) g.fillRect(x, hy - 3, 1, (VW - x) % 70 < 14 ? 6 : 3);
  telemetry('ACT ' + ROMAN[a] + ' · ' + ACTS[a].e, VW / 2, hy - 9, 10, c);
  txt(ACTS[a].n, VW / 2, hy + 14, 15, '#eef3ff', 'center', 900);
}

/* ---------- 선 ---------- */
function drawLink(a, b, live, T) {
  const x0 = px(a), y0 = py(a), x1 = px(b), y1 = py(b);
  if (Math.max(y0, y1) < -60 || Math.min(y0, y1) > V.VH + 60) return;
  const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, ra = NR[a.t] + 5, rb = NR[b.t] + 5;
  const sx = x0 + ux * ra, sy = y0 + uy * ra, ex = x1 - ux * rb, ey = y1 - uy * rb;
  if (live) { g.setLineDash([5, 6]); g.lineDashOffset = -T * 20; g.strokeStyle = 'rgba(200,230,255,.8)'; g.lineWidth = 2; }
  else { g.setLineDash([]); g.strokeStyle = a.a !== b.a ? 'rgba(255,255,255,.22)' : 'rgba(170,200,235,.2)'; g.lineWidth = 1.2; }
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
}

/* ---------- 노드 ---------- */
function drawNode(nd, T, live) {
  const x = px(nd), y = py(nd), r = NR[nd.t], K = KINDS[nd.t], here = nd === OM.map.at;
  if (y < -r * 3 || y > V.VH + r * 3) return;
  if (nd.t === 'boss' || nd.t === 'final') { drawBossNode(nd, x, y, r, T, live); return; }
  if (nd.t === 'escape') { drawEscape(x, y, r, T); return; }
  // 판: 모서리를 깎은 사각 판, 갈 수 있는 곳은 테두리가 숨 쉰다
  const w = r * 2;
  cut(x - r, y - r, w, w, r * .42); g.fillStyle = here ? '#16202e' : '#0b111b'; g.fill();
  g.strokeStyle = live ? hexA(K.c, .65 + .35 * Math.sin(T * 4)) : hexA(K.c, here ? .9 : .45); g.lineWidth = live ? 2 : 1.2; g.stroke();
  if (live) { g.strokeStyle = hexA(K.c, .25); g.lineWidth = 1; cut(x - r - 5, y - r - 5, w + 10, w + 10, r * .5); g.stroke(); }
  icon(nd.t, x, y, r * .62, K.c, T);
}
/** 종류별 선 아이콘 (반지름 s) */
function icon(t, x, y, s, c, T) {
  g.save(); g.translate(x, y); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  switch (t) {
    case 'start': // 출격: 위로 솟는 화살과 발판
      g.moveTo(0, -s); g.lineTo(-s * .6, -s * .2); g.moveTo(0, -s); g.lineTo(s * .6, -s * .2); g.moveTo(0, -s); g.lineTo(0, s * .55); g.moveTo(-s * .8, s * .9); g.lineTo(s * .8, s * .9); break;
    case 'nav': // 항해: 겹친 두 갈매기표(위로 빠져나간다)
      g.moveTo(-s * .75, -s * .05); g.lineTo(0, -s * .75); g.lineTo(s * .75, -s * .05); g.moveTo(-s * .75, s * .65); g.lineTo(0, -.05 * s); g.lineTo(s * .75, s * .65); break;
    case 'rescue': // 구출: 구명환(두 겹 고리 + 네 띠)
      g.arc(0, 0, s * .85, 0, TAU); g.moveTo(s * .42, 0); g.arc(0, 0, s * .42, 0, TAU);
      for (let k = 0; k < 4; k++) { const an = k * PI / 2 + PI / 4, cs = Math.cos(an), sn = Math.sin(an); g.moveTo(cs * s * .42, sn * s * .42); g.lineTo(cs * s * .85, sn * s * .85); }
      g.stroke(); g.globalAlpha = .35; for (let k = 0; k < 4; k++) { const an = k * PI / 2; g.beginPath(); g.arc(0, 0, s * .64, an - .35, an + .35); g.lineWidth = s * .4; g.stroke(); } g.restore(); return;
    case 'supply': // 보급: 상자(윗면 포함)
      g.moveTo(-s * .8, -s * .35); g.lineTo(0, -s * .8); g.lineTo(s * .8, -s * .35); g.lineTo(0, s * .1); g.closePath();
      g.moveTo(-s * .8, -s * .35); g.lineTo(-s * .8, s * .45); g.lineTo(0, s * .9); g.lineTo(s * .8, s * .45); g.lineTo(s * .8, -s * .35); g.moveTo(0, s * .1); g.lineTo(0, s * .9); break;
    case 'event': // 교신: 안테나와 퍼지는 전파
      g.moveTo(0, s * .9); g.lineTo(0, -s * .1); g.moveTo(-s * .35, s * .9); g.lineTo(s * .35, s * .9);
      for (let k = 1; k <= 2; k++) { const rr = s * .38 * k; g.moveTo(-rr * Math.cos(.7), -s * .1 - rr * Math.sin(.7)); g.arc(0, -s * .1, rr, PI + .7, -.7 + 0, false); }
      g.stroke(); g.beginPath(); g.arc(0, -s * .1, s * .13, 0, TAU); g.fill(); g.restore(); return;
    case 'elite': // 정예: 조준경
      g.arc(0, 0, s * .72, 0, TAU); g.moveTo(0, -s); g.lineTo(0, -s * .38); g.moveTo(0, s); g.lineTo(0, s * .38); g.moveTo(-s, 0); g.lineTo(-s * .38, 0); g.moveTo(s, 0); g.lineTo(s * .38, 0);
      g.stroke(); g.beginPath(); g.arc(0, 0, s * .12 * (1 + .3 * Math.sin(T * 6)), 0, TAU); g.fill(); g.restore(); return;
  }
  g.stroke(); g.restore();
}
/** 보스 노드: 그 함선 그림을 판 대신 두고, 붉은 조준 고리를 두른다. 최종 보스는 크게, 이름을 단다 */
function drawBossNode(nd, x, y, r, T, live) {
  const d = bossOf(nd), fin = nd.t === 'final', c = KINDS[nd.t].c;
  g.strokeStyle = hexA(c, live ? .7 + .3 * Math.sin(T * 4) : .45); g.lineWidth = fin ? 1.6 : 1.2;
  g.setLineDash([4, 5]); g.lineDashOffset = T * (fin ? 6 : 10); g.beginPath(); g.arc(x, y, r + 7, 0, TAU); g.stroke(); g.setLineDash([]);
  for (let k = 0; k < 4; k++) { const an = k * PI / 2 + PI / 4; g.beginPath(); g.moveTo(x + Math.cos(an) * (r + 3), y + Math.sin(an) * (r + 3)); g.lineTo(x + Math.cos(an) * (r + 12), y + Math.sin(an) * (r + 12)); g.stroke(); }
  const gl = g.createRadialGradient(x, y, 0, x, y, r * 1.6); gl.addColorStop(0, hexA(c, fin ? .22 : .14)); gl.addColorStop(1, hexA(c, 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 1.6, 0, TAU); g.fill();
  g.save(); g.translate(x, y); drawOpsBoss({ d, R: r * .95, x, y, cast: 0, coreA: 0, coreT: 0 }); g.restore();
  if (fin) { telemetry(d.e, x, y + r + 26, 9, hexA(c, .9)); txt(d.n, x, y + r + 42, 13, '#fff', 'center', 800); }
  else txt(d.n.split(' ').pop(), x, y + r + 20, 10, 'rgba(255,220,225,.75)', 'center', 700);
}
/** 탈출(핵 응축선): 빛나는 핵과 바깥으로 열리는 출구 */
function drawEscape(x, y, r, T) {
  const c = KINDS.escape.c, gl = g.createRadialGradient(x, y, 0, x, y, r * 2.4);
  gl.addColorStop(0, 'rgba(255,240,190,.55)'); gl.addColorStop(.4, 'rgba(255,190,90,.18)'); gl.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill();
  for (let k = 0; k < 3; k++) { const f = (T * .4 + k / 3) % 1; g.strokeStyle = hexA(c, .5 * (1 - f)); g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r * (.6 + 1.2 * f), 0, TAU); g.stroke(); }
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x, y, r * .32, 0, TAU); g.fill();
  telemetry('EXFIL', x, y + r + 22, 9, c); txt('탈출', x, y + r + 38, 13, '#fff', 'center', 800);
}
/** 지금 있는 곳: 기체 그림이 노드 위에서 숨 쉬듯 떠 있다 */
function drawHere(T) {
  const nd = OM.map.at, x = px(nd), y = py(nd) - NR[nd.t] - 18 + Math.sin(T * 2.4) * 2.5, d = SHIPS.ob;
  g.save(); g.translate(x, y); g.rotate(-PI / 2); g.shadowColor = 'rgba(190,225,255,.8)'; g.shadowBlur = 8; drawOpsShip(g, d, .6, T, 1.15); g.restore();
}

function drawTopBar() {
  const { VW } = V, sh = g.createLinearGradient(0, 0, 0, TOPBAR + 16);
  sh.addColorStop(0, 'rgba(4,6,11,.97)'); sh.addColorStop(.6, 'rgba(4,6,11,.85)'); sh.addColorStop(1, 'rgba(4,6,11,0)'); g.fillStyle = sh; g.fillRect(0, 0, VW, TOPBAR + 16);
  const b = backRect(); pushed(b, 12, () => { cut(b.x, b.y, b.w, b.h, 12); g.fillStyle = '#141a26'; g.fill(); g.strokeStyle = '#5c6f8a'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = '#eef3ff'; g.lineWidth = 2.4; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(b.x + 27, b.y + 14); g.lineTo(b.x + 18, b.y + 23); g.lineTo(b.x + 27, b.y + 32); g.stroke(); });
  telemetry('OPERATION MAP', VW / 2, 34, 12, 'rgba(255,255,255,.55)'); txt('작전 지도', VW / 2, 54, 18, '#fff', 'center', 900);
}

