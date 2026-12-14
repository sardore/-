/* 강화 창(바텀 시트): 상점의 강화 트랙(지금은 글로우)을 단계별로 올리고, 도달한 단계 중 하나를 골라 적용한다.
 * 단계표는 shop-data.js(UPGRADES), 규칙·저장은 shop.js(upNext/upTry/upUse). 상점 화면(shop-ui.js)이 열고 그리기·탭을 넘겨준다.
 *  - 가운데는 지금 단계와 다음 단계를 실제 기체(장착한 꾸밈 + 그 단계 글로우)로 나란히 보여 준다. 아래 단계 줄을 누르면 그 단계가 바로 적용된다(도달한 단계만).
 *  - 버튼 하나가 비용·확률을 함께 보여 준다. 낮은 단계를 적용 중이면 같은 자리가 '최고 단계로' 버튼이 된다.
 *  - 강화는 단계가 오를수록 비용이 오르고 확률이 내려간다. 실패하면 별 조각만 사라지고 단계는 그대로다.
 *  - 시트는 위쪽 미리보기를 가리지 않아서, 단계를 바꾸면 미리보기의 기체 글로우가 바로 바뀐다. */
import { G, V, g } from './state.js';
import { TAU, clamp, rnd, FONT } from './util.js';
import { cut, poly, txt, shardIcon } from './gfx.js';
import { UPGRADES } from './shop-data.js';
import { SHOP, upNext, upTry, upUse } from './shop.js';
import { beep } from './audio.js';
import { pushed } from './press.js';
import { SHIPS } from './ships.js';
import { SHIP_SC } from './ship-art.js';
import { cfgFor, drawShipCos } from './cos.js';
import { drawAura } from './draw-world.js';

const GOLD = '#ffe27a', INK = '#1d1606', W = 384, SHEET_H = 318, FOOT = 56;   // 시트는 소리 버튼 위에 떠서 미리보기를 가리지 않는다
const SHIP = 'gal';    // 카드에 보여 줄 기체(상점 미리보기의 기본 기체와 같다)
const CHARGE = .9;     // 강화하기를 누른 뒤 결과가 나오기까지(초)
const SHOW = 1.6;      // 결과 띠가 보이는 시간(초)

/** 창 상태: 트랙 · 진행 중인 강화(run) · 마지막 결과(res) · 흔들림 · 시트 안 입자 · 짧은 안내(msg) */
const U = { k: null, run: null, res: null, shake: 0, fx: [], last: 0, msg: null, open: 0 };

export const upgradeOpen = () => !!U.k;
export function openUpgrade(k) { Object.assign(U, { k, run: null, res: null, shake: 0, fx: [], last: G.T, msg: null, open: G.T }); beep(620, .06); }
export function closeUpgrade() { U.k = null; }

/* ---------- 배치: 그리기와 탭 판정이 같이 쓴다 ---------- */
function layout() {
  const bottom = V.VH - FOOT, y = Math.max(188, bottom - SHEET_H), x = V.VW / 2 - W / 2, ix = x + 20, iw = W - 40, n = UPGRADES[U.k].levels.length, step = iw / n;
  return {
    x, y, w: W, h: bottom - y, ix, iw, n, step, close: { x: x + W - 52, y: y + 14, w: 36, h: 36 },
    cmp: { x: ix, y: y + 62, w: iw, h: 128 },
    node: i => ({ x: ix + step * (i + .5), y: y + 212 }),
    btn: { x: ix, y: bottom - 72, w: iw, h: 54 }
  };
}
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
function nodeAt(L, x, y) {
  for (let i = 0; i < L.n; i++) { const p = L.node(i); if (Math.abs(x - p.x) < L.step / 2 && Math.abs(y - p.y) < 20) return i; }
  return null;
}
/** 강화 버튼은 적용 단계가 최고 단계이고 더 오를 단계가 있을 때만, 낮은 단계를 쓰는 중이면 '최고 단계로' 버튼 */
function canShowTry() { const s = SHOP.up[U.k]; return s.use === s.max && !!upNext(U.k); }
function canShowBack() { const s = SHOP.up[U.k]; return s.use < s.max; }
const say = (s, c) => { U.msg = { s, c: c || GOLD, t: G.T }; };

/* ---------- 입력 ---------- */
/** 시트가 열려 있을 때 상점의 탭은 전부 여기로 온다 */
export function upgradeTap(x, y) {
  if (U.run) return;   // 강화 연출 중에는 입력을 받지 않는다
  const L = layout();
  if (inRect(L.close, x, y) || y < L.y) { closeUpgrade(); beep(380, .05); return; }   // 닫기 · 시트 바깥(미리보기 쪽)
  const s = SHOP.up[U.k], lv = nodeAt(L, x, y);
  if (lv != null) {
    if (lv > s.max) { say('잠김', '#ff9a8a'); beep(190, .06, 'square', .05); return; }
    if (upUse(U.k, lv)) { say('Lv ' + lv + ' 적용'); beep(520 + lv * 45, .06); }
    return;
  }
  if (canShowBack() && inRect(L.btn, x, y)) { upUse(U.k, s.max); say('Lv ' + s.max + ' 적용'); beep(520 + s.max * 45, .06); return; }
  if (canShowTry() && inRect(L.btn, x, y)) {
    if (SHOP.shards < upNext(U.k).cost) { say('별 조각 부족', '#ff9a8a'); beep(190, .06, 'square', .05); return; }
    U.run = { t0: G.T, tick: -1 }; U.res = null; beep(440, .06);
  }
}

/* ---------- 진행 ---------- */
function step() {
  const dt = clamp(G.T - U.last, 0, .05); U.last = G.T;
  if (U.run) {
    const k = (G.T - U.run.t0) / CHARGE, tick = Math.floor(k * 6);
    if (tick > U.run.tick && tick < 6) { U.run.tick = tick; beep(480 + tick * 95, .045, 'triangle', .05); }   // 차오르는 틱
    if (k >= 1) finish();
  }
  if (U.shake > 0) U.shake = Math.max(0, U.shake - dt);
  for (let i = U.fx.length - 1; i >= 0; i--) {
    const p = U.fx[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2.2; p.vy = p.vy * (1 - dt * 2.2) + 90 * dt;
    if (p.t > p.l) U.fx.splice(i, 1);
  }
}
/** 충전이 끝났다: 굴려서 결과를 낸다 */
function finish() {
  const nx = upNext(U.k), r = upTry(U.k); U.run = null;
  if (r === 'ok') {
    U.res = { ok: true, lv: nx.lv, cost: nx.cost, t: G.T };
    const p = layout().node(nx.lv);
    for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), v = rnd(60, 260); U.fx.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: rnd(.5, 1.1), c: Math.random() < .35 ? '#fff' : GOLD, s: rnd(1.5, 3.2) }); }
    beep(880, .1); beep(1320, .2);
  } else if (r === 'fail') {
    U.res = { ok: false, lv: nx.lv, cost: nx.cost, t: G.T }; U.shake = .42;
    beep(170, .3, 'sawtooth', .07);
  }
}

/* ---------- 그리기 ---------- */
export function drawUpgrade() {
  step();
  const L = layout(), T = G.T, LV = UPGRADES[U.k].levels, s = SHOP.up[U.k], nx = upNext(U.k);
  const rise = clamp((T - U.open) / .18, 0, 1), oy = (1 - rise) * (1 - rise) * 60;
  const dim = g.createLinearGradient(0, L.y - 30, 0, L.y + 10); dim.addColorStop(0, 'rgba(3,4,12,0)'); dim.addColorStop(1, 'rgba(3,4,12,' + .6 * rise + ')');
  g.fillStyle = dim; g.fillRect(0, L.y - 30, V.VW, V.VH - L.y + 30);
  g.save(); g.translate(U.shake > 0 ? Math.sin(T * 70) * 7 * (U.shake / .42) : 0, oy);
  drawSheet(L); drawHeader(L, s); drawCompare(L, LV, s, nx, T); drawTrack(L, LV, s, T);
  if (canShowTry()) pushed(L.btn, 18, () => drawTry(L, nx, T)); else if (canShowBack()) pushed(L.btn, 18, () => drawBack(L, s));
  drawFx(); drawResult(L, LV, T);
  g.restore();
}

/** 시트: 짙은 남색 판 · 위쪽 금빛 테 · 위에서 내리는 은은한 빛 · 잔잔히 반짝이는 별 몇 개 */
function drawSheet(L) {
  const bg = g.createLinearGradient(0, L.y, 0, L.y + L.h); bg.addColorStop(0, '#1c2150'); bg.addColorStop(.5, '#11143a'); bg.addColorStop(1, '#080a1c');
  cut(L.x, L.y, L.w, L.h, 24); g.fillStyle = bg; g.fill();
  g.save(); g.clip();
  const sh = g.createRadialGradient(L.x + L.w / 2, L.y - 20, 8, L.x + L.w / 2, L.y - 20, L.w * .7); sh.addColorStop(0, 'rgba(255,226,122,.16)'); sh.addColorStop(1, 'rgba(255,226,122,0)');
  g.fillStyle = sh; g.fillRect(L.x, L.y, L.w, L.h);
  for (let i = 0; i < 14; i++) {
    const sx = L.x + (i * 53 % 17) / 17 * L.w, sy = L.y + 20 + (i * 37 % 13) / 13 * (L.h - 40), tw = .5 + .5 * Math.sin(G.T * (1.3 + i % 3 * .4) + i * 2.1);
    g.fillStyle = 'rgba(255,240,200,' + .25 * tw + ')'; g.beginPath(); g.arc(sx, sy, .6 + .8 * tw, 0, TAU); g.fill();
  }
  g.restore();
  const edge = g.createLinearGradient(0, L.y, 0, L.y + L.h); edge.addColorStop(0, 'rgba(255,226,122,.75)'); edge.addColorStop(.35, 'rgba(255,226,122,.22)'); edge.addColorStop(1, 'rgba(255,226,122,.08)');
  cut(L.x, L.y, L.w, L.h, 24); g.strokeStyle = edge; g.lineWidth = 1.4; g.stroke();
  cut(L.x + 3, L.y + 3, L.w - 6, L.h - 6, 21); g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.stroke();
  cut(L.x + L.w / 2 - 18, L.y + 8, 36, 4, 2); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill();
}

function drawHeader(L, s) {
  txt('글로우 강화', L.x + 22, L.y + 42, 19, '#fff', 'left', 900);
  shardIcon(L.x + 140, L.y + 36, 6); txt(String(SHOP.shards), L.x + 151, L.y + 41, 14, GOLD, 'left', 900);
  const c = L.close, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  pushed(c, 8, () => { g.fillStyle = 'rgba(255,255,255,.08)'; poly(cx, cy, 18, 6); g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.8; g.lineCap = 'butt'; g.beginPath(); g.moveTo(cx - 5, cy - 5); g.lineTo(cx + 5, cy + 5); g.moveTo(cx + 5, cy - 5); g.lineTo(cx - 5, cy + 5); g.stroke(); });
  if (U.msg && G.T - U.msg.t < 1.2) { g.globalAlpha = clamp((1.2 - (G.T - U.msg.t)) / .3, 0, 1); txt(U.msg.s, c.x - 12, L.y + 41, 13, U.msg.c, 'right', 800); g.globalAlpha = 1; }
}

/** 보석 하나: 마름모(중심 x,y · 반지름 r). on 이면 금빛으로 채우고 윗면에 빛을 얹는다 */
function gem(x, y, r, on, hi) {
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
  if (!on) { g.fillStyle = '#12142e'; g.fill(); return; }
  const gr = g.createLinearGradient(x, y - r, x, y + r); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(.5, hi ? GOLD : '#f2c14e'); gr.addColorStop(1, '#a8741c'); g.fillStyle = gr; g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .5, y - r * .5); g.lineTo(x, y); g.lineTo(x - r * .5, y - r * .5); g.closePath(); g.fill();
}

/** 단계 줄: 도달한 단계는 금빛 보석, 다음 단계는 깜빡이는 테두리, 적용 단계는 흰 고리. 후광이 붙는 단계는 큰 보석. 눌러서 적용 단계를 바꾼다 */
function drawTrack(L, LV, s, T) {
  const top = L.n - 1, run = U.run ? clamp((T - U.run.t0) / CHARGE, 0, 1) : 0, y = L.node(0).y;
  g.lineWidth = 2; g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(L.node(0).x, y); g.lineTo(L.node(top).x, y); g.stroke();
  if (s.max > 0) {
    const ln = g.createLinearGradient(L.node(0).x, 0, L.node(s.max).x, 0); ln.addColorStop(0, 'rgba(255,226,122,.25)'); ln.addColorStop(1, 'rgba(255,226,122,.8)');
    g.strokeStyle = ln; g.beginPath(); g.moveTo(L.node(0).x, y); g.lineTo(L.node(s.max).x, y); g.stroke();
  }
  if (run > 0 && s.max < top) { g.strokeStyle = GOLD; g.beginPath(); g.moveTo(L.node(s.max).x, y); g.lineTo(L.node(s.max).x + (L.node(s.max + 1).x - L.node(s.max).x) * run, y); g.stroke(); }
  for (let i = 0; i <= top; i++) {
    const p = L.node(i), reached = i <= s.max, next = i === s.max + 1, used = i === s.use, big = LV[i].aura > 0;
    const pop = U.res && U.res.ok && U.res.lv === i ? Math.max(0, 1 - (T - U.res.t) / .35) : 0, r = ((used ? 8 : 6) + (big ? 1.5 : 0)) * (1 + .5 * pop);
    if (used) { g.save(); g.shadowColor = GOLD; g.shadowBlur = 14; gem(p.x, p.y, r, true, true); g.restore(); }
    else gem(p.x, p.y, r, reached, false);
    if (!reached) {
      g.strokeStyle = next ? 'rgba(255,226,122,' + (.45 + .35 * Math.sin(T * 5)) + ')' : 'rgba(255,255,255,' + (big ? .3 : .16) + ')'; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(p.x, p.y - r); g.lineTo(p.x + r, p.y); g.lineTo(p.x, p.y + r); g.lineTo(p.x - r, p.y); g.closePath(); g.stroke();
    }
    if (used) { g.strokeStyle = '#fff'; g.lineWidth = 1.6; poly(p.x, p.y, r + 6, 4); g.stroke(); }
  }
}

/** 기체 카드: 받침대 빛 위에 떠 있는 실제 기체(장착한 꾸밈 + lv 단계 글로우). dim 은 아직 닿지 않은 단계, lit 은 충전 중 밝아지는 정도 */
function shipCard(x, y, w, h, lv, LV, T, o) {
  const cx = x + w / 2, gy = y + h - 46, L1 = LV[lv];
  cut(x, y, w, h, 18);
  const bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, o.next ? 'rgba(60,46,14,.55)' : 'rgba(34,40,86,.6)'); bg.addColorStop(1, 'rgba(6,8,22,.75)'); g.fillStyle = bg; g.fill();
  g.strokeStyle = o.next ? 'rgba(255,226,122,' + (.4 + .25 * Math.sin(T * 4)) + ')' : 'rgba(255,255,255,.14)'; g.lineWidth = 1.2; g.stroke();
  g.save(); cut(x, y, w, h, 18); g.clip();
  const pd = g.createRadialGradient(cx, gy + 4, 2, cx, gy + 4, w * .42); pd.addColorStop(0, o.next ? 'rgba(255,226,122,.32)' : 'rgba(159,216,255,.25)'); pd.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.translate(cx, gy + 4); g.scale(1, .28); g.translate(-cx, -gy - 4); g.fillStyle = pd; g.beginPath(); g.arc(cx, gy + 4, w * .42, 0, TAU); g.fill(); g.restore();
  const c = cfgFor(SHOP.eq, SHIP, lv), base = SHIPS[SHIP], sc = 2.3 / SHIP_SC[base.t], bob = Math.sin(T * 2 + (o.next ? 1.4 : 0)) * 3;
  g.save(); g.globalAlpha = o.dim ? .45 + .55 * (o.lit || 0) : 1; g.translate(cx, gy - 26 + bob); g.rotate(-Math.PI / 2);
  drawShipCos(g, base, c, T, { flame: .7, sc, flying: true, aura: (col, k) => drawAura(col, T, 34, k) }); g.restore();
  g.restore();
  txt('Lv ' + lv, cx, y + h - 22, 16, o.next ? GOLD : '#fff', 'center', 900);
  txt(L1.n, cx, y + h - 6, 11, o.next ? 'rgba(255,226,122,.75)' : 'rgba(255,255,255,.6)', 'center', 700);
  if (o.tag) { g.font = '800 10px ' + FONT; const tw = g.measureText(o.tag).width + 14; cut(x + 10, y + 10, tw, 18, 9); g.fillStyle = o.next ? 'rgba(255,226,122,.18)' : 'rgba(255,255,255,.1)'; g.fill(); txt(o.tag, x + 10 + tw / 2, y + 23, 10, o.next ? GOLD : 'rgba(255,255,255,.7)', 'center', 800); }
}

/** 가운데: 지금 단계 → 다음 단계. 끝까지 올렸거나 낮은 단계를 쓰는 중이면 지금 단계 하나만 */
function drawCompare(L, LV, s, nx, T) {
  const C = L.cmp;
  if (!canShowTry()) {
    const w = 190; shipCard(C.x + C.w / 2 - w / 2, C.y, w, C.h, s.use, LV, T, { tag: !upNext(U.k) && s.use === s.max ? 'MAX' : '적용 중' });
    return;
  }
  const gap = 34, w = (C.w - gap) / 2, run = U.run ? clamp((T - U.run.t0) / CHARGE, 0, 1) : 0, mx = C.x + C.w / 2, my = C.y + C.h / 2 - 14;
  shipCard(C.x, C.y, w, C.h, s.use, LV, T, { tag: '지금' });
  shipCard(C.x + w + gap, C.y, w, C.h, nx.lv, LV, T, { next: true, dim: true, lit: run, tag: '다음' });
  for (let i = 0; i < 3; i++) {   // 흐르는 화살표 세 개
    const ph = ((T * 1.6 + i / 3) % 1), ax = mx - 10 + ph * 20; g.globalAlpha = Math.sin(ph * Math.PI) * (run > 0 ? 1 : .7);
    g.strokeStyle = GOLD; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(ax - 4, my - 6); g.lineTo(ax + 2, my); g.lineTo(ax - 4, my + 6); g.stroke();
  }
  g.globalAlpha = 1;
  const d = LV[nx.lv].blur[1] - LV[s.use].blur[1]; txt('빛 +' + d, mx, my + 26, 11, 'rgba(255,226,122,.8)', 'center', 800);
}

/** 강화 버튼 하나: 왼쪽 '강화', 오른쪽 비용 · 성공 확률. 누르면 버튼이 충전 막대로 바뀐다 */
function drawTry(L, nx, T) {
  const B = L.btn, poor = SHOP.shards < nx.cost, my = B.y + B.h / 2;
  cut(B.x, B.y, B.w, B.h, 18);
  if (U.run) {
    const k = clamp((T - U.run.t0) / CHARGE, 0, 1); g.fillStyle = 'rgba(255,255,255,.06)'; g.fill();
    g.save(); cut(B.x, B.y, B.w, B.h, 18); g.clip(); const gr = g.createLinearGradient(B.x, 0, B.x + B.w, 0); gr.addColorStop(0, '#ffb84a'); gr.addColorStop(1, GOLD);
    g.fillStyle = gr; g.fillRect(B.x, B.y, B.w * k, B.h); g.restore(); return;
  }
  if (poor) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.stroke(); }
  else {
    const gr = g.createLinearGradient(0, B.y, 0, B.y + B.h); gr.addColorStop(0, '#ffeaa0'); gr.addColorStop(1, '#ffc94a'); g.fillStyle = gr; g.fill();
    g.save(); cut(B.x, B.y, B.w, B.h, 18); g.clip(); const sx = B.x - 80 + ((T * .6) % 1.6) / 1.6 * (B.w + 160), sh = g.createLinearGradient(sx - 40, 0, sx + 40, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.45)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(B.x, B.y, B.w, B.h); g.restore();
  }
  txt('강화', B.x + 26, my + 7, 20, poor ? 'rgba(255,255,255,.4)' : INK, 'left', 900);
  const ps = '성공 ' + Math.round(nx.p * 100) + '%'; g.font = '900 13px ' + FONT; const pw = g.measureText(ps).width + 20, px = B.x + B.w - 14 - pw;
  cut(px, my - 13, pw, 26, 13); g.fillStyle = poor ? 'rgba(255,255,255,.08)' : 'rgba(29,22,6,.16)'; g.fill();
  txt(ps, px + pw / 2, my + 5, 13, poor ? 'rgba(255,255,255,.55)' : INK, 'center', 900);
  const cs = String(nx.cost); g.font = '900 17px ' + FONT; const cw = g.measureText(cs).width, cx = px - 12;
  txt(cs, cx, my + 6, 17, poor ? '#ff8a7a' : INK, 'right', 900); shardIcon(cx - cw - 10, my, 6.5, poor ? null : INK);
}

/** 낮은 단계를 쓰는 중: 같은 자리에 최고 단계로 돌아가는 버튼 */
function drawBack(L, s) {
  const B = L.btn; cut(B.x, B.y, B.w, B.h, 18); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill(); g.strokeStyle = 'rgba(255,226,122,.45)'; g.lineWidth = 1.2; g.stroke();
  txt('최고 단계 Lv ' + s.max + ' 적용', B.x + B.w / 2, B.y + B.h / 2 + 6, 17, GOLD, 'center', 900);
}

function drawFx() {
  if (!U.fx.length) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const p of U.fx) { g.globalAlpha = 1 - p.t / p.l; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); }
  g.restore();
}

/** 결과: 성공 금빛 / 실패 붉은 띠. 글자는 한 줄 */
function drawResult(L, LV, T) {
  const R = U.res; if (!R) return;
  const e = T - R.t; if (e > SHOW) return;
  const a = clamp((SHOW - e) / .35, 0, 1), sc = 1 + .2 * Math.max(0, 1 - e / .22), cx = L.x + L.w / 2, cy = L.cmp.y + 50;
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(sc, sc);
  cut(-110, -24, 220, 48, 16); g.fillStyle = R.ok ? 'rgba(40,32,8,.95)' : 'rgba(44,12,14,.95)'; g.fill(); g.strokeStyle = R.ok ? GOLD : '#ff7a6a'; g.lineWidth = 1.6; g.stroke();
  txt(R.ok ? '성공  Lv ' + R.lv : '실패', 0, 7, 20, R.ok ? GOLD : '#ff8a7a', 'center', 900);
  g.restore();
}
