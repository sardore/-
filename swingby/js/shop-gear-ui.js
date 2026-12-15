/* 상점의 장비 탭: 위쪽은 기체 둘레의 장비 칸 6개, 아래 목록은 [가방 | 보급] 두 화면, 막대는 다음 보스의 공격과 지금 버티는 힘.
 * 장비를 누르면 장비 창, 상자를 열면 개봉 연출(둘 다 shop-gear-pop.js). 그림은 gear-art.js, 값은 shop-data.js(GEAR_*), 규칙·저장은 shop.js.
 * 상점 화면(shop-ui.js)이 장비 탭일 때 그리기와 탭을 넘겨준다. */
import { G, g } from './state.js';
import { TAU, FONT } from './util.js';
import { cut, poly, txt, telemetry, shardIcon } from './gfx.js';
import { GEAR_SLOTS, GEAR_GRADES, GEAR_BOXES, GEAR_BAG, GEAR_SUBS, SUB_N } from './shop-data.js';
import { SHOP, gearById, gearOn, mergeMates, gearFx, gearTotals } from './shop.js';
import { STAT_INFO, GUARD_CAP } from './data.js';
import { SHIPS } from './ships.js';
import { SHIP_SC } from './ship-art.js';
import { cfgFor, drawShipCos } from './cos.js';
import { drawAura } from './draw-world.js';
import { pushed } from './press.js';
import { beep } from './audio.js';
import { drawGearIcon, drawCrate } from './gear-art.js';
import { drawCosIcon } from './cos-art.js';
import { openDetail, openReveal } from './shop-gear-pop.js';
import { freeBoxReady, claimFreeBox } from './daily.js';
import { drawDailyBadge } from './draw-daily.js';

const GOLD = '#ffe27a', COLS = 6, CELL = 58, GAP = 4.8, SEG = 38, SUM = 46, CARD = 132, SLOT = 38;

/** 탭 상태: 목록 화면(bag 가방 · box 보급) · 반짝일 장비 */
const Q = { view: 'bag', flash: null, flashT: 0 };
export function gearReset() { Object.assign(Q, { view: 'bag', flash: null, flashT: 0 }); }
/** 방금 얻거나 바뀐 장비를 반짝이게 (장비 창도 부른다) */
export function gearShine(it) { Q.flash = it.id; Q.flashT = G.T; }
const SLOT_I = Object.fromEntries(GEAR_SLOTS.map((q, i) => [q.k, i]));
/** 가방 순서: 장착 → 높은 등급 → 칸 순서 → 높은 단계 */
const sorted = () => SHOP.gear.bag.slice().sort((a, b) => gearOn(b) - gearOn(a) || b.g - a.g || SLOT_I[a.s] - SLOT_I[b.s] || b.lv - a.lv || a.id - b.id);
/** 부가능력 한 줄: 이름 +값(%p 또는 %) */
export const subText = q => GEAR_SUBS[q.k].n + ' +' + q.v + (GEAR_SUBS[q.k].pct ? '%' : '%p');

/* ---------- 장비 칸(가방 격자·장착 칸·개봉 연출 공용): 각진 판 · 등급 빛 · 결정 아이콘 · 단계 띠 · 부가능력 점 · 장착/합성 표시 ---------- */
export function drawCell(x, y, w, it, o = {}) {
  const gr = GEAR_GRADES[it.g], T = G.T, ch = w * .18, band = o.small ? 0 : Math.round(w * .26), fl = Q.flash === it.id ? Math.max(0, 1 - (T - Q.flashT) / .8) : 0;
  g.save();
  gradeCell(x, y, w, it.g, it.id, band);
  drawGearIcon(x + w / 2, y + (w - band) / 2 + (o.small ? 0 : 1), w * (o.small ? .3 : .27), it.s, it.g, it.k);
  if (band) telemetry('LV ' + it.lv, x + w / 2, y + w - band * .28, Math.max(9.5, band * .62), '#fff', 'center');
  else telemetry(String(it.lv), x + w - 5, y + w - 4, 9, '#fff', 'right');
  for (let i = 0; i < SUB_N[it.g]; i++) { g.fillStyle = gr.c; poly(x + w - 6, y + w * .34 + i * 7 + (band ? 0 : -2), 2.4, 4); g.fill(); }   // 부가능력 수만큼 마름모 점
  if (o.on) { g.fillStyle = '#7dffaa'; poly(x + w - 8, y + 8, 5.5, 4); g.fill(); g.strokeStyle = '#0b1a10'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + w - 10.5, y + 8); g.lineTo(x + w - 8.5, y + 10); g.lineTo(x + w - 5.5, y + 6); g.stroke(); }   // 장착 표시: 초록 마름모에 체크
  if (o.merge) mergeMark(x + 5, y + w - band - 4 - Math.abs(Math.sin(T * 3)) * 2);
  if (fl) { cut(x, y, w, w, ch); g.fillStyle = 'rgba(255,255,255,' + fl * .65 + ')'; g.fill(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + T, rr2 = w * (.4 + (1 - fl) * .45); g.fillStyle = gr.c; poly(x + w / 2 + Math.cos(a) * rr2, y + w / 2 + Math.sin(a) * rr2, 2.5 * fl + .5, 4); g.fill(); } }
  g.restore();
}
/** 장식 칸(개봉 연출·디자인 탭 기기 칸): 같은 등급 판 위에 장식 아이콘, 오른쪽 아래 가진 개수 */
export function drawCosCell(x, y, w, it, o = {}) {
  g.save();
  gradeCell(x, y, w, it.g, it.n.length * 7);
  drawCosIcon(it, x + w / 2, y + w / 2, w / 34);
  const n = SHOP.own[it.id] || 0;
  if (o.count && n > 1) telemetry('×' + n, x + w - 5, y + w - 5, Math.max(9, w * .17), '#fff', 'right');
  g.restore();
}
/** 등급 판: 각진 판 · 등급 빛 · 아래 기울어진 면 · (영웅 이상) 지나가는 빛줄기 · 아래 띠(band px) · 등급 색 테두리 · 전설 숨쉬는 테 · 신화 무지갯빛 (장비·장식 칸 공용). seed: 칸마다 빛줄기 시차 */
export function gradeCell(x, y, w, gi, seed, band = 0) {
  const gr = GEAR_GRADES[gi], T = G.T, ch = w * .18, it = { g: gi, id: seed };
  cut(x, y, w, w, ch); g.fillStyle = 'rgba(14,17,38,.97)'; g.fill();
  g.save(); g.clip();
  const gl = g.createRadialGradient(x + w / 2, y + w * .42, 1, x + w / 2, y + w * .42, w * .62); gl.addColorStop(0, gr.c + (it.g >= 3 ? '70' : '48')); gl.addColorStop(1, gr.c + '00');
  g.fillStyle = gl; g.fillRect(x, y, w, w);
  g.fillStyle = gr.c + '22'; g.beginPath(); g.moveTo(x, y + w * .62); g.lineTo(x + w, y + w * .38); g.lineTo(x + w, y + w); g.lineTo(x, y + w); g.closePath(); g.fill();   // 아래쪽 기울어진 면
  if (it.g >= 3) { // 영웅 이상: 빛줄기가 비스듬히 지나간다
    const k = ((T * .45 + it.id * .37) % 1.6) - .3, sx = x + k * w * 1.6;
    const sw = g.createLinearGradient(sx - w * .3, 0, sx + w * .3, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(.5, 'rgba(255,255,255,' + (it.g >= 4 ? .22 : .12) + ')'); sw.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sw; g.beginPath(); g.moveTo(sx - w * .2, y); g.lineTo(sx + w * .1, y); g.lineTo(sx - w * .1, y + w); g.lineTo(sx - w * .4, y + w); g.closePath(); g.fill();
  }
  if (band) { const bd = g.createLinearGradient(0, y + w - band, 0, y + w); bd.addColorStop(0, gr.c + '30'); bd.addColorStop(1, gr.c + '70'); g.fillStyle = bd; g.fillRect(x, y + w - band, w, band); }
  g.restore();
  cut(x, y, w, w, ch); g.strokeStyle = gr.c; g.lineWidth = 1.4; g.stroke();
  cut(x + 2.5, y + 2.5, w - 5, w - 5, ch * .8); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = gr.c; g.beginPath(); g.moveTo(x + ch, y); g.lineTo(x + ch + 9, y); g.lineTo(x, y + ch + 9); g.lineTo(x, y + ch); g.closePath(); g.fill();   // 깎인 모서리의 등급 색 띠
  if (it.g === 4) { g.save(); g.globalAlpha = .4 + .3 * Math.sin(T * 3 + it.id); g.shadowColor = gr.c; g.shadowBlur = 12; cut(x, y, w, w, ch); g.strokeStyle = gr.c; g.lineWidth = 1.4; g.stroke(); g.restore(); }   // 전설은 테두리가 숨 쉰다
  if (it.g >= 5) { // 신화: 테두리를 따라 무지갯빛이 돌고, 칸 안에 작은 별빛이 떠오른다
    const an = T * 1.6 + it.id, rx = Math.cos(an) * w * .7, ry = Math.sin(an) * w * .7, rg = g.createLinearGradient(x + w / 2 - rx, y + w / 2 - ry, x + w / 2 + rx, y + w / 2 + ry);
    ['#ff5c8a', '#ffd36a', '#7dffd0', '#8ab4ff', '#e08aff'].forEach((c, i, a) => rg.addColorStop(i / (a.length - 1), c));
    g.save(); g.shadowColor = gr.c; g.shadowBlur = 14; cut(x, y, w, w, ch); g.strokeStyle = rg; g.lineWidth = 2; g.stroke(); g.restore();
    g.save(); cut(x, y, w, w, ch); g.clip(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const u = ((T * .35 + i / 5 + it.id * .13) % 1), px = x + w * (.15 + .7 * ((i * .37 + it.id * .21) % 1)), py = y + w * (1 - u); g.fillStyle = 'rgba(255,220,240,' + .7 * Math.sin(u * Math.PI) + ')'; poly(px, py, 1.6, 4); g.fill(); }
    g.restore();
  }
}
/** 합성 가능 표시: 금빛 겹화살 */
export function mergeMark(x, y) { g.strokeStyle = GOLD; g.lineWidth = 1.8; g.lineJoin = 'miter'; for (const d of [0, 4]) { g.beginPath(); g.moveTo(x, y - d); g.lineTo(x + 4, y - 4 - d); g.lineTo(x + 8, y - d); g.stroke(); } }

/* ---------- 위쪽: 기체 둘레의 장착 칸 ---------- */
/* 칸마다 화면의 줄(위→아래)과 기체 위 부품 자리(기체 중심 기준, 위가 기수). 왼쪽: 충각=기수 · 중력 코일=몸통 · 엔진=분사구, 오른쪽: 자이로=조종석 · 산소 탱크=뒤 몸통 · 비상 모듈=날개 끝.
 * 칸의 위아래 순서와 부품의 위아래 순서가 같아 연결선이 서로 엇갈리지 않는다 */
const SLOT_ROW = { engine: 2, ram: 0, coil: 1, gyro: 0, tank: 1, module: 2 };
const SLOT_AT = { engine: [-2, 17], ram: [0, -24], coil: [-4, -2], gyro: [3, -12], tank: [4, 5], module: [18, 19] };
const slotRect = (R, i) => ({ x: i < 3 ? R.x + 16 : R.x + R.w - 16 - SLOT, y: R.y + (R.h - 3 * SLOT - 2 * 7) / 2 + SLOT_ROW[GEAR_SLOTS[i].k] * (SLOT + 7), w: SLOT, h: SLOT });
export function drawGearPreview(R) {
  const T = G.T, cx = R.x + R.w / 2, cy = R.y + R.h / 2 + 4;
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  // 정비대: 아래 육각 받침과 천천히 도는 고리(보스 고리와 같은 각진 선) · 위로 퍼지는 빛
  g.save(); g.translate(cx, cy + 34); g.scale(1, .32);
  poly(0, 0, 66, 6, T * .15); g.fillStyle = 'rgba(120,170,255,.06)'; g.fill(); g.strokeStyle = 'rgba(160,200,255,.28)'; g.lineWidth = 2.4; g.stroke();
  poly(0, 0, 46, 6, -T * .2); g.strokeStyle = 'rgba(160,200,255,.18)'; g.lineWidth = 2; g.stroke(); g.restore();
  const beam = g.createLinearGradient(0, cy + 34, 0, cy - 40); beam.addColorStop(0, 'rgba(140,190,255,.16)'); beam.addColorStop(1, 'rgba(140,190,255,0)');
  g.fillStyle = beam; g.beginPath(); g.moveTo(cx - 54, cy + 34); g.lineTo(cx + 54, cy + 34); g.lineTo(cx + 26, cy - 44); g.lineTo(cx - 26, cy - 44); g.closePath(); g.fill();
  const sy = cy - 6 + Math.sin(T * 2) * 3, wire = (i, q) => {   // 칸 → 기체 부품 연결선: 글자 끝에서 잠깐 수평으로 나와 부품 자리로 곧게 꺾인다
    const sd = i < 3 ? -1 : 1, r = slotRect(R, i), x0 = sd < 0 ? r.x + r.w + 92 : r.x - 92, y0 = r.y + r.h / 2, [ax, ay] = SLOT_AT[q.k];
    return { x0, y0, xm: x0 - sd * 8, x1: cx + ax, y1: sy + ay };
  };
  GEAR_SLOTS.forEach((q, i) => {
    const it = gearById(SHOP.gear.on[q.k]), w = wire(i, q), col = it ? GEAR_GRADES[it.g].c : null;
    g.strokeStyle = col ? col + '66' : 'rgba(255,255,255,.1)'; g.lineWidth = 1; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(w.x0, w.y0); g.lineTo(w.xm, w.y0); g.lineTo(w.x1, w.y1); g.stroke();
    g.fillStyle = col || 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(w.x0, w.y0, 1.8, 0, TAU); g.fill();
  });
  const base = SHIPS.gal, c = cfgFor(SHOP.eq, 'gal'), sc = 2.3 / SHIP_SC[base.t];
  g.save(); g.translate(cx, cy - 6 + Math.sin(T * 2) * 3); g.rotate(-Math.PI / 2);
  drawShipCos(g, base, c, T, { flame: .7, sc, flying: true, aura: (col, k) => drawAura(col, T, 34, k) }); g.restore();
  GEAR_SLOTS.forEach((q, i) => {   // 부품 자리 표시: 장착한 칸은 등급 색으로 빛나고, 빈 칸은 희미한 점
    const it = gearById(SHOP.gear.on[q.k]), w = wire(i, q);
    if (!it) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(w.x1, w.y1, 1.6, 0, TAU); g.fill(); return; }
    const col = GEAR_GRADES[it.g].c, gl = g.createRadialGradient(w.x1, w.y1, 0, w.x1, w.y1, 7);
    gl.addColorStop(0, col + 'cc'); gl.addColorStop(1, col + '00'); g.fillStyle = gl; g.beginPath(); g.arc(w.x1, w.y1, 7, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w.x1, w.y1, 1.6, 0, TAU); g.fill();
  });
  GEAR_SLOTS.forEach((q, i) => {
    const r = slotRect(R, i), it = gearById(SHOP.gear.on[q.k]), lx = i < 3 ? r.x + r.w + 7 : r.x - 7, al = i < 3 ? 'left' : 'right';
    pushed(r, 8, () => {
      if (it) drawCell(r.x, r.y, r.w, it, { small: true });
      else { cut(r.x, r.y, r.w, r.h, r.w * .18); g.fillStyle = 'rgba(255,255,255,.03)'; g.fill(); g.setLineDash([3, 3]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
        g.globalAlpha = .22; drawGearIcon(r.x + r.w / 2, r.y + r.h / 2, r.w * .28, q.k, 0); g.globalAlpha = 1; }
    });
    txt(q.n, lx, r.y + 14, 10.5, it ? '#fff' : 'rgba(255,255,255,.35)', al, 800);
    if (it) { const f = gearFx(it); txt(STAT_INFO[f.stat].n + ' +' + f.v + (it.sub.length ? ' · 부가 ' + it.sub.length : ''), lx, r.y + 28, 9.5, GEAR_GRADES[it.g].c, al, 700); }
    else txt('비어 있음', lx, r.y + 28, 9.5, 'rgba(255,255,255,.25)', al, 600);
  });
  g.restore();
}
export function gearPreviewTap(R, x, y) {
  const i = GEAR_SLOTS.findIndex((q, j) => { const r = slotRect(R, j); return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; });
  if (i < 0) return;
  const it = gearById(SHOP.gear.on[GEAR_SLOTS[i].k]);
  if (it) openDetail(it); else { Q.view = 'bag'; beep(480, .04); }
}

/* ---------- 목록: [가방 | 보급] ---------- */
const segRect = (W, i) => ({ x: i * (W / 2) + (i ? 3 : 0), y: 2, w: W / 2 - 3, h: SEG - 8 });
const gridY = () => SEG + SUM;
export const gearListHeight = () => Q.view === 'box' ? SEG + 6 + GEAR_BOXES.length * (CARD + 8) + 8 : gridY() + Math.ceil(SHOP.gear.bag.length / COLS) * (CELL + GAP) + 8;
const cardRect = (W, i) => ({ x: 0, y: SEG + 6 + i * (CARD + 8), w: W, h: CARD });
const cardBtn = (c, n) => ({ x: c.x + c.w - (n === 10 ? 110 : 218), y: c.y + c.h - 46, w: 100, h: 36 });
const txtW = (s, size, wt = 700) => { g.font = wt + ' ' + size + 'px ' + FONT; return g.measureText(s).width; };

export function drawGearList(W) {
  ['bag', 'box'].forEach((v, i) => { // 화면 고르기
    const r = segRect(W, i), on = Q.view === v;
    pushed(r, 9, () => { cut(r.x, r.y, r.w, r.h, 9); g.fillStyle = on ? 'rgba(255,226,122,.14)' : 'rgba(255,255,255,.04)'; g.fill(); g.strokeStyle = on ? GOLD : 'rgba(255,255,255,.16)'; g.lineWidth = on ? 1.5 : 1; g.stroke();
      if (v === 'bag') txt('가방  ' + SHOP.gear.bag.length + '/' + GEAR_BAG, r.x + r.w / 2, r.y + 20, 13, on ? GOLD : 'rgba(255,255,255,.7)', 'center', 800);
      else { drawCrate(r.x + r.w / 2 - 30, r.y + r.h / 2 + 1, 8, GEAR_BOXES.find(b => b.k === 'basic'), 0, .4); txt('보급', r.x + r.w / 2 + 8, r.y + 20, 13, on ? GOLD : 'rgba(255,255,255,.7)', 'center', 800); drawDailyBadge(r.x + r.w - 6, r.y + 6, freeBoxReady()); } });
  });
  if (Q.view === 'box') { drawBoxes(W); return; }
  // 장착 효과 합계(부가능력 포함)
  const t = gearTotals(), main = ['spd', 'ram', 'grav', 'decay', 'o2'].filter(k => t[k]).map(k => STAT_INFO[k].n + ' +' + t[k]), extra = [];
  if (t.shield) extra.push('추진기 +' + t.shield);
  for (const k of ['guard', 'shard']) if (t[k]) extra.push(GEAR_SUBS[k].n + ' +' + t[k] + '%');
  txt('장착 효과', 2, SEG + 14, 12, '#fff', 'left', 800);
  txt(main.length ? main.join(' · ') : '장착한 장비 없음', 64, SEG + 14, 10.5, '#9dffc8', 'left', 700);
  txt(extra.join(' · '), 64, SEG + 30, 10.5, '#ffd9a0', 'left', 700);
  sorted().forEach((it, i) => {
    const x = (i % COLS) * (CELL + GAP), y = gridY() + Math.floor(i / COLS) * (CELL + GAP);
    pushed({ x, y, w: CELL, h: CELL }, 9, () => drawCell(x, y, CELL, it, { on: gearOn(it), merge: !!mergeMates(it) }));
  });
}
/** 보급 화면: 상자 카드 셋 */
function drawBoxes(W) { GEAR_BOXES.forEach((bx, i) => drawBoxCard(cardRect(W, i), bx)); }
/** 상자 카드(장비 보급 화면 · 디자인 탭의 장식 상자 공용): 상자 그림 · 이름 · 설명 · 등급 확률 막대 · 1개/10개 버튼 */
export function drawBoxCard(c, bx) {
  {
    const w = bx.w, sum = w.reduce((a, b) => a + b, 0);
    cut(c.x, c.y, c.w, c.h, 14);
    const bg = g.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h); bg.addColorStop(0, bx.band + '26'); bg.addColorStop(.5, 'rgba(16,19,42,.97)'); bg.addColorStop(1, 'rgba(12,14,32,.97)'); g.fillStyle = bg; g.fill();
    g.strokeStyle = bx.band + '88'; g.lineWidth = 1.3; g.stroke();
    g.save(); cut(c.x, c.y, c.w, c.h, 14); g.clip();   // 비스듬한 줄무늬
    g.strokeStyle = bx.band + '0c'; g.lineWidth = 12; for (let k = -2; k < 9; k++) { g.beginPath(); g.moveTo(c.x + k * 40, c.y + c.h); g.lineTo(c.x + k * 40 + 70, c.y); g.stroke(); }
    g.restore();
    drawCrate(c.x + 54, c.y + 58, 30, bx, 0, 1.4);
    txt(bx.n, c.x + 108, c.y + 26, 16, '#fff', 'left', 900);
    txt(bx.d, c.x + 108, c.y + 44, 10.5, bx.band, 'left', 700);
    // 등급 확률 막대와 이름·확률
    const bx0 = c.x + 108, bw = c.w - 122, by = c.y + 54; let x = bx0;
    w.forEach((v, gi) => { if (!v) return; const ww = bw * v / sum; cut(x, by, Math.max(2, ww - 1.5), 7, 2); g.fillStyle = GEAR_GRADES[gi].c; g.fill(); x += ww; });
    let lx = bx0;
    w.forEach((v, gi) => { if (!v) return; const s = GEAR_GRADES[gi].n + ' ' + Math.max(1, Math.round(v / sum * 100)) + '%'; txt(s, lx, by + 20, 9.5, GEAR_GRADES[gi].c, 'left', 700); lx += txtW(s, 9.5) + 7; });
    for (const n of [1, 10]) { // 버튼
      const b = cardBtn(c, n), free = n === 1 && bx.free && freeBoxReady(), price = n === 10 ? bx.ten : bx.price, ok = free || SHOP.shards >= price;
      pushed(b, 10, () => { cut(b.x, b.y, b.w, b.h, 10); g.fillStyle = ok ? (n === 10 ? 'rgba(255,226,122,.26)' : 'rgba(255,226,122,.13)') : 'rgba(255,255,255,.05)'; g.fill(); g.strokeStyle = ok ? GOLD : 'rgba(255,255,255,.2)'; g.lineWidth = 1.5; g.stroke();
        txt(n === 10 ? '10개 열기' : '1개 열기', b.x + b.w / 2, b.y + 15, 11.5, ok ? '#fff' : 'rgba(255,255,255,.4)', 'center', 800);
        if (free) txt('무료', b.x + b.w / 2, b.y + 30, 11, '#7dffc0', 'center', 900);
        else { const pw = txtW(String(price), 11, 800);
          shardIcon(b.x + b.w / 2 - pw / 2 - 4, b.y + 26, 4.5, ok ? GOLD : 'rgba(255,255,255,.35)'); txt(String(price), b.x + b.w / 2 + 5, b.y + 30, 11, ok ? GOLD : '#ff9a8a', 'center', 800); } });
      if (n === 10) { cut(b.x + b.w - 40, b.y - 8, 44, 14, 4); g.fillStyle = '#ff5a6a'; g.fill(); txt('10% 할인', b.x + b.w - 18, b.y + 2.5, 8.5, '#fff', 'center', 900); }
      if (free) { cut(b.x + b.w - 40, b.y - 8, 44, 14, 4); g.fillStyle = '#20b870'; g.fill(); txt('1회 무료', b.x + b.w - 18, b.y + 2.5, 8.5, '#fff', 'center', 900); }
    }
  }
}
/** 상자 카드 c 안의 탭(lx, ly): 버튼이면 열고 true */
export function boxCardTap(c, bx, lx, ly) {
  for (const n of [1, 10]) {
    const b = cardBtn(c, n); if (lx < b.x || lx > b.x + b.w || ly < b.y || ly > b.y + b.h) continue;
    if (n === 1 && bx.free && claimFreeBox()) openReveal(bx, 1, true); else openReveal(bx, n);
    return true;
  }
  return false;
}
export const BOX_CARD = CARD;
/** 목록 안 좌표(lx, ly)의 탭 */
export function gearListTap(W, lx, ly) {
  const seg = [0, 1].find(i => { const r = segRect(W, i); return lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h; });
  if (seg != null) { const v = seg ? 'box' : 'bag'; if (v !== Q.view) { Q.view = v; beep(480, .05); } return; }
  if (Q.view === 'box') {
    GEAR_BOXES.forEach((bx, i) => boxCardTap(cardRect(W, i), bx, lx, ly));
    return;
  }
  const col = Math.floor(lx / (CELL + GAP)), row = Math.floor((ly - gridY()) / (CELL + GAP));
  if (ly < gridY() || col < 0 || col >= COLS || lx - col * (CELL + GAP) > CELL) return;
  const it = sorted()[row * COLS + col]; if (it) openDetail(it);
}
/** 목록 화면이 바뀌면 스크롤을 처음으로 돌리도록 지금 화면을 알려 준다 */
export const gearView = () => Q.view;

/* ---------- 아래 막대: 고른 스테이지 보스의 공격(방지턱)과 지금 버티는 힘 ---------- */
export function drawGearBar(B) {
  const t = gearTotals(), guard = Math.min(GUARD_CAP, t.guard || 0), on = Object.keys(SHOP.gear.on).length;
  telemetry('LOADOUT', B.x + 14, B.y + 19, 11, '#9fe8ff', 'left');
  txt('장착 ' + on + '/' + GEAR_SLOTS.length, B.x + 14, B.y + 36, 13, on === GEAR_SLOTS.length ? '#9dffc8' : '#fff', 'left', 800);
  txt('피해 감소 ' + guard + '%', B.x + B.w - 14, B.y + 20, 10.5, guard ? '#9dffc8' : 'rgba(255,255,255,.45)', 'right', 700);
  txt('산소 +' + (t.o2 || 0) + '%p', B.x + B.w - 14, B.y + 35, 10.5, t.o2 ? '#9dffc8' : 'rgba(255,255,255,.45)', 'right', 700);
}
