/* 상점·강화 창 공용 UI 부품: 판 · 단추 · 칸 머리글 · 가격 · 딱지 · 아이콘 받침 · 보석.
 * 화면마다 따로 그리던 것을 한곳에 모아 모양과 색을 맞춘다. 색(tone)은 #rrggbb 여섯 자리(뒤에 알파 두 자리를 붙여 쓴다) */
import { G, g } from './state.js';
import { TAU, FONT } from './util.js';
import { cut, poly, txt, shardIcon } from './gfx.js';
import { pushed, pressK } from './press.js';
import { GEAR_BAG } from './shop-data.js';

export const UI = { gold: '#ffe27a', ink: '#1d1606', ok: '#7dffaa', bad: '#ff9a8a', dim: 'rgba(255,255,255,.45)' };
export const textW = (s, size, wt = 800) => { g.font = wt + ' ' + size + 'px ' + FONT; return g.measureText(s).width; };
/** 폭 maxW 를 넘는 글을 줄로 나눈다: 띄어쓰기에서 끊고, 한 낱말이 폭보다 길면 글자 단위로 끊는다 */
export function wrapText(s, maxW, size, wt = 800) {
  const out = []; let cur = '';
  for (const w of String(s).split(' ')) {
    const t = cur ? cur + ' ' + w : w;
    if (textW(t, size, wt) <= maxW) { cur = t; continue; }
    if (cur) out.push(cur);
    cur = '';
    for (const ch of w) { if (cur && textW(cur + ch, size, wt) > maxW) { out.push(cur); cur = ''; } cur += ch; }
  }
  if (cur || !out.length) out.push(cur);
  return out;
}

/** 판: 위→아래 남색 그라데이션 · 윗부분 은은한 빛 · (tone) 왼쪽 위에서 번지는 색 · 테 · 안쪽 실선 · 윗변 가운데 빛줄 */
export function panel(x, y, w, h, c, o = {}) {
  const tone = o.tone;
  cut(x, y, w, h, c);
  const bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, o.top || 'rgba(28,33,72,.97)'); bg.addColorStop(1, o.bot || 'rgba(10,12,30,.97)'); g.fillStyle = bg; g.fill();
  g.save(); g.clip();
  if (tone) { const r = Math.max(w, h) * .75, gl = g.createRadialGradient(x + w * .15, y, 2, x + w * .15, y, r); gl.addColorStop(0, tone + (o.glow || '30')); gl.addColorStop(1, tone + '00'); g.fillStyle = gl; g.fillRect(x, y, w, h); }
  const hh = Math.min(h * .5, 22), hi = g.createLinearGradient(0, y, 0, y + hh); hi.addColorStop(0, 'rgba(255,255,255,.075)'); hi.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hi; g.fillRect(x, y, w, hh);
  g.restore();
  cut(x, y, w, h, c); g.strokeStyle = o.edge || (tone ? tone + '70' : 'rgba(255,255,255,.15)'); g.lineWidth = o.lw || 1.2; g.stroke();
  cut(x + 2.5, y + 2.5, w - 5, h - 5, c * .8); g.strokeStyle = 'rgba(255,255,255,.045)'; g.lineWidth = 1; g.stroke();
  const lx = x + c, lw = w - c * 2, lc = tone || '#ffffff', ln = g.createLinearGradient(lx, 0, lx + lw, 0);
  ln.addColorStop(0, lc + '00'); ln.addColorStop(.5, lc + (tone ? 'b0' : '38')); ln.addColorStop(1, lc + '00'); g.strokeStyle = ln; g.lineWidth = 1.2; g.beginPath(); g.moveTo(lx, y + .7); g.lineTo(lx + lw, y + .7); g.stroke();
}

/** 금빛 판 채우기(단추·고른 탭): 위가 밝은 금 · 아래 짙은 호박 · 지나가는 빛(sheen) */
export function goldFill(x, y, w, h, c, sheen = true) {
  cut(x, y, w, h, c);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#fff2bf'); gr.addColorStop(.42, '#ffd45e'); gr.addColorStop(1, '#de9426'); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y, w, h * .42);
  if (sheen) {
    const sx = x - 60 + ((G.T * .55) % 1.8) / 1.8 * (w + 160), sh = g.createLinearGradient(sx - 36, 0, sx + 36, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.5)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(x, y, w, h);
  }
  g.restore();
  cut(x, y, w, h, c); g.strokeStyle = '#fff6d0'; g.lineWidth = 1; g.stroke();
}

/** 단추 b. kind: 'main' 금빛 채움 · 'sub' 금 테 · 'off' 흐림. o.price 가 있으면 글자 아래 가격 줄(모자라면 붉게), o.sub 는 글자 아래 작은 줄, o.tone 은 sub 의 색 */
export function button(b, kind, label, o = {}) {
  const c = o.c != null ? o.c : Math.min(12, b.h * .32), tone = o.tone || UI.gold;
  (kind === 'off' ? denied : pushed)(b, c, () => {
    if (kind === 'main') goldFill(b.x, b.y, b.w, b.h, c);
    else {
      cut(b.x, b.y, b.w, b.h, c);
      const gr = g.createLinearGradient(0, b.y, 0, b.y + b.h); gr.addColorStop(0, kind === 'sub' ? tone + '30' : 'rgba(255,255,255,.07)'); gr.addColorStop(1, kind === 'sub' ? tone + '10' : 'rgba(255,255,255,.025)');
      g.fillStyle = gr; g.fill(); g.strokeStyle = kind === 'sub' ? tone : 'rgba(255,255,255,.16)'; g.lineWidth = kind === 'sub' ? 1.4 : 1; g.stroke();
    }
    const col = kind === 'main' ? UI.ink : kind === 'sub' ? (o.tone ? '#fff' : UI.gold) : 'rgba(255,255,255,.4)', cx = b.x + b.w / 2, size = o.size || (b.h >= 44 ? 17 : 13.5);
    if (o.sub) { txt(label, cx, b.y + b.h / 2 - 2, size * .82, col, 'center', 900); txt(o.sub, cx, b.y + b.h / 2 + 13, 11, col, 'center', 700); return; }
    if (o.price == null) { txt(label, cx, b.y + b.h / 2 + size * .36, size, col, 'center', 900); return; }
    const two = b.h >= 32;
    if (two) txt(label, cx, b.y + b.h / 2 - 2, size * .82, col, 'center', 900);
    price(two ? cx : b.x + b.w - 10, two ? b.y + b.h / 2 + 13 : b.y + b.h / 2 + 4.5, o.price, o.poor, two ? 'center' : 'right', 12, kind === 'main' ? UI.ink : null);
  });
}

/** 흐린 단추를 눌렀다: 들어가지 않고 좌우로 떨며 붉은 테가 스친다(눌러도 안 되는 것이 고장처럼 보이지 않게, 모든 흐린 단추 공용) */
function denied(b, c, draw) {
  const k = pressK(b); if (!k) { draw(); return; }
  g.save(); g.translate(Math.sin(G.T * 70) * 3.5 * k, 0); draw();
  cut(b.x, b.y, b.w, b.h, c); g.strokeStyle = 'rgba(255,110,100,' + .85 * k + ')'; g.lineWidth = 1.6; g.stroke();
  g.restore();
}

/** 가격: 별 조각 아이콘 + 숫자. 모자라면(poor) 붉게. al 은 묶음 전체의 정렬. 그린 너비를 돌려준다 */
export function price(x, y, n, poor, al = 'left', size = 13, ink = null) {
  const s = String(n), w = textW(s, size, 900) + size + 2, x0 = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x;
  shardIcon(x0 + size * .42, y - size * .36, size * .42, ink || (poor ? UI.bad : UI.gold));
  txt(s, x0 + size + 2, y, size, poor ? UI.bad : ink || UI.gold, 'left', 900);
  return w;
}

/** 딱지(작은 알약): 옅은 색 바탕 + 색 글자. al 'right' 면 x 가 오른쪽 끝. 그린 너비를 돌려준다 */
export function badge(x, y, s, c, al = 'left', size = 10) {
  const w = textW(s, size, 900) + 12, h = size + 7, x0 = al === 'right' ? x - w : x;
  cut(x0, y - h / 2, w, h, h / 2); g.fillStyle = c + '24'; g.fill(); g.strokeStyle = c + '66'; g.lineWidth = 1; g.stroke();
  txt(s, x0 + w / 2, y + size * .36, size, c, 'center', 900);
  return w;
}

/** 칸 머리글: 마름모 점 · 제목 · 오른쪽으로 사라지는 선 · 아래 설명 */
export function sectionHead(x, y, w, title, note, tone = UI.gold) {
  g.fillStyle = tone; poly(x + 5, y - 5, 4.5, 4); g.fill();
  txt(title, x + 16, y, 14, '#fff', 'left', 900);
  const tw = textW(title, 14, 900), lx = x + 24 + tw, ln = g.createLinearGradient(lx, 0, x + w, 0);
  ln.addColorStop(0, tone + '70'); ln.addColorStop(1, tone + '00'); g.strokeStyle = ln; g.lineWidth = 1; g.beginPath(); g.moveTo(lx, y - 5); g.lineTo(x + w, y - 5); g.stroke();
  if (note) txt(note, x + 16, y + 15, 10, 'rgba(255,255,255,.42)', 'left', 600);
}

/** 아이콘 받침: 육각 홈 · 안쪽 색 빛(tone) · 테 */
export function socket(x, y, r, tone = '#9fb4ff') {
  poly(x, y, r, 6); const bg = g.createRadialGradient(x, y - r * .3, 1, x, y, r); bg.addColorStop(0, tone + '40'); bg.addColorStop(1, 'rgba(8,10,26,.95)'); g.fillStyle = bg; g.fill();
  g.strokeStyle = tone + '80'; g.lineWidth = 1.2; g.stroke();
  poly(x, y, r - 3, 6); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.stroke();
}

/** 보석(마름모, 중심 x,y · 반지름 r): on 이면 금빛 면과 윗면 빛, 아니면 빈 홈. hi 는 더 밝게 */
export function gem(x, y, r, on, hi) {
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
  if (!on) { g.fillStyle = '#12142e'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; g.stroke(); return; }
  const gr = g.createLinearGradient(x, y - r, x, y + r); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(.5, hi ? UI.gold : '#f2c14e'); gr.addColorStop(1, '#a8741c'); g.fillStyle = gr; g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .5, y - r * .5); g.lineTo(x, y); g.lineTo(x - r * .5, y - r * .5); g.closePath(); g.fill();
}

/** 단계 보석 줄: x0~x1 에 n 개(1..n). 도달 max 까지 금빛 · use 는 흰 테 · 다음 단계는 깜빡임 · 선이 보석을 잇는다 */
export function gemTrack(x0, x1, y, n, use, max, r = 5) {
  const st = (x1 - x0) / (n - 1), px = i => x0 + st * (i - 1);
  g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
  if (max > 1) { g.strokeStyle = 'rgba(255,226,122,.55)'; g.beginPath(); g.moveTo(x0, y); g.lineTo(px(max), y); g.stroke(); }
  for (let i = 1; i <= n; i++) {
    const x = px(i);
    if (i === use) { g.save(); g.shadowColor = UI.gold; g.shadowBlur = 10; gem(x, y, r + 1.5, true, true); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; poly(x, y, r + 5, 4); g.stroke(); }
    else gem(x, y, r, i <= max, false);
    if (i === max + 1) { g.strokeStyle = 'rgba(255,226,122,' + (.4 + .35 * Math.sin(G.T * 5)) + ')'; g.lineWidth = 1.3; poly(x, y, r + 1, 4); g.stroke(); }
  }
}

/** 빛 번짐 원(아이콘 뒤 후광) */
export function halo(x, y, r, c, a = .5) {
  const gl = g.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); gl.addColorStop(1, c + '00');
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}

/* ---------- 목록 맨 위 [가방 | 상점] 고르기와 가방 격자 (장식 탭 · 장비 탭 공용: 같은 자리 · 같은 크기) ---------- */
export const SEG_H = 46, BAG_COLS = 6, BAG_GAP = 8, BAG_HEAD = 40;
/** 고르기 단추 i(0 가방 · 1 상점)의 자리. y0 는 목록 안에서 줄이 시작하는 y */
export const segRect = (W, i, y0 = 0) => ({ x: i * (W / 2) + (i ? 3 : 0), y: y0 + 2, w: W / 2 - 3, h: SEG_H - 10 });
export const segHit = (W, lx, ly, y0 = 0) => [0, 1].find(i => { const r = segRect(W, i, y0); return lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h; });
/** 고르기 줄: labels 두 글자, on 고른 쪽, deco(i, r) 단추 위 덧그림(상자 그림·딱지) */
export function drawSeg(W, labels, on, deco, y0 = 0) {
  [0, 1].forEach(i => { const r = segRect(W, i, y0), sel = on === i;
    pushed(r, 9, () => { if (sel) goldFill(r.x, r.y, r.w, r.h, 9, false); else panel(r.x, r.y, r.w, r.h, 9);
      txt(labels[i], r.x + r.w / 2 + (deco ? 8 : 0), r.y + 23, 13, sel ? UI.ink : 'rgba(255,255,255,.72)', 'center', 900);
      if (deco) deco(i, r); }); });
}
/** [가방 | 상점] 중 고른 쪽. 페인트·이펙트·장비 탭이 같이 쓴다(탭을 오가도 그대로, 상점을 열 때만 가방으로) */
export const BAG = { shop: false };
/** 가방 고르기 줄: '가방 n/칸 수'(모든 가방이 장비 가방과 같은 GEAR_BAG 칸) | '상점' */
export function drawBagSeg(W, n, deco, y0 = 0) { drawSeg(W, ['가방  ' + n + '/' + GEAR_BAG, '상점'], BAG.shop ? 1 : 0, deco, y0); }
/** 가방 고르기 줄 탭: 줄 밖이면 null, 눌렀지만 그대로면 false, 바꿨으면 true */
export function bagSegTap(W, lx, ly, y0 = 0) { const i = segHit(W, lx, ly, y0); if (i == null) return null; if ((i === 1) === BAG.shop) return false; BAG.shop = i === 1; return true; }
/** 가방 칸 하나의 크기와 i 번째 칸의 자리(격자는 y0 + BAG_HEAD 부터) */
export const bagCellW = W => (W - (BAG_COLS - 1) * BAG_GAP) / BAG_COLS;
export const bagCellRect = (W, i, y0) => { const w = bagCellW(W); return { x: (i % BAG_COLS) * (w + BAG_GAP), y: y0 + BAG_HEAD + Math.floor(i / BAG_COLS) * (w + BAG_GAP), w, h: w }; };
export const bagHeight = (W, n) => BAG_HEAD + (n ? Math.ceil(n / BAG_COLS) * (bagCellW(W) + BAG_GAP) + 4 : 40);
export const bagIndex = (W, n, lx, ly, y0) => { for (let i = 0; i < n; i++) { const r = bagCellRect(W, i, y0); if (lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h) return i; } return -1; };
