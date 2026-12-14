/* 상점의 장비 탭: 위쪽은 기체 둘레의 장비 칸 6개, 아래는 장착 효과 · 보급 상자 · 가방 격자, 막대는 합성 · 강화 · 장착.
 * 장비 값은 shop-data.js(GEAR_*), 규칙·저장은 shop.js. 상점 화면(shop-ui.js)이 장비 탭일 때 그리기와 탭을 넘겨준다.
 * 장비 아이콘(drawGearIcon)은 보상창(draw-ui.js)도 쓴다. */
import { G, g } from './state.js';
import { TAU } from './util.js';
import { cut, poly, txt } from './gfx.js';
import { GEAR_SLOTS, GEAR_GRADES, GEAR_BOX_PRICE, GEAR_BAG, gearName } from './shop-data.js';
import { SHOP, gearById, gearOn, gearEquip, gearUnequip, gearNextCost, gearLvUp, mergeMates, gearMerge, gearFx, gearTotals, openGearBox } from './shop.js';
import { STAT_INFO, nodeById } from './data.js';
import { SHIPS } from './ships.js';
import { SHIP_SC } from './ship-art.js';
import { cfgFor, drawShipCos } from './cos.js';
import { drawAura } from './draw-world.js';
import { MS } from './progress.js';
import { pushed } from './press.js';
import { beep } from './audio.js';

const GOLD = '#ffe27a', COLS = 6, CELL = 62, HEAD = 44, BOX = 60, BAGH = 30, SLOT = 36;

/** 탭 상태: 고른 장비 id · 막대 안내 문구 · 방금 얻거나 합친 장비(반짝임) */
const Q = { sel: null, msg: '', msgT: 0, flash: null, flashT: 0 };
export function gearReset() { Object.assign(Q, { sel: null, msg: '', msgT: 0, flash: null, flashT: 0 }); }
const say = s => { Q.msg = s; Q.msgT = 1.6; };
const shine = it => { Q.flash = it.id; Q.flashT = G.T; };

/** 보급 상자의 등급은 지금까지 깬 가장 먼 스테이지 단계를 따른다 */
const boxTier = () => Math.max(1, ...MS.done.map(id => (nodeById(id) || {}).tier || 1));
/** 가방 순서: 높은 등급 → 칸 순서 → 높은 단계 */
const SLOT_I = Object.fromEntries(GEAR_SLOTS.map((q, i) => [q.k, i]));
const sorted = () => SHOP.gear.bag.slice().sort((a, b) => b.g - a.g || SLOT_I[a.s] - SLOT_I[b.s] || b.lv - a.lv || a.id - b.id);

/* ---------- 장비 아이콘: 칸마다 모양, 등급 색 ---------- */
export function drawGearIcon(x, y, r, s, gr) {
  const c = GEAR_GRADES[gr].c, ink = 'rgba(8,10,24,.85)';
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineCap = 'round';
  const body = () => { const gd = g.createLinearGradient(0, -r, 0, r); gd.addColorStop(0, '#fff'); gd.addColorStop(.25, c); gd.addColorStop(1, shade(c)); g.fillStyle = gd; g.fill(); g.strokeStyle = ink; g.lineWidth = Math.max(1, r * .1); g.stroke(); };
  g.beginPath();
  switch (s) {
    case 'engine': // 노즐과 불꽃
      g.moveTo(-r * .45, -r * .8); g.lineTo(r * .45, -r * .8); g.lineTo(r * .7, r * .3); g.lineTo(-r * .7, r * .3); g.closePath(); body();
      g.beginPath(); g.moveTo(-r * .45, r * .38); g.quadraticCurveTo(0, r * 1.15, r * .45, r * .38); g.fillStyle = '#fff6c8'; g.fill();
      g.fillStyle = ink; cut(-r * .3, -r * .55, r * .6, r * .16, r * .08); g.fill(); break;
    case 'ram': // 쐐기 충각
      g.moveTo(0, -r); g.lineTo(r * .78, r * .55); g.lineTo(0, r * .2); g.lineTo(-r * .78, r * .55); g.closePath(); body();
      g.beginPath(); g.moveTo(0, -r * .55); g.lineTo(0, r * .05); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * .12; g.stroke(); break;
    case 'coil': // 겹친 고리 가운데 핵
      for (const k of [1, .66]) { g.beginPath(); g.ellipse(0, 0, r * .92 * k, r * .38 * k, -.5, 0, TAU); g.strokeStyle = c; g.lineWidth = r * .2; g.stroke(); }
      g.beginPath(); g.arc(0, 0, r * .3, 0, TAU); body(); break;
    case 'gyro': // 기울어진 고리를 두른 구
      g.arc(0, 0, r * .62, 0, TAU); body();
      g.beginPath(); g.ellipse(0, 0, r * .98, r * .3, .6, 0, TAU); g.strokeStyle = '#fff'; g.lineWidth = r * .13; g.stroke();
      g.beginPath(); g.arc(0, 0, r * .16, 0, TAU); g.fillStyle = ink; g.fill(); break;
    case 'tank': // 세운 캡슐
      cut(-r * .48, -r * .72, r * .96, r * 1.6, r * .48); body();
      g.fillStyle = ink; cut(-r * .22, -r * .98, r * .44, r * .3, r * .08); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; cut(-r * .3, -r * .2, r * .6, r * .14, r * .07); g.fill(); break;
    default: // 비상 모듈: 육각 판에 십자
      poly(0, 0, r * .9, 6, Math.PI / 6); body();
      g.fillStyle = '#fff'; cut(-r * .14, -r * .5, r * .28, r, r * .08); g.fill(); cut(-r * .5, -r * .14, r, r * .28, r * .08); g.fill();
  }
  g.restore();
}
/** 등급 색을 어둡게 (아이콘 아래쪽) */
function shade(c) { const n = parseInt(c.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * .45)).join(',') + ')'; }

/** 장비 칸 하나(격자·인형 공용): 등급 색 판 · 아이콘 · 단계 · 장착 표시 · 합성 가능 표시 */
function drawCell(x, y, w, it, on) {
  const gr = GEAR_GRADES[it.g], sel = Q.sel === it.id, fl = Q.flash === it.id ? Math.max(0, 1 - (G.T - Q.flashT) / .8) : 0;
  cut(x, y, w, w, 9);
  const bg = g.createLinearGradient(0, y, 0, y + w); bg.addColorStop(0, gr.c + '40'); bg.addColorStop(1, 'rgba(12,14,34,.95)'); g.fillStyle = bg; g.fill();
  g.strokeStyle = sel ? GOLD : gr.c; g.lineWidth = sel ? 2.4 : 1.3; g.stroke();
  if (it.g === 4) { g.save(); g.globalAlpha = .35 + .25 * Math.sin(G.T * 3 + it.id); g.shadowColor = gr.c; g.shadowBlur = 10; g.stroke(); g.restore(); }   // 전설은 테두리가 숨 쉰다
  drawGearIcon(x + w / 2, y + w / 2 - 4, w * .28, it.s, it.g);
  txt('Lv' + it.lv, x + w / 2, y + w - 5, 10, '#fff', 'center', 800);
  if (on) { g.fillStyle = '#7dffaa'; g.beginPath(); g.arc(x + w - 7, y + 7, 5, 0, TAU); g.fill(); txt('E', x + w - 7, y + 10.5, 8, '#0b1a10', 'center', 900); }
  if (mergeMates(it)) { g.fillStyle = GOLD; g.beginPath(); g.moveTo(x + 7, y + 3); g.lineTo(x + 12, y + 10); g.lineTo(x + 2, y + 10); g.closePath(); g.fill(); }   // 같은 장비가 셋: 합성 가능
  if (fl) { cut(x, y, w, w, 9); g.fillStyle = 'rgba(255,255,255,' + fl * .6 + ')'; g.fill(); }
}

/* ---------- 위쪽: 기체 둘레의 장착 칸 ---------- */
const slotRect = (R, i) => ({ x: i < 3 ? R.x + 14 : R.x + R.w - 14 - SLOT, y: R.y + (R.h - 3 * SLOT - 2 * 8) / 2 + (i % 3) * (SLOT + 8), w: SLOT, h: SLOT });
export function drawGearPreview(R) {
  const T = G.T, cx = R.x + R.w / 2, cy = R.y + R.h / 2;
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  const base = SHIPS.gal, c = cfgFor(SHOP.eq, 'gal'), sc = 2.3 / SHIP_SC[base.t];
  g.save(); g.translate(cx, cy + Math.sin(T * 2) * 3); g.rotate(-Math.PI / 2);
  drawShipCos(g, base, c, T, { flame: .7, sc, flying: true, aura: (col, k) => drawAura(col, T, 34, k) }); g.restore();
  GEAR_SLOTS.forEach((q, i) => {
    const r = slotRect(R, i), on = SHOP.gear.on[q.k], it = on && gearById(on);
    pushed(r, 9, () => {
      if (it) drawCell(r.x, r.y, r.w, it, false);
      else { cut(r.x, r.y, r.w, r.h, 9); g.fillStyle = 'rgba(255,255,255,.03)'; g.fill(); g.setLineDash([3, 3]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
        g.globalAlpha = .25; drawGearIcon(r.x + r.w / 2, r.y + r.h / 2, r.w * .26, q.k, 0); g.globalAlpha = 1; }
    });
    txt(q.n, i < 3 ? r.x + r.w + 6 : r.x - 6, r.y + r.h / 2 + 4, 10, it ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.3)', i < 3 ? 'left' : 'right', 700);
  });
  g.restore();
}
export function gearPreviewTap(R, x, y) {
  const i = GEAR_SLOTS.findIndex((q, j) => { const r = slotRect(R, j); return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; });
  if (i < 0) return false;
  const on = SHOP.gear.on[GEAR_SLOTS[i].k]; if (on) { Q.sel = on; beep(640, .04); }
  return true;
}

/* ---------- 목록: 장착 효과 · 보급 상자 · 가방 ---------- */
const gridY = () => HEAD + BOX + 8 + BAGH;
export const gearListHeight = () => gridY() + Math.ceil(SHOP.gear.bag.length / COLS) * (CELL + 4) + 8;
const boxRect = W => ({ x: 0, y: HEAD + 4, w: W, h: BOX - 4 });
export function drawGearList(W) {
  const t = gearTotals(), parts = ['spd', 'ram', 'grav', 'decay', 'o2'].filter(k => t[k]).map(k => STAT_INFO[k].n + ' +' + t[k] + '%p');
  if (t.shield) parts.push('추진기 +' + t.shield);
  txt('장착 효과', 2, 20, 14, '#fff', 'left', 800); txt('매 판 시작 능력치에 더한다', W - 2, 20, 10, 'rgba(255,255,255,.45)', 'right', 600);
  txt(parts.length ? parts.join(' · ') : '장착한 장비 없음', 2, 36, 10.5, parts.length ? '#9dffc8' : 'rgba(255,255,255,.45)', 'left', 600);
  const b = boxRect(W), ok = SHOP.shards >= GEAR_BOX_PRICE;
  pushed(b, 11, () => {
    cut(b.x, b.y, b.w, b.h, 11); g.fillStyle = 'rgba(255,226,122,.07)'; g.fill(); g.strokeStyle = 'rgba(255,226,122,.4)'; g.lineWidth = 1; g.stroke();
    drawCrate(28, b.y + b.h / 2);
    txt('보급 상자', 54, b.y + 23, 14, '#fff', 'left', 800);
    txt('장비 1개 · 깬 스테이지가 멀수록 높은 등급', 54, b.y + 40, 10.5, 'rgba(255,255,255,.55)', 'left', 500);
    txt('◆ ' + GEAR_BOX_PRICE, W - 12, b.y + b.h / 2 + 5, 13, ok ? GOLD : '#ff9a8a', 'right', 800);
  });
  const by = HEAD + BOX + 8;
  txt('가방 ' + SHOP.gear.bag.length + '/' + GEAR_BAG, 2, by + 18, 13, '#fff', 'left', 800);
  txt('▲ 같은 장비 셋 = 다음 등급으로 합성', W - 2, by + 18, 10, 'rgba(255,226,122,.7)', 'right', 600);
  const gap = (W - COLS * CELL) / (COLS - 1);
  sorted().forEach((it, i) => {
    const x = (i % COLS) * (CELL + gap), y = gridY() + Math.floor(i / COLS) * (CELL + 4);
    pushed({ x, y, w: CELL, h: CELL }, 9, () => drawCell(x, y, CELL, it, gearOn(it)));
  });
}
/** 보급 상자 그림 */
function drawCrate(x, y) {
  const bob = Math.sin(G.T * 3) * 1.5;
  g.save(); g.translate(x, y + bob);
  cut(-13, -8, 26, 18, 3); g.fillStyle = '#8a6a3a'; g.fill(); g.strokeStyle = '#ffe27a'; g.lineWidth = 1.4; g.stroke();
  cut(-14, -12, 28, 7, 2); g.fillStyle = '#b48a4a'; g.fill(); g.stroke();
  g.fillStyle = GOLD; cut(-3, -12, 6, 22, 1); g.fill();
  g.restore();
}
/** 목록 안 좌표(lx, ly)의 탭 */
export function gearListTap(W, lx, ly) {
  const b = boxRect(W);
  if (ly >= b.y && ly <= b.y + b.h) { openBox(); return; }
  const gap = (W - COLS * CELL) / (COLS - 1), col = Math.floor(lx / (CELL + gap)), row = Math.floor((ly - gridY()) / (CELL + 4));
  if (ly < gridY() || col < 0 || col >= COLS || lx - col * (CELL + gap) > CELL) return;
  const it = sorted()[row * COLS + col]; if (it) { Q.sel = it.id; beep(640, .04); }
}
function openBox() {
  const r = openGearBox(boxTier());
  if (r === 'poor') return;   // 조각이 모자라면 눌리지 않는다(문구·소리 없음)
  if (r.it) { Q.sel = r.it.id; shine(r.it); say(gearName(r) + ' 획득'); } else say('가방이 가득 차 별 조각 +' + r.shards);
  beep(880, .1); beep(1180 + r.g * 120, .14);
}

/* ---------- 아래 막대: 고른 장비와 버튼 ---------- */
function barBtns(B) {
  const it = gearById(Q.sel); if (!it) return [];
  const out = [], right = B.x + B.w - 8, h = 34, y = B.y + 6, mates = mergeMates(it), cost = gearNextCost(it);
  out.push({ k: 'eq', label: gearOn(it) ? '해제' : '장착', ok: true, w: 56 });
  out.push({ k: 'up', label: cost == null ? '최대' : '강화 ◆' + cost, ok: cost != null && SHOP.shards >= cost, w: 84 });
  if (mates) out.push({ k: 'merge', label: '합성', ok: true, w: 52 });
  let x = right; for (const b of out) { x -= b.w; Object.assign(b, { x, y, h }); x -= 6; }
  return out;
}
export function drawGearBar(B) {
  const it = gearById(Q.sel);
  if (Q.msgT > 0) { Q.msgT -= 1 / 60; txt(Q.msg, B.x + 14, B.y + 28, 13, GOLD, 'left', 800); }
  else if (it) {
    const f = gearFx(it), gr = GEAR_GRADES[it.g];
    txt(gearName(it), B.x + 14, B.y + 20, 13, gr.c, 'left', 800);
    txt('Lv ' + it.lv + '/' + gr.cap + ' · ' + STAT_INFO[f.stat].n + ' +' + f.v + '%p' + (f.shield ? ' · 추진기 +' + f.shield : ''), B.x + 14, B.y + 36, 10, 'rgba(255,255,255,.6)', 'left', 600);
  } else txt('장비를 눌러 보기', B.x + 14, B.y + 28, 13, 'rgba(255,255,255,.55)', 'left', 600);
  for (const b of barBtns(B)) pushed(b, 10, () => {
    cut(b.x, b.y, b.w, b.h, 10); g.fillStyle = b.ok ? 'rgba(255,226,122,.2)' : 'rgba(255,255,255,.06)'; g.fill(); g.strokeStyle = b.ok ? GOLD : 'rgba(255,255,255,.2)'; g.lineWidth = 1.6; g.stroke();
    txt(b.label, b.x + b.w / 2, b.y + 22, 12.5, b.ok ? GOLD : 'rgba(255,255,255,.4)', 'center', 800);
  });
}
/** 막대 탭. 버튼을 눌렀으면 true */
export function gearBarTap(B, x, y) {
  const b = barBtns(B).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
  if (!b) return false;
  const it = gearById(Q.sel);
  if (!b.ok) return true;
  if (b.k === 'eq') { if (gearOn(it)) { gearUnequip(it); say('해제했어'); } else { gearEquip(it); say('장착됨'); } beep(700, .06); }
  else if (b.k === 'up') { if (gearLvUp(it) === 'ok') { shine(it); beep(760 + it.lv * 8, .06); } }
  else if (b.k === 'merge') { const nu = gearMerge(it); if (nu) { Q.sel = nu.id; shine(nu); say(gearName(nu) + ' 합성 완료'); beep(880, .1); beep(1320, .16); } }
  return true;
}
