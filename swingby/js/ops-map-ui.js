/* 블랙쉽 작전 지도 화면: 아래(출격)에서 위(탈출)로 오르는 세로 지도. 데이터는 ops-map.js, 스크롤은 성도와 같은 scroll.js.
 * 성도(map-ui.js)와 같은 문법: 행성 노드 · 흐르는 점선 · 지역 빛 · 궤도를 도는 내 기체(map-cursor.js) · 흐린 노드 장막(map-veil.js).
 * 보이는 것은 지나온 길, 지금 고를 수 있는 갈래, 고르지 않은 갈래(흐리고 번지게), 막의 목적지(최종 보스, 멀리 흐리게)뿐이다.
 * 갈래 너머는 아직 없는 길이라 그리지 않고 미탐사 띠로 덮는다. 보급·구출은 본길 옆 막다른 샛길: 들르면 기체가 다녀와 제자리로 돌아온다 */
import { G, V, g } from './state.js';
import { TAU, PI, clamp, easeOut, hexA } from './util.js';
import { hash } from './draw-planet.js';
import { BIOMES } from './data.js';
import { mkPlanet } from './planets.js';
import { drawPlanet2 } from './draw-planet2.js';
import { SHIPS } from './ships.js';
import { drawOpsShip } from './ops-ship-art.js';
import { drawOpsBoss } from './ops-boss-art.js';
import { cut, poly, txt, telemetry } from './gfx.js';
import { pushed } from './press.js';
import { beep } from './audio.js';
import { makeOpsMap, enter, visited, visitSpur, choices, zoneOf, ACTS, LAYERS, KINDS, bossOf } from './ops-map.js';
import { newScroll, scrollDown, scrollMove, scrollWheel, scrollStep, scrollUp } from './scroll.js';
import { orbitCursor } from './map-cursor.js';
import { veilQueue } from './map-veil.js';
import { OPS_ROOT } from './ops-data.js';
import { keep } from './sprite-keep.js';

const GAP = 132, BASE = 190, PR = 27, ACT_GAP = 1.7, TOPBAR = 104;   // 층 간격 · 아래 여백 · 노드 반지름 · 막 사이 여백(층 단위) · 제목 줄
const ROMAN = ['I', 'II', 'III'];
const SIZE = { final: 1.45, escape: 1.2 };
const OM = { map: null, sc: newScroll(1), glide: null, hold: null, planets: new Map() };   // hold: 샛길에 다녀오는 중(기체가 그 노드에 잠시 머문다)
const SPUR_STAY = 2.2;   // 샛길로 날아가 머무는 시간(초). 그 뒤 본길 노드로 돌아온다

/* ---------- 좌표 ---------- */
const rowOf = nd => nd.a * (LAYERS + ACT_GAP) + nd.l - 1 + (nd.spur ? .5 : nd.t === 'final' ? .25 : nd.t === 'escape' ? .6 : 0);
const colW = () => Math.min(V.VW, 440) - 150;   // 샛길은 이 폭 바깥 가장자리에 놓인다
const wx = nd => V.VW / 2 + (nd.x - .5) * colW();
const wy = nd => V.VH - BASE - rowOf(nd) * GAP;   // 스크롤과 무관한 월드 y
const sy = y => y + OM.sc.pos;
const rOf = nd => PR * (SIZE[nd.t] || 1);
const actCol = a => BIOMES[ACTS[a].zones[0]].c;

/** 이 막의 목적지: 막 최종 보스(이미 닿았으면 그 다음 노드) */
const goal = () => { const at = OM.map.at; return at.t === 'final' || at.t === 'escape' ? (at.kids[0] || at) : OM.map.finals[at.a]; };
/** 지금 그릴 노드: 지나온 길 · 지나온 노드에서 갈 수 있던 갈래와 샛길 전부 · 이 막의 목적지 */
function known() {
  const M = OM.map, out = new Set(M.path);
  for (const p of M.path) { for (const k of p.kids) out.add(k); if (p.side) out.add(p.side); }
  out.add(goal());
  return [...out];
}
const options = () => choices(OM.map);
const topRow = () => Math.max(...known().map(rowOf));
const maxPos = () => Math.max(0, topRow() * GAP + BASE + TOPBAR + 80 - V.VH);
/** 그 노드와 다음 갈래 사이가 화면 가운데(조금 아래)에 오는 스크롤 위치 */
const posFor = nd => clamp((rowOf(nd) + Math.max(rowOf(nd), ...nd.kids.map(rowOf))) / 2 * GAP + BASE - V.VH * .5, 0, maxPos());
const backRect = () => ({ x: V.OX + 14, y: 14, w: 46, h: 46 });
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/* ---------- 열기·조작 ---------- */
export function openOpsMap(seed) {
  OM.map = makeOpsMap(seed); OM.planets.clear(); OM.sc = newScroll(1); OM.glide = null; OM.hold = null; G.st = 'opsmap';
  OM.sc.pos = posFor(OM.map.at); CUR.reset();
}
export const opsMapDown = (x, y) => { OM.glide = null; scrollDown(OM.sc, x, y); };
export const opsMapMove = y => scrollMove(OM.sc, y, maxPos());
export const opsMapWheel = dy => { OM.glide = null; scrollWheel(OM.sc, -dy); };
export function opsMapUp(x, y) {
  if (!scrollUp(OM.sc, x)) return;
  if (inRect(backRect(), x, y)) { closeOpsMap(); return; }
  const hit = options().find(nd => Math.hypot(x - wx(nd), y - sy(wy(nd))) < rOf(nd) + 16);
  if (!hit || CUR.flying() || OM.hold) return;
  if (hit.spur) { visitSpur(hit); OM.hold = { nd: hit, t: 0 }; }
  else { enter(OM.map, hit); OM.glide = { a: OM.sc.pos, b: posFor(hit), t: 0 }; }
  beep(620, .05);
}
export const closeOpsMap = () => { G.st = 'title'; };

/* ---------- 그리기 ---------- */
export function drawOpsMap() {
  const { VW, VH } = V, T = G.T, dt = G.gdt || 1 / 60;
  if (OM.glide) { OM.glide.t += dt; const k = easeOut(clamp(OM.glide.t / 1.2, 0, 1)); OM.sc.pos = OM.glide.a + (OM.glide.b - OM.glide.a) * k; if (OM.glide.t > 1.2) OM.glide = null; }
  else scrollStep(OM.sc, maxPos());
  g.fillStyle = '#04050c'; g.fillRect(0, 0, VW, VH);
  drawSky();
  const nodes = known(), M = OM.map;
  for (let a = 0; a <= M.at.a; a++) drawRegion(a);
  drawRail(nodes);
  drawUncharted(T);
  drawLinks(T);
  for (const nd of nodes) if (nd.t === 'entry') drawActHeader(nd.a);
  if (OM.hold && (OM.hold.t += dt) > SPUR_STAY) OM.hold = null;
  CUR.step(T, Math.max(dt, 1e-3), OM.hold ? OM.hold.nd : M.at);
  CUR.draw(T, false);
  for (const nd of nodes) drawNode(nd, T);
  VEIL.flush(PR * 4.5);
  CUR.draw(T, true);
  drawTopBar();
}

// 별 먼지는 한 번만 굽고 스크롤보다 느리게 흘린다
let sky, skyOk;
function drawSky() {
  const { VW, VH } = V;
  if (!sky || !skyOk()) {   // 폰에서 그림만 비면 다시 굽는다(sprite-keep.js)
    sky = document.createElement('canvas'); sky.width = sky.height = 1024;
    const c = sky.getContext('2d'), seed = { ph: 17 };
    for (let i = 0; i < 4200; i++) {
      const x = hash(seed, i * 4) * 1024, y = hash(seed, i * 4 + 1) * 1024, k = hash(seed, i * 4 + 2), r = .3 + k ** 9 * 1.2;
      c.fillStyle = hexA(i % 5 ? '#b7d9ff' : '#ffd2a6', .12 + hash(seed, i * 4 + 3) * .5); c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    skyOk = keep(sky);
  }
  const tile = 640;
  for (let y = OM.sc.pos * .35 % tile - tile; y < VH; y += tile) for (let x = 0; x < VW; x += tile) g.drawImage(sky, x, y, tile, tile);
}
/** 막마다 구역 색 빛: 층이 오를수록 다음 구역 색 */
function drawRegion(a) {
  const { VW } = V, z = ACTS[a].zones;
  z.forEach((k, i) => {
    const y = sy(V.VH - BASE - (a * (LAYERS + ACT_GAP) + (i + .5) / z.length * LAYERS) * GAP), R = GAP * 3.2;
    if (y < -R || y > V.VH + R) return;
    const gl = g.createRadialGradient(VW / 2, y, 0, VW / 2, y, R); gl.addColorStop(0, hexA(BIOMES[k].c, .1)); gl.addColorStop(1, hexA(BIOMES[k].c, 0));
    g.fillStyle = gl; g.fillRect(0, y - R, VW, 2 * R);
  });
}
/** 왼쪽 눈금자: 보이는 층마다 좌표(막·층), 구역이 바뀌는 층엔 구역 이름(세로) */
function drawRail(nodes) {
  const x = V.VW / 2 - colW() / 2 - 58, M = OM.map, rows = new Map();
  for (const nd of nodes) if (nd.t !== 'escape' && !nd.spur) rows.set(nd.a * 100 + nd.l, nd);
  g.fillStyle = 'rgba(160,190,230,.16)'; g.fillRect(x, 0, 1, V.VH);
  for (let r = 0; r <= topRow() + 1; r += .25) {   // 잔눈금
    const y = sy(V.VH - BASE - r * GAP); if (y < 0 || y > V.VH) continue;
    g.fillStyle = 'rgba(160,190,230,.14)'; g.fillRect(x - 2, y, 4, 1);
  }
  for (const nd of rows.values()) {
    const y = sy(V.VH - BASE - (nd.a * (LAYERS + ACT_GAP) + nd.l - 1) * GAP); if (y < -20 || y > V.VH + 20) continue;
    const here = nd.a === M.at.a && nd.l === M.at.l, c = here ? actCol(nd.a) : 'rgba(190,210,240,.38)';
    g.fillStyle = c; g.fillRect(x - (here ? 8 : 5), y, here ? 16 : 10, 1);
    telemetry(ROMAN[nd.a] + '·' + nd.l, x + 6, y - 4, 9, c, 'left');
    const z = zoneOf(nd);
    if (nd.l === 1 || z !== zoneOf({ a: nd.a, l: nd.l - 1 })) { g.save(); g.translate(x - 5, y - 4); g.rotate(-PI / 2); telemetry(BIOMES[z].n, 0, 0, 9, hexA(BIOMES[z].c, .75), 'left'); g.restore(); }   // 구역 이름은 눈금자를 따라 세로로
  }
}
/** 갈래 위부터 목적지 아래까지: 아직 없는 길. 측량 격자만 희미하게 */
function drawUncharted(T) {
  const lo = Math.max(...options().map(rowOf), rowOf(OM.map.at)), hi = rowOf(goal());
  if (hi - lo < 1.6) return;
  const y0 = sy(V.VH - BASE - (lo + .62) * GAP), y1 = sy(V.VH - BASE - (hi - .7) * GAP), { VW } = V;
  if (y0 < 0 || y1 > V.VH) return;
  const h = y0 - y1, gr = g.createLinearGradient(0, y1, 0, y0);
  gr.addColorStop(0, 'rgba(14,16,34,0)'); gr.addColorStop(.18, 'rgba(14,16,34,.55)'); gr.addColorStop(.82, 'rgba(14,16,34,.55)'); gr.addColorStop(1, 'rgba(14,16,34,0)');
  g.fillStyle = gr; g.fillRect(0, y1, VW, h);
  const cw = colW(), x0 = VW / 2 - cw / 2, s = 26;
  for (let y = y1 + s; y < y0 - s * .5; y += s) for (let x = x0; x <= x0 + cw + 1; x += s) {
    const f = Math.min(y - y1, y0 - y) / (h / 2), a = .05 + .05 * f + .03 * Math.sin(T * .8 + x * .05 + y * .03);
    g.fillStyle = 'rgba(170,190,240,' + a + ')'; g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5);
  }
  const my = (y0 + y1) / 2;
  g.fillStyle = 'rgba(4,5,12,.85)'; cut(VW / 2 - 70, my - 22, 140, 40, 8); g.fill();
  telemetry('UNCHARTED', VW / 2, my - 4, 10, 'rgba(200,210,240,.5)');
  txt('미탐사 구역', VW / 2, my + 12, 11, 'rgba(255,255,255,.38)', 'center', 700);
}
/** 막이 바뀌는 자리: 양옆으로 뻗는 선과 막 이름 */
function drawActHeader(a) {
  const { VW } = V, c = actCol(a), y = sy(V.VH - BASE - (a * (LAYERS + ACT_GAP) - ACT_GAP / 2 - .15) * GAP);
  if (y < -30 || y > V.VH + 30) return;
  g.fillStyle = hexA(c, .4); g.fillRect(16, y, VW / 2 - 110, 1); g.fillRect(VW / 2 + 94, y, VW / 2 - 110, 1);
  for (let x = 22; x < VW / 2 - 98; x += 12) g.fillRect(x, y - 2, 1, (x - 22) % 60 ? 4 : 7);
  for (let x = VW - 22; x > VW / 2 + 98; x -= 12) g.fillRect(x, y - 2, 1, (VW - 22 - x) % 60 ? 4 : 7);
  g.fillStyle = 'rgba(4,5,12,.92)'; cut(VW / 2 - 86, y - 22, 172, 44, 8); g.fill(); g.strokeStyle = hexA(c, .35); g.lineWidth = 1; g.stroke();   // 막을 넘는 선이 글자 밑으로 지나가게
  telemetry('ACT ' + ROMAN[a] + ' · ' + ACTS[a].e, VW / 2, y - 7, 10, c);
  txt(ACTS[a].n, VW / 2, y + 15, 14, '#eef3ff', 'center', 900);
}

/* ---------- 선 ---------- */
/** 지나온 길은 밝은 실선, 지금 고를 갈래는 흐르는 점선, 고르지 않은 갈래로 가던 길은 흐린 점선 */
function drawLinks(T) {
  const M = OM.map;
  for (let i = 0; i < M.path.length; i++) {
    const p = M.path[i], next = M.path[i + 1];
    for (const k of p.kids) link(p, k, k === next ? 'trail' : p === M.at ? 'live' : 'dead', T);
    if (p.side) link(p, p.side, p.side.done ? 'trail' : p === M.at ? 'live' : 'dead', T);   // 샛길
  }
}
function link(a, b, kind, T) {
  const x0 = wx(a), y0 = sy(wy(a)), x1 = wx(b), y1 = sy(wy(b));
  if (Math.max(y0, y1) < -60 || Math.min(y0, y1) > V.VH + 60) return;
  const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, ra = rOf(a) + 10, rb = rOf(b) + (b.spur ? 14 : 46);   // 위 노드의 이름 아래에서 멈춘다(옆으로 난 샛길은 원판 앞에서)
  g.beginPath(); g.moveTo(x0 + ux * ra, y0 + uy * ra); g.lineTo(x1 - ux * rb, y1 - uy * rb);
  if (kind === 'trail') { g.setLineDash([]); g.lineWidth = 1.6; g.strokeStyle = 'rgba(220,236,255,.5)'; }
  else if (kind === 'live') { g.setLineDash([6, 8]); g.lineDashOffset = -T * 22; g.lineWidth = 2.2; g.strokeStyle = hexA(KINDS[b.t].c, .8); }
  else { g.setLineDash([3, 7]); g.lineDashOffset = 0; g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.1)'; }
  g.stroke(); g.setLineDash([]);
}

/* ---------- 노드 ---------- */
/** 고르지 않은 갈래는 흐리고 번지게, 목적지는 멀리 있는 것처럼 덜 번지게(map-veil.js) */
const DIM = { side: { a: .42, k: .55, blur: 2.6 }, goal: { a: .5, k: .45, blur: 1.4 } };
const VEIL = veilQueue([DIM.side, DIM.goal]);
/** 시설 노드의 행성 종류(블랙쉽 행성) · 빛 색상 */
const STATION = { start: ['k', 213], entry: ['s', 200], supply: ['v', 38], event: ['h', 272], rescue: ['d', 146], elite: ['l', 12] };
function planetOf(nd) {
  let p = OM.planets.get(nd.id);
  if (!p) {
    const z = zoneOf(nd), st = STATION[nd.t]; p = mkPlanet(9, 0, 0, z, st ? st[0] : 'n');
    p.R = rOf(nd); p.cap = 0; p.seen = true; p.hue = st ? st[1] : (BIOMES[z].ph[0] + BIOMES[z].ph[1]) / 2;
    OM.planets.set(nd.id, p);
  }
  return p;
}
function drawNode(nd, T) {
  const M = OM.map, x = wx(nd), y = sy(wy(nd)), r = rOf(nd);
  if (y < -r * 5 || y > V.VH + r * 5) return;
  const here = nd === M.at, opt = options().includes(nd), past = visited(M, nd);
  const state = here ? 'here' : opt ? 'opt' : past ? 'past' : nd === goal() ? 'goal' : 'side';
  if (opt) { g.strokeStyle = KINDS[nd.t].c; g.globalAlpha = .7; g.lineWidth = 1.5; g.setLineDash([3, 5]); g.lineDashOffset = -T * 10; g.beginPath(); g.arc(x, y, r + 10 + Math.sin(T * 3 + nd.id) * 1.5, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  const body = () => { art(nd, x, y, r, T, state === 'opt'); label(nd, x, y, r, state === 'here' || state === 'opt'); };
  if (state === 'side' || state === 'goal') VEIL.add(y, DIM[state], body); else body();
  if (past && !here) badge(x + r * .92, y - r * .83);
}
function art(nd, x, y, r, T, live) {
  if (nd.t === 'boss' || nd.t === 'final') { bossArt(nd, x, y, r, T, live); return; }
  if (nd.t === 'escape') { coreArt(x, y, r, T); return; }
  const p = planetOf(nd); p.x = x; p.y = y; drawPlanet2(p);
}
/** 이름표: 좌표(막·층) 또는 보스 영문 이름 + 노드 이름(일반 보스는 이름만, 최종 보스는 직함까지) */
function label(nd, x, y, r, lit) {
  const K = KINDS[nd.t], d = bossOf(nd), ly = y + r + 19;
  telemetry(nd.t === 'escape' ? 'EXFIL' : d ? d.e : ROMAN[nd.a] + '·' + nd.l, x, ly, 9, lit ? K.c : 'rgba(255,255,255,.4)');
  txt(d ? (nd.t === 'final' ? d.n : d.n.split(' ').pop()) : K.n, x, ly + 15, nd.t === 'final' ? 14 : 12, lit ? '#fff' : 'rgba(255,255,255,.55)', 'center', 800);
}
function badge(bx, by) {
  g.fillStyle = '#5ee08a'; poly(bx, by, 8, 6); g.fill();
  g.strokeStyle = '#06210f'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(bx - 3.4, by); g.lineTo(bx - .9, by + 2.5); g.lineTo(bx + 3.6, by - 2.5); g.stroke();
}
/** 보스: 함선 그림 둘레에 붉은 조준선 */
function bossArt(nd, x, y, r, T, live) {
  const fin = nd.t === 'final', c = KINDS[nd.t].c;
  g.strokeStyle = hexA(c, live ? .6 + .3 * Math.sin(T * 4) : .45); g.lineWidth = fin ? 1.6 : 1.2;
  g.setLineDash([4, 5]); g.lineDashOffset = T * 8; g.beginPath(); g.arc(x, y, r + 5, 0, TAU); g.stroke(); g.setLineDash([]);
  for (let k = 0; k < 4; k++) { const an = k * PI / 2 + PI / 4; g.beginPath(); g.moveTo(x + Math.cos(an) * (r + 2), y + Math.sin(an) * (r + 2)); g.lineTo(x + Math.cos(an) * (r + 10), y + Math.sin(an) * (r + 10)); g.stroke(); }
  const gl = g.createRadialGradient(x, y, 0, x, y, r * 1.6); gl.addColorStop(0, hexA(c, fin ? .22 : .14)); gl.addColorStop(1, hexA(c, 0)); g.fillStyle = gl; g.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
  g.save(); g.translate(x, y); drawOpsBoss({ d: bossOf(nd), R: r * .95, x, y, cast: 0, coreA: 0, coreT: 0 }); g.restore();
}
/** 탈출(핵 응축선): 빛나는 핵과 퍼지는 고리 */
function coreArt(x, y, r, T) {
  const c = KINDS.escape.c, gl = g.createRadialGradient(x, y, 0, x, y, r * 2.4);
  gl.addColorStop(0, 'rgba(255,240,190,.55)'); gl.addColorStop(.4, 'rgba(255,190,90,.18)'); gl.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill();
  for (let k = 0; k < 3; k++) { const f = (T * .4 + k / 3) % 1; g.strokeStyle = hexA(c, .5 * (1 - f)); g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r * (.6 + 1.2 * f), 0, TAU); g.stroke(); }
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x, y, r * .32, 0, TAU); g.fill();
}

/* ---------- 내 기체: 지금 노드 둘레를 돌고, 갈래를 고르면 그쪽으로 날아간다(map-cursor.js) ---------- */
const CUR = orbitCursor({ at: nd => ({ x: wx(nd), y: wy(nd) }), scroll: () => OM.sc.pos, R: PR,
  clear: (x, y) => !known().some(m => Math.hypot(wx(m) - x, wy(m) - y) < rOf(m)),
  body: (T, fast, sc) => { g.shadowColor = 'rgba(190,225,255,.8)'; g.shadowBlur = 8; drawOpsShip(g, SHIPS[OPS_ROOT], fast, T, sc * 2.6); } });   // 블랙쉽 시작 기체는 가는 바늘꼴이라 성도 기체보다 크게

function drawTopBar() {
  const { VW } = V, M = OM.map, sh = g.createLinearGradient(0, 0, 0, TOPBAR + 12);
  sh.addColorStop(0, 'rgba(4,5,12,.97)'); sh.addColorStop(.55, 'rgba(4,5,12,.84)'); sh.addColorStop(1, 'rgba(4,5,12,0)'); g.fillStyle = sh; g.fillRect(0, 0, VW, TOPBAR + 12);
  const b = backRect(); pushed(b, 12, () => { cut(b.x, b.y, b.w, b.h, 12); g.fillStyle = '#141a26'; g.fill(); g.strokeStyle = '#5c6f8a'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = '#eef3ff'; g.lineWidth = 2.4; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(b.x + 27, b.y + 14); g.lineTo(b.x + 18, b.y + 23); g.lineTo(b.x + 27, b.y + 32); g.stroke(); });
  telemetry('BLACKSHIP · OPERATION', VW / 2, 34, 12, 'rgba(255,255,255,.55)'); txt('작전 지도', VW / 2, 54, 18, '#fff', 'center', 900);
  // 오른쪽: 막과 층 진행(9칸, 마지막 칸이 최종 보스)
  const a = M.at.a, c = actCol(a), rx = V.OX + 406, l = Math.min(M.at.l, LAYERS);
  telemetry('ACT ' + ROMAN[a], rx, 32, 11, c, 'right');
  for (let i = 0; i < LAYERS; i++) { const px = rx - 3 - (LAYERS - 1 - i) * 9; g.fillStyle = i < l ? c : 'rgba(255,255,255,.16)'; g.fillRect(px - 3, 44, 6, i === LAYERS - 1 ? 9 : 6); }
}
