/* 성도(星圖): 스테이지를 고르는 세로 지도. 행성 하나가 스테이지 하나이고 점선으로 이어진다.
 * 노드 표는 data.js 의 MAP, 깬 기록·열쇠·출발 규칙은 progress.js. 이 파일은 그리기·스크롤·노드 고르기·정보 시트만 맡는다.
 * 새 파일인 이유: 이 화면을 맡는 기존 모듈이 없다(타이틀은 한 화면짜리). 스크롤은 상점과 같은 scroll.js 를 쓴다. */
import { G, V, g } from './state.js';
import { TAU, PI, clamp, easeOut } from './util.js';
import { MAP, nodeById, BIOMES, BOSSES, UNLOCKS } from './data.js';
import { MS, isDone, reached, nodeOpen, unlockNode, selectNode, startRun, keyGain } from './progress.js';
import { startTutorial } from './tutorial.js';
import { mkPlanet } from './planets.js';
import { drawPlanet2 } from './draw-planet2.js';
import { drawBoss } from './draw-boss.js';
import { hasLook, drawLook, LOOK_DROP } from './draw-map-look.js';
import { makeSunBoss } from './sun.js';
import { SHIPS } from './ships.js';
import { drawShip } from './ship-art.js';
import { cut, poly, txt, telemetry, shardIcon } from './gfx.js';
import { SHOP } from './shop.js';
import { beep } from './audio.js';
import { pushed } from './press.js';
import { newScroll, scrollDown, scrollMove, scrollWheel, scrollStep, scrollUp } from './scroll.js';

const GAP = 150, BASE = 150, PR = 34, NODE_HIT = PR + 12, GOLD = '#ffe27a';   // PR 노드 행성 반지름
/** 지역: 노드 id 첫 글자 → 색. 지역마다 은은한 빛이 깔리고 노드 글자 색이 된다 */
const REGION = { 1: { c: '#7dd3ff', r: 1 }, 2: { c: '#ffe08a', r: 2.4 }, 3: { c: '#8ee86a', r: 3.8 }, 4: { c: '#ffb8a0', r: 5.2 }, 5: { c: '#ff8a7a', r: 6.6 }, 6: { c: '#6affe0', r: 8 }, 7: { c: '#ff9a5a', r: 9.4 }, 8: { c: '#9cc4ff', r: 10.8 }, 9: { c: '#c8a0ff', r: 12.2 }, 10: { c: '#ff9ac8', r: 13.6 }, 11: { c: '#ffc890', r: 15 } };
const colorOf = n => n.kind === 'tuto' ? '#ffd36a' : n.kind === 'hole' ? '#c89aff' : n.kind === 'fog' ? '#c8c8e8' : REGION[parseInt(n.id, 10)].c;

const M = { sc: newScroll(1), sheet: null, sheetT: 0, glide: null, flash: null, planets: {}, ship: null };

/* ---------- 좌표 ---------- */
const colW = () => Math.min(V.VW, 420) - 96;
const nx = n => V.VW / 2 + (n.x - .5) * colW();
const ny = n => V.VH - BASE - n.r * GAP + M.sc.pos;
const maxPos = () => Math.max(0, nodeById('fog').r * GAP + BASE + 190 - V.VH);
/** 그 노드가 화면 가운데(조금 아래)에 오는 스크롤 위치 */
const posFor = n => clamp(n.r * GAP + BASE - V.VH * .55, 0, maxPos());
const sheetRect = () => { const w = Math.min(V.VW - 24, 396), h = 214; return { x: V.VW / 2 - w / 2, y: V.VH - h - 58 + (1 - easeOut(M.sheetT)) * (h + 70), w, h }; };   // 오른쪽 아래 음소거 버튼 위에 뜬다
const btnRect = s => ({ x: s.x + 18, y: s.y + s.h - 58, w: s.w - 36, h: 42 });
const backRect = () => ({ x: V.OX + 14, y: 14, w: 46, h: 46 });
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/* ---------- 열기·조작 ---------- */
/** 성도를 연다. from → to 가 주어지면(방금 깬 노드 → 새로 닿은 노드) 카메라가 미끄러져 가고 새 노드가 빛난다 */
export function openMap(from, to) {
  G.st = 'map'; M.sheet = null; M.sheetT = 0; M.sc = newScroll(1);
  const sun = nodeById('sun'), first = !from && !isDone(sun);   // 튜토리얼을 아직 안 깼으면 태양의 시트를 펼친 채로 연다
  if (first) M.sheet = sun.id;
  const a = first ? sun : nodeById(from || MS.sel) || nodeById('1'), b = to && nodeById(to);
  M.sc.pos = posFor(a);
  M.glide = b ? { a: M.sc.pos, b: posFor(b), t: -.5 } : null;
  M.flash = b ? { id: b.id, t: 0 } : null;
  M.ship = null; if (a.kind !== 'fog') { shipStep(G.T, 1 / 60, a); M.ship.id = a.id; }   // 기체는 떠난 노드에서 시작해 새 노드로 날아간다
}
export const mapDown = (x, y) => { M.glide = null; scrollDown(M.sc, x, y); };
export const mapMove = y => scrollMove(M.sc, y, maxPos());
export const mapWheel = dy => { M.glide = null; scrollWheel(M.sc, -dy); };
export function mapUp(x, y) {
  const tap = scrollUp(M.sc, x);
  if (tap) mapTap(x, y);
}
/** 키보드(스페이스·엔터): 시트가 열려 있으면 그 버튼, 아니면 고른 노드의 시트를 연다 */
export function mapKey() {
  if (M.sheet) act(nodeById(M.sheet));
  else openSheet(nodeById(MS.sel));
}
export const closeMap = () => { G.st = 'title'; beep(420, .06); };

function openSheet(n) { M.sheet = n.id; M.sheetT = 0; if (nodeOpen(n) && n.kind !== 'tuto') selectNode(n.id); beep(620, .05); }
function mapTap(x, y) {
  if (inRect(backRect(), x, y)) { closeMap(); return; }
  if (M.sheet) {
    const s = sheetRect();
    if (inRect(btnRect(s), x, y)) { act(nodeById(M.sheet)); return; }
    if (inRect(s, x, y)) return;
  }
  const hit = MAP.find(n => Math.hypot(x - nx(n), y - ny(n)) < (n.kind === 'fog' ? 70 : NODE_HIT));
  if (hit) openSheet(hit); else M.sheet = null;
}
/** 시트의 버튼: 출발 / 열쇠로 열기 / 튜토리얼 */
function act(n) {
  const st = stateOf(n);
  if (st === 'tuto') { startTutorial(); return; }
  if (st === 'go') { selectNode(n.id); startRun(); G.st = 'play'; beep(520, .1); return; }
  if (st === 'key' && unlockNode(n)) { M.flash = { id: n.id, t: 0 }; beep(880, .08); setTimeout(() => beep(1180, .12), 90); return; }
  beep(160, .12, 'square', .05);
}
/** 노드에서 지금 할 수 있는 것: tuto 튜토리얼 · go 출발 · key 열쇠로 열기 · nokey 열쇠 없음 · far 아직 안 닿음 */
function stateOf(n) {
  if (n.kind === 'tuto') return 'tuto';
  if (nodeOpen(n)) return 'go';
  if (!reached(n)) return 'far';
  return MS.keys > 0 ? 'key' : 'nokey';
}

/* ---------- 그리기 ---------- */
export function drawMap() {
  const { VW, VH } = V, T = G.T, dt = G.gdt || 1 / 60;
  if (M.glide) { M.glide.t += dt; const k = easeOut(clamp(M.glide.t / 1.1, 0, 1)); M.sc.pos = M.glide.a + (M.glide.b - M.glide.a) * k; if (M.glide.t > 1.1) M.glide = null; }
  else scrollStep(M.sc, maxPos());
  if (M.sheet) M.sheetT = Math.min(1, M.sheetT + dt * 5);
  if (M.flash && (M.flash.t += dt) > 2.4) M.flash = null;
  g.fillStyle = 'rgba(5,6,15,.86)'; g.fillRect(0, 0, VW, VH);   // 판 배경(바이옴 색)은 거의 가리고, 지역 빛으로 색을 낸다
  drawRegions();
  for (const n of MAP) for (const id of n.links) drawLink(n, nodeById(id));
  shipStep(T, Math.max(dt, 1e-3));
  drawCursor(T, false);
  for (const n of MAP) drawNode(n, T);
  flushVeil();   // 못 가는 노드 그림을 무리마다 한 번에
  drawCursor(T, true);
  drawTopBar();
  if (M.sheet) drawSheet(nodeById(M.sheet));
}

/** 지역마다 은은한 빛 */
function drawRegions() {
  const { VW } = V;
  for (const k in REGION) {
    const R = REGION[k], y = V.VH - BASE - (R.r + 1.2) * GAP + M.sc.pos;
    const gl = g.createRadialGradient(VW / 2, y, 0, VW / 2, y, GAP * 2.6);
    gl.addColorStop(0, R.c + '1c'); gl.addColorStop(1, R.c + '00'); g.fillStyle = gl; g.fillRect(0, y - GAP * 2.6, VW, GAP * 5.2);
  }
}

/** 흐르는 점선. 앞 노드를 깼으면 밝게 흐르고, 아니면 흐리게 멈춰 있다. 자물쇠 노드로 가는 길은 가운데 자물쇠 */
function drawLink(a, b) {
  const x0 = nx(a), y0 = ny(a), x1 = nx(b), y1 = ny(b), d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d;
  const ra = PR + 10, rb = y1 < y0 ? PR + 50 : PR + 10;   // 위로 이어지는 선은 위 노드의 이름 아래에서 멈춘다
  if (y0 < -40 && y1 < -40 || y0 > V.VH + 40 && y1 > V.VH + 40) return;
  const live = isDone(a), lockAhead = b.lock && !nodeOpen(b);
  g.setLineDash([6, 8]); g.lineDashOffset = live ? -G.T * 22 : 0; g.lineWidth = live ? 2.2 : 1.5;
  g.strokeStyle = live ? (lockAhead ? 'rgba(255,226,122,.55)' : 'rgba(220,236,255,.62)') : 'rgba(255,255,255,.14)';
  const sx = x0 + ux * ra, sy = y0 + uy * ra, ex = x1 - ux * rb, ey = y1 - uy * rb;
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
  if (lockAhead) drawLock((sx + ex) / 2, (sy + ey) / 2, live ? GOLD : 'rgba(255,255,255,.3)');
}

function planetOf(n) {
  if (!M.planets[n.id]) {
    const z = n.zone || 'normal', p = mkPlanet(9, 0, 0, z, 'n');   // 지도 행성은 그 지대의 겉모습과 가운데 색
    p.R = PR; p.cap = 0; p.seen = true; p.hue = (BIOMES[z].ph[0] + BIOMES[z].ph[1]) / 2;
    M.planets[n.id] = p;
  }
  return M.planets[n.id];
}

/** 못 가는 노드의 그림: 그림 자체를 어둡게 한 장으로 그린 뒤 그 한 장을 반투명하게 얹는다(겹친 장식끼리 비치지 않는다).
 *  노드를 그릴 때 모아 두었다가(veiled) 한 번에 처리한다(flushVeil): 밑바탕을 떠 두고 → 투명하게 비운 자리에 노드만 그려 →
 *  노드마다 그림 위에만(source-atop) 어두운 남빛을 덮고 → 그림 전체를 한 번에 덜 불투명하게(destination-out) → 떠 둔 밑바탕을 뒤에 깐다(destination-over).
 *  메인 캔버스를 읽는 것은 한 프레임에 한 번. 필터(ctx.filter)는 쓰지 않는다: 면 수백 개를 칠할 때마다 필터가 돌아 크게 느려진다 */
const DIM = { near: { a: .85, k: .45 }, far: { a: .5, k: .6 } };
const BG = document.createElement('canvas'), BGX = BG.getContext('2d'), VQ = [];
function veiled(x, y, grp, draw) { VQ.push({ x, y, o: DIM[grp], draw }); }
function flushVeil() {
  if (!VQ.length) return;
  const m = g.getTransform(), W = g.canvas.width, H = g.canvas.height, R = PR * 4.5;
  for (const o of [DIM.near, DIM.far]) {   // 무리마다: 가로 전체 띠를 비우고 노드만 그린 뒤, 띠 전체를 한 번에 어둡게·반투명하게
    const q = VQ.filter(e => e.o === o); if (!q.length) continue;
    let t = Infinity, u = -Infinity; for (const e of q) { t = Math.min(t, e.y - R); u = Math.max(u, e.y + R); }
    const y0 = clamp(Math.floor(m.d * t + m.f), 0, H), h = clamp(Math.ceil(m.d * u + m.f), 0, H) - y0;
    if (h <= 0) continue;
    if (BG.width < W || BG.height < h) { BG.width = Math.max(BG.width, W); BG.height = Math.max(BG.height, h); }
    BGX.clearRect(0, 0, W, h); BGX.drawImage(g.canvas, 0, y0, W, h, 0, 0, W, h);   // 밑바탕을 떠 두고
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, y0, W, h); g.beginPath(); g.rect(0, y0, W, h); g.restore();
    g.save(); g.clip(); for (const e of q) e.draw(); g.restore();   // 비운 띠 안에만 노드를 그린다(띠 밖으로 번지지 않게)
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,10,26,' + o.k + ')'; g.fillRect(0, y0, W, h);   // 그림 위에만 어둡게
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,' + (1 - o.a) + ')'; g.fillRect(0, y0, W, h);   // 그림 전체를 한 번에 반투명하게
    g.globalCompositeOperation = 'destination-over'; g.drawImage(BG, 0, 0, W, h, 0, y0, W, h);   // 밑바탕을 뒤에
    g.restore();
  }
  VQ.length = 0;
}

function drawNode(n, T) {
  const x = nx(n), y = ny(n);
  if (y < -PR * 5 || y > V.VH + PR * 5) return;   // 큰 천체의 빛이 화면 끝에서 잘려 보이지 않게 넉넉히
  if (n.kind === 'fog') { drawFog(n, x, y, T); return; }
  const done = isDone(n), open = n.kind === 'tuto' || nodeOpen(n), near = reached(n), sel = M.sheet === n.id || (!M.sheet && MS.sel === n.id);
  const fl = M.flash && M.flash.id === n.id ? clamp(1 - M.flash.t / 2.4, 0, 1) : 0;
  if (fl > 0) { g.strokeStyle = 'rgba(255,240,190,' + fl + ')'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, PR + 6 + (1 - fl) * 40, 0, TAU); g.stroke(); }
  if (sel) { g.strokeStyle = colorOf(n); g.globalAlpha = .55; g.lineWidth = 1.5; g.setLineDash([3, 5]); g.lineDashOffset = -T * 10; g.beginPath(); g.arc(x, y, PR + 16, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  const body = () => {
  if (n.kind === 'tuto') drawBoss({ x, y, R: PR * .92, d: SUN, state: 'fight', st: 0, sq: 0, cast: 0, flash: 0, hp: 1, max: 1, q: [] });
  else if (n.kind === 'hole') { g.save(); g.translate(x, y); g.scale(.7, .7); drawBoss({ x: 0, y: 0, R: PR * 1.15, d: BOSSES[6], state: 'fight', st: 0, sq: 0, cast: 0, flash: 0, hp: 1, max: 1, q: [] }); g.restore(); }
  else if (hasLook(n.zone)) drawLook(n.zone, x, y, PR, T);   // 후반 몇 곳은 지대를 나타내는 천체
  else { const p = planetOf(n); p.x = x; p.y = y; drawPlanet2(p); }
  };
  if (open) body(); else veiled(x, y, near ? 'near' : 'far', body);   // 아직 못 가는 곳: 그림 자체를 어둡게, 통째로 반투명하게
  if (done) { const bx = x + PR * .92, by = y - PR * .83; g.fillStyle = '#5ee08a'; poly(bx, by, 9, 6); g.fill(); g.strokeStyle = '#06210f'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx - 3.8, by); g.lineTo(bx - 1, by + 2.8); g.lineTo(bx + 4, by - 2.8); g.stroke(); }
  const c = colorOf(n), ly = y + PR + 20 + (hasLook(n.zone) ? LOOK_DROP : 0);   // 상징 천체는 커서 이름을 조금 내린다
  telemetry(n.kind === 'tuto' ? 'TUTORIAL' : n.kind === 'hole' ? 'FINAL' : n.id, x, ly, 10, open ? c : 'rgba(255,255,255,.35)');
  txt(n.n, x, ly + 16, 13, open ? '#fff' : 'rgba(255,255,255,.45)', 'center', 800);
  if (done && MS.best[n.id]) telemetry(String(MS.best[n.id]), x, ly + 31, 10, 'rgba(255,255,255,.45)');
  else if (!done && n.reward && n.kind !== 'tuto') drawRewardHint(n, x, ly + 30, open ? 1 : .5);
}
const SUN = makeSunBoss();

/** 아직 못 받은 첫 클리어 보상을 작은 아이콘으로: 열쇠 · 별 조각 · 새 기능 */
function drawRewardHint(n, x, y, a) {
  const r = n.reward, items = [];
  if (keyGain(n)) items.push(k => drawKey(k, y - 3, 6, GOLD));
  if (r.shards) items.push(k => shardIcon(k, y - 3, 5));
  if (r.unlock) items.push(k => { g.fillStyle = '#c8a8ff'; star(k, y - 3, 6); });
  g.globalAlpha = a; items.forEach((f, i) => f(x + (i - (items.length - 1) / 2) * 16)); g.globalAlpha = 1;
}
function star(x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? r * .45 : r, a = -PI / 2 + i * PI / 5; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); }

/** 미지의 안개: 블랙홀 위를 덮는다. 블랙홀을 깨면 가운데가 열리고 무한 모드로 들어간다 */
function drawFog(n, x, y, T) {
  const open = nodeOpen(n), VW = V.VW;
  for (let i = 0; i < 7; i++) {
    const fx = ((i * .37 + T * (.008 + i * .002)) % 1.4 - .2) * VW, fy = y - 30 + Math.sin(i * 2.1 + T * .3) * 26 - (i % 3) * 30, r = 120 + (i % 3) * 40;
    const f = g.createRadialGradient(fx, fy, 0, fx, fy, r); f.addColorStop(0, 'rgba(170,165,210,' + (open ? .14 : .22) + ')'); f.addColorStop(1, 'rgba(170,165,210,0)');
    g.fillStyle = f; g.fillRect(fx - r, fy - r, r * 2, r * 2);
  }
  const top = g.createLinearGradient(0, y - 180, 0, y + 60); top.addColorStop(0, 'rgba(26,24,44,.95)'); top.addColorStop(1, 'rgba(26,24,44,0)');
  g.fillStyle = top; g.fillRect(0, y - 400, VW, 460);
  const pl = .5 + .5 * Math.sin(T * 2);
  g.save(); g.shadowBlur = open ? 22 : 8; g.shadowColor = open ? '#d8c8ff' : 'rgba(200,200,230,.4)';
  txt(open ? '∞' : '?', x, y + 14, open ? 46 : 40, open ? 'rgba(235,225,255,' + (.75 + .25 * pl) + ')' : 'rgba(200,200,225,.5)', 'center', 900); g.restore();
  telemetry(open ? 'ENDLESS' : 'UNKNOWN', x, y + 40, 10, open ? '#d8c8ff' : 'rgba(255,255,255,.3)');
  txt(n.n, x, y + 56, 13, open ? '#fff' : 'rgba(255,255,255,.4)', 'center', 800);
  if (MS.best.fog) telemetry(String(MS.best.fog), x, y + 71, 10, 'rgba(255,255,255,.45)');
}

/* ---------- 내 기체: 고른 노드 둘레를 돌고, 고른 노드가 바뀌면 그쪽으로 날아간다 ----------
 * 좌표는 스크롤과 무관한 월드 y(wy = ny - pos)로 들고 있어서 스크롤해도 궤도가 흔들리지 않는다.
 * 이동은 3차 베지어: 시작 접선은 지금 나는 방향, 끝 접선은 도착 순간의 궤도 접선이라 끊김 없이 궤도로 이어진다. */
const ORB = { r: 54, sq: .5, w: 1.9, acc: .6, sc: .6, fly: 380 };   // 반지름 · 납작함 · 평균 각속도 · 옆(앞뒤가 바뀌는 자리)에서 빨라지는 정도 · 크기 · 이동 속도
/** 꼬리: 지나온 자리를 이만큼(초) 남기고, 굵기는 머리에서 w 로 시작해 가늘어진다(제목 로고 혜성과 같은 빛) */
const TRAIL = { life: .55, w: 5.5, col: '142,198,255' };
/** 궤도각 a = φ + acc/2·sin2φ: 앞·뒤 한가운데(z=±1)에선 느리고, 앞뒤가 바뀌는 양옆(z=0)을 휙 스쳐 지난다(각속도 w·(1 ± acc)) */
const orbitAt = (n, T) => {
  const f = T * ORB.w, a = f + ORB.acc / 2 * Math.sin(2 * f), v = ORB.w * (1 + ORB.acc * Math.cos(2 * f));
  return { x: nx(n) + Math.cos(a) * ORB.r, y: ny(n) - M.sc.pos + Math.sin(a) * ORB.r * ORB.sq, tx: -Math.sin(a) * ORB.r * v, ty: Math.cos(a) * ORB.r * ORB.sq * v, z: Math.sin(a) };
};
const bez = (p, t) => { const u = 1 - t; return { x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x, y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y }; };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function shipStep(T, dt, at) {
  const S = M.ship, n = at || (M.glide && M.glide.t < 0 && S && nodeById(S.id)) || nodeById(MS.sel);   // 카메라가 출발하기 전까진 떠난 노드에 머문다
  if (!n || n.kind === 'fog') { M.ship = null; return; }
  if (!S) { const o = orbitAt(n, T); M.ship = { id: n.id, x: o.x, y: o.y, ang: Math.atan2(o.ty, o.tx), vx: o.tx, vy: o.ty, z: o.z, front: o.z >= 0, fly: null, tr: [] }; return; }
  if (S.id !== n.id) {   // 새 노드로 출발: 도착 시각의 궤도점·접선을 끝점으로 잡는다
    const o0 = orbitAt(n, T), d = Math.hypot(o0.x - S.x, o0.y - S.y), dur = clamp(.55 + d / ORB.fly, .6, 1.8), o = orbitAt(n, T + dur);
    const sp = Math.hypot(S.vx, S.vy) || 1, k = Math.min(d * .4, 140);
    S.fly = { t0: T, dur, z1: o.z, p: [{ x: S.x, y: S.y }, { x: S.x + S.vx / sp * k, y: S.y + S.vy / sp * k }, { x: o.x - o.tx / (Math.hypot(o.tx, o.ty) || 1) * k, y: o.y - o.ty / (Math.hypot(o.tx, o.ty) || 1) * k }, { x: o.x, y: o.y }] };
    S.id = n.id;
  }
  let x, y, z;
  if (S.fly) {
    const t = clamp((T - S.fly.t0) / S.fly.dur, 0, 1), q = bez(S.fly.p, ease(t)); x = q.x; y = q.y;
    z = t < .5 ? 1 : S.fly.z1;   // 앞뒤는 반쯤 날았을 때(두 노드에서 멀 때) 도착 궤도의 깊이로 미리 맞춘다
    if (t >= 1) S.fly = null;
  } else { const o = orbitAt(n, T); x = o.x; y = o.y; z = o.z; }
  const vx = (x - S.x) / dt, vy = (y - S.y) / dt;
  if (Math.hypot(vx, vy) > 1) { S.vx = vx; S.vy = vy; }
  const want = Math.atan2(S.vy, S.vx); let da = want - S.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
  S.ang += da * Math.min(1, dt * 14);   // 기수는 진행 방향을 부드럽게 따라간다
  S.x = x; S.y = y; S.z += (z - S.z) * Math.min(1, dt * 8);   // 크기·밝기용 깊이는 부드럽게
  // 노드 앞뒤 순서는 기체가 어느 노드 원판 위에도 있지 않을 때만 바꾼다(원판 위에서 바뀌면 순간 튀어나오거나 사라져 보인다).
  // 궤도는 양 끝(노드 중심에서 ORB.r > PR)에서 앞뒤가 바뀌므로 도는 동안엔 늘 바뀔 수 있다
  if ((z >= 0) !== S.front && !MAP.some(m => m.kind !== 'fog' && Math.hypot(nx(m) - x, ny(m) - M.sc.pos - y) < PR)) S.front = z >= 0;
  S.tr.push({ x, y, t: T, front: S.front }); while (S.tr.length && T - S.tr[0].t > TRAIL.life) S.tr.shift();
}
/** front=false: 노드 뒤(궤도 윗반원)를 지날 때 노드보다 먼저 그린다 */
function drawCursor(T, front) {
  const S = M.ship; if (!S) return;
  drawTrail(S, T, front); if (S.front !== front) return;
  const sc = ORB.sc * (1 + .14 * S.z), fast = S.fly ? 1 : .8;
  g.save(); g.translate(S.x, S.y + M.sc.pos); g.rotate(S.ang); g.globalAlpha = .72 + .28 * (S.z + 1) / 2;
  drawShip(g, SHIPS.base, fast, T, sc); g.restore();
}

/** 지나온 자리를 잇는 빛 꼬리: 머리에서 굵고 끝으로 가늘어지는 띠 하나(막 출발해 짧을 때도 끝은 늘 0 까지 가늘고 흐려진다)(마디를 따로 그으면 겹친 자리가 점처럼 밝아진다).
 * 앞뒤 순서가 같은 마디끼리 묶어 노드 앞·뒤 패스에 나눠 그린다 */
function drawTrail(S, T, front) {
  const tr = S.tr; let run = [];
  const flush = () => { if (run.length > 1) ribbon(run, T); run = []; };
  for (const q of tr) { if (q.front === front) run.push(q); else { if (run.length) run.push(q); flush(); } }
  flush();
}
function ribbon(pts, T) {
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const f = clamp(Math.min(1 - (T - pts[i].t) / TRAIL.life, i / (n - 1)), 0, 1), w = (.5 + f * TRAIL.w) / 2, ox = -dy / d * w, oy = dx / d * w;
    L.push([pts[i].x + ox, pts[i].y + oy, f]); R.push([pts[i].x - ox, pts[i].y - oy]);
  }
  const head = pts[n - 1], tail = pts[0], fh = L[n - 1][2], ft = L[0][2], ah = Math.atan2(head.y - pts[n - 2].y, head.x - pts[n - 2].x), at = Math.atan2(pts[1].y - tail.y, pts[1].x - tail.x);
  g.save(); g.translate(0, M.sc.pos); g.globalCompositeOperation = 'lighter';
  for (const [grow, al] of [[2.6, .28], [1, .8]]) {
    g.beginPath();
    L.forEach((p, i) => { const c = pts[i], x = c.x + (p[0] - c.x) * grow, y = c.y + (p[1] - c.y) * grow; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.arc(head.x, head.y, Math.hypot(L[n - 1][0] - head.x, L[n - 1][1] - head.y) * grow, ah + PI / 2, ah - PI / 2, true);   // 머리·꼬리 끝은 둥글게(각진 끝이 잘려 보이지 않게)
    for (let i = n - 1; i >= 0; i--) { const c = pts[i], p = R[i]; g.lineTo(c.x + (p[0] - c.x) * grow, c.y + (p[1] - c.y) * grow); }
    g.arc(tail.x, tail.y, Math.hypot(L[0][0] - tail.x, L[0][1] - tail.y) * grow, at - PI / 2, at + PI / 2, true);
    g.closePath();
    const gr = g.createLinearGradient(head.x, head.y, tail.x, tail.y);
    gr.addColorStop(0, 'rgba(' + TRAIL.col + ',' + fh * fh * al + ')'); gr.addColorStop(1, 'rgba(' + TRAIL.col + ',' + ft * ft * al + ')');
    g.fillStyle = gr; g.fill();
  }
  g.restore();
}

function drawTopBar() {
  const { VW } = V, sh = g.createLinearGradient(0, 0, 0, 112);   // 위로 지나가는 노드가 제목 밑으로 가라앉게: 제목 줄까지는 거의 가리고 그 아래로 흐려진다
  sh.addColorStop(0, 'rgba(5,6,15,.96)'); sh.addColorStop(.55, 'rgba(5,6,15,.82)'); sh.addColorStop(1, 'rgba(5,6,15,0)'); g.fillStyle = sh; g.fillRect(0, 0, VW, 112);
  const b = backRect(); pushed(b, 12, () => { cut(b.x, b.y, b.w, b.h, 12); g.fillStyle = '#1a2034'; g.fill(); g.strokeStyle = '#93815c'; g.lineWidth = 1; g.stroke();
  g.strokeStyle = '#eef3ff'; g.lineWidth = 2.4; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(b.x + 27, b.y + 14); g.lineTo(b.x + 18, b.y + 23); g.lineTo(b.x + 27, b.y + 32); g.stroke(); });
  telemetry('STAR MAP', VW / 2, 34, 12, 'rgba(255,255,255,.55)'); txt('성도', VW / 2, 54, 18, '#fff', 'center', 900);
  const rx = V.OX + 406, w = telemetry(String(SHOP.shards), rx, 32, 14, GOLD, 'right'); shardIcon(rx - w - 11, 27, 6);
  const kw = telemetry(String(MS.keys), rx, 54, 14, GOLD, 'right'); drawKey(rx - kw - 14, 49, 7, GOLD);
}

/** 정보 시트: 이름 · 항로와 보스 · 최고 기록 · 첫 클리어 보상 · 버튼 */
function drawSheet(n) {
  const s = sheetRect(), c = colorOf(n), st = stateOf(n), done = isDone(n);
  cut(s.x, s.y, s.w, s.h, 18); g.fillStyle = 'rgba(16,19,38,.97)'; g.fill(); g.strokeStyle = c; g.lineWidth = 1.5; g.stroke();
  const tw = telemetry(n.kind === 'tuto' ? 'TUTORIAL' : n.kind === 'hole' ? 'FINAL' : n.kind === 'fog' ? 'ENDLESS' : 'STAGE ' + n.id, s.x + 20, s.y + 28, 11, c, 'left');
  if (n.zone) { // 지대 이름 + 중간에 끼어드는 공용 지대(작은 점)
    txt(BIOMES[n.zone].n, s.x + 30 + tw, s.y + 28, 12, BIOMES[n.zone].c, 'left', 800); const zw = g.measureText(BIOMES[n.zone].n).width;
    (n.guest || []).forEach((k, j) => { g.fillStyle = BIOMES[k].c; poly(s.x + 42 + tw + zw + j * 10, s.y + 24, 3.5, 4); g.fill(); });
  }
  txt(n.n, s.x + 20, s.y + 54, 21, '#fff', 'left', 900);
  if (done) { txt('클리어', s.x + s.w - 20, s.y + 28, 12, '#5ee08a', 'right', 800); if (MS.best[n.id]) telemetry('BEST ' + MS.best[n.id], s.x + s.w - 20, s.y + 52, 12, 'rgba(255,255,255,.6)', 'right'); }
  let y = s.y + 84;
  if (n.boss) { // 지대 색 점 + 차례대로 나오는 보스 셋
    g.fillStyle = BIOMES[n.zone].c; poly(s.x + 25, y, 5, 4); g.fill();
    txt(n.boss.map(bi => BOSSES[bi].n).join('  ›  '), s.x + 37, y + 5, 13, '#e8ecff', 'left', 800);
  } else if (n.kind === 'fog') txt('1단 기체로 출발해 끝없이 강해지는 보스와 싸운다', s.x + 20, y + 5, 12, 'rgba(255,255,255,.7)', 'left', 600);
  else if (n.kind === 'tuto') txt('조작을 배우고 태양과 싸운다', s.x + 20, y + 5, 12, 'rgba(255,255,255,.7)', 'left', 600);
  y += 32;
  const r = n.reward;
  if (r && !done) { // 첫 클리어 보상
    txt('첫 클리어', s.x + 20, y + 5, 11, 'rgba(255,255,255,.5)', 'left', 700);
    let x = s.x + 84;
    if (r.shards) { shardIcon(x + 6, y, 7); x += telemetry('+' + r.shards, x + 16, y + 5, 13, GOLD, 'left') + 28; }
    const kg = keyGain(n);
    if (kg) { drawKey(x + 8, y, 7, GOLD); x += telemetry('×' + kg, x + 20, y + 5, 13, GOLD, 'left') + 32; }
    if (r.unlock) { g.fillStyle = '#c8a8ff'; star(x + 7, y, 7); txt(UNLOCKS[r.unlock].n, x + 18, y + 5, 13, '#d8c8ff', 'left', 800); }
  }
  const b = btnRect(s), on = st === 'go' || st === 'tuto' || st === 'key';
  const label = { tuto: '튜토리얼 시작', go: n.kind === 'fog' ? '무한 모드 출발' : '출발', key: '열쇠 1개로 열기', nokey: '열쇠가 필요하다', far: n.kind === 'fog' ? '블랙홀을 넘어야 열린다' : '앞 스테이지를 먼저 깨야 한다' }[st];
  pushed(b, b.h / 2, () => { cut(b.x, b.y, b.w, b.h, b.h / 2); g.fillStyle = on ? (st === 'key' ? 'rgba(255,226,122,.2)' : c + '33') : 'rgba(255,255,255,.05)'; g.fill();
  g.strokeStyle = on ? (st === 'key' ? GOLD : c) : 'rgba(255,255,255,.15)'; g.lineWidth = 1.6; g.stroke();
  if (st === 'key' || st === 'nokey') drawKey(b.x + b.w / 2 - 74, b.y + b.h / 2, 7, on ? GOLD : 'rgba(255,255,255,.35)');
  txt(label, b.x + b.w / 2 + (st === 'key' || st === 'nokey' ? 10 : 0), b.y + 27, 16, on ? '#fff' : 'rgba(255,255,255,.4)', 'center', 900); });
}

/* ---------- 아이콘 (보상창도 같이 쓴다) ---------- */
/** 열쇠: 둥근 손잡이 + 막대 + 이빨 */
export function drawKey(x, y, s, c) {
  g.strokeStyle = c; g.lineWidth = Math.max(1.6, s * .3); g.lineCap = 'round';
  g.beginPath(); g.arc(x - s * .55, y, s * .42, 0, TAU); g.stroke();
  g.beginPath(); g.moveTo(x - s * .13, y); g.lineTo(x + s, y); g.moveTo(x + s * .55, y); g.lineTo(x + s * .55, y + s * .45); g.moveTo(x + s * .9, y); g.lineTo(x + s * .9, y + s * .35); g.stroke(); g.lineCap = 'butt';
}
/** 자물쇠: 고리 + 몸통 */
export function drawLock(x, y, c) {
  g.fillStyle = 'rgba(10,12,24,.9)'; poly(x, y, 13, 6); g.fill();
  g.strokeStyle = c; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y - 3, 4, PI, 0); g.stroke();
  g.fillStyle = c; cut(x - 5.5, y - 3, 11, 8, 2); g.fill();
}
/** 새 기능 그림: 4단 진화는 4단 기체, 블랙쉽은 블랙쉽 함선 */
export function drawUnlockIcon(k, x, y, T) {
  const d = k === 'ops' ? SHIPS.os2 : Object.values(SHIPS).find(s => s.t === 4 && !s.L.ops);
  g.save(); g.translate(x, y); g.rotate(-PI / 2); drawShip(g, d, .8, T, k === 'ops' ? .9 : .62); g.restore();
}
