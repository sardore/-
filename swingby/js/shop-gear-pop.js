/* 장비 창 두 가지(상점 장비 탭 위에 뜬다).
 *  - 장비 창: 큰 아이콘 · 이름 · 단계 막대 · 주 능력치 · 부가능력(잠긴 칸은 열리는 등급) · 장착/강화/합성 버튼
 *  - 개봉 연출: 상자가 흔들리다(가장 좋은 등급 색으로 새어 나오는 빛) 열리고, 1개면 카드 한 장, 10개면 칸이 차례로 튀어나온다
 * 상점 화면(shop-ui.js)이 창이 떠 있으면 그리기·탭을 전부 넘겨준다. 규칙은 shop.js, 그림은 gear-art.js */
import { G, V, g } from './state.js';
import { TAU, FONT, easeOut } from './util.js';
import { cut, poly, txt, telemetry, shardIcon, chip, chipWidth } from './gfx.js';
import { GEAR_GRADES, GEAR_SUBS, SUB_N, gearSlot, gearName, ITEMS, COS_BOX, cosShort } from './shop-data.js';
import { SHOP, gearOn, gearEquip, gearUnequip, gearNextCost, gearLvUp, mergeMates, gearMerge, gearFx, openBox, cosMerge } from './shop.js';
import { STAT_INFO } from './data.js';
import { pushed } from './press.js';
import { beep } from './audio.js';
import { drawGearIcon, drawCrate, gradeGlow } from './gear-art.js';
import { drawCell, drawCosCell, gearShine, subText } from './shop-gear-ui.js';

const GOLD = '#ffe27a', CW = 340;
/** 떠 있는 창: null · {k:'item', it} · {k:'box', box, n, out, t0} */
let W = null, openT = 0;
export const popShown = () => !!W;
export function openDetail(it) { W = { k: 'item', it }; openT = G.T; beep(640, .05); }
export function openReveal(box, n, free) {
  const out = openBox(box, n, free); if (out === 'poor') return;   // 조각이 모자라면 눌리지 않는다(문구·소리 없음)
  reveal(box, out);
}
/** 장식 합성: 희귀도 gi 의 여분 셋을 합친 결과를 장식 상자 개봉 연출로 보여 준다 */
export function openCosMerge(gi) { const r = cosMerge(gi); if (r) reveal(COS_BOX, [r]); }
function reveal(box, out) { W = { k: 'box', box, n: out.length, out, t0: G.T, best: Math.max(...out.map(d => d.g)) }; openT = G.T; beep(300, .12, 'triangle'); }
const close = () => { W = null; beep(380, .05); };
export function closePop() { W = null; }
const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/* ---------- 장비 창 ---------- */
function itemLayout() {
  // 부가능력 칸이 늘면 그만큼 길다
  const h = Math.min(V.VH - 60, 468 + (SUB_N[SUB_N.length - 1] - 3) * 30), x = V.VW / 2 - CW / 2, y = Math.max(24, (V.VH - h) / 2), bw = (CW - 40 - 16) / 3, by = y + h - 58;
  return { x, y, w: CW, h, close: { x: x + CW - 44, y: y + 8, w: 36, h: 36 }, btn: i => ({ x: x + 20 + i * (bw + 8), y: by, w: bw, h: 42 }) };
}
function itemBtns(it) {
  const cost = gearNextCost(it), mates = mergeMates(it), same = SHOP.gear.bag.filter(q => q.s === it.s && q.g === it.g).length;
  return [
    { k: 'eq', top: gearOn(it) ? '해제' : '장착', ok: true, main: !gearOn(it) },
    { k: 'up', top: cost == null ? '최대 단계' : '강화', price: cost, ok: cost != null && SHOP.shards >= cost },
    { k: 'merge', top: it.g >= GEAR_GRADES.length - 1 ? '최고 등급' : '합성', sub: it.g >= GEAR_GRADES.length - 1 ? '' : Math.min(3, same) + ' / 3', ok: !!mates }
  ];
}
function drawItem() {
  const it = W.it, L = itemLayout(), gr = GEAR_GRADES[it.g], T = G.T, f = gearFx(it), q = gearSlot(it.s), a = easeOut((T - openT) / .22);
  g.save(); g.translate(V.VW / 2, L.y + L.h / 2); g.scale(.92 + .08 * a, .92 + .08 * a); g.translate(-V.VW / 2, -(L.y + L.h / 2)); g.globalAlpha = a;
  cut(L.x, L.y, L.w, L.h, 18); g.fillStyle = 'rgba(12,14,32,.98)'; g.fill();
  g.save(); g.clip();
  const hd = g.createLinearGradient(0, L.y, 0, L.y + 200); hd.addColorStop(0, gr.c + '40'); hd.addColorStop(1, gr.c + '00'); g.fillStyle = hd; g.fillRect(L.x, L.y, L.w, 200);
  g.strokeStyle = gr.c + '10'; g.lineWidth = 14; for (let k = -2; k < 8; k++) { g.beginPath(); g.moveTo(L.x + k * 48, L.y + 200); g.lineTo(L.x + k * 48 + 90, L.y); g.stroke(); }
  g.restore();
  cut(L.x, L.y, L.w, L.h, 18); g.strokeStyle = gr.c; g.lineWidth = 1.6; g.stroke();
  // 머리: 등급 띠 · 칸 · 닫기
  cut(L.x + 16, L.y + 14, 64, 22, 6); g.fillStyle = gr.c; g.fill(); txt(gr.n, L.x + 48, L.y + 30, 12, '#10121f', 'center', 900);
  txt(q.n, L.x + 90, L.y + 30, 12, 'rgba(255,255,255,.7)', 'left', 700);
  if (gearOn(it)) { cut(L.x + 90 + 60, L.y + 16, 46, 18, 5); g.fillStyle = 'rgba(125,255,170,.18)'; g.fill(); g.strokeStyle = '#7dffaa'; g.lineWidth = 1; g.stroke(); txt('장착중', L.x + 173, L.y + 29, 10, '#7dffaa', 'center', 800); }
  pushed(L.close, 8, () => { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; const c = L.close, m = 11; g.beginPath(); g.moveTo(c.x + m, c.y + m); g.lineTo(c.x + c.w - m, c.y + c.h - m); g.moveTo(c.x + c.w - m, c.y + m); g.lineTo(c.x + m, c.y + c.h - m); g.stroke(); });
  // 큰 아이콘: 등급 빛 · 도는 육각 테 · 반짝이
  const ix = V.VW / 2, iy = L.y + 108;
  gradeGlow(ix, iy, 92, it.g);
  g.strokeStyle = gr.c + '66'; g.lineWidth = 1.5; poly(ix, iy, 62, 6, T * .3); g.stroke(); g.strokeStyle = gr.c + '30'; poly(ix, iy, 74, 6, -T * .2); g.stroke();
  const nsp = it.g >= 5 ? 10 : 6;   // 신화는 반짝이가 더 많다
  if (it.g >= 3) for (let i = 0; i < nsp; i++) { const an = T * .8 + i * TAU / nsp, rr = 70 + 6 * Math.sin(T * 3 + i); g.fillStyle = gr.c; poly(ix + Math.cos(an) * rr, iy + Math.sin(an) * rr * .9, 2.6, 4); g.fill(); }
  drawGearIcon(ix, iy + 2 * Math.sin(T * 2), 46, it.s, it.g, it.k);
  // 이름 · 단계
  txt(gearName(it), ix, L.y + 204, 20, '#fff', 'center', 900);
  const lvY = L.y + 228, cap = gr.cap;
  telemetry('LV ' + it.lv + ' / ' + cap, L.x + 20, lvY + 4, 12, GOLD, 'left');
  const bx = L.x + 104, bw2 = L.w - 124; cut(bx, lvY - 6, bw2, 10, 3); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill();
  cut(bx, lvY - 6, Math.max(6, bw2 * it.lv / cap), 10, 3); const lg = g.createLinearGradient(bx, 0, bx + bw2, 0); lg.addColorStop(0, tint(gr.c, .2)); lg.addColorStop(1, gr.c); g.fillStyle = lg; g.fill();
  // 주 능력치
  const my = L.y + 248;
  cut(L.x + 16, my, L.w - 32, 34, 8); g.fillStyle = 'rgba(255,255,255,.05)'; g.fill();
  txt('주 능력치', L.x + 28, my + 22, 11, 'rgba(255,255,255,.55)', 'left', 700);
  txt(STAT_INFO[f.stat].n + ' +' + f.v + '%p' + (f.shield ? '  ·  비상 추진기 +' + f.shield : ''), L.x + L.w - 28, my + 22, 14, '#fff', 'right', 800);
  // 부가능력: 열린 칸과 잠긴 칸(열리는 등급)
  const sy = my + 46; txt('부가능력', L.x + 22, sy + 2, 11, 'rgba(255,255,255,.55)', 'left', 700);
  for (let i = 0; i < SUB_N[SUB_N.length - 1]; i++) {
    const y = sy + 10 + i * 30, s = it.sub[i];
    cut(L.x + 16, y, L.w - 32, 26, 7); g.fillStyle = s ? gr.c + '18' : 'rgba(255,255,255,.025)'; g.fill(); g.strokeStyle = s ? gr.c + '55' : 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.stroke();
    if (s) {
      g.fillStyle = gr.c; poly(L.x + 30, y + 13, 4.5, 4); g.fill();
      txt(GEAR_SUBS[s.k].n, L.x + 42, y + 18, 12.5, '#fff', 'left', 800);
      if (i === 0) { cut(L.x + 46 + tw(GEAR_SUBS[s.k].n, 12.5), y + 6, 30, 14, 4); g.fillStyle = 'rgba(255,226,122,.2)'; g.fill(); txt('고유', L.x + 61 + tw(GEAR_SUBS[s.k].n, 12.5), y + 16.5, 9, GOLD, 'center', 900); }
      txt('+' + s.v + (GEAR_SUBS[s.k].pct ? '%' : '%p'), L.x + L.w - 28, y + 18, 13, gr.c, 'right', 900);
    } else {
      const need = SUB_N.findIndex(n => n > i);
      poly(L.x + 30, y + 13, 4.5, 4); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke();
      txt(GEAR_GRADES[need].n + ' 등급에서 열림', L.x + 42, y + 18, 11.5, GEAR_GRADES[need].c + '99', 'left', 700);
    }
  }
  // 버튼
  itemBtns(it).forEach((b, i) => {
    const r = L.btn(i);
    pushed(r, 10, () => {
      cut(r.x, r.y, r.w, r.h, 10); g.fillStyle = !b.ok ? 'rgba(255,255,255,.05)' : b.main ? 'rgba(125,255,170,.2)' : 'rgba(255,226,122,.16)'; g.fill();
      g.strokeStyle = !b.ok ? 'rgba(255,255,255,.18)' : b.main ? '#7dffaa' : GOLD; g.lineWidth = 1.5; g.stroke();
      const col = !b.ok ? 'rgba(255,255,255,.4)' : b.main ? '#7dffaa' : GOLD, two = b.price != null || b.sub;
      txt(b.top, r.x + r.w / 2, r.y + (two ? 18 : 27), 13.5, col, 'center', 900);
      if (b.price != null) { const s = String(b.price), w = tw(s, 11); shardIcon(r.x + r.w / 2 - w / 2 - 4, r.y + 30, 4.5, b.ok ? GOLD : 'rgba(255,255,255,.35)'); txt(s, r.x + r.w / 2 + 5, r.y + 34, 11, b.ok ? GOLD : '#ff9a8a', 'center', 800); }
      else if (b.sub) txt(b.sub, r.x + r.w / 2, r.y + 34, 11, col, 'center', 700);
    });
  });
  g.restore();
}
function itemTap(x, y) {
  const it = W.it, L = itemLayout();
  if (inR(L.close, x, y) || !inR(L, x, y)) { close(); return; }
  itemBtns(it).forEach((b, i) => {
    if (!inR(L.btn(i), x, y) || !b.ok) return;
    if (b.k === 'eq') { if (gearOn(it)) gearUnequip(it); else gearEquip(it); gearShine(it); beep(700, .06); }
    else if (b.k === 'up') { if (gearLvUp(it) === 'ok') { gearShine(it); beep(760 + it.lv * 8, .06); } }
    else if (b.k === 'merge') { const nu = gearMerge(it); if (nu) { W = { k: 'item', it: nu }; openT = G.T; gearShine(nu); beep(880, .1); beep(1320, .16); } }
  });
}

/* ---------- 개봉 연출 ---------- */
const SHAKE = .75, OPEN = .35, STEP = .13;
const revealDone = () => G.T - W.t0 > SHAKE + OPEN + (W.n > 1 ? W.n * STEP + .3 : .4);
function drawBox() {
  const T = G.T, t = T - W.t0, cx = V.VW / 2, one = W.n === 1;
  const cy = one ? V.VH * .3 : V.VH * .24, open = easeOut((t - SHAKE) / OPEN);
  // 상자: 흔들림 → 열림 (흔들릴 때 가장 좋은 등급 색이 틈으로 샌다)
  const shk = t < SHAKE ? Math.sin(t * 60) * 4 * (t / SHAKE) : 0;
  g.save(); g.translate(shk, 0); g.globalAlpha = one ? 1 : 1 - easeOut((t - SHAKE - OPEN) / .4) * .8;   // 10개는 칸이 나오면 상자가 물러난다
  if (t > SHAKE * .4) gradeGlow(cx, cy, 120 * Math.min(1, (t - SHAKE * .4) / SHAKE + open), W.best, .9);
  drawCrate(cx, cy + 10 + open * (one ? 40 : -10), 52 * (1 - open * .35), W.box, open, 1.5);
  g.restore();
  if (t > SHAKE && t < SHAKE + .3) { g.fillStyle = 'rgba(255,255,255,' + (1 - (t - SHAKE) / .3) * .7 + ')'; g.fillRect(0, 0, V.VW, V.VH); }   // 열리는 순간의 섬광
  if (t < SHAKE + OPEN * .6) return;
  if (one) drawOne(W.out[0], cx, cy, t - SHAKE - OPEN * .6);
  else drawMany(t - SHAKE - OPEN * .6);
  if (revealDone()) { g.globalAlpha = .6 + .4 * Math.sin(T * 4); txt('터치해서 닫기', cx, V.VH - 70, 14, '#fff', 'center', 700); g.globalAlpha = 1; }
}
/** 1개: 빛줄기 위로 카드가 떠오른다 */
function drawOne(d, cx, cy, t) {
  const a = easeOut(t / .4), gr = GEAR_GRADES[d.g], T = G.T, y = cy - 20 * a;
  g.save(); g.globalCompositeOperation = 'lighter';
  const rg = g.createRadialGradient(cx, y, 20, cx, y, 20 + 120 * a); rg.addColorStop(0, gr.c + '80'); rg.addColorStop(.35, gr.c + '40'); rg.addColorStop(1, gr.c + '00');   // 빛살: 가운데서 멀어질수록 흐려져 끝이 사라진다
  for (let i = 0; i < 12; i++) { const an = i * TAU / 12 + T * .4, L = (150 + 30 * Math.sin(T * 3 + i)) * a, w = i % 2 ? .05 : .09; g.fillStyle = rg; g.beginPath(); g.moveTo(cx, y); g.lineTo(cx + Math.cos(an - w) * L, y + Math.sin(an - w) * L); g.lineTo(cx + Math.cos(an + w) * L, y + Math.sin(an + w) * L); g.closePath(); g.fill(); }
  g.restore();
  const w = 96 * (.6 + .4 * a);
  drawGot(cx - w / 2, y - w / 2, w, d);
  g.globalAlpha = a;
  const ph = 70 + (d.it ? d.it.sub.length * 20 : 0); cut(cx - 150, y + w / 2 + 16, 300, ph, 12); g.fillStyle = 'rgba(10,12,28,.92)'; g.fill(); g.strokeStyle = gr.c + '88'; g.lineWidth = 1.2; g.stroke();   // 글자 받침
  cut(cx - 30, y + w / 2 + 8, 60, 18, 5); g.fillStyle = gr.c; g.fill(); txt(gr.n, cx, y + w / 2 + 21.5, 11.5, '#10121f', 'center', 900);
  txt(d.cos ? cosShort(ITEMS[d.cos]) : d.it ? gearName(d.it) : '가방이 가득 차 별 조각으로', cx, y + w / 2 + 48, 20, '#fff', 'center', 900);
  if (d.cos) txt(d.dup ? '이미 가진 장식 · 여분 +1 (합성 재료)' : '새 장식!', cx, y + w / 2 + 70, 13, d.dup ? 'rgba(255,255,255,.7)' : '#7dffc0', 'center', 800);
  if (d.it) {
    const f = gearFx(d.it); txt(STAT_INFO[f.stat].n + ' +' + f.v + '%p' + (f.shield ? ' · 비상 추진기 +' + f.shield : ''), cx, y + w / 2 + 70, 13, 'rgba(255,255,255,.8)', 'center', 700);
    d.it.sub.forEach((s, i) => { g.fillStyle = gr.c; poly(cx - 70, y + w / 2 + 89 + i * 20, 3.5, 4); g.fill(); txt(subText(s), cx - 60, y + w / 2 + 93 + i * 20, 12, gr.c, 'left', 800); });
  }
  g.globalAlpha = 1;
}
/** 10개: 5×2 칸이 차례로 튀어나온다. 가장 좋은 등급 칸 뒤에는 빛 */
function drawMany(t) {
  const cw = 60, gap = 10, x0 = V.VW / 2 - (5 * cw + 4 * gap) / 2, y0 = V.VH * .44;
  const ha = easeOut(t / .3), cnt = GEAR_GRADES.map((gr, gi) => [gr, W.out.filter(d => d.g === gi).length]).filter(([, n]) => n);   // 제목과 등급별 개수: 무엇을 몇 개 얻었는지 한눈에
  g.globalAlpha = ha; txt(W.box.n + ' ×' + W.n, V.VW / 2, y0 - 44, 18, '#fff', 'center', 900);
  let cx = V.VW / 2 - cnt.reduce((s, [gr, n]) => s + chipWidth(gr.n + ' ' + n) + 6, -6) / 2;
  for (const [gr, n] of cnt) cx += chip(gr.n + ' ' + n, cx, y0 - 18, gr.c) + 6;
  g.globalAlpha = 1;
  W.out.forEach((d, i) => {
    const k = (t - i * STEP) / .25; if (k <= 0) return;
    const x = x0 + (i % 5) * (cw + gap), y = y0 + Math.floor(i / 5) * (cw + 40), s = k < 1 ? .4 + .6 * easeOut(k) + Math.sin(k * Math.PI) * .12 : 1;
    if (d.g === W.best && d.g >= 2) gradeGlow(x + cw / 2, y + cw / 2, 56, d.g, .9);
    g.save(); g.translate(x + cw / 2, y + cw / 2); g.scale(s, s); g.translate(-(x + cw / 2), -(y + cw / 2));
    drawGot(x, y, cw, d);
    g.restore();
    if (k >= 1) txt(d.cos ? cosShort(ITEMS[d.cos]) : d.it ? gearName(d.it) : '별 조각', x + cw / 2, y + cw + 14, 9, GEAR_GRADES[d.g].c, 'center', 800);
    if (k >= 1 && d.cos && !d.dup) txt('NEW', x + cw - 2, y + 9, 8.5, '#7dffc0', 'right', 900);
    if (k > 0 && k < .25 && !d.beeped) { d.beeped = 1; beep(520 + d.g * 160, .07, d.g >= 3 ? 'triangle' : 'sine'); }
  });
}
/** 얻은 것 한 칸: 장식 · 장비 · (가방이 가득 차) 별 조각 */
const drawGot = (x, y, w, d) => d.cos ? drawCosCell(x, y, w, ITEMS[d.cos]) : d.it ? drawCell(x, y, w, d.it, {}) : salvageCell(x, y, w, d);
/** 가방이 가득 차 별 조각으로 바뀐 장비 */
function salvageCell(x, y, w, d) {
  cut(x, y, w, w, w * .18); g.fillStyle = 'rgba(14,17,38,.97)'; g.fill(); g.strokeStyle = GEAR_GRADES[d.g].c; g.lineWidth = 1.4; g.stroke();
  shardIcon(x + w / 2, y + w * .42, w * .18); telemetry('+' + d.shards, x + w / 2, y + w - 7, Math.max(9, w * .16), GOLD, 'center');
}
function boxTap() { if (revealDone()) close(); else W.t0 = G.T - 99; }   // 연출 중에 누르면 끝으로 건너뛴다

/* ---------- 공용 ---------- */
export function drawPop() {
  if (!W) return;
  const a = easeOut((G.T - openT) / .2);
  g.fillStyle = 'rgba(3,4,12,' + (W.k === 'box' ? .93 : .74) * a + ')'; g.fillRect(0, 0, V.VW, V.VH);
  if (W.k === 'item') drawItem(); else drawBox();
}
/** 창이 떠 있을 때의 탭 */
export function popTap(x, y) { if (!W) return; if (W.k === 'item') itemTap(x, y); else boxTap(); }

const tw = (s, size) => { g.font = '800 ' + size + 'px ' + FONT; return g.measureText(s).width; };
const tint = (c, k) => { const n = parseInt(c.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (255 - v) * k)).join(',') + ')'; };
