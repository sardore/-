/* 별 조각 상점 화면과 시작·사망 화면의 상점 버튼. 상품·가격은 shop-data.js, 저장·구매 규칙은 shop.js.
 * 위쪽 미리보기에서 고른 상품을 실제 기체에 입혀 보여 주고, 아래 목록에서 고른 뒤 막대의 버튼으로 구매·장착한다. 장비 탭은 shop-gear-ui.js 가 그린다. */
import { G, V, g } from './state.js';
import { TAU, rnd, clamp } from './util.js';
import { SHIPS } from './ships.js';
import { drawShip, SHIP_SC } from './ship-art.js';
import { cut, txt, shardIcon, reducedMotion, telemetry } from './gfx.js';
import { TABS, SLOTS, LIST, ITEMS, UPGRADES, PAINT_TARGETS, PAINT_GROUPS, TARGET_NAMES, GEAR_GRADES, COS_BOX, COS_TOP, COS_MERGE, DEVICES, cosShort } from './shop-data.js';
import { SHOP, priceOf, owned, equipped, paintedOn, buy, equip, unequip, cosSpares } from './shop.js';
import { gearReset, drawGearPreview, gearPreviewTap, drawGearList, gearListTap, gearListHeight, drawGearBar, gearView, gradeCell, drawBoxCard, boxCardTap, BOX_CARD } from './shop-gear-ui.js';
import { popShown, popTap, drawPop, closePop, openCosMerge } from './shop-gear-pop.js';
import { drawCosIcon, drawDevice, paintHex } from './cos-art.js';
import { cfgFor, paintDef, shipOpts, glowOf, hslOf, emitDecor, drawShipCos } from './cos.js';
import { spawnLand } from './land-fx.js';
import { MODE } from './ops.js';
import { drawTrail2, drawFxLayers2 } from './draw-fx2.js';
import { drawAura } from './draw-world.js';
import { drawCharge } from './charge-fx.js';
import { openUpgrade, closeUpgrade, upgradeOpen, upgradeTap, drawUpgrade } from './shop-upgrade-ui.js';
import { stepParts } from './fx.js';
import { startRun, hasUnlock } from './progress.js';
import { newScroll, scrollDown, scrollMove, scrollWheel, scrollStep, scrollUp } from './scroll.js';
import { drawLock } from './map-ui.js';
import { beep } from './audio.js';
import { pushed } from './press.js';
import { drawDailyIcon, drawDailyBadge } from './draw-daily.js';
import { freeBoxReady } from './daily.js';

const PW = 372, ROW = 52, HEAD = 40, MERGE_H = 84, DEV = 34, GOLD = '#ffe27a';

/** 화면 상태: 탭 · 스크롤 · 고른 상품 · 안내 문구 · 드래그 중인 손가락 · 미리보기용 입자 */
const P = { tab: TABS[0].k, target: 'hull', sc: newScroll(), sel: null, msg: '', msgT: 0, parts: [], fxr: [], last: 0, nextRing: 0, nextStar: 0, starOff: 0 };

/* ---------- 열기·닫기 ---------- */
export function openShop() { closeUpgrade(); closePop(); gearReset(); Object.assign(P, { tab: TABS[0].k, target: 'hull', sc: newScroll(), sel: null, msg: '', parts: [], fxr: [], last: G.T, nextRing: 0, nextStar: 0 }); G.st = 'shop'; beep(520, .08); }
/** 디버그/테스트: 상점을 열고 그 상품을 골라 미리보기 한다 */
export function previewItem(id, target) { const it = ITEMS[id]; if (!it) return; openShop(); P.tab = it.tab; P.sel = id; if (target) P.target = target; if (it.up) openUpgrade(it.up); }
/** 닫으면 시작화면으로: 새 판을 만들어 장착한 장비를 반영한다 */
export function closeShop() { closeUpgrade(); startRun(); G.st = 'title'; beep(380, .08); }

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
  push({ box: COS_BOX }, BOX_CARD + 8); push({ merge: 1 }, MERGE_H);
  if (P.tab === 'paint') {
    for (const gr of PAINT_GROUPS) { push({ head: gr.n, note: gr.note }, HEAD); LIST.filter(it => it.slot === 'pt' && it.grp === gr.k).forEach(it => push({ it }, ROW)); }
  } else for (const sl of SLOTS) {
    if (sl.tab !== P.tab) continue;
    push({ head: sl.n, note: sl.note }, HEAD);
    LIST.filter(it => it.slot === sl.k).forEach(it => push({ it }, ROW));
  }
  return { out, total: y + 8 };
}
const maxScroll = () => Math.max(0, (P.tab === 'gear' ? gearListHeight() : rows().total) - layout().list.h);

/* ---------- 입력 ---------- */
export const shopDown = (x, y) => scrollDown(P.sc, x, y);
export function shopMove(y) { const d = P.sc.d; if (d && !upgradeOpen() && !popShown()) scrollMove(P.sc, y, maxScroll(), inRect(layout().list, d.x, d.y)); }
export const shopWheel = dy => scrollWheel(P.sc, dy);
/** 손가락을 뗐다: 거의 움직이지 않았으면 탭으로 처리 (x 가 없으면 취소) */
export function shopUp(x, y) {
  if (!scrollUp(P.sc, x)) return;
  if (upgradeOpen()) { upgradeTap(x, y); return; }   // 강화 창이 열려 있으면 탭은 전부 창으로
  if (popShown()) { popTap(x, y); return; }         // 장비 창·개봉 연출도 마찬가지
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
  if (inRect(barBtn(L), x, y)) { act(); return; }
  if (inRect(L.prev, x, y)) { devTap(L.prev, x, y); return; }
  if (inRect(L.list, x, y)) {
    const lx = x - L.list.x, ly = y - L.list.y + P.sc.pos, r = rows().out.find(q => ly >= q.y && ly < q.y + q.h);
    if (!r) return;
    if (r.box) boxCardTap(boxCard(r), r.box, lx, ly);
    else if (r.merge) { const gi = mergeBtns().findIndex(b => inRect(b, lx, ly - r.y)); if (gi >= 0 && cosSpares(gi) >= COS_MERGE) openCosMerge(gi); }
    else if (r.it) { P.sel = r.it.id; beep(640, .04); if (r.it.up) openUpgrade(r.it.up); }   // 강화 행은 누르면 바로 강화 창
  }
}
const boxCard = r => ({ x: 0, y: r.y, w: PW, h: BOX_CARD });
/** 합성 줄의 단추: 희귀도마다(전설 바로 아래까지) 하나. 줄 안 좌표 */
const mergeBtns = () => { const n = COS_TOP, w = (PW - (n - 1) * 6) / n; return Array.from({ length: n }, (_, i) => ({ x: i * (w + 6), y: HEAD, w, h: MERGE_H - HEAD - 8 })); };
const barBtn = L => ({ x: L.bar.x + L.bar.w - 118, y: L.bar.y + 6, w: 110, h: 34 });

/** 막대의 버튼 상태: 라벨과 누를 수 있는지 */
function barState(it) {
  if (!it) return null;
  const p = priceOf(it);
  if (it.up) return { label: '강화', ok: true };
  if (!owned(it)) return { label: '구매 ◆ ' + p, ok: SHOP.shards >= p };
  return equipped(it, P.target) ? { label: '해제', ok: true } : { label: it.slot === 'pt' ? TARGET_NAMES[P.target] + '에 칠하기' : '장착', ok: true };
}
function act() {
  const it = ITEMS[P.sel]; if (!it) return;
  const st = barState(it), say = s => { P.msg = s; P.msgT = 1.6; };
  if (it.up) { openUpgrade(it.up); return; }
  if (!st || !st.ok && !owned(it)) return;   // 조각이 모자라면 버튼은 눌리지 않는다(문구·소리 없음)
  if (!owned(it)) { if (buy(it, P.target) === 'ok') { say(it.slot === 'pt' ? TARGET_NAMES[P.target] + '에 칠했어' : '구매 완료'); beep(880, .1); beep(1180, .12); } return; }
  if (equipped(it, P.target)) { unequip(it, P.target); say('해제했어'); } else { equip(it, P.target); say(it.slot === 'pt' ? TARGET_NAMES[P.target] + '에 칠했어' : '장착됨'); }
  beep(700, .06);
}

/* ---------- 그리기 ---------- */
const shard = shardIcon;   // 별 조각 아이콘
export function drawShop() {
  scrollStep(P.sc, maxScroll());
  const { VW, VH } = V, L = layout();
  if (window.__BUILD) txt('build ' + window.__BUILD, 10, VH - 10, 10, 'rgba(255,255,255,.32)', 'left', 600);
  g.fillStyle = 'rgba(5,6,15,.82)'; g.fillRect(0, 0, VW, VH);
  pushed(L.back, 15, () => { cut(L.back.x, L.back.y, L.back.w, L.back.h, 15); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; g.stroke();
  txt('◀ 돌아가기', L.back.x + L.back.w / 2, L.back.y + 20, 12, '#fff', 'center', 700); });
  txt('별 조각 상점', VW / 2 + 22, 34, 17, '#fff', 'center', 900);
  shard(L.x + PW - txt0(String(SHOP.shards), L.x + PW, 34, 15) - 14, 29, 7);
  drawPreview(L.prev);
  TABS.forEach((t, i) => { // 탭
    const x = L.x + i * L.tabW, on = t.k === P.tab;
    pushed({ x: x + 2, y: L.tabY, w: L.tabW - 4, h: 30 }, 9, () => {
    cut(x + 2, L.tabY, L.tabW - 4, 30, 9); g.fillStyle = on ? 'rgba(255,226,122,.16)' : 'rgba(255,255,255,.05)'; g.fill(); g.strokeStyle = on ? GOLD : 'rgba(255,255,255,.18)'; g.lineWidth = on ? 1.6 : 1; g.stroke();
    txt(t.n, x + L.tabW / 2, L.tabY + 20, 13, on ? GOLD : 'rgba(255,255,255,.7)', 'center', 800); });
  });
  drawList(L);
  drawBar(L);
  if (upgradeOpen()) drawUpgrade();
  drawPop();
}
/** 오른쪽 정렬 글자를 그리고 그 너비를 돌려준다 */
function txt0(s, x, y, size) { g.font = '900 ' + size + 'px system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; const w = g.measureText(s).width; txt(s, x, y, size, GOLD, 'right', 900); return w; }

function drawList(L) {
  const R = L.list, pos = P.sc.pos, gear = P.tab === 'gear', { out, total } = gear ? { out: [], total: gearListHeight() } : rows();
  g.save(); g.beginPath(); g.rect(R.x - 4, R.y, R.w + 8, R.h); g.clip(); g.translate(R.x, R.y - pos);
  if (gear) drawGearList(PW);
  for (const r of out) {
    if (r.y + r.h < pos || r.y > pos + R.h) continue;
    if (r.box) { drawBoxCard(boxCard(r), r.box); continue; }
    if (r.merge) { drawMergeRow(r); continue; }
    if (r.head) { txt(r.head, 2, r.y + 20, 14, '#fff', 'left', 800); txt(r.note, 2, r.y + 34, 10, 'rgba(255,255,255,.45)', 'left', 500); continue; }
    pushed({ x: 0, y: r.y, w: PW, h: r.h - 4 }, 11, () => drawRow(r));
  }
  g.restore();
  if (total > R.h) { // 스크롤 표시
    const th = Math.max(24, R.h * R.h / total), ty = R.y + (R.h - th) * pos / (total - R.h);
    cut(R.x + R.w + 3, ty, 3, th, 1.5); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill();
  }
}

function drawRow(r) {
  const it = r.it, on = P.sel === it.id, own = owned(it), eqp = equipped(it, P.target), h = r.h - 4, used = it.slot === 'pt' ? paintedOn(it) : null, gr = it.g != null ? GEAR_GRADES[it.g] : null, n = SHOP.own[it.id] || 0;
  cut(0, r.y, PW, h, 11); g.fillStyle = on ? 'rgba(255,226,122,.12)' : 'rgba(255,255,255,.05)'; g.fill();
  g.strokeStyle = on ? GOLD : eqp ? 'rgba(125,255,170,.55)' : gr ? gr.c + '40' : 'rgba(255,255,255,.12)'; g.lineWidth = on ? 1.8 : 1; g.stroke();
  if (gr) { g.save(); cut(0, r.y, PW, h, 11); g.clip(); g.fillStyle = gr.c; g.fillRect(0, r.y, 3, h); g.restore(); }   // 왼쪽 끝 희귀도 색 띠
  drawCosIcon(it, 26, r.y + h / 2);
  if (it.up) { drawUpRow(it, r, h); return; }
  txt(it.n, 52, r.y + 22, 14, own ? '#fff' : 'rgba(255,255,255,.92)', 'left', 800);
  const tag = gr ? gr.n : '', tw = gr ? txtW(tag, 10.5) + 6 : 0;
  if (gr) txt(tag, 52, r.y + 38, 10.5, gr.c, 'left', 800);
  if (used && used.length) txt('칠한 곳 · ' + used.map(k => TARGET_NAMES[k]).join(' ·'), 52 + tw, r.y + 38, 10.5, 'rgba(125,255,170,.8)', 'left', 600);
  else if (it.d) txt(it.d, 52 + tw, r.y + 38, 10.5, 'rgba(255,255,255,.55)', 'left', 500);
  if (n > 1) txt('×' + n, PW - 12, r.y + h / 2 - 7, 10.5, gr ? gr.c : '#fff', 'right', 900);   // 여분이 있으면 가진 개수
  if (eqp) txt('장착중', PW - 12, r.y + h / 2 + (n > 1 ? 10 : 5), 12, '#7dffaa', 'right', 800);
  else if (own) txt('보유', PW - 12, r.y + h / 2 + (n > 1 ? 10 : 5), 12, 'rgba(255,255,255,.55)', 'right', 700);
  else txt('◆ ' + it.price, PW - 12, r.y + h / 2 + 5, 13, SHOP.shards >= it.price ? GOLD : '#ff9a8a', 'right', 800);
}

/** 강화 행: 단계 점(도달한 단계는 금색, 적용 단계까지 진하게)과 오른쪽 '강화' 알약 */
function drawUpRow(it, r, h) {
  const s = SHOP.up[it.up], top = UPGRADES[it.up].levels.length - 1, y = r.y + h / 2;
  txt(it.n, 52, r.y + 22, 14, '#fff', 'left', 800);
  for (let i = 1; i <= top; i++) { cut(52 + (i - 1) * 11, r.y + 31, 8, 6, 3); g.fillStyle = i <= s.use ? GOLD : i <= s.max ? 'rgba(255,226,122,.38)' : 'rgba(255,255,255,.13)'; g.fill(); }
  txt('Lv ' + s.use + (s.use < s.max ? ' · 최고 ' + s.max : '') + ' / ' + top, 52 + top * 11 + 6, r.y + 38, 10.5, 'rgba(255,255,255,.6)', 'left', 700);
  cut(PW - 76, y - 14, 64, 28, 14); g.fillStyle = 'rgba(255,226,122,.14)'; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 1.4; g.stroke();
  txt('강화 ›', PW - 44, y + 5, 13, GOLD, 'center', 900);
}

/** 합성 줄: 같은 희귀도 여분 COS_MERGE 개 → 한 단계 위 희귀도의 다른 장식 하나. 희귀도마다 단추(여분 수 / 필요 수) */
function drawMergeRow(r) {
  txt('장식 합성', 2, r.y + 20, 14, '#fff', 'left', 800);
  txt('같은 희귀도 여분 ' + COS_MERGE + '개 → 한 단계 위 다른 장식 1개 (여분은 상자에서 겹쳐 나온 것)', 2, r.y + 34, 10, 'rgba(255,255,255,.45)', 'left', 500);
  mergeBtns().forEach((b0, gi) => {
    const b = { x: b0.x, y: r.y + b0.y, w: b0.w, h: b0.h }, n = cosSpares(gi), ok = n >= COS_MERGE, a = GEAR_GRADES[gi], up = GEAR_GRADES[gi + 1];
    pushed(b, 9, () => {
      cut(b.x, b.y, b.w, b.h, 9); g.fillStyle = ok ? up.c + '26' : 'rgba(255,255,255,.04)'; g.fill(); g.strokeStyle = ok ? up.c : 'rgba(255,255,255,.14)'; g.lineWidth = ok ? 1.5 : 1; g.stroke();
      txt(a.n + ' → ' + up.n, b.x + b.w / 2, b.y + 15, 10.5, ok ? '#fff' : 'rgba(255,255,255,.45)', 'center', 800);
      txt(Math.min(n, 99) + ' / ' + COS_MERGE, b.x + b.w / 2, b.y + 30, 11, ok ? up.c : a.c + '99', 'center', 900);
    });
  });
}
const txtW = (s, size) => { g.font = '800 ' + size + 'px system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; return g.measureText(s).width; };

/** 아래 막대: 고른 상품의 이름과 버튼, 안내 문구 */
function drawBar(L) {
  const B = L.bar, it = ITEMS[P.sel], st = barState(it);
  cut(B.x, B.y, B.w, B.h, 12); g.fillStyle = 'rgba(18,20,44,.96)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.stroke();
  if (P.tab === 'gear') { drawGearBar(B); return; }
  if (P.msgT > 0) { P.msgT -= 1 / 60; txt(P.msg, B.x + 14, B.y + 28, 14, GOLD, 'left', 800); }
  else if (it) { txt(it.n, B.x + 14, B.y + 20, 14, '#fff', 'left', 800); txt(it.d || '미리보기 중', B.x + 14, B.y + 36, 10.5, 'rgba(255,255,255,.55)', 'left', 500); }
  else txt('상품을 눌러 미리보기', B.x + 14, B.y + 28, 13, 'rgba(255,255,255,.55)', 'left', 600);
  if (!st) return;
  const b = barBtn(L), on = st.ok;
  pushed(b, 10, () => { cut(b.x, b.y, b.w, b.h, 10); g.fillStyle = on ? 'rgba(255,226,122,.2)' : 'rgba(255,255,255,.06)'; g.fill(); g.strokeStyle = on ? GOLD : 'rgba(255,255,255,.2)'; g.lineWidth = 1.6; g.stroke();
  txt(st.label, b.x + b.w / 2, b.y + 22, 14, on ? GOLD : 'rgba(255,255,255,.4)', 'center', 800); });
}

/* ---------- 미리보기: 행성을 도는 기체에 장착(+고른) 상품을 입혀 보여 준다 ---------- */
function drawPreview(R) {
  cut(R.x, R.y, R.w, R.h, 14); g.fillStyle = 'rgba(12,14,34,.95)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.stroke();
  const sel = ITEMS[P.sel];
  if (P.tab === 'gear') { drawGearPreview(R); return; }
  const eq = Object.assign({}, SHOP.eq); if (sel) eq[sel.slot === 'pt' ? P.target : sel.slot] = sel.id;   // 페인트는 고른 부위에 칠한 모습
  const id = sel && sel.ship ? sel.ship : 'gal', c = cfgFor(eq, id), def = paintDef(SHIPS[id], c), T = G.T, pt = sel && sel.slot === 'pt' ? P.target : null;
  if (pt === 'glowcol') c.glow = Math.max(c.glow, 5);   // 글로우 색을 보려면 글로우가 보여야 한다
  const dt = clamp(T - P.last, 0, .05); P.last = T;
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
  const tr = []; for (let i = 16; i >= 0; i--) { const aa = a - i * .07; tr.push(cx + Math.cos(aa) * rad, cy + Math.sin(aa) * rad); }
  drawTrail2({ trail: tr, mode: 'free', boost: 1, heat: 0 }, def, c.trail);
  const heading = a + Math.PI / 2, o = shipOpts(c, def, T), gl = glowOf(c, def, true, T);   // 잔상 분신은 첫 번째 칠로
  if (c.trail && c.trail.style === 'ghost') for (let i = 4; i >= 1; i--) { const aa = a - i * .2; g.save(); g.translate(cx + Math.cos(aa) * rad, cy + Math.sin(aa) * rad); g.rotate(aa + Math.PI / 2); g.globalAlpha = .45 - i * .09; g.shadowColor = gl.col; g.shadowBlur = 8; drawShip(g, def, 1, T, ps, o); g.restore(); }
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
/** 기기 칸 누르기: 페인트는 그 부위를 고르고, 이펙트는 장착한 장식으로 목록을 옮긴다(글로우는 강화 창) */
function devTap(R, x, y) {
  const d = devSlots(R).find(q => inRect({ x: q.x - 4, y: q.y - 4, w: q.w + 8, h: q.w + 8 }, x, y));
  if (!d) return;
  beep(560, .05);
  if (P.tab === 'paint') { P.target = d.k; return; }
  if (d.k === 'glow') { openUpgrade('glow'); return; }
  const id = SHOP.eq[d.k], out = rows().out, r = out.find(q => q.it && q.it.id === id) || out.find(q => q.head === SLOTS.find(s => s.k === d.k).n);
  if (id) P.sel = id;
  if (r) P.sc.pos = clamp(r.y - (r.it ? HEAD : 0), 0, maxScroll());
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
    if (m.k === 'daily') drawDailyBadge(r.x + r.w - 2, r.y + 2); else if (m.k === 'shop') drawDailyBadge(r.x + r.w - 2, r.y + 2, freeBoxReady()); });   // 상점: 보급 상자 무료 1회가 남았다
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
