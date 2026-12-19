/* 블랙쉽 작전 지도 화면: 아래(출격)에서 위(탈출)로 3막이 쌓인 세로 지도. 데이터는 ops-map.js, 스크롤은 성도와 같은 scroll.js.
 * 항로 데이터와 분리된 화면 배치. 항해는 얼음 행성, 시설은 블랙쉽 작전 중 마주치는 위성으로 표시한다. */
import { drawOpsPlanet } from './ops-planet-art.js';
import { hash } from './draw-planet.js';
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

const LH = 127, ACT_GAP = 2.2, BASE = 151, TOPBAR = 96;   // 층 높이 · 막 사이 여백(층 단위) · 아래 여백 · 제목 줄
const NR = { nav: 21, rescue: 22, supply: 18, event: 21, elite: 24, start: 31, boss: 31, final: 47, escape: 32 };
const OM = { map: null, sc: newScroll(1) };
const ROMAN = ['I', 'II', 'III'];

const LIFT = { final: .7, escape: 1.6 };   // 큰 노드(최종 보스·탈출)는 이름까지 들어가게 조금 더 띄운다
const rowOf = nd => nd.a * (LAYERS + ACT_GAP) + nd.l - 1 + (LIFT[nd.t] || 0);
// 같은 층의 순서를 보존하면서, 좁은 줄은 좌우로 굽고 넓은 줄은 화면을 채운다.
function layout(map) {
  for (const A of map.acts) for (const row of A.layers) {
    const n = row.length, first = row[0], a = first.l * 1.31 + first.a * 2;
    const span = Math.min(.88, .19 * n + .09);
    const drift = n === 1 ? 0 : (.9 - span) * .45 * Math.sin(a);
    row.forEach((nd, i) => {
      const u = n === 1 ? 0 : i / (n - 1) - .5;
      nd.u = drift + span * u + (nd.x - .5 - u * Math.min(.8, .3 * (n - 1))) * .23;
      nd.v = rowOf(nd) + (n === 1 ? 0 : .09 * Math.sin(a + i * 1.95));
    });
  }
  map.escape.u = 0; map.escape.v = rowOf(map.escape);
}
const px = nd => V.VW / 2 + nd.u * (Math.min(V.VW, 540) - 60);
const py = nd => V.VH - BASE - nd.v * LH + OM.sc.pos;
const topRow = () => rowOf(OM.map.escape);
const maxPos = () => Math.max(0, topRow() * LH + BASE + TOPBAR + 90 - V.VH);
const backRect = () => ({ x: V.OX + 14, y: 14, w: 46, h: 46 });
const actCol = a => OPS_BIOMES[ACTS[a].zones[0]].c;

export function openOpsMap(seed) { OM.map = makeOpsMap(seed); layout(OM.map); OM.sc.pos = 0; G.st = 'opsmap'; }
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
  drawSky();
  OM.map.acts.forEach((A, a) => drawActBand(a));
  const nodes = all(), reach = new Set(OM.map.at.up);
  for (const nd of nodes) for (const u of nd.up) drawLink(nd, u, nd === OM.map.at && reach.has(u), T);
  for (const nd of nodes) drawNode(nd, T, reach.has(nd));
  drawHere(T);
  drawTopBar();
}

/* ---------- 판 ---------- */
// 별 먼지와 은하 띠는 한 번만 굽고 스크롤보다 느리게 흘린다.
let sky;
function drawSky() {
  const { VW, VH } = V;
  if (!sky) {
    sky = document.createElement('canvas'); sky.width = sky.height = 1024;
    const c = sky.getContext('2d'), seed = { ph: 17 };
    for (let i = 0; i < 5100; i++) {
      const x = hash(seed, i * 4) * 1024, v = hash(seed, i * 4 + 1);
      const dust = i < 1100, k = hash(seed, i * 4 + 2);
      const y = dust ? 512 + 245 * Math.cos(x * TAU / 1024) + (v - .5) * 340 * k : v * 1024;
      const r = dust ? 8 + k * 84 : .32 + k ** 9 * 1.25;
      if (dust) {
        const fog = c.createRadialGradient(x, y, 0, x, y, r);
        fog.addColorStop(0, i % 4 ? '#448efe0b' : '#05061324'); fog.addColorStop(1, '#14254800');
        c.fillStyle = fog;
      } else c.fillStyle = hexA(i % 5 ? '#b7d9ff' : '#ffc596', .16 + hash(seed, i * 4 + 3) * .64);
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
      if (!dust && k > .992) {
        c.fillRect(x - 4, y, 8, .6); c.fillRect(x, y - 5, .6, 10);
      }
    }
  }
  const tile = sky.width / 1.6;
  for (let y = OM.sc.pos * .36 % tile - tile; y < VH; y += tile)
    for (let x = 0; x < VW; x += tile) g.drawImage(sky, x, y, tile, tile);
}
/** 막마다: 구역 색으로 물든 띠, 막 머리글(아래 경계), 막 사이 구분선 */
function drawActBand(a) {
  const { VW } = V, c = actCol(a), y0 = V.VH - BASE - (a * (LAYERS + ACT_GAP) - .9) * LH + OM.sc.pos, y1 = y0 - (LAYERS + 1.1) * LH;
  if (y0 < -40 || y1 > V.VH + 40) return;
  const gr = g.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, c + '00'); gr.addColorStop(.35, c + '0c'); gr.addColorStop(.85, c + '16'); gr.addColorStop(1, c + '00');
  g.fillStyle = gr; g.fillRect(0, y1, VW, y0 - y1);
  // 머리글: 가운데 글, 양옆으로 뻗는 선과 눈금
  const hy = y0;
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
  // 합류 지점에서도 선이 행성 이름을 가리지 않도록 위아래 여백을 둔다.
  const c = live ? '#9ceaff' : '#799abb', gap = y0 - y1;
  const start = y0 - NR[a.t] - (a.t === 'event' ? 20 : 6), end = y1 + NR[b.t] + (b.t === 'final' || b.t === 'escape' ? 51 : 26);
  const mid = (start + end) / 2;
  const fan = (x1 - x0) * .13;
  g.save();
  g.beginPath(); g.moveTo(x0, start);
  if (a.a !== b.a) {
    g.lineTo(x0, y1 + LH * 1.18); g.moveTo(x1, y1 + LH * .66);
  }
  if (gap < LH * 1.5) g.bezierCurveTo(x0 + fan, mid, x1 - fan, mid, x1, end);
  else g.lineTo(x1, end);
  g.lineWidth = live ? 2 : 1.25; g.strokeStyle = hexA(c, live ? .9 : .55);
  if (live) { g.shadowBlur = 7; g.shadowColor = c; g.setLineDash([7, 5]); g.lineDashOffset = -T * 22; }
  g.stroke(); g.restore();
}

const stations = { start: 'k', supply: 'v', event: 's', rescue: 'd', elite: 'l' };
const hues = { start: 213, supply: 36, event: 272, rescue: 146, elite: 9 };
function halo(x, y, r, c, alpha) {
  const gl = g.createRadialGradient(x, y, 0, x, y, r);
  gl.addColorStop(0, hexA(c, alpha)); gl.addColorStop(1, hexA(c, 0));
  g.fillStyle = gl; g.fillRect(x - r, y - r, r * 2, r * 2);
}

// 항해 행성의 구름, 대륙, 밤쪽 도시 불빛을 구면 위에 구워 둔다.
const worlds = new Map();
function world(id) {
  const key = id % 7;
  if (worlds.has(key)) return worlds.get(key);
  const cv = document.createElement('canvas'), R = 56;
  cv.width = cv.height = 2 * R;
  const c = cv.getContext('2d'), im = c.createImageData(2 * R, 2 * R);
  const seed = { ph: key + 5 };
  const sea = [[26,91,157], [25,118,131], [70,74,148], [42,105,143]][key % 4];
  for (let i = 0; i < im.data.length / 4; i++) {
    const x = (i % cv.width + .5) / R - 1, y = (Math.floor(i / cv.width) + .5) / R - 1;
    const z = Math.sqrt(1 - x*x - y*y);
    if (!(z > 0)) continue;
    const u = Math.atan2(x, z) + key, v = Math.asin(y), grain = hash(seed, i);
    const land = Math.sin(6*u + Math.cos(v*11)) + Math.cos(8*v - Math.sin(u*9)) + grain * .8;
    const cloud = Math.max(0, Math.sin(v*29 + Math.sin(5*u + v*6)*2 + grain*2) - .35);
    const light = Math.max(0, -.63*x - .72*y + .21*z);
    const ice = light * (cloud * 125 + (land > .6 ? 94 : 8) + grain * 27);
    const rim = (1-z)**3, city = light === 0 && land > .8 && grain > .94 ? 175 : 0;
    im.data.set([6 + ice + light * sea[0] + city + rim * 72, 14 + ice + light * sea[1] + city * .65 + rim * 144, 30 + ice + light * sea[2] + rim * 218, 255], i*4);
  }
  c.putImageData(im, 0, 0); worlds.set(key, cv); return cv;
}

function orbitBand(x, y, r, a) {
  for (const [size, width, alpha] of [[1.29, 2, .6], [1.45, 1, .85], [1.53, .6, .5]]) {
    g.strokeStyle = hexA('#b1e0ff', alpha); g.lineWidth = width;
    g.beginPath(); g.ellipse(x, y, r * size, r * size * .27, -.45, a, a + PI); g.stroke();
  }
}

function drawNode(nd, T, live) {
  const x = px(nd), y = py(nd), r = NR[nd.t], K = KINDS[nd.t], here = nd === OM.map.at;
  if (y < -r * 3 || y > V.VH + r * 3) return;
  if (nd.t === 'boss' || nd.t === 'final') { drawBossNode(nd, x, y, r, T, live); return; }
  if (nd.t === 'escape') { drawEscape(x, y, r, T); return; }
  g.save();
  halo(x, y, r * 2.1, K.c, live ? .65 : .34);
  const ringed = nd.t === 'nav' && nd.id % 3 === 1;
  if (ringed) orbitBand(x, y, r, PI);
  if (nd.t === 'nav') g.drawImage(world(nd.id), x - r, y - r, r * 2, r * 2);
  else drawOpsPlanet({ x, y, t: stations[nd.t], hue: hues[nd.t], ph: nd.id + 1 }, r);
  g.strokeStyle = hexA(K.c, .75); g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  if (ringed) orbitBand(x, y, r, 0);
  if (live || here) {
    g.strokeStyle = '#a4ebff'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = T * .42 + i * PI / 2;
      g.beginPath(); g.arc(x, y, r + 6, a, a + .75); g.stroke();
    }
  }
  g.shadowColor = '#000'; g.shadowBlur = 4;
  txt(K.n, x, y + r + 17, 12, K.c, 'center', 800);
  g.restore();
}

function drawBossNode(nd, x, y, r, T, live) {
  const d = bossOf(nd), fin = nd.t === 'final', c = KINDS[nd.t].c;
  g.strokeStyle = hexA(c, live ? .7 + .3 * Math.sin(T * 4) : .45); g.lineWidth = fin ? 1.6 : 1.2;
  g.setLineDash([4, 5]); g.lineDashOffset = T * (fin ? 6 : 10); g.beginPath(); g.arc(x, y, r + 7, 0, TAU); g.stroke(); g.setLineDash([]);
  for (let k = 0; k < 4; k++) { const an = k * PI / 2 + PI / 4; g.beginPath(); g.moveTo(x + Math.cos(an) * (r + 3), y + Math.sin(an) * (r + 3)); g.lineTo(x + Math.cos(an) * (r + 12), y + Math.sin(an) * (r + 12)); g.stroke(); }
  halo(x, y, r * 1.6, c, fin ? .22 : .14);
  g.save(); g.translate(x, y); drawOpsBoss({ d, R: r * .95, x, y, cast: 0, coreA: 0, coreT: 0 }); g.restore();
  if (fin) { telemetry(d.e, x, y + r + 26, 9, hexA(c, .9)); txt(d.n, x, y + r + 42, 13, '#fff', 'center', 800); }
  else txt(d.n.split(' ').pop(), x, y + r + 20, 12, '#ffc2c5', 'center', 700);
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
  const i = Math.max(0, OM.map.acts.findLastIndex(A => py(A.layers[0][0]) >= V.VH / 2));
  telemetry(ROMAN[i] + ' / III', VW / 2 + 162, 35, 10, actCol(i));
  txt(ACTS[i].n, VW / 2 + 162, 52, 12, '#d9e6f7', 'center', 800);
  const b = backRect(); pushed(b, 12, () => { cut(b.x, b.y, b.w, b.h, 12); g.fillStyle = '#141a26'; g.fill(); g.strokeStyle = '#5c6f8a'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = '#eef3ff'; g.lineWidth = 2.4; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(b.x + 27, b.y + 14); g.lineTo(b.x + 18, b.y + 23); g.lineTo(b.x + 27, b.y + 32); g.stroke(); });
  telemetry('BLACKSHIP  /  OPS', VW / 2, 34, 12, 'rgba(255,255,255,.55)'); txt('작전 지도', VW / 2, 54, 18, '#fff', 'center', 900);
}

