/* 장비 창 두 가지(상점 장비 탭 위에 뜬다).
 *  - 장비 창: 큰 아이콘 · 이름 · 단계 막대 · 주 능력치 · 부가능력(잠긴 칸은 열리는 등급) · 장착/강화/합성 버튼
 *  - 개봉 연출: 상자가 흔들리다(가장 좋은 등급 색으로 새어 나오는 빛) 열리고, 1개면 카드 한 장, 10개면 칸이 차례로 튀어나온다
 *  - 강화 창(글로우): 장비 창과 같은 틀(drawWin)에 단계 기체 · 빛 세기 · 다음 단계 · 성공 확률 · 낮추기/강화/높이기
 * 상점 화면(shop-ui.js)이 창이 떠 있으면 그리기·탭을 전부 넘겨준다. 규칙은 shop.js, 그림은 gear-art.js */
import { G, V, g } from './state.js';
import { TAU, FONT, easeOut } from './util.js';
import { cut, poly, txt, telemetry, shardIcon, chip, chipWidth } from './gfx.js';
import { GEAR_GRADES, GEAR_MERGE, GEAR_SUBS, SUB_N, gearSlot, gearName, ITEMS, COS_BOX, cosShort, UPGRADES, COS_POOL, COS_TOP, COS_TK_TOP, COS_MERGE, SLOTS, TICKET_TRIES, TICKET_P } from './shop-data.js';
import { SHOP, salvageInfo, salvage, gearOn, gearEquip, gearUnequip, gearNextCost, gearLvUp, mergeMates, gearMerge, gearMain, openBox, cosMerge, upNext, upTry, upUse, ticketTry, ticketPick, cosSpares, equipped, equip, unequip } from './shop.js';
import { pushed } from './press.js';
import { beep } from './audio.js';
import { drawGearIcon, drawCrate, gradeGlow } from './gear-art.js';
import { drawCell, drawCosCell, gearShine, subText } from './shop-gear-ui.js';
import { drawTicket, drawCosIcon } from './cos-art.js';
import { panel, button, badge, halo, wrapText } from './ui-kit.js';
import { SHIPS } from './ships.js';
import { SHIP_SC } from './ship-art.js';
import { cfgFor, drawShipCos } from './cos.js';
import { drawAura } from './draw-world.js';
import { popBurst, popMerge, popHidden, popPunch, popShake, drawPopFx, popFxEnd, MERGE_T } from './pop-fx.js';

const GOLD = '#ffe27a', CW = 340;
/** 떠 있는 창: null · {k:'item', it} · {k:'box', box, n, out, t0} */
let W = null, openT = 0;
export const popShown = () => !!W;
export function openDetail(it) { W = { k: 'item', it }; openT = G.T; beep(640, .05); }
export function openReveal(box, n, free) {
  const out = openBox(box, n, free); if (out === 'poor') return;   // 조각이 모자라면 눌리지 않는다(문구·소리 없음)
  reveal(box, out);
}
/** 이펙트 합성(이펙트 창의 합성 단추): 희귀도 gi 의 여분 셋이 소용돌이치며 모여 터지고(pop-fx 합성), 결과 카드가 떠오른다 */
export function openCosMerge(gi) {
  const r = cosMerge(gi); if (!r) return;
  reveal(COS_BOX, [r], true);
  popMerge(r.from.map(id => (x, y, s) => { gradeGlow(x, y, 46 * s, gi); drawCosIcon(ITEMS[id], x, y, 3.6 * s); }), GEAR_GRADES[gi].c, GEAR_GRADES[r.g].c);
}
function reveal(box, out, merge = false) { W = { k: 'box', box, n: out.length, out, t0: G.T, best: Math.max(...out.map(d => d.g)), merge }; openT = G.T; if (!merge) beep(300, .12, 'triangle'); }
const close = () => { W = null; popFxEnd(); beep(380, .05); };
export function closePop() { W = null; popFxEnd(); }
const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/* ---------- 상세 창: 장비와 강화 트랙(글로우)이 같은 틀을 쓴다 ----------
 * 틀(drawWin)은 명세 S 만 그린다: c 테마 색 · tag 머리 띠 · kind 머리 글 · on 머리 딱지 {t, c} · glow(ix,iy) 큰 그림 뒤 빛 · icon(ix,iy) 큰 그림 · spark 반짝이
 *  · name 이름 · lv/cap 단계 막대(mark: 막대에 옅게 보일 도달 단계) · mainL/mainV 주 능력치 · rowsT 줄 제목 · rows [{n, v, vc, tag, lock, lc}] · btns [{top, price, sub, ok, act}] · flash 결과 띠 */
/** 줄마다 안내 글(lock)을 창 폭에 맞춰 나눈 줄들과 그 줄 칸 높이. 넘치는 글은 개행하고 칸이 그만큼 커진다 */
const ROW_H = 26, ROW_GAP = 4, LINE_H = 14, LOCK_W = CW - 72;
function rowLines(S) {
  return Array.from({ length: ROWS }, (_, i) => { const r = S.rows[i] || { lock: '' }, ls = r.lock ? wrapText(r.lock, LOCK_W, 11.5, 700) : [r.lock || '']; return { ls, h: ROW_H + (ls.length - 1) * LINE_H }; });
}
const rowsExtra = rl => rl.reduce((a, r) => a + r.h - ROW_H, 0);
function winLayout(n, extra = 0) {
  const h = Math.min(V.VH - 60, 468 + (n - 3) * 30 + extra), x = V.VW / 2 - CW / 2, y = Math.max(24, (V.VH - h) / 2), bw = (CW - 40 - 16) / 3, by = y + h - 58;
  return { x, y, w: CW, h, close: { x: x + CW - 44, y: y + 8, w: 36, h: 36 }, btn: (i, n = 3) => { const w = n === 3 ? bw : (CW - 40 - 8 * (n - 1)) / n; return { x: x + 20 + i * (w + 8), y: by, w, h: 42 }; } };
}
const ROWS = SUB_N[SUB_N.length - 1];
function drawWin(S) {
  const RL = rowLines(S), L = winLayout(ROWS, rowsExtra(RL)), T = G.T, a = easeOut((T - openT) / .22), c = S.c, [shx, shy] = popShake();
  g.save(); g.translate(V.VW / 2 + shx, L.y + L.h / 2 + shy); g.scale(.92 + .08 * a, .92 + .08 * a); g.translate(-V.VW / 2, -(L.y + L.h / 2)); g.globalAlpha = a;
  panel(L.x, L.y, L.w, L.h, 18, { tone: c, glow: '40', edge: c, lw: 1.6 });
  g.save(); cut(L.x, L.y, L.w, L.h, 18); g.clip();
  g.strokeStyle = c + '10'; g.lineWidth = 14; for (let k = -2; k < 8; k++) { g.beginPath(); g.moveTo(L.x + k * 48, L.y + 200); g.lineTo(L.x + k * 48 + 90, L.y); g.stroke(); }
  g.restore();
  // 머리: 띠 · 글 · 딱지 · 닫기
  const tgw = Math.max(64, tw(S.tag, 12) + 20);
  cut(L.x + 16, L.y + 14, tgw, 22, 6); g.fillStyle = c; g.fill(); txt(S.tag, L.x + 16 + tgw / 2, L.y + 30, 12, '#10121f', 'center', 900);
  txt(S.kind, L.x + 26 + tgw, L.y + 30, 12, 'rgba(255,255,255,.7)', 'left', 700);
  if (S.on) badge(L.x + 32 + tgw + tw(S.kind, 12), L.y + 25, S.on.t, S.on.c, 'left', 10);
  pushed(L.close, 8, () => { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; const q = L.close, m = 11; g.beginPath(); g.moveTo(q.x + m, q.y + m); g.lineTo(q.x + q.w - m, q.y + q.h - m); g.moveTo(q.x + q.w - m, q.y + m); g.lineTo(q.x + m, q.y + q.h - m); g.stroke(); });
  // 큰 그림: 뒤 빛 · 도는 육각 테 · 반짝이
  const ix = V.VW / 2, iy = L.y + 108;
  S.glow(ix, iy);
  g.strokeStyle = c + '66'; g.lineWidth = 1.5; poly(ix, iy, 62, 6, T * .3); g.stroke(); g.strokeStyle = c + '30'; poly(ix, iy, 74, 6, -T * .2); g.stroke();
  for (let i = 0; i < S.spark; i++) { const an = T * .8 + i * TAU / S.spark, rr = 70 + 6 * Math.sin(T * 3 + i); g.fillStyle = c; poly(ix + Math.cos(an) * rr, iy + Math.sin(an) * rr * .9, 2.6, 4); g.fill(); }
  if (!popHidden()) { const pk = popPunch(), iy2 = iy + 2 * Math.sin(T * 2); g.save(); g.translate(ix, iy2); g.scale(pk, pk); g.translate(-ix, -iy2); S.icon(ix, iy2); g.restore(); }   // 터질 때 튕긴다 · 합성으로 모이는 동안은 숨긴다
  // 이름 · 단계 막대
  txt(S.name, ix, L.y + 204, 20, '#fff', 'center', 900);
  const lvY = L.y + 228, bx = L.x + 104, bw2 = L.w - 124;
  telemetry((S.lvL || 'LV') + ' ' + S.lv + ' / ' + S.cap, L.x + 20, lvY + 4, 12, GOLD, 'left');
  cut(bx, lvY - 6, bw2, 10, 3); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill();
  if (S.mark > S.lv) { cut(bx, lvY - 6, bw2 * S.mark / S.cap, 10, 3); g.fillStyle = c + '44'; g.fill(); }
  cut(bx, lvY - 6, Math.max(6, bw2 * S.lv / S.cap), 10, 3); const lg = g.createLinearGradient(bx, 0, bx + bw2, 0); lg.addColorStop(0, tint(c, .2)); lg.addColorStop(1, c); g.fillStyle = lg; g.fill();
  // 주 능력치
  const my = L.y + 248;
  cut(L.x + 16, my, L.w - 32, 34, 8); g.fillStyle = 'rgba(255,255,255,.05)'; g.fill();
  txt(S.mainL, L.x + 28, my + 22, 11, 'rgba(255,255,255,.55)', 'left', 700);
  txt(S.mainV, L.x + L.w - 28, my + 22, 14, '#fff', 'right', 800);
  // 줄: 열린 줄과 잠긴 줄(안내 글)
  const sy = my + 46; txt(S.rowsT, L.x + 22, sy + 2, 11, 'rgba(255,255,255,.55)', 'left', 700);
  for (let i = 0, y = sy + 10; i < ROWS; y += RL[i].h + ROW_GAP, i++) {
    const r = S.rows[i] || { lock: '' }, rh = RL[i].h;
    cut(L.x + 16, y, L.w - 32, rh, 7); g.fillStyle = r.lock == null ? c + '18' : 'rgba(255,255,255,.025)'; g.fill(); g.strokeStyle = r.lock == null ? c + '55' : 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.stroke();
    if (r.lock == null) {
      g.fillStyle = c; poly(L.x + 30, y + 13, 4.5, 4); g.fill();
      txt(r.n, L.x + 42, y + 18, 12.5, '#fff', 'left', 800);
      if (r.tag) { cut(L.x + 46 + tw(r.n, 12.5), y + 6, 30, 14, 4); g.fillStyle = 'rgba(255,226,122,.2)'; g.fill(); txt(r.tag, L.x + 61 + tw(r.n, 12.5), y + 16.5, 9, GOLD, 'center', 900); }
      txt(r.v, L.x + L.w - 28, y + 18, 13, r.vc || c, 'right', 900);
    } else if (r.lock) {
      poly(L.x + 30, y + 13, 4.5, 4); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke();
      RL[i].ls.forEach((ln, j) => txt(ln, L.x + 42, y + 18 + j * LINE_H, 11.5, r.lc || 'rgba(255,255,255,.45)', 'left', 700));
    }
  }
  S.btns.forEach((b, i) => button(L.btn(i, S.btns.length), !b.ok ? 'off' : b.main ? 'main' : 'sub', b.top, { tone: b.tone, price: b.price, sub: b.sub, poor: b.price != null && SHOP.shards < b.price, size: S.btns.length > 3 ? 13 : 15 }));
  if (W.res && T >= W.res.t && T - W.res.t < 1.3) { // 결과 띠: 성공 금빛 / 실패 붉게
    const R = W.res, e = T - R.t, k = 1 + .25 * Math.max(0, 1 - e / .2);
    g.save(); g.globalAlpha *= Math.min(1, (1.3 - e) / .3); g.translate(ix, iy + 58); g.scale(k, k);
    panel(-80, -18, 160, 36, 12, { tone: R.ok ? GOLD : '#ff7a6a', glow: '60', edge: R.ok ? GOLD : '#ff7a6a', lw: 1.6 });
    txt(R.s || (R.ok ? '성공' : '실패'), 0, 7, 18, R.ok ? GOLD : '#ff8a7a', 'center', 900); g.restore();
  }
  drawPopFx(ix, iy);
  g.restore();
}
function winTap(S, x, y) {
  const L = winLayout(ROWS, rowsExtra(rowLines(S)));
  if (inR(L.close, x, y) || !inR(L, x, y)) { close(); return; }
  S.btns.forEach((b, i) => { if (inR(L.btn(i, S.btns.length), x, y) && b.ok) b.act(); });
}

/** 장비 창 명세: 큰 결정 · 이름 · 단계 · 주 능력치 · 부가능력(잠긴 칸은 열리는 등급) · 장착/강화/합성 */
function gearSpec(it) {
  const gr = GEAR_GRADES[it.g], cost = gearNextCost(it), mates = mergeMates(it), same = SHOP.gear.bag.filter(q => q.s === it.s && q.g === it.g).length, top = it.g >= GEAR_GRADES.length - 1;
  return {
    c: gr.c, tag: gr.n, kind: gearSlot(it.s).n, on: gearOn(it) ? { t: '장착중', c: '#7dffaa' } : null, spark: it.g >= 5 ? 10 : it.g >= 3 ? 6 : 0,
    glow: (x, y) => gradeGlow(x, y, 92, it.g), icon: (x, y) => drawGearIcon(x, y, 46, it.s, it.g, it.k),
    name: gearName(it), lv: it.lv, cap: gr.cap, mark: 0,
    mainL: gearSlot(it.s).sat ? '위성 기능' : '주 능력치', mainV: gearMain(it),
    rowsT: '부가능력',
    rows: Array.from({ length: ROWS }, (_, i) => { const sb = it.sub[i]; if (sb) return { n: GEAR_SUBS[sb.k].n, tag: i === 0 ? '고유' : '', v: '+' + sb.v + (GEAR_SUBS[sb.k].pct ? '%' : '%p') };
      const need = SUB_N.findIndex(n => n > i); return { lock: GEAR_GRADES[need].n + ' 등급에서 열림', lc: GEAR_GRADES[need].c + '99' }; }),
    btns: [
      { top: gearOn(it) ? '해제' : '장착', ok: true, main: !gearOn(it), act: () => { if (gearOn(it)) gearUnequip(it); else gearEquip(it); gearShine(it); beep(700, .06); } },
      { top: cost == null ? '최대 단계' : '강화', price: cost, ok: cost != null && SHOP.shards >= cost, act: () => { if (gearLvUp(it) === 'ok') { gearShine(it); popBurst('up', gr.c); W.res = { ok: true, s: 'LV ' + it.lv, t: G.T }; } } },
      { top: top ? '최고 등급' : '합성', sub: top ? '' : Math.min(GEAR_MERGE[it.g], same) + ' / ' + GEAR_MERGE[it.g], ok: !!mates, act: () => { const all = [it, ...mates], nu = gearMerge(it); if (nu) { W = { k: 'item', it: nu, res: { ok: true, s: '합성 ▲ ' + GEAR_GRADES[nu.g].n, t: G.T + MERGE_T } }; gearShine(nu);
        popMerge(all.map(q => (x, y, s) => drawGearIcon(x, y, 46 * s, q.s, q.g, q.k)), gr.c, GEAR_GRADES[nu.g].c); } } }
    ]
  };
}

/** 강화 트랙 창 명세(글로우): 큰 그림은 그 단계 글로우를 입은 실제 기체. 단추는 한 단계 낮추기 · 강화(확률) · 한 단계 높이기(도달한 단계 안에서) */
const UP_C = '#8fd4ff', UP_SHIP = 'gal';
export function openUpgrade(k) { W = { k: 'up', up: k }; openT = G.T; beep(620, .06); }
function upSpec(k) {
  const LV = UPGRADES[k].levels, s = SHOP.up[k], top = LV.length - 1, nx = upNext(k), cur = LV[s.use], auraAt = LV.findIndex(l => l.aura > 0);
  const pc = p => p >= .8 ? '#7dffaa' : p >= .5 ? GOLD : '#ff9a8a';
  return {
    c: UP_C, tag: '강화', kind: '기체 ' + UPGRADES[k].n, on: s.use < s.max ? { t: '최고 Lv ' + s.max, c: GOLD } : null, spark: Math.round(s.use * .8),
    glow: (x, y) => halo(x, y, 70 + s.use * 3, UP_C, .18 + s.use * .035),
    icon: (x, y) => { const base = SHIPS[UP_SHIP], c = cfgFor(SHOP.eq, UP_SHIP, s.use), T = G.T;
      g.save(); g.translate(x, y + 8); g.rotate(-Math.PI / 2); drawShipCos(g, base, c, T, { flame: .7, sc: 2.9 / SHIP_SC[base.t], flying: true, aura: (col, kk) => drawAura(col, T, 40, kk) }); g.restore(); },
    name: cur.n, lv: s.use, cap: top, mark: s.max,
    mainL: '빛 세기', mainV: cur.blur[1] + (cur.aura ? '  ·  후광 ×' + cur.aura : ''),
    rowsT: '다음 단계',
    rows: [
      nx ? { n: 'Lv ' + nx.lv + ' ' + LV[nx.lv].n, v: '빛 +' + (LV[nx.lv].blur[1] - LV[s.max].blur[1]) } : { lock: '최고 단계에 도달했다', lc: GOLD },
      nx ? { n: '성공 확률', v: Math.round(nx.p * 100) + '%', vc: pc(nx.p) } : { lock: '' },
      s.max >= auraAt ? { n: '후광', tag: '열림', v: '×' + LV[Math.max(auraAt, s.use)].aura } : { lock: '후광 · Lv ' + auraAt + ' 에서 열림', lc: UP_C + '99' },
      { lock: '실패하면 별 조각만 사라지고 단계는 그대로' }
    ],
    btns: [
      { top: '낮추기', sub: s.use > 0 ? 'Lv ' + (s.use - 1) : '-', ok: s.use > 0, act: () => { upUse(k, s.use - 1); beep(500 + s.use * 40, .05); } },
      { top: nx ? '강화' : '최대 단계', price: nx ? nx.cost : null, ok: !!nx && SHOP.shards >= nx.cost, main: true, act: () => {
        const r = upTry(k); if (r === 'ok') { W.res = { ok: true, s: '성공  Lv ' + nx.lv, t: G.T }; popBurst('up', UP_C); } else if (r === 'fail') { W.res = { ok: false, t: G.T }; popBurst('fail', UP_C); } } },
      { top: '높이기', sub: s.use < s.max ? 'Lv ' + (s.use + 1) : '-', ok: s.use < s.max, act: () => { upUse(k, s.use + 1); beep(560 + s.use * 45, .05); } }
    ]
  };
}
/** 이펙트 티켓 창 명세: 큰 그림은 티켓 · 강화 막대(쓴 기회) · 다음 강화 확률 · 기회마다 결과 줄 · 단추 강화 / 고르기 */
export function openTicket() { if (!SHOP.tkRun) return; W = { k: 'ticket' }; openT = G.T; beep(560, .06); }
function ticketSpec() {
  const R = SHOP.tkRun, gr = GEAR_GRADES[R.g], top = R.g >= COS_TK_TOP, used = TICKET_TRIES - R.left;
  return {
    c: gr.c, tag: gr.n, kind: '이펙트 티켓', on: null, spark: R.g * 2, glow: (x, y) => gradeGlow(x, y, 92, R.g), icon: (x, y) => drawTicket(x, y, 104, R.g),
    name: gr.n + ' 티켓', lv: used, cap: TICKET_TRIES, lvL: '강화', mark: 0,
    mainL: '다음 강화 성공 확률', mainV: top ? '최고 희귀도' : !R.left ? '기회를 다 썼다' : Math.round(TICKET_P[R.g] * 100) + '%  →  ' + GEAR_GRADES[R.g + 1].n,
    rowsT: '강화 기회 (실패해도 내려가지 않는다)',
    rows: Array.from({ length: TICKET_TRIES }, (_, i) => i < R.log.length ? { n: (i + 1) + '번째', v: R.log[i] ? '성공 ▲' : '실패', vc: R.log[i] ? '#7dffaa' : '#ff9a8a' } : { lock: (i + 1) + '번째 기회' }),
    btns: [
      { top: '강화', sub: '남은 기회 ' + R.left, ok: R.left > 0 && !top, act: () => { const ok = ticketTry(); if (ok == null) return;
        W.res = ok ? { ok: true, s: '성공 ▲ ' + GEAR_GRADES[SHOP.tkRun.g].n, t: G.T } : { ok: false, s: '실패', t: G.T }; if (ok) popBurst('grade', gr.c, GEAR_GRADES[SHOP.tkRun.g].c); else popBurst('fail', gr.c); } },
      { top: '고르기', sub: gr.n + ' ' + COS_POOL[R.g].length + '종 중 하나', ok: true, main: !R.left || top, act: () => { W = { k: 'pick', sel: null }; openT = G.T; beep(640, .05); } }
    ]
  };
}
/** 기간 한정 이펙트의 창: 하나뿐이라 합성·분해가 없다 */
function limitedSpec(it) {
  const gr = GEAR_GRADES[it.g], on = equipped(it);
  return {
    c: gr.c, tag: '한정', kind: SLOTS.find(q => q.k === it.slot).n, on: on ? { t: '장착중', c: '#7dffaa' } : null, spark: 8,
    glow: (x, y) => gradeGlow(x, y, 92, it.g), icon: (x, y) => drawCosIcon(it, x, y, 3.6),
    name: cosShort(it), lv: 1, cap: 1, lvL: '보유', mark: 0, mainL: '희귀도', mainV: gr.n,
    rowsT: '설명', rows: [{ lock: it.d, lc: 'rgba(255,255,255,.8)' }],
    btns: [{ top: on ? '해제' : '장착', ok: true, main: !on, act: () => { if (on) unequip(it); else equip(it); beep(700, .06); } }]
  };
}
/** 이펙트 창 명세(장비 창과 같은 틀 · 같은 자리): 큰 아이콘 · 이름 · 합성 막대(같은 희귀도 여분 / 필요 수) · 보유 · 설명과 합성 안내 · 장착/합성. 합성은 장비처럼 이 창에서 한다 */
export function openCosDetail(it) { W = { k: 'cos', it }; openT = G.T; beep(640, .05); }
function cosSpec(it) {
  if (it.until) return limitedSpec(it);
  const gr = GEAR_GRADES[it.g], n = SHOP.own[it.id] || 0, sp = cosSpares(it.g), top = it.g >= COS_TOP, on = equipped(it), sl = SLOTS.find(q => q.k === it.slot), nx = GEAR_GRADES[it.g + 1];
  return {
    c: gr.c, tag: gr.n, kind: sl ? sl.n : '이펙트', on: on ? { t: '장착중', c: '#7dffaa' } : null, spark: it.g >= 5 ? 12 : it.g >= 4 ? 8 : it.g >= 3 ? 6 : 0,
    glow: (x, y) => gradeGlow(x, y, 92, it.g), icon: (x, y) => drawCosIcon(it, x, y, 3.6),
    name: cosShort(it), lv: Math.min(sp, COS_MERGE), cap: COS_MERGE, lvL: '합성', mark: 0,
    mainL: '보유', mainV: n + '개' + (n > 1 ? '  ·  여분 ' + (n - 1) : ''),
    rowsT: '설명',
    rows: [
      { lock: it.d || '', lc: 'rgba(255,255,255,.8)' },
      { n: '같은 희귀도 여분', v: sp + ' / ' + COS_MERGE, vc: sp >= COS_MERGE && !top ? '#7dffaa' : gr.c },
      top ? { lock: '최고 희귀도 · 합성할 수 없다', lc: gr.c } : { lock: '합성: 여분 ' + COS_MERGE + '개 → ' + nx.n + ' 다른 이펙트 1개', lc: nx.c },
      { lock: top ? '여분은 합성에서 겹쳐 나온 것' : '여분은 상자 · 티켓에서 겹쳐 나온 것' }
    ],
    btns: [
      { top: on ? '해제' : '장착', ok: true, main: !on, act: () => { if (on) unequip(it); else equip(it); beep(700, .06); } },
      { top: top ? '최고 희귀도' : '합성', sub: top ? '' : Math.min(sp, 99) + ' / ' + COS_MERGE, ok: !top && sp >= COS_MERGE, main: true, act: () => openCosMerge(it.g) }
    ]
  };
}
// 상세 창과 같은 레이아웃을 쓴다. 분해 진입과 확정 버튼은 서로 반대쪽에 둔다.
function spec() {
  if (W.k === 'ticket') return ticketSpec();
  if (W.k === 'up') return upSpec(W.up);
  const { it, count, received } = W;
  const S = W.k === 'item' ? gearSpec(it) : cosSpec(it);
  if (it.until) return S;
  const { cos, max, unit } = salvageInfo(it);
  if (!count) {
    S.btns.push({ top: '분해', tone: '#ff9482', ok: max > 0,
      sub: max ? '' : cos ? '여분 없음' : '장착 중',
      act: () => { W.count = 1; W.res = null; beep(440, .05); } });
    return S;
  }
  S.kind = received ? '분해 완료' : '분해 확인';
  S.mainL = received ? '획득' : '분해 보상';
  S.mainV = '별 조각 +' + (received || count * unit);
  S.rowsT = '분해 내역';
  S.rows = [{ n: cos ? '이펙트 여분' : '장비', v: count + '개' },
    { n: '개당 별 조각', v: unit + '개' }];
  if (cos) S.rows.push({ n: '남는 수량', v: (SHOP.own[it.id] - (received ? 0 : count)) + '개' });
  if (received) {
    S.rows.push({ n: '보유 별 조각', v: String(SHOP.shards) });
    S.btns = [{ top: '확인', main: true, ok: true, act: close }];
    return S;
  }
  if (!cos && it.lv > 1) S.rows.push({ lock: '강화 비용은 돌려받을 수 없습니다.' });
  S.rows.push({ lock: '분해하면 되돌릴 수 없습니다.', lc: '#ff9989' });
  S.btns = [{ top: '분해 확정', tone: '#ff9482', ok: count <= max, act: () => {
    const amount = salvage(it, count);
    if (!amount) { W.count = 0; return; }
    W.received = amount; popBurst('up', GOLD); beep(880, .08);
  } }];
  if (max > 1) S.btns.push({ top: count === 1 ? '여분 전부' : '1개만', ok: true,
    act: () => { W.count = count === 1 ? max : 1; } });
  S.btns.push({ top: '취소', main: true, ok: true, act: () => { W.count = 0; } });
  return S;
}


/* ---------- 티켓 고르기: 최종 희귀도의 이펙트 칸 격자 · 고른 것의 이름과 설명 · 받기 ---------- */
const PICK_COLS = 5;
function pickLayout() {
  const n = COS_POOL[SHOP.tkRun.g].length, cw = (CW - 40 - (PICK_COLS - 1) * 8) / PICK_COLS, rows = Math.ceil(n / PICK_COLS), h = 64 + rows * (cw + 8) + 124;
  const x = V.VW / 2 - CW / 2, y = Math.max(24, (V.VH - h) / 2);
  return { x, y, w: CW, h, cw, back: { x: x + 14, y: y + 12, w: 70, h: 30 }, cell: i => ({ x: x + 20 + (i % PICK_COLS) * (cw + 8), y: y + 64 + Math.floor(i / PICK_COLS) * (cw + 8), w: cw, h: cw }), ok: { x: x + 20, y: y + h - 58, w: CW - 40, h: 44 } };
}
function drawPick() {
  const L = pickLayout(), R = SHOP.tkRun, gr = GEAR_GRADES[R.g], pool = COS_POOL[R.g], sel = ITEMS[W.sel], a = easeOut((G.T - openT) / .22);
  g.save(); g.globalAlpha = a;
  panel(L.x, L.y, L.w, L.h, 18, { tone: gr.c, glow: '40', edge: gr.c, lw: 1.6 });
  button(L.back, 'sub', '‹ 티켓', { size: 12, c: 8 });
  txt(gr.n + ' 이펙트 고르기', L.x + L.w / 2 + 30, L.y + 33, 17, '#fff', 'center', 900);
  txt('하나를 골라 받는다', L.x + L.w / 2 + 30, L.y + 50, 10.5, 'rgba(255,255,255,.5)', 'center', 600);
  pool.forEach((it, i) => { const b = L.cell(i), n = SHOP.own[it.id] || 0;
    pushed(b, b.w * .18, () => { drawCosCell(b.x, b.y, b.w, it);
      if (!n) txt('NEW', b.x + b.w - 4, b.y + 11, 8.5, '#7dffc0', 'right', 900); else telemetry('×' + n, b.x + b.w - 5, b.y + b.w - 5, 9.5, '#fff', 'right');
      if (W.sel === it.id) { cut(b.x - 2.5, b.y - 2.5, b.w + 5, b.w + 5, b.w * .2); g.strokeStyle = GOLD; g.lineWidth = 2.2; g.stroke(); } }); });
  const ty = L.ok.y - 40;
  if (sel) { txt(sel.n, L.x + L.w / 2, ty, 15, '#fff', 'center', 900); txt(sel.d || '', L.x + L.w / 2, ty + 18, 10.5, 'rgba(255,255,255,.55)', 'center', 600); }
  else txt('칸을 눌러 고른다', L.x + L.w / 2, ty + 8, 12, 'rgba(255,255,255,.45)', 'center', 700);
  button(L.ok, sel ? 'main' : 'off', sel ? cosShort(sel) + ' 받기' : '받기', { size: 16 });
  g.restore();
}
function pickTap(x, y) {
  const L = pickLayout(), pool = COS_POOL[SHOP.tkRun.g];
  if (inR(L.back, x, y)) { W = { k: 'ticket' }; openT = G.T; beep(480, .05); return; }
  if (!inR(L, x, y)) { close(); return; }
  const i = pool.findIndex((it, k) => inR(L.cell(k), x, y)); if (i >= 0) { W.sel = pool[i].id; beep(640, .04); return; }
  if (inR(L.ok, x, y) && W.sel) { const r = ticketPick(W.sel); if (r) reveal(COS_BOX, [r]); }
}

/* ---------- 개봉 연출 ---------- */
const SHAKE = .75, OPEN = .35, STEP = .13;
const revealDone = () => G.T - W.t0 > (W.merge ? MERGE_T + .6 : SHAKE + OPEN + (W.n > 1 ? W.n * STEP + .3 : .4));
function drawBox() {
  const T = G.T, t = T - W.t0, cx = V.VW / 2, one = W.n === 1;
  const cy = one ? V.VH * .3 : V.VH * .24, open = easeOut((t - SHAKE) / OPEN);
  if (W.merge) {   // 합성: 상자 대신 여분 셋이 모여 터지고(pop-fx), 그 자리에서 결과 카드가 떠오른다
    const [sx, sy] = popShake(); g.save(); g.translate(sx, sy);
    if (t > MERGE_T) drawOne(W.out[0], cx, cy, t - MERGE_T);
    drawPopFx(cx, cy - 20); g.restore();
    if (revealDone()) { g.globalAlpha = .6 + .4 * Math.sin(T * 4); txt('터치해서 닫기', cx, V.VH - 70, 14, '#fff', 'center', 700); g.globalAlpha = 1; }
    return;
  }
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
    txt(gearMain(d.it), cx, y + w / 2 + 70, 13, 'rgba(255,255,255,.8)', 'center', 700);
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
  if (W.k === 'box') drawBox(); else if (W.k === 'pick') drawPick(); else drawWin(spec());
}
/** 창이 떠 있을 때의 탭 */
export function popTap(x, y) { if (!W) return; if (W.k === 'box') boxTap(); else if (W.k === 'pick') pickTap(x, y); else winTap(spec(), x, y); }

const tw = (s, size) => { g.font = '800 ' + size + 'px ' + FONT; return g.measureText(s).width; };
const tint = (c, k) => { const n = parseInt(c.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (255 - v) * k)).join(',') + ')'; };
