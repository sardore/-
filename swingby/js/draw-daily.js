/* 출석 보상 창(시작화면 위에 뜬다): 7일 칸 · 오늘 칸은 금빛 테두리가 돈다 · 받으면 도장이 찍히고 조각이 튄다 · 상자 보상은 상점의 개봉 연출로 연다.
 * 규칙·저장은 daily.js, 보상표는 shop-data.js DAILY, 상자 개봉 연출은 shop-gear-pop.js */
import { G, V, g } from './state.js';
import { TAU, PI, clamp, easeOut, rnd } from './util.js';
import { cut, poly, txt, telemetry, shardIcon, reducedMotion } from './gfx.js';
import { DAILY, GEAR_BOXES } from './shop-data.js';
import { drawCosIcon } from './cos-art.js';
import { DAY, dailyReward, dailyReady, dailyDone, untilMidnight, claimDaily } from './daily.js';
import { drawCrate } from './gear-art.js';
import { openReveal, popShown, popTap, drawPop, closePop } from './shop-gear-pop.js';
import { pushed } from './press.js';
import { beep } from './audio.js';

const GOLD = '#ffe27a', INK = '#10121f';
/** 창 상태: 열린 시각 · 방금 받은 칸과 시각 · 튀는 조각 */
const D = { open: false, t0: 0, got: -1, gotT: 0, sparks: [] };
export const dailyShown = () => D.open;
export function openDaily() { closePop(); Object.assign(D, { open: true, t0: G.T, got: -1, sparks: [] }); beep(560, .06); }
export function closeDaily() { closePop(); D.open = false; beep(380, .06); }

/* ---------- 배치 ---------- */
function layout() {
  const w = Math.min(V.VW - 24, 372), pad = 16, gap = 10, cw = (w - pad * 2 - gap * 2) / 3, ch = 108;
  const h = 96 + ch * 2 + gap + 96 + gap + 86, x = V.VW / 2 - w / 2, y = Math.max(54, V.VH * .48 - h / 2);
  const cells = DAILY.map((_, i) => i < 6
    ? { x: x + pad + (i % 3) * (cw + gap), y: y + 96 + Math.floor(i / 3) * (ch + gap), w: cw, h: ch }
    : { x: x + pad, y: y + 96 + 2 * (ch + gap), w: w - pad * 2, h: 96 });
  return { x, y, w, h, cells, close: { x: x + w - 46, y: y + 14, w: 32, h: 32 }, btn: { x: x + pad, y: y + h - 70, w: w - pad * 2, h: 52 } };
}
const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/* ---------- 탭 ---------- */
export function dailyTap(x, y) {
  if (popShown()) { popTap(x, y); return; }
  const L = layout();
  if (inR(L.close, x, y) || !inR(L, x, y)) { closeDaily(); return; }
  if (inR(L.btn, x, y) && dailyReady()) take(L);
}
function take(L) {
  const r = claimDaily(); if (!r) return;
  D.got = r.i; D.gotT = G.T;
  const c = L.cells[r.i], cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), v = rnd(60, 220); D.sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, l: rnd(.5, .9), r: rnd(2.5, 5), rot: rnd(0, TAU) }); }
  beep(660, .07, 'triangle'); beep(990, .12, 'sine');
  if (r.box) openReveal(r.box, 1, true);   // 상자는 상점과 같은 개봉 연출로 바로 연다
}

/* ---------- 그리기 ---------- */
export function drawDaily() {
  if (!D.open) return;
  const T = G.T, L = layout(), a = easeOut((T - D.t0) / .22), done = dailyDone(), ready = dailyReady();
  g.fillStyle = 'rgba(3,4,12,' + .72 * a + ')'; g.fillRect(0, 0, V.VW, V.VH);
  g.save(); g.globalAlpha = a; g.translate(0, (1 - a) * 18);
  // 판: 짙은 남색 위에 위쪽만 은은한 금빛, 테두리 금선
  cut(L.x, L.y, L.w, L.h, 18);
  const bg = g.createLinearGradient(0, L.y, 0, L.y + L.h); bg.addColorStop(0, '#1c2036'); bg.addColorStop(.25, '#121629'); bg.addColorStop(1, '#0b0e1d');
  g.fillStyle = bg; g.fill(); g.strokeStyle = 'rgba(255,214,110,.55)'; g.lineWidth = 1.4; g.stroke();
  g.save(); cut(L.x, L.y, L.w, L.h, 18); g.clip();
  const sh = g.createRadialGradient(L.x + L.w / 2, L.y - 30, 10, L.x + L.w / 2, L.y - 30, L.w * .8); sh.addColorStop(0, 'rgba(255,214,110,.16)'); sh.addColorStop(1, 'rgba(255,214,110,0)');
  g.fillStyle = sh; g.fillRect(L.x, L.y, L.w, 200); g.restore();
  // 머리글
  telemetry('DAILY LOG', L.x + 18, L.y + 30, 11, 'rgba(255,214,110,.8)', 'left');
  txt('출석 보상', L.x + 18, L.y + 58, 24, '#fff', 'left', 900);
  txt('누적 출석 ' + DAY.n + '일', L.x + 18, L.y + 80, 12, 'rgba(201,212,231,.7)', 'left', 700);
  pushed(L.close, 8, () => {
    cut(L.close.x, L.close.y, L.close.w, L.close.h, 8); g.fillStyle = 'rgba(255,255,255,.06)'; g.fill(); g.strokeStyle = 'rgba(201,212,231,.35)'; g.lineWidth = 1; g.stroke();
    const cx = L.close.x + 16, cy = L.close.y + 16; g.strokeStyle = '#c9d4e7'; g.lineWidth = 1.8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - 5, cy - 5); g.lineTo(cx + 5, cy + 5); g.moveTo(cx + 5, cy - 5); g.lineTo(cx - 5, cy + 5); g.stroke(); g.lineCap = 'butt';
  });
  // 칸
  DAILY.forEach((_, i) => drawCell(L.cells[i], dailyReward(i, done), i, i < done, ready && i === done, T));
  // 받기 단추 · 다음 보상까지 남은 시간
  const B = L.btn;
  if (ready) pushed(B, 12, () => {
    cut(B.x, B.y, B.w, B.h, 12);
    const f = g.createLinearGradient(0, B.y, 0, B.y + B.h); f.addColorStop(0, '#ffe9a8'); f.addColorStop(1, '#e0a83c');
    g.fillStyle = f; g.fill(); g.strokeStyle = '#fff4cf'; g.lineWidth = 1.2; g.stroke();
    g.save(); cut(B.x, B.y, B.w, B.h, 12); g.clip();   // 지나가는 광택
    const sx = B.x - 80 + ((T * .6) % 1.6) / 1.6 * (B.w + 160); const sg = g.createLinearGradient(sx - 40, 0, sx + 40, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.45)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fillRect(B.x, B.y, B.w, B.h); g.restore();
    txt('오늘 보상 받기', B.x + B.w / 2, B.y + 33, 18, INK, 'center', 900);
  });
  else {
    cut(B.x, B.y, B.w, B.h, 12); g.fillStyle = 'rgba(255,255,255,.04)'; g.fill(); g.strokeStyle = 'rgba(201,212,231,.22)'; g.lineWidth = 1; g.stroke();
    txt('다음 보상까지', B.x + B.w / 2 - 6, B.y + 32, 14, 'rgba(201,212,231,.75)', 'right', 700);
    telemetry(untilMidnight(), B.x + B.w / 2 + 6, B.y + 32, 16, GOLD, 'left');
  }
  drawSparks(T);
  g.restore();
  drawPop();   // 상자 개봉 연출은 창 위에
}

/** 칸 하나: got 받은 칸 · today 오늘 받을 칸 */
function drawCell(c, r, i, got, today, T) {
  const big = i === DAILY.length - 1, box = r.box ? GEAR_BOXES.find(b => b.k === r.box) : null;
  const pop = D.got === i ? easeOut((T - D.gotT) / .35) : 1;   // 방금 받은 칸은 도장이 찍힐 때 살짝 눌렸다 돌아온다
  const sc = D.got === i ? 1 - .06 * Math.sin(pop * PI) : 1, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  g.save(); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
  cut(c.x, c.y, c.w, c.h, 12);
  const f = g.createLinearGradient(0, c.y, 0, c.y + c.h);
  f.addColorStop(0, today ? '#2c2a2a' : big ? '#1d2440' : '#1a1f35'); f.addColorStop(1, today ? '#17140f' : '#0e1224');
  g.fillStyle = f; g.fill();
  if (today) { // 오늘 칸: 금빛 테두리 위로 빛 조각이 돈다
    g.save(); g.shadowColor = 'rgba(255,214,110,.75)'; g.shadowBlur = 14 + 4 * Math.sin(T * 3); g.strokeStyle = GOLD; g.lineWidth = 1.8; g.stroke(); g.restore();
    if (!reducedMotion()) { g.save(); cut(c.x, c.y, c.w, c.h, 12); g.setLineDash([22, 140]); g.lineDashOffset = -T * 90; g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.stroke(); g.restore(); }
  } else { g.strokeStyle = big ? 'rgba(159,216,255,.4)' : 'rgba(147,129,92,.55)'; g.lineWidth = 1; g.stroke(); }
  telemetry('DAY ' + (i + 1), c.x + 10, c.y + 18, 10, today ? GOLD : 'rgba(201,212,231,.62)', 'left');
  // 보상 그림
  if (r.cos) {
    drawCosIcon(r.cos, cx, cy - 2, 1.6);
    txt(r.cos.n, cx, c.y + c.h - 12, 11, GOLD, 'center', 800);
  } else if (box) {
    const bx = big ? c.x + 62 : cx, by = big ? cy + 2 : cy - 2;
    drawCrate(bx, by, big ? 26 : 19, box, 0, today ? 1 : .55);
    if (big) { txt(box.n, c.x + 112, cy - 4, 17, '#fff', 'left', 900); txt(box.d, c.x + 112, cy + 18, 12, box.band, 'left', 700); }
    else txt(box.n, cx, c.y + c.h - 12, 11, '#dfe6f3', 'center', 800);
  } else {
    const n = r.shards >= 250 ? 3 : r.shards >= 150 ? 2 : 1, bob = today && !reducedMotion() ? Math.sin(T * 3) * 2 : 0;
    g.save(); g.globalCompositeOperation = 'lighter';
    const gl = g.createRadialGradient(cx, cy - 4, 2, cx, cy - 4, 30); gl.addColorStop(0, 'rgba(255,214,110,' + (today ? .4 : .18) + ')'); gl.addColorStop(1, 'rgba(255,214,110,0)');
    g.fillStyle = gl; g.fillRect(cx - 32, cy - 36, 64, 64); g.restore();
    const at = [[[0, 0, 12]], [[-8, 3, 10], [8, -3, 11]], [[-11, 5, 9], [10, 4, 9.5], [0, -6, 12]]][n - 1];
    for (const [dx, dy, s] of at) shardIcon(cx + dx, cy - 6 + dy + bob, s);
    telemetry('×' + r.shards, cx, c.y + c.h - 12, 13, GOLD, 'center');
  }
  if (got) { // 받은 칸: 어둡게 덮고 금빛 육각 도장
    cut(c.x, c.y, c.w, c.h, 12); g.fillStyle = 'rgba(5,6,15,.55)'; g.fill();
    const k = D.got === i ? easeOut((T - D.gotT) / .3) : 1, s = 1 + (1 - k) * .8, sx = big ? c.x + c.w - 44 : cx, sy = big ? cy : cy - 4;
    g.save(); g.translate(sx, sy); g.scale(s, s); g.rotate(-.2); g.globalAlpha = k;
    g.fillStyle = 'rgba(255,214,110,.16)'; poly(0, 0, 20, 6); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 2; poly(0, 0, 20, 6); g.stroke();
    g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-8, 0); g.lineTo(-2, 6); g.lineTo(9, -6); g.stroke();
    g.restore(); g.lineCap = 'butt';
    if (D.got === i && k < 1) { const e = (T - D.gotT) / .3; g.strokeStyle = 'rgba(255,226,122,' + (1 - e) + ')'; g.lineWidth = 2; poly(sx, sy, 20 + e * 40, 6); g.stroke(); }
  }
  g.restore();
}

/** 받을 때 튀는 금빛 조각 */
function drawSparks(T) {
  const dt = Math.min(.05, T - (D.sT || T)); D.sT = T;
  for (let i = D.sparks.length - 1; i >= 0; i--) {
    const p = D.sparks[i]; p.t += dt; if (p.t > p.l) { D.sparks.splice(i, 1); continue; }
    p.vy += 260 * dt; p.vx *= 1 - dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6;
    const k = 1 - p.t / p.l; g.globalAlpha = k; g.fillStyle = k > .5 ? '#fff4cf' : GOLD; poly(p.x, p.y, p.r * (.5 + k * .5), 4, p.rot); g.fill();
  }
  g.globalAlpha = 1;
}

/** 시작화면 메뉴 단추의 그림: 각진 달력 판(위 금띠 · 고리 둘 · 칸 점) */
export function drawDailyIcon(x, y) {
  cut(x - 13, y - 10, 26, 23, 5); g.fillStyle = '#e6ecf7'; g.fill();
  cut(x - 13, y - 10, 26, 7, 3); g.fillStyle = GOLD; g.fill();
  g.fillStyle = '#2a3150'; for (const dx of [-6, 6]) { g.fillRect(x + dx - 1.5, y - 14, 3, 7); }
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { g.fillStyle = r === 1 && c === 2 ? '#e0a83c' : '#8a95ad'; poly(x - 7 + c * 7, y + 2 + r * 6, 2.2, 4); g.fill(); }
}
/** 오늘 받을 것이 있으면 단추 귀퉁이에 금빛 마름모가 깜빡인다(기본은 출석 보상, on 으로 다른 것도) */
export function drawDailyBadge(x, y, on = dailyReady()) {
  if (!on) return;
  const k = reducedMotion() ? 1 : .75 + .25 * Math.sin(G.T * 5);
  g.save(); g.shadowColor = 'rgba(255,214,110,.9)'; g.shadowBlur = 8 * k; g.fillStyle = GOLD; poly(x, y, 6 * k + 1, 4); g.fill(); g.restore();
  g.fillStyle = '#fff'; poly(x, y, 2.4, 4); g.fill();
}
