/* 별 조각 상점 화면과 시작·사망 화면의 상점 버튼. 상품·가격은 shop-data.js, 저장·구매 규칙은 shop.js.
 * 위쪽 미리보기에서 고른 상품을 실제 기체에 입혀 보여 주고, 아래 목록에서 고른 뒤 막대의 버튼으로 구매·장착한다. 장비 탭은 shop-gear-ui.js 가 그린다. */
import { G, V, g } from './state.js';
import { TAU, rnd, clamp } from './util.js';
import { SHIPS } from './ships.js';
import { drawShip, SHIP_SC } from './ship-art.js';
import { cut, poly, txt, shardIcon, reducedMotion, telemetry } from './gfx.js';
import { UI, panel, goldFill, button, price, badge, sectionHead, socket, gemTrack, halo, textW, SEG_H, BAG, drawBagSeg, bagSegTap, bagCellRect, bagHeight, bagIndex } from './ui-kit.js';
import { drawCrate } from './gear-art.js';
import { TABS, SLOTS, LIST, ITEMS, UPGRADES, PAINT_TARGETS, PAINT_GROUPS, TARGET_NAMES, GEAR_GRADES, COS_BOX, COS_BOXES, COS_TOP, COS_MERGE, DEVICES, cosShort, isPaint, TICKETS, TICKET_TRIES, TICKET_P } from './shop-data.js';
import { SHOP, owned, equipped, paintedOn, buy, equip, unequip, cosSpares, buyTicket, startTicket } from './shop.js';
import { gearReset, drawGearPreview, gearPreviewTap, drawGearList, gearListTap, gearListHeight, drawGearBar, gearView, gradeCell, drawBoxCard, boxCardTap, BOX_CARD, drawCosCell, mergeMark } from './shop-gear-ui.js';
import { popShown, popTap, drawPop, closePop, openCosDetail, openUpgrade, openTicket } from './shop-gear-pop.js';
import { drawCosIcon, drawDevice, paintHex, drawTicket } from './cos-art.js';
import { stepDebris } from './decor.js';
import { cfgFor, paintDef, shipOpts, glowOf, hslOf, emitDecor, drawShipCos } from './cos.js';
import { spawnLand } from './land-fx.js';
import { MODE } from './ops.js';
import { TRAIL_PTS } from './stats.js';
import { drawTrail2, drawFxLayers2 } from './draw-fx2.js';
import { drawAura } from './draw-world.js';
import { drawCharge } from './charge-fx.js';
import { stepParts } from './fx.js';
import { startRun, hasUnlock } from './progress.js';
import { newScroll, scrollDown, scrollMove, scrollWheel, scrollStep, scrollUp } from './scroll.js';
import { drawLock } from './map-ui.js';
import { beep } from './audio.js';
import { pushed } from './press.js';
import { drawDailyIcon, drawDailyBadge } from './draw-daily.js';
import { freeAny, cosGift, claimCosGift } from './daily.js';

const PW = 372, ROW = 52, TK_H = 70, UP_H = 108, HEAD = 40, DEV = 34, GOLD = '#ffe27a';

/** 화면 상태: 탭 · 스크롤 · 고른 상품 · 안내 문구 · 드래그 중인 손가락 · 미리보기용 입자 */
const P = { tab: TABS[0].k, view: 'bag', target: 'hull', sc: newScroll(), sel: null, msg: '', msgT: 0, parts: [], fxr: [], last: 0, nextRing: 0, nextStar: 0, starOff: 0 };

/* ---------- 열기·닫기 ---------- */
export function openShop() { closePop(); gearReset(); BAG.shop = false; Object.assign(P, { tab: cosGift() ? 'fx' : TABS[0].k, target: 'hull', sc: newScroll(), sel: null, msg: '', parts: [], fxr: [], last: G.T, nextRing: 0, nextStar: 0 }); G.st = 'shop'; beep(520, .08); }
/** 디버그/테스트: 상점을 열고 그 상품을 골라 미리보기 한다 */
export function previewItem(id, target) { const it = ITEMS[id]; if (!it) return; openShop(); P.tab = it.tab; P.sel = id; if (target) P.target = target; if (it.up) openUpgrade(it.up); }
/** 닫으면 시작화면으로: 새 판을 만들어 장착한 장비를 반영한다 */
export function closeShop() { closePop(); startRun(); G.st = 'title'; beep(380, .08); }

/* ---------- 배치 ---------- */
function layout() {
  const x = V.VW / 2 - PW / 2, listTop = 238, listBot = V.VH - 112;
  return {
    x, back: { x, y: 12, w: 84, h: 30 }, prev: { x, y: 50, w: PW, h: 140 }, tabY: 198, tabW: PW / TABS.length,
    list: { x, y: listTop, w: PW, h: Math.max(60, listBot - listTop) }, bar: { x, y: V.VH - 106, w: PW, h: 46 }
  };
}
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** 현재 탭의 목록: 맨 위 장식 상자 카드와 합성 줄, 그 아래 칸 머리글과 상품 행을 쌓는다 */
function rows() {
  const out = []; let y = 0;
  const push = (r, h) => { r.y = y; r.h = h; y += h; out.push(r); };
  const gift = P.tab === 'fx' && cosGift(); if (gift) push({ gift }, TK_H + 8);   // 기간 한정 장식: 받을 때까지 맨 위에
  push({ seg: 1 }, SEG_H);
  if (!BAG.shop) { // 가방: (이펙트) 글로우 강화 카드 · 가진 장식 칸 (합성은 이펙트 창에서, 장비처럼)
    LIST.filter(it => it.up && it.tab === P.tab).forEach(it => push({ it }, UP_H));
    push({ bag: 1 }, bagHeight(PW, bagItems().length));
  } else if (P.tab === 'paint') { // 페인트 상점: 묶음별 페인트 행(한 통씩 산다)
    for (const gr of PAINT_GROUPS) { push({ head: gr.n, note: gr.note }, HEAD); LIST.filter(it => isPaint(it) && it.grp === gr.k).forEach(it => push({ it }, ROW)); }
  } else { // 이펙트 상점: 이펙트 상자 둘 · 티켓(진행 중인 티켓은 티켓들 바로 위: 그것을 끝내야 새 티켓을 쓸 수 있다) (직접 골라 사기는 없다)
    COS_BOXES.forEach(bx => push({ box: bx }, BOX_CARD + 8));
    push({ head: '이펙트 티켓', note: '강화 기회 ' + TICKET_TRIES + '번 → 최종 희귀도의 이펙트 중 원하는 것 하나' }, HEAD);
    if (SHOP.tkRun) push({ run: 1 }, TK_H + 6);
    TICKETS.forEach((t, i) => push({ tk: i }, TK_H + 6));
  }
  return { out, total: y + 8 };
}
/** 기간 한정 장식 행: 그림 · 이름 · 받을 수 있는 마지막 날 · [무료 받기] */
const giftBtn = r => ({ x: PW - 108, y: r.y + TK_H / 2 - 20, w: 96, h: 40 });
function drawGiftRow(r) {
  const it = r.gift, gr = GEAR_GRADES[it.g], cy = r.y + TK_H / 2, [, m, d] = it.until.split('-');
  panel(0, r.y, PW, TK_H, 12, { tone: gr.c, glow: '50', edge: gr.c, lw: 1.6 });
  socket(38, cy, 22, gr.c); drawCosIcon(it, 38, cy, 1.25);
  txt(it.n, 76, r.y + 27, 14, '#fff', 'left', 900);
  txt(+m + '월 ' + +d + '일까지', 76, r.y + 47, 10.5, gr.c, 'left', 700);
  button(giftBtn(r), 'main', '무료 받기', { size: 15 });
}
/** 티켓 행: 티켓 그림 · 이름 · 첫 강화 확률 · 가진 수 · [구매 | 사용] */
const tkBtns = r => ({ buy: { x: PW - 196, y: r.y + TK_H / 2 - 20, w: 92, h: 40 }, use: { x: PW - 96, y: r.y + TK_H / 2 - 20, w: 84, h: 40 } });
function drawTicketRow(r) {
  const t = TICKETS[r.tk], gr = GEAR_GRADES[t.g], n = SHOP.tk[r.tk], cy = r.y + TK_H / 2, B = tkBtns(r);
  panel(0, r.y, PW, TK_H, 12, { tone: gr.c, glow: '28' });
  drawTicket(38, cy, 54, t.g);
  txt(gr.n + ' 티켓', 76, r.y + 27, 14, '#fff', 'left', 900);
  if (n) badge(80 + textW(gr.n + ' 티켓', 14, 900), r.y + 22, '보유 ' + n, gr.c, 'left', 9.5);
  txt(Math.round(TICKET_P[t.g] * 100) + '% → ' + GEAR_GRADES[t.g + 1].n, 76, r.y + 47, 10.5, 'rgba(255,255,255,.55)', 'left', 700);
  button(B.buy, SHOP.shards >= t.price ? 'sub' : 'off', '구매', { price: t.price, poor: SHOP.shards < t.price, size: 14 });
  const u = ticketUse(r.tk);
  button(B.use, u === 'start' ? 'main' : u === 'run' ? 'sub' : 'off', u === 'run' ? '이어서' : '사용', { size: 15 });
}
/** 가진 티켓의 사용 단추: 'start' 새로 쓴다 · 'run' 진행 중인 티켓이 있어 그것으로 이어진다(한 번에 하나만 진행) · 'none' 가진 것이 없다 */
const ticketUse = i => !SHOP.tk[i] ? 'none' : SHOP.tkRun ? 'run' : 'start';
/** 진행 중인 티켓: 이어서 */
const runBtn = r => ({ x: PW - 108, y: r.y + TK_H / 2 - 20, w: 96, h: 40 });
function drawRunRow(r) {
  const R = SHOP.tkRun, gr = GEAR_GRADES[R.g], cy = r.y + TK_H / 2;
  panel(0, r.y, PW, TK_H, 12, { tone: gr.c, glow: '50', edge: gr.c, lw: 1.6 });
  drawTicket(38, cy, 54, R.g);
  txt('진행 중인 ' + gr.n + ' 티켓', 76, r.y + 27, 14, '#fff', 'left', 900);
  txt('남은 강화 기회 ' + R.left + ' · 다 쓰면 고른다', 76, r.y + 47, 10.5, gr.c, 'left', 700);
  button(runBtn(r), 'main', '이어서', { size: 15 });
}
/** 가방 | 상점 고르기: 장비 탭과 같은 줄(ui-kit drawSeg) */
function drawSegRow(r) {
  drawBagSeg(PW, bagItems().length, P.tab === 'fx' ? (i, b) => { if (i) drawCrate(b.x + b.w / 2 - 22, b.y + b.h / 2 + 1, 8, COS_BOX, 0, .4); } : null, r.y);
}
/** 가방: 이 탭에서 가진 장식(페인트는 통이 있는 것)을 희귀도 높은 순으로. 칸 크기와 자리 */
const bagItems = () => LIST.filter(it => it.tab === P.tab && !it.up).filter(it => SHOP.own[it.id] > 0).sort((a, b) => b.g - a.g);
const bagRect = (r, i) => bagCellRect(PW, i, r.y);
/** 가방에 든 장식이 쓰이는 중인지: 페인트는 칠한 부위가 있는지, 나머지는 장착했는지 */
const inUse = it => isPaint(it) ? paintedOn(it).length > 0 : equipped(it);
function drawBag(r) {
  const its = bagItems(), paint = P.tab === 'paint', tot = its.reduce((n, it) => n + SHOP.own[it.id], 0);
  sectionHead(2, r.y + 22, PW - 4, paint ? '페인트 가방' : '이펙트 가방',
    !its.length ? '비어 있다 · 상점에서 사거나 장식 상자에서 얻는다' : paint ? '통 ' + tot + '개 · 골라서 아래 단추로 칠한다 (한 부위에 한 통)' : '눌러서 장착 · 합성');
  its.forEach((it, i) => { const b = bagRect(r, i), n = SHOP.own[it.id];
    pushed(b, b.w * .18, () => { drawCosCell(b.x, b.y, b.w, it);
      if (paint || n > 1) telemetry('×' + n, b.x + b.w - 5, b.y + b.w - 5, 10, '#fff', 'right');
      if (!paint && n > 1 && it.g < COS_TOP && cosSpares(it.g) >= COS_MERGE) mergeMark(b.x + 5, b.y + b.w - 8 - Math.abs(Math.sin(G.T * 3)) * 2);   // 합성할 수 있음(장비 칸과 같은 표시)
      if (inUse(it)) { g.fillStyle = UI.ok; poly(b.x + b.w - 9, b.y + 9, 6, 6); g.fill(); g.strokeStyle = '#0d2a18'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(b.x + b.w - 12, b.y + 9); g.lineTo(b.x + b.w - 9.5, b.y + 11.5); g.lineTo(b.x + b.w - 5.5, b.y + 6.5); g.stroke(); }   // 쓰는 중: 초록 체크
      if (P.sel === it.id) { cut(b.x - 2, b.y - 2, b.w + 4, b.w + 4, b.w * .2); g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke(); } }); });
}
const maxScroll = () => Math.max(0, (P.tab === 'gear' ? gearListHeight(PW) : rows().total) - layout().list.h);

/* ---------- 입력 ---------- */
export const shopDown = (x, y) => scrollDown(P.sc, x, y);
export function shopMove(y) { const d = P.sc.d; if (d && !popShown()) scrollMove(P.sc, y, maxScroll(), inRect(layout().list, d.x, d.y)); }
export const shopWheel = dy => scrollWheel(P.sc, dy);
/** 손가락을 뗐다: 거의 움직이지 않았으면 탭으로 처리 (x 가 없으면 취소) */
export function shopUp(x, y) {
  if (!scrollUp(P.sc, x)) return;
  if (popShown()) { popTap(x, y); return; }         // 장비·강화 창, 개봉 연출이 떠 있으면 탭은 전부 창으로
  const L = layout();
  if (inRect(L.back, x, y)) { closeShop(); return; }
  if (y >= L.tabY && y <= L.tabY + 30 && x >= L.x && x <= L.x + PW) { const t = TABS[Math.min(TABS.length - 1, Math.floor((x - L.x) / L.tabW))]; if (t.k !== P.tab) { P.tab = t.k; P.sc = newScroll(); P.sel = null; gearReset(); beep(480, .05); } return; }
  if (P.tab === 'gear') { // 장비 탭: 위쪽 칸 · 목록(막대는 안내만)
    const v = gearView();
    if (inRect(L.prev, x, y)) gearPreviewTap(L.prev, x, y);
    else if (inRect(L.list, x, y)) gearListTap(PW, x - L.list.x, y - L.list.y + P.sc.pos);
    if (gearView() !== v) P.sc = newScroll();   // 가방 ↔ 보급: 스크롤을 처음으로
    return;
  }
  const bb = barBtns(L).find(b => inRect(b.r, x, y)); if (bb) { if (bb.kind !== 'off') bb.go(); return; }   // 흐린 단추는 눌려도 아무 일 없다
  if (inRect(L.prev, x, y)) { devTap(L.prev, x, y); return; }
  if (inRect(L.list, x, y)) {
    const lx = x - L.list.x, ly = y - L.list.y + P.sc.pos, r = rows().out.find(q => ly >= q.y && ly < q.y + q.h);
    if (!r) return;
    if (r.seg) { if (bagSegTap(PW, lx, ly, r.y)) { P.sc = newScroll(); beep(480, .05); } return; }
    if (r.gift) { if (inRect(giftBtn(r), lx, ly)) { const it = claimCosGift(); if (it) { beep(880, .1); beep(1180, .12); P.sel = it.id; openCosDetail(it); } } }
    else if (r.box) boxCardTap(boxCard(r), r.box, lx, ly);
    else if (r.tk != null) { const B = tkBtns(r); if (inRect(B.buy, lx, ly) && buyTicket(r.tk) === 'ok') { beep(880, .1); beep(1180, .12); } else if (inRect(B.use, lx, ly)) { const u = ticketUse(r.tk); if (u === 'run' || (u === 'start' && startTicket(r.tk))) openTicket(); } }
    else if (r.run) { if (inRect(runBtn(r), lx, ly)) openTicket(); }
    else if (r.bag) { const its = bagItems(), i = bagIndex(PW, its.length, lx, ly, r.y); if (i >= 0) { P.sel = its[i].id; if (isPaint(its[i])) beep(640, .04); else openCosDetail(its[i]); } }   // 이펙트는 장비처럼 창(장착·합성)
    else if (r.it) { P.sel = r.it.id; beep(640, .04); if (r.it.up) openUpgrade(r.it.up); }   // 강화 행은 누르면 바로 강화 창
  }
}
const boxCard = r => ({ x: 0, y: r.y, w: PW, h: BOX_CARD });
/** 아래 막대의 단추들 {r 자리, kind, label, price, sub, go 누르면}. 페인트는 [1통 구매 | 고른 부위에 칠하기(1통 사용) · 지우기] 둘, 나머지는 하나 */
function barBtns(L) {
  const it = ITEMS[P.sel]; if (!it) return [];
  const say = s => { P.msg = s; P.msgT = 1.6; }, right = w => ({ x: L.bar.x + L.bar.w - 8 - w, y: L.bar.y + 6, w, h: 34 }), poor = SHOP.shards < it.price;
  const buyBtn = r => ({ r, kind: poor ? 'off' : 'main', label: isPaint(it) ? '1통 구매' : '구매', price: it.price, go: () => { if (buy(it) === 'ok') { say(isPaint(it) ? it.n + ' 1통 구매' : '구매 완료'); beep(880, .1); beep(1180, .12); } } });
  if (it.up) return [{ r: right(110), kind: 'main', label: '강화', go: () => openUpgrade(it.up) }];
  if (isPaint(it)) {
    const n = SHOP.own[it.id] || 0, on = equipped(it, P.target), tn = TARGET_NAMES[P.target], r2 = right(112), r1 = { x: r2.x - 104, y: r2.y, w: 96, h: 34 };
    return [buyBtn(r1), on ? { r: r2, kind: 'sub', label: tn + ' 지우기', go: () => { unequip(it, P.target); say(tn + ' 색 지움'); beep(600, .06); } }
      : { r: r2, kind: n ? 'main' : 'off', label: tn + '에 칠하기', sub: n ? '1통 사용 · 남은 ' + n : '가방에 없음', go: () => { if (!n) return; equip(it, P.target); say(tn + '에 칠함 · 남은 ' + (SHOP.own[it.id] || 0) + '통'); beep(700, .06); } }];
  }
  if (!owned(it)) return [buyBtn(right(110))];
  return [equipped(it) ? { r: right(110), kind: 'sub', label: '해제', go: () => { unequip(it); say('해제함'); beep(700, .06); } } : { r: right(110), kind: 'main', label: '장착', go: () => { equip(it); say('장착함'); beep(700, .06); } }];
}

/* ---------- 그리기 ---------- */
const shard = shardIcon;   // 별 조각 아이콘
export function drawShop() {
  scrollStep(P.sc, maxScroll());
  const { VW, VH } = V, L = layout();
  if (window.__BUILD) txt('build ' + window.__BUILD, 10, VH - 10, 10, 'rgba(255,255,255,.32)', 'left', 600);
  g.fillStyle = 'rgba(5,6,15,.82)'; g.fillRect(0, 0, VW, VH);
  drawHeader(L);
  drawPreview(L.prev);
  drawTabs(L);
  drawList(L);
  drawBar(L);
  drawPop();
}
/** 머리: 돌아가기 단추 · 제목 · 가진 별 조각 알약 */
function drawHeader(L) {
  const b = L.back;
  pushed(b, 12, () => { panel(b.x, b.y, b.w, b.h, 12);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(b.x + 19, b.y + 10); g.lineTo(b.x + 13, b.y + 15); g.lineTo(b.x + 19, b.y + 20); g.stroke();
    txt('돌아가기', b.x + 50, b.y + 19.5, 12, '#fff', 'center', 800); });
  txt('별 조각 상점', V.VW / 2, 33, 17, '#fff', 'center', 900);
  const s = String(SHOP.shards), w = textW(s, 14, 900) + 34, x = L.x + PW - w;
  panel(x, 13, w, 28, 14, { tone: UI.gold, glow: '22' }); price(x + w / 2, 32, s, false, 'center', 14);
}
/** 탭: 한 판 안의 칸들. 고른 칸은 금빛으로 채우고 글자는 짙게 */
function drawTabs(L) {
  panel(L.x, L.tabY - 2, PW, 34, 11);
  TABS.forEach((t, i) => {
    const x = L.x + i * L.tabW, on = t.k === P.tab, b = { x: x + 3, y: L.tabY + 1, w: L.tabW - 6, h: 28 };
    pushed(b, 8, () => {
      if (on) { g.save(); g.shadowColor = 'rgba(255,200,80,.45)'; g.shadowBlur = 12; goldFill(b.x, b.y, b.w, b.h, 8, false); g.restore(); }
      else if (i && TABS[i - 1].k !== P.tab) { g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, L.tabY + 8); g.lineTo(x, L.tabY + 22); g.stroke(); }
      txt(t.n, x + L.tabW / 2, L.tabY + 20, 13, on ? UI.ink : 'rgba(255,255,255,.66)', 'center', on ? 900 : 800);
    });
  });
}

function drawList(L) {
  const R = L.list, pos = P.sc.pos, gear = P.tab === 'gear', { out, total } = gear ? { out: [], total: gearListHeight(PW) } : rows();
  g.save(); g.beginPath(); g.rect(R.x - 4, R.y, R.w + 8, R.h); g.clip(); g.translate(R.x, R.y - pos);
  if (gear) drawGearList(PW);
  for (const r of out) {
    if (r.y + r.h < pos || r.y > pos + R.h) continue;
    if (r.box) { drawBoxCard(boxCard(r), r.box); continue; }
    if (r.gift) { drawGiftRow(r); continue; }
    if (r.bag) { drawBag(r); continue; }
    if (r.tk != null) { drawTicketRow(r); continue; }
    if (r.run) { drawRunRow(r); continue; }
    if (r.seg) { drawSegRow(r); continue; }
    if (r.head) { sectionHead(2, r.y + 22, PW - 4, r.head, r.note); continue; }
    pushed({ x: 0, y: r.y, w: PW, h: r.h - 4 }, 11, () => drawRow(r));
  }
  g.restore();
  if (total > R.h) { // 스크롤 표시
    const th = Math.max(24, R.h * R.h / total), ty = R.y + (R.h - th) * pos / (total - R.h);
    cut(R.x + R.w + 3, ty, 3, th, 1.5); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill();
  }
}

function drawRow(r) {
  const it = r.it, on = P.sel === it.id, own = owned(it), eqp = equipped(it, P.target), h = r.h - 4, cy = r.y + h / 2, used = it.slot === 'pt' ? paintedOn(it) : null, gr = it.g != null ? GEAR_GRADES[it.g] : null, n = SHOP.own[it.id] || 0;
  if (it.up) { drawUpRow(it, r, h, on); return; }
  panel(0, r.y, PW, h, 11, { tone: on ? UI.gold : gr ? gr.c : null, glow: on ? '34' : '16', edge: on ? UI.gold : eqp ? '#7dffaa99' : null, lw: on ? 1.7 : 1.1 });
  if (gr) { g.save(); cut(0, r.y, PW, h, 11); g.clip(); g.fillStyle = gr.c; g.fillRect(0, r.y, 3, h); g.restore(); }   // 왼쪽 끝 희귀도 색 띠
  socket(28, cy, 17, gr ? gr.c : '#9fb4ff'); drawCosIcon(it, 28, cy, .92);
  txt(it.n, 54, r.y + 20, 14, '#fff', 'left', 800);
  const bw = gr ? badge(54, r.y + 34, gr.n, gr.c, 'left', 9.5) + 6 : 0;
  if (used && used.length) txt('칠한 곳 · ' + used.map(k => TARGET_NAMES[k]).join(' ·'), 54 + bw, r.y + 38, 10.5, 'rgba(125,255,170,.85)', 'left', 700);
  else if (it.d) txt(it.d, 54 + bw, r.y + 38, 10.5, 'rgba(255,255,255,.5)', 'left', 500);
  if (isPaint(it)) { // 페인트는 몇 번이든 산다: 가방의 통 수와 한 통 값
    if (n) txt('가방 ' + n + '통', PW - 14, cy - 8, 10.5, gr.c, 'right', 900);
    price(PW - 14, cy + (n ? 11 : 5), it.price, SHOP.shards < it.price, 'right', 14); return;
  }
  const ry = cy + (n > 1 ? 8 : 0);
  if (n > 1) txt('×' + n, PW - 14, cy - 8, 10.5, gr ? gr.c : '#fff', 'right', 900);   // 여분이 있으면 가진 개수
  if (eqp) badge(PW - 12, ry, '장착중', UI.ok, 'right', 10.5);
  else if (own) txt('보유', PW - 14, ry + 4, 11.5, 'rgba(255,255,255,.5)', 'right', 800);
  else price(PW - 14, cy + 5, it.price, SHOP.shards < it.price, 'right', 14);
}

/** 강화 트랙 카드(글로우): 빛나는 발광기 · 단계 이름 · 보석 줄 · 다음 단계 비용과 확률 · 강화 단추. 누르면 강화 창 */
function drawUpRow(it, r, h, on) {
  const U0 = UPGRADES[it.up], LV = U0.levels, s = SHOP.up[it.up], top = LV.length - 1, nx = s.max < top ? LV[s.max + 1] : null, cy = r.y + h / 2, T = G.T;
  panel(0, r.y, PW, h, 14, { tone: UI.gold, glow: on ? '44' : '2c', edge: on ? UI.gold : '#ffe27a88', lw: on ? 1.7 : 1.2 });
  g.save(); cut(0, r.y, PW, h, 14); g.clip();   // 뒤에 퍼지는 빛살: 단계가 오를수록 진하다
  const k = s.use / top; g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const a = T * .15 + i * TAU / 9; g.fillStyle = 'rgba(255,226,122,' + (.025 + .05 * k) + ')'; g.beginPath(); g.moveTo(46, cy); g.arc(46, cy, 120, a, a + .16); g.closePath(); g.fill(); }
  g.restore();
  halo(46, cy, 30 + 22 * k, '#9fd8ff', .25 + .45 * k);
  socket(46, cy, 30, UI.gold);
  g.save(); g.shadowColor = '#bfe6ff'; g.shadowBlur = LV[Math.max(1, s.use)].blur[1] * .7; drawDevice('lamp', 46, cy + 1, 21, '#9fd8ff'); g.restore();
  txt(it.n, 88, r.y + 26, 15, '#fff', 'left', 900);
  badge(92 + textW(it.n, 15, 900), r.y + 21, 'Lv ' + s.use, UI.gold, 'left', 10);
  txt(LV[s.use].n + (s.use < s.max ? '  ·  최고 Lv ' + s.max : ''), 88, r.y + 44, 11, 'rgba(255,226,122,.8)', 'left', 700);
  gemTrack(94, PW - 132, r.y + 64, top, s.use, s.max, 4.5);
  txt(nx ? '다음 Lv ' + (s.max + 1) + ' ' + nx.n + ' · 성공 ' + Math.round(nx.p * 100) + '%' : '최고 단계 도달', 88, r.y + 90, 10.5, 'rgba(255,255,255,.55)', 'left', 700);
  const b = { x: PW - 112, y: cy - 27, w: 98, h: 54 };
  if (nx) button(b, SHOP.shards >= nx.cost ? 'main' : 'off', '강화', { price: nx.cost, poor: SHOP.shards < nx.cost, size: 18 });
  else button(b, 'sub', 'MAX', { size: 18 });
}


/** 아래 막대: 고른 상품의 이름과 버튼, 안내 문구 */
function drawBar(L) {
  const B = L.bar, it = ITEMS[P.sel], bs = barBtns(L);
  const gr = it && it.g != null ? GEAR_GRADES[it.g] : null;
  panel(B.x, B.y, B.w, B.h, 12, { tone: gr ? gr.c : null, glow: '24' });
  if (P.tab === 'gear') { drawGearBar(B); return; }
  const tx = it ? B.x + 50 : B.x + 14, tw = (bs.length ? bs[0].r.x - 8 : B.x + B.w - 10) - tx;
  if (it) { socket(B.x + 26, B.y + B.h / 2, 16, gr ? gr.c : '#9fb4ff'); drawCosIcon(it, B.x + 26, B.y + B.h / 2, .82); }
  if (P.msgT > 0) { P.msgT -= 1 / 60; txt(P.msg, tx, B.y + 28, 14, GOLD, 'left', 900); }
  else if (it) { txt(it.n, tx, B.y + 20, 14, '#fff', 'left', 800); g.save(); g.beginPath(); g.rect(tx, B.y, tw, B.h); g.clip(); txt(it.d || (gr ? gr.n + ' 장식' : '미리보기 중'), tx, B.y + 36, 10.5, gr ? gr.c : 'rgba(255,255,255,.55)', 'left', 600); g.restore(); }
  else txt('상품을 눌러 미리보기', tx, B.y + 28, 13, 'rgba(255,255,255,.5)', 'left', 600);
  for (const b of bs) button(b.r, b.kind, b.label, { price: b.price, sub: b.sub, poor: b.price != null && SHOP.shards < b.price, size: b.label.length > 4 ? 13 : 15 });
}

/* ---------- 미리보기: 행성을 도는 기체에 장착(+고른) 상품을 입혀 보여 준다 ---------- */
function drawPreview(R) {
  panel(R.x, R.y, R.w, R.h, 14, { top: 'rgba(16,19,46,.97)', bot: 'rgba(6,8,22,.97)' });
  const sel = ITEMS[P.sel];
  if (P.tab === 'gear') { drawGearPreview(R); return; }
  const eq = Object.assign({}, SHOP.eq); if (sel) eq[sel.slot === 'pt' ? P.target : sel.slot] = sel.id;   // 페인트는 고른 부위에 칠한 모습
  const id = 'gal', c = cfgFor(eq, id), def = paintDef(SHIPS[id], c), T = G.T, pt = sel && sel.slot === 'pt' ? P.target : null;
  if (pt === 'glowcol') c.glow = Math.max(c.glow, 5);   // 글로우 색을 보려면 글로우가 보여야 한다
  const elapsed = T - P.last, dt = clamp(elapsed, 0, .05); P.last = T;
  const cx = R.x + R.w / 2, cy = R.y + R.h / 2 + 2, rad = 38, a = T * 2.4, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad, vx = -Math.sin(a) * 100, vy = Math.cos(a) * 100, ps = 1.9 / SHIP_SC[def.t];   // ps: 어느 기체든 길이가 비슷하게 보이는 크기
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  const pg = g.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 15); pg.addColorStop(0, '#7fb0ff'); pg.addColorStop(1, '#2a3a8a'); g.fillStyle = pg; g.beginPath(); g.arc(cx, cy, 14, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.stroke();
  // 이벤트: 착지 링(행성), 별 먹기(오른쪽 위)
  if (T >= P.nextRing) { P.nextRing = T + 2.2; spawnLand(P.fxr, P.parts, cx, cy, 14, 62, def.L.h, c.landshape); }
  const sx = cx + 62, sy = cy - 44;
  if (T >= P.nextStar) {
    P.nextStar = T + 1.8; P.starOff = T + .5; const sc = () => c.starfx ? hslOf(c.starfx, 46, T, 70) : GOLD;
    for (let i = 0; i < 9; i++) { const an = rnd(0, TAU), v = rnd(40, 110); P.parts.push({ x: sx, y: sy, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 0, l: rnd(.3, .7), c: sc(), s: 3 }); }
    P.fxr.push({ x: sx, y: sy, c: sc(), r0: 3, r1: 24, t: 0, dur: .35, w: 2 });
  }
  if (T > P.starOff) { g.fillStyle = GOLD; g.beginPath(); g.arc(sx, sy, 4 + Math.sin(T * 5), 0, TAU); g.fill(); }
  // 꼬리
  const tr = []; for (let i = TRAIL_PTS - 1; i >= 0; i--) { const aa = a - i * .065; tr.push(cx + Math.cos(aa) * rad, cy + Math.sin(aa) * rad); }
  if (P.cx !== cx || P.cy !== cy || elapsed !== dt) { P.debris = null; P.cx = cx; P.cy = cy; }
  stepDebris(P, c.trail?.style, x, y, dt);
  drawTrail2({ trail: tr, debris: P.debris, mode: 'free', boost: 1, heat: 0 }, def, c.trail);
  const heading = a + Math.PI / 2, o = shipOpts(c, def, T), gl = glowOf(c, def, true, T);   // 잔상 분신은 첫 번째 칠로
  if (c.trail?.style === 'ghost') {
    // 원형 미리보기에서도 잔상은 생성 시점의 각도에 남긴다.
    const step = .2, phase = a % step;
    for (let i = 3; i >= 0; i--) {
      const age = i + phase / step, aa = a - age * step;
      g.save(); g.translate(cx + Math.cos(aa) * rad, cy + Math.sin(aa) * rad); g.rotate(aa + Math.PI / 2);
      g.globalAlpha = .36 * (1 - age / 4); g.shadowColor = gl.col; g.shadowBlur = 8;
      drawShip(g, def, 1, T, ps, o); g.restore();
    }
  }
  emitDecor(c, x, y, vx, vy, dt, 1.2, P.parts);
  if (c.heat && Math.random() < dt * 80) P.parts.push({ x: x - Math.cos(heading) * 8, y: y - Math.sin(heading) * 8, vx: -vx * .2 + rnd(-30, 30), vy: -vy * .2 + rnd(-30, 30), t: 0, l: rnd(.3, .5), c: hslOf(c.heat, def.L.h, T, rnd(55, 78)), s: rnd(3, 5) });
  stepParts(P.parts, dt); for (let i = P.fxr.length - 1; i >= 0; i--) { P.fxr[i].t += dt; if (P.fxr[i].t > P.fxr[i].dur) P.fxr.splice(i, 1); }
  g.save(); g.translate(x, y); g.rotate(heading);
  drawShipCos(g, SHIPS[id], c, T, { flame: 1, sc: ps, flying: true, aura: (col, k) => drawAura(col, T, 30, k) }); g.restore();
  drawFxLayers2(P.fxr, P.parts);
  if (sel && (sel.slot === 'charge' || pt === 'chargecol')) drawCharge(x, y, c, def.L.h, Math.min(1, ((T * .8) % 1.5) / .8), T);   // 충전 링 상품: 충전이 반복해서 차오른다
  g.restore();
  const devs = devSlots(R);
  if (!devs.length) { // 기체 장식 탭: 기기 없이 예전처럼 위 구석에 글자
    txt('미리보기 · ' + SHIPS[id].n, R.x + 12, R.y + 20, 11, 'rgba(255,255,255,.5)', 'left', 600);
    if (sel) txt(owned(sel) ? (equipped(sel, P.target) ? '장착중' : '보유') : '◆ ' + sel.price, R.x + R.w - 12, R.y + 20, 12, equipped(sel, P.target) ? '#7dffaa' : GOLD, 'right', 800);
    return;
  }
  for (const d of devs) drawDevSlot(d, eq, sel);
  const cap = sel ? (sel.up ? 'Lv ' + SHOP.up[sel.up].use + ' 적용 중' : owned(sel) ? (equipped(sel, P.target) ? '장착중' : '보유') : '◆ ' + sel.price) : '';
  txt(pt ? TARGET_NAMES[pt] + '에 칠하는 중' : '미리보기 · ' + SHIPS[id].n, cx, R.y + 16, 10.5, pt ? GOLD : 'rgba(255,255,255,.5)', 'center', 700);
  if (cap) txt(cap, cx, R.y + R.h - 8, 11.5, cap === '장착중' ? '#7dffaa' : GOLD, 'center', 800);
}

/* ---------- 미리보기 둘레의 기기 칸 (이펙트 탭: 이펙트 칸 · 페인트 탭: 칠할 부위). 장비 탭의 칸처럼 등급 판 위에 요소마다 다른 기기 ---------- */
/** 지금 탭의 기기 칸: 왼쪽 열부터 채우고 남는 것은 오른쪽 열. {k 요소, n 이름, x, y, w} */
function devSlots(R) {
  const ks = P.tab === 'paint' ? PAINT_TARGETS : P.tab === 'fx' ? SLOTS.filter(s => s.tab === 'fx') : [];
  const left = Math.ceil(ks.length / 2), gap = (R.h - 24) / 3;
  return ks.map((s, i) => { const col = i < left ? 0 : 1, row = col ? i - left : i, n = col ? ks.length - left : left;
    return { k: s.k, n: s.k === 'glow' ? '글로우' : s.n.replace(' 디자인', '').replace(' 모양', ''), col, x: col ? R.x + R.w - 8 - DEV : R.x + 8, y: R.y + 22 + (3 - n) * gap / 2 + row * gap, w: DEV };
  });
}
/** 칸 하나: 장착한 장식의 희귀도 판 · 기기(페인트는 칠한 색, 이펙트는 희귀도 색) · 옆에 요소 이름과 장착한 장식 이름 */
function drawDevSlot(d, eq, sel) {
  const it = d.k === 'glow' ? null : ITEMS[eq[d.k]], gi = it && it.g != null ? it.g : 0, on = P.tab === 'paint' ? P.target === d.k : sel && sel.slot === d.k;
  gradeCell(d.x, d.y, d.w, gi, d.y, 0);
  const c = P.tab === 'paint' ? (it ? paintHex(it.v) : '#8b93a8') : it || d.k === 'glow' ? GEAR_GRADES[gi].c : '#8b93a8';
  drawDevice(DEVICES[d.k].art, d.x + d.w / 2, d.y + d.w / 2, d.w * .4, c);
  if (on) { cut(d.x - 2.5, d.y - 2.5, d.w + 5, d.w + 5, d.w * .2); g.strokeStyle = GOLD; g.lineWidth = 1.6; g.stroke(); }
  const val = d.k === 'glow' ? 'Lv ' + SHOP.up.glow.use : it ? cosShort(it) : '기본', tx = d.col ? d.x - 6 : d.x + d.w + 6, al = d.col ? 'right' : 'left';
  txt(DEVICES[d.k].n, tx, d.y + 13, 10, on ? GOLD : 'rgba(255,255,255,.75)', al, 800);
  txt(val, tx, d.y + 27, 9.5, it ? GEAR_GRADES[gi].c : 'rgba(255,255,255,.4)', al, 700);
}
/** 기기 칸 누르기: 페인트는 그 부위를 고르고, 이펙트는 장착한 장식을 가방에서 고른다(없으면 상점, 글로우는 강화 창) */
function devTap(R, x, y) {
  const d = devSlots(R).find(q => inRect({ x: q.x - 4, y: q.y - 4, w: q.w + 8, h: q.w + 8 }, x, y));
  if (!d) return;
  beep(560, .05);
  if (P.tab === 'paint') { P.target = d.k; return; }
  if (d.k === 'glow') { openUpgrade('glow'); return; }
  const id = SHOP.eq[d.k];   // 장착한 것이 있으면 가방에서 그것을 고르고, 없으면 상점(상자·티켓)으로
  BAG.shop = !id; P.sc = newScroll(); if (id) P.sel = id;
}

/* ---------- 시작·사망 화면의 버튼 ---------- */
/** 블랙쉽 버튼 그림: 하양·검정 선체의 해방선이 비스듬히 떠 있다 */
function drawOpsIcon(x, y) { g.save(); g.translate(x, y); g.rotate(-.55); drawShip(g, SHIPS.os2, .8, reducedMotion() ? 0 : G.T, .62); g.restore(); }
/** 시작화면 왼쪽 위 아이콘 메뉴 (앞으로 도감·기록 같은 메뉴를 같은 줄에 더 놓을 수 있다) */
const MENU = [{ k: 'shop', n: '상점' }, { k: 'ops', n: '블랙쉽' }, { k: 'daily', n: '출석' }];
const menuRect = i => ({ x: V.OX + 14, y: 14 + i * 76, w: 46, h: 46 });   // 왼쪽에 세로로 쌓는다(상점 · 블랙쉽 모드 · 출석). 튜토리얼은 성도의 태양
let menuX = -1, menuY = -1;
export function moveTitlePointer(x, y) { menuX = x; menuY = y; }
function titleMenuContains(r, x, y) {
  // 화면에 보이는 버튼과 바로 아래 라벨을 함께 누를 수 있다.
  return inRect({ x: r.x - 5, y: r.y - 4, w: r.w + 10, h: r.h + 22 }, x, y);
}
export function drawTitleMenu() {
  MENU.forEach((m, i) => {
    const r = menuRect(i);
    const on = m.k === 'ops' && MODE.ops;   // 블랙쉽 버튼은 모드 전환 스위치: 켜져 있으면 테두리가 밝고 ON 표시가 붙는다
    const locked = m.k === 'ops' && !on && !hasUnlock('ops');   // 2-1 을 깨기 전에는 자물쇠
    const hover = titleMenuContains(r, menuX, menuY);
    const face = g.createLinearGradient(0, r.y, 0, r.y + r.h);
    face.addColorStop(0, on ? '#343237' : hover ? '#292e48' : '#202539');
    face.addColorStop(1, on ? '#191c29' : '#0e1425');
    pushed(r, 12, () => { cut(r.x, r.y, r.w, r.h, 12);
    g.fillStyle = face; g.fill();
    g.lineWidth = on ? 1.8 : 1;
    g.strokeStyle = on || hover ? '#ffe7a4' : '#93815c'; g.stroke();
    if (locked) g.globalAlpha = .35;
    if (m.k === 'shop') shard(r.x + r.w / 2, r.y + r.h / 2 - 1, 11); else if (m.k === 'daily') drawDailyIcon(r.x + r.w / 2, r.y + r.h / 2 + 1); else drawOpsIcon(r.x + r.w / 2, r.y + r.h / 2);
    g.globalAlpha = 1;
    if (locked) drawLock(r.x + r.w - 6, r.y + 6, '#c9d4e7');
    if (m.k === 'daily') drawDailyBadge(r.x + r.w - 2, r.y + 2); else if (m.k === 'shop') drawDailyBadge(r.x + r.w - 2, r.y + 2, freeAny() || !!cosGift()); });   // 상점: 무료로 받을 것이 남았다(오늘 1회·화물 캡슐·기간 한정 선물)
    txt(m.n, r.x + r.w / 2, r.y + r.h + 13, 11, on || hover ? '#ffe8b0' : '#c9d4e7', 'center', 700);
    if (on) { cut(r.x + r.w - 20, r.y - 6, 26, 14, 7); g.fillStyle = '#e6dcc0'; g.fill(); txt('ON', r.x + r.w - 7, r.y + 5, 10, '#14110a', 'center', 900); }
  });
  const balanceX = V.OX + 420 - 14;
  const w = telemetry(String(SHOP.shards), balanceX, 38, 15, GOLD, 'right'); shard(balanceX - w - 12, 33, 7);   // 보유 별 조각
}
export function titleMenuHit(x, y) { const i = MENU.findIndex((m, j) => titleMenuContains(menuRect(j), x, y)); return i < 0 ? null : MENU[i].k; }

const deadBtn = () => ({ x: V.VW / 2 - 148, y: V.VH - 156, w: 140, h: 38 });
const modeBtn = () => ({ x: V.VW / 2 + 8, y: V.VH - 156, w: 140, h: 38 });
/** 사망 화면의 두 버튼: 별 조각 상점 · 성도(다른 스테이지 고르기). 블랙쉽에서는 모드 전환(일반 모드를 고른 채로 타이틀로) */
export function drawDeadShopBtn() {
  const r = deadBtn(), m = modeBtn(), C = '#e6dcc0';
  pushed(r, 12, () => { cut(r.x, r.y, r.w, r.h, 12); g.fillStyle = 'rgba(255,226,122,.14)'; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.stroke();
  shard(r.x + 24, r.y + r.h / 2, 8); txt('별 조각 상점', r.x + r.w / 2 + 10, r.y + 24, 14, GOLD, 'center', 800); });
  pushed(m, 12, () => { cut(m.x, m.y, m.w, m.h, 12); g.fillStyle = 'rgba(230,220,192,.12)'; g.fill(); g.strokeStyle = C; g.lineWidth = 1.5; g.stroke();
  txt(G.ops ? '모드 전환' : '성도', m.x + m.w / 2, m.y + 17, 13, C, 'center', 800); txt(G.ops ? '일반 모드로' : '다른 스테이지', m.x + m.w / 2, m.y + 31, 10, 'rgba(230,220,192,.7)', 'center', 600); });
}
export const deadShopHit = (x, y) => inRect(deadBtn(), x, y);
export const deadModeHit = (x, y) => inRect(modeBtn(), x, y);
