/* 블랙쉽 '부품 창고' 지역 배경: 문 닫은 철물점 안. 양옆을 막은 철제 선반(상자·통·페인트 통·부품함·전선 타래),
 * 선반 안쪽의 구멍 벽판에 걸린 공구, 뒤쪽 강철 벽, 천장에 매달린 형광등과 그 아래로 떨어지는 빛.
 * 선반·벽판·벽은 한 번만 그려 둔 세로 타일(굽기)을 시차로 흘린다. 매 프레임 그리는 것은 형광등 빛과 티끌뿐.
 * draw-backdrop-ops.js 의 LOOK.o10 이 부른다. 난수는 고정 시드 */
import { G, V, g } from './state.js';
import { TAU, mod } from './util.js';
import { baked } from './sprite-keep.js';

const S = 3, TH = 768;   // 굽는 배율 · 타일 높이(게임 px)
const SW = 58, PW = 46;  // 선반 폭 · 벽판 폭
const SHELF = 64;        // 선반 칸 높이
let seed = 4049; const R = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = a => a[Math.floor(R() * a.length)];

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const x = c.getContext('2d'); x.scale(S, S); return [c, x]; }
const lin = (c, x0, y0, x1, y1, stops) => { const gr = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, col]) => gr.addColorStop(k, col)); return gr; };

/* ---------- 선반 위 물건 ---------- */
/** 골판지 상자: 앞면 · 윗면 · 테이프 · 품목표 */
function box(c, x, y, w, h) {
  c.fillStyle = lin(c, 0, y - h, 0, y, [[0, '#8e7150'], [1, '#5e4630']]); c.fillRect(x, y - h, w, h);
  c.fillStyle = '#a4865f'; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + 3, y - h - 3); c.lineTo(x + w + 3, y - h - 3); c.lineTo(x + w, y - h); c.fill();
  c.fillStyle = '#4a3624'; c.beginPath(); c.moveTo(x + w, y - h); c.lineTo(x + w + 3, y - h - 3); c.lineTo(x + w + 3, y - 3); c.lineTo(x + w, y); c.fill();
  c.fillStyle = 'rgba(200,175,130,.55)'; c.fillRect(x + w / 2 - 1.5, y - h, 3, h);
  if (w > 12 && h > 10) { c.fillStyle = '#ddd8cc'; c.fillRect(x + 2, y - h * .55, w * .38, 5); c.fillStyle = 'rgba(40,40,40,.6)'; c.fillRect(x + 3, y - h * .55 + 1.5, w * .28, .8); c.fillRect(x + 3, y - h * .55 + 3, w * .2, .8); }
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .6; c.strokeRect(x + .3, y - h + .3, w - .6, h - .6);
}
/** 플라스틱 부품함: 앞이 낮게 트인 통, 안에 볼트 더미 */
function bin(c, x, y, w, h) {
  const col = pick([['#3c6390', '#24405e'], ['#9a3a32', '#5e221c'], ['#c89a2a', '#7a5a12'], ['#5a5f68', '#33363c']]);
  c.fillStyle = '#1a1b1e'; c.fillRect(x + 1, y - h, w - 2, h * .45);
  c.fillStyle = '#7c8088'; for (let i = 0; i < w / 3; i++) { c.beginPath(); c.arc(x + 2.5 + i * 3 + R() * 1.5, y - h * .62 + R() * 2, 1.2, 0, TAU); c.fill(); }
  c.fillStyle = lin(c, 0, y - h, 0, y, [[0, col[0]], [1, col[1]]]); c.beginPath(); c.moveTo(x, y - h * .9); c.lineTo(x + w, y - h * .9); c.lineTo(x + w, y); c.lineTo(x, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x, y - h * .9, w, 1.2);
  c.fillStyle = '#e8e4da'; c.fillRect(x + w * .2, y - h * .55, w * .6, 4); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x + w * .26, y - h * .55 + 1.6, w * .4, .8);
}
/** 페인트 통: 원통, 뚜껑 테, 색 띠 */
function can(c, x, y, w, h) {
  const band = pick(['#b83a2e', '#d8b02a', '#2e6aa8', '#3a8a5a', '#e8e4da']);
  c.fillStyle = lin(c, x, 0, x + w, 0, [[0, '#4a4d52'], [.35, '#b4b8be'], [.55, '#d8dce2'], [1, '#3a3c40']]); c.fillRect(x, y - h, w, h);
  c.fillStyle = band; c.fillRect(x, y - h * .72, w, h * .42); c.fillStyle = lin(c, x, 0, x + w, 0, [[0, 'rgba(0,0,0,.45)'], [.45, 'rgba(255,255,255,.18)'], [1, 'rgba(0,0,0,.5)']]); c.fillRect(x, y - h * .72, w, h * .42);
  c.fillStyle = '#8e9298'; c.beginPath(); c.ellipse(x + w / 2, y - h, w / 2, 1.8, 0, 0, TAU); c.fill(); c.strokeStyle = '#d0d4da'; c.lineWidth = .7; c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .6; c.beginPath(); c.moveTo(x, y - h * .9); c.lineTo(x + w, y - h * .9); c.stroke();
}
/** 작은 서랍장: 서랍마다 손잡이와 이름표 */
function drawers(c, x, y, w, h) {
  c.fillStyle = lin(c, 0, y - h, 0, y, [[0, '#6c7078'], [1, '#43464c']]); c.fillRect(x, y - h, w, h);
  const n = Math.max(2, Math.round(h / 9));
  for (let i = 0; i < n; i++) {
    const yy = y - h + 2 + i * (h - 3) / n, dh = (h - 3) / n - 1.5;
    c.fillStyle = '#585c63'; c.fillRect(x + 2, yy, w - 4, dh); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 2, yy, w - 4, .8);
    c.fillStyle = '#d8d4c8'; c.fillRect(x + w / 2 - 4, yy + dh * .25, 8, dh * .32); c.fillStyle = '#22242a'; c.fillRect(x + w / 2 - 3, yy + dh * .72, 6, 1.2);
  }
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .7; c.strokeRect(x + .35, y - h + .35, w - .7, h - .7);
}
/** 전선 타래: 겹친 고리 */
function coil(c, x, y, w, h) {
  const col = pick(['#c8743a', '#3a6ab8', '#c83a3a', '#2a2a2a']), cx = x + w / 2, cy = y - h / 2, rx = w / 2, ry = h / 2;
  c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.ellipse(cx, cy, rx * .45, ry * .45, 0, 0, TAU); c.fill();
  for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? col : 'rgba(255,255,255,.25)'; c.lineWidth = i % 2 ? 2.2 : .5; c.beginPath(); c.ellipse(cx, cy, rx * (.62 + i * .06), ry * (.62 + i * .06), 0, 0, TAU); c.stroke(); }
}
const ITEMS = [[box, 14, 26, 16, 40], [box, 14, 26, 16, 40], [bin, 13, 20, 13, 20], [bin, 13, 20, 13, 20], [can, 9, 13, 14, 22], [drawers, 16, 24, 26, 40], [coil, 14, 20, 13, 20]];

/* ---------- 선반 한 줄(왼쪽 기준, 오른쪽은 뒤집어 쓴다) ---------- */
function bakeShelf() {
  const [cv, c] = canvas(SW, TH);
  c.fillStyle = '#121317'; c.fillRect(0, 0, SW, TH);
  for (let x = 0; x < SW; x += 5) { c.fillStyle = x % 10 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.25)'; c.fillRect(x, 0, 2.5, TH); }   // 골진 뒷벽
  for (let k = 0; k < TH / SHELF / 2; k++) {   // 뒷벽 X 버팀대(두 칸마다)
    const y0 = k * SHELF * 2; c.strokeStyle = 'rgba(120,126,136,.18)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4, y0 + 6); c.lineTo(SW - 8, y0 + SHELF * 2 - 6); c.moveTo(SW - 8, y0 + 6); c.lineTo(4, y0 + SHELF * 2 - 6); c.stroke();
  }
  for (let k = 0; k < TH / SHELF; k++) {
    const y = (k + 1) * SHELF - 10;
    c.fillStyle = lin(c, 0, y - SHELF + 17, 0, y - 20, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, y - SHELF + 17, SW, SHELF - 37);   // 윗칸 판 그늘
    let x = 3;
    while (x < SW - 10) {   // 물건을 왼쪽부터 채운다
      const [f, w0, w1, h0, h1] = pick(ITEMS), w = Math.min(w0 + R() * (w1 - w0), SW - 8 - x), h = h0 + R() * (h1 - h0);
      if (w < 7) break;
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x + 1, y - 2, w + 2, 2);
      f(c, x, y, w, h); x += w + 1 + R() * 3;
      if (R() < .22) x += 6 + R() * 6;   // 빈 자리
    }
    c.fillStyle = lin(c, 0, y, 0, y + 7, [[0, '#a8adb6'], [.25, '#6c7078'], [1, '#2e3036']]); c.fillRect(0, y, SW, 7);   // 선반 판(앞 테)
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, y, SW, .8);
    for (let tx = 6; tx < SW - 10; tx += 14 + R() * 8) { c.fillStyle = R() < .3 ? '#e8c84a' : '#e8e4da'; c.fillRect(tx, y + 1.8, 7, 3.6); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(tx + 1, y + 3.2, 4, .7); }   // 가격표
    c.fillStyle = lin(c, 0, y + 7, 0, y + 16, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, y + 7, SW, 9);
  }
  const post = px => {   // 구멍 뚫린 기둥(ㄱ자 강철)
    c.fillStyle = lin(c, px, 0, px + 6, 0, [[0, '#3a3d43'], [.35, '#9ca1aa'], [.6, '#c4c9d0'], [1, '#4a4d54']]); c.fillRect(px, 0, 6, TH);
    for (let y = 4; y < TH; y += 9) { c.fillStyle = '#0c0d10'; c.fillRect(px + 2, y, 2.2, 4.5); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(px + 2, y + 4.5, 2.2, .6); }
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(px + 6, 0, 1.5, TH);
  };
  post(SW - 7);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, 3, TH);
  return cv;
}

/* ---------- 구멍 벽판과 공구 ---------- */
function tool(c, k, x, y) {
  const steel = (x0, x1) => lin(c, x0, 0, x1, 0, [[0, '#5c6068'], [.45, '#d4d8de'], [1, '#6a6e76']]);
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.45)'; c.save(); c.translate(2.5, 3);   // 벽판에 지는 그림자
  shape(true); c.restore(); shape(false); c.restore();
  function shape(sh) {
    const F = (col) => { c.fillStyle = sh ? 'rgba(0,0,0,.45)' : col; };
    switch (k) {
      case 0: // 스패너: 양쪽이 벌어진 머리
        F(steel(-3, 3)); c.fillRect(-2.2, 6, 4.4, 34);
        for (const [yy, s] of [[4, 1], [42, -1]]) { c.beginPath(); c.arc(0, yy, 6, 0, TAU); c.fill(); if (!sh) { c.fillStyle = '#2a2b30'; c.fillRect(-2.2, yy - (s > 0 ? 7 : -1), 4.4, 6); F(steel(-3, 3)); } }
        break;
      case 1: // 망치: 나무 자루와 강철 머리
        F(lin(c, -2, 0, 2, 0, [[0, '#6a4424'], [.5, '#b07a44'], [1, '#5a3a1e']])); c.fillRect(-2, 6, 4, 34);
        F(steel(-9, 9)); c.fillRect(-10, 0, 20, 7); if (!sh) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-10, 5.5, 20, 1.5); }
        break;
      case 2: // 드라이버: 색 자루와 가는 축
        F(lin(c, -3, 0, 3, 0, [[0, '#8a1e1a'], [.5, '#e04a3a'], [1, '#7a1a16']])); c.beginPath(); c.roundRect(-3.2, 0, 6.4, 15, 2.5); c.fill();
        F(steel(-1, 1)); c.fillRect(-1, 15, 2, 22); c.fillRect(-1.6, 36, 3.2, 2);
        break;
      case 3: // 펜치
        F(lin(c, -4, 0, 4, 0, [[0, '#1e4a7a'], [.5, '#4a8ad0'], [1, '#1a3e66']])); c.beginPath(); c.moveTo(-1.5, 14); c.lineTo(-5, 38); c.lineTo(-2.5, 38); c.lineTo(0, 16); c.lineTo(2.5, 38); c.lineTo(5, 38); c.lineTo(1.5, 14); c.fill();
        F(steel(-3, 3)); c.beginPath(); c.moveTo(-1, 0); c.lineTo(-3, 13); c.lineTo(3, 13); c.lineTo(1, 0); c.fill(); if (!sh) { c.fillStyle = '#2a2b30'; c.beginPath(); c.arc(0, 13, 1.4, 0, TAU); c.fill(); }
        break;
      case 4: // 줄자: 노란 몸통
        F(lin(c, 0, -2, 0, 14, [[0, '#f0c838'], [1, '#a07a12']])); c.beginPath(); c.roundRect(-7, 0, 14, 13, 3); c.fill();
        if (!sh) { c.fillStyle = '#222'; c.beginPath(); c.arc(0, 6.5, 3, 0, TAU); c.fill(); c.fillStyle = '#d8dce2'; c.fillRect(5, 10, 5, 2); }
        break;
      default: // 톱: 사다리꼴 날과 손잡이
        F(steel(-6, 6)); c.beginPath(); c.moveTo(-6, 12); c.lineTo(6, 12); c.lineTo(3, 46); c.lineTo(-2, 46); c.closePath(); c.fill();
        if (!sh) { c.fillStyle = 'rgba(30,30,34,.6)'; for (let t = 14; t < 46; t += 2.5) c.fillRect(2.5 - (t - 12) * .085, t, 2, .8); }
        F(lin(c, -6, 0, 6, 0, [[0, '#5a3a1e'], [.5, '#9a6a3a'], [1, '#4a2e16']])); c.beginPath(); c.roundRect(-6, 0, 12, 13, 3); c.fill(); if (!sh) { c.fillStyle = '#121317'; c.fillRect(-3, 3, 6, 6); }
    }
  }
}
function bakeBoard() {
  const [cv, c] = canvas(PW, TH);
  c.fillStyle = lin(c, 0, 0, PW, 0, [[0, '#2a2622'], [1, '#221f1c']]); c.fillRect(0, 0, PW, TH);   // 바랜 벽판(갈회색)
  for (let y = 4; y < TH; y += 8) for (let x = 4; x < PW; x += 8) { c.fillStyle = '#0d0c0b'; c.beginPath(); c.arc(x, y, 1.15, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,240,220,.06)'; c.fillRect(x - 1, y + 1.2, 2, .5); }
  let y = 20;
  while (y < TH - 60) {   // 고리에 걸린 공구
    const k = Math.floor(R() * 6), x = 14 + R() * (PW - 28);
    c.strokeStyle = '#a4a8b0'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 6); c.quadraticCurveTo(x + 3, y - 6, x, y - 1); c.stroke();
    tool(c, k, x, y); y += 70 + R() * 60;
  }
  c.fillStyle = lin(c, 0, 0, 10, 0, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 10, TH);   // 선반에 가려진 그늘
  return cv;
}

/* ---------- 뒤쪽 강철 벽 ---------- */
function bakeWall() {
  const W = 240, [cv, c] = canvas(W, TH);
  c.fillStyle = '#14161a'; c.fillRect(0, 0, W, TH);
  for (let y = 0; y < TH; y += 192) for (let x = 0; x < W; x += 120) {
    c.fillStyle = lin(c, x, y, x + 120, y + 192, [[0, 'rgba(255,255,255,.035)'], [1, 'rgba(0,0,0,.12)']]); c.fillRect(x + 1, y + 1, 118, 190);
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, y, 120, 1); c.fillRect(x, y, 1, 192);
    c.fillStyle = 'rgba(160,168,180,.18)'; for (const [rx, ry] of [[6, 6], [114, 6], [6, 186], [114, 186], [60, 6], [60, 186]]) { c.beginPath(); c.arc(x + rx, y + ry, 1.2, 0, TAU); c.fill(); }
  }
  c.fillStyle = 'rgba(110,80,50,.08)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(R() * W, R() * TH, 6 + R() * 20, 18 + R() * 40, 0, 0, TAU); c.fill(); }   // 녹물 자국
  return cv;
}

const art = baked(() => ({ shelf: bakeShelf(), shelf2: bakeShelf(), board: bakeBoard(), board2: bakeBoard(), wall: bakeWall() }), A => [A.wall, A.shelf, A.shelf2, A.board, A.board2]);   // 그림이 비면 다시 굽는다(sprite-keep.js)
/** 타일을 세로로 이어 그린다(z: 시차) */
function strip(cv, x, w, z, flip) {
  const { VH } = V, h = TH, y0 = mod(-G.camY * z, h) - h;
  for (let y = y0; y < VH; y += h) {
    if (flip) { g.save(); g.translate(x + w, 0); g.scale(-1, 1); g.drawImage(cv, 0, y, w, h); g.restore(); }
    else g.drawImage(cv, x, y, w, h);
  }
}
const LAMPS = Array.from({ length: 4 }, (_, i) => ({ y: i * 300 + 60, flick: i === 2 }));
const MOTE = Array.from({ length: 40 }, () => ({ x: R(), y: R(), s: .6 + R() * 1.2, sp: 2 + R() * 6, ph: R() * TAU }));

export function drawStore() {
  const { VW, VH } = V, T = G.T, A = art();
  g.globalAlpha = .55; strip(A.wall, SW, VW - 2 * SW, .04); g.globalAlpha = 1;   // 뒤 벽은 어둡게(판이 잘 보이게)
  g.globalAlpha = .7; strip(A.board, SW - 2, PW, .1); strip(A.board2, VW - SW - PW + 2, PW, .1, true); g.globalAlpha = 1;
  // 형광등: 천장에 매달린 등과 아래로 퍼지는 빛
  const dm = VH + 300;
  for (const L of LAMPS) {
    const y = mod(L.y - G.camY * .16, dm) - 80, on = L.flick ? (Math.sin(T * 1.3) * Math.sin(T * 4.1) > .7 ? (Math.sin(T * 47) > .2 ? .2 : .9) : 1) : 1, cx = VW / 2;
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = lin(g, 0, y, 0, y + 230, [[0, 'rgba(215,228,245,' + .1 * on + ')'], [1, 'rgba(215,228,245,0)']]);
    g.beginPath(); g.moveTo(cx - 40, y + 6); g.lineTo(cx + 40, y + 6); g.lineTo(cx + 150, y + 230); g.lineTo(cx - 150, y + 230); g.closePath(); g.fill();
    const gl = g.createRadialGradient(cx, y + 5, 0, cx, y + 5, 70); gl.addColorStop(0, 'rgba(225,238,255,' + .22 * on + ')'); gl.addColorStop(1, 'rgba(225,238,255,0)'); g.fillStyle = gl; g.fillRect(cx - 70, y - 65, 140, 140);
    g.restore();
    g.strokeStyle = 'rgba(120,126,136,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - 34, y); g.lineTo(cx - 34, y - 90); g.moveTo(cx + 34, y); g.lineTo(cx + 34, y - 90); g.stroke();   // 매단 줄
    g.fillStyle = lin(g, 0, y - 3, 0, y + 4, [[0, '#5a5e66'], [1, '#2a2c32']]); g.fillRect(cx - 44, y - 3, 88, 6);   // 등갓
    g.fillStyle = 'rgba(240,248,255,' + (.25 + .7 * on) + ')'; g.fillRect(cx - 40, y + 3, 80, 2.4);   // 관
  }
  // 빛 속 티끌
  for (const m of MOTE) { const y = mod(m.y * VH + T * m.sp - G.camY * .05, VH), x = SW + PW + m.x * (VW - 2 * (SW + PW)) + Math.sin(T * .3 + m.ph) * 8; g.fillStyle = 'rgba(220,228,240,' + (.12 + .1 * Math.sin(T * .8 + m.ph)) + ')'; g.fillRect(x, y, m.s, m.s); }
  // 양옆 선반(가장 가까워 가장 빨리 흐른다)
  strip(A.shelf, 0, SW, .2); strip(A.shelf2, VW - SW, SW, .2, true);
  g.fillStyle = lin(g, 0, 0, 0, 70, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, VW, 70);   // 천장 쪽 어둠
}
