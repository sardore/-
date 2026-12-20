import { angularSpeed, fieldPhysics, trace, measureFlight } from './trajectory.js';
/* 디버그/자동 테스트용 훅 (window.__dbg) + 단순 봇. 게임 로직은 건드리지 않고 공개 함수만 쓴다. */
import { G, foe } from './state.js';
import { BOSSES, bossSlot } from './data.js';
import { SHIPS } from './ships.js';
import { curDef, capOf, spd, shipR, o2max } from './stats.js';
import { step } from './game.js';
import { draw } from './draw.js';
import { pointerDown, pointerUp } from './input.js';
import { pressStart, pressEnd } from './player.js';
import { choose, evolveTo } from './progress.js';
import { taint, auto } from './util.js';
import { forceTele, bossTurn, inZone } from './boss-attacks.js';
import { escapeNext } from './escape.js';
import { sooted } from './star-skills.js';
import { twinBlocked } from './twin.js';
import { place } from './boss-zones.js';
import { knock } from './ops-knock.js';
import { SHOP, buy, equip, settleRun, grantShards } from './shop.js';
import { ITEMS } from './shop-data.js';
import { openShop, previewItem } from './shop-ui.js';

/** 맵이 밀려나는 보스전에서 서 있는 행성이 낮으면 갈아탈 위쪽 행성을 돌려준다(없으면 null) */
function climbTarget() {
  const s = G.ship, p = s.p, K = G.w / 420, b = G.boss;
  if (!b || b.state !== 'fight' || p.y <= G.arenaBot - 190 * K) return null;
  let bp = null;
  for (const q of G.planets) {
    if (q === p || q.dead || q.ghost || q.y > p.y - 40 * K || p.y - q.y > 300 * K || q.y < G.arenaTop + b.R * 1.2 + 90 * K) continue;
    if (!bp || q.y < bp.y) bp = q;
  }
  return bp;
}

/* 비행 중 기체에 걸리는 바깥 힘(지대 기류·끌어당김)을 재 두었다가 비행 길을 포물선으로 내다본다 */
const acc = { x: 0, y: 0 };
let prevV = null;
function senseAcc() {
  const s = G.ship;
  if (s.mode !== 'free' || G.boss || s.boost > 1.01 || s.bumped || s.net) { prevV = null; return; }
  if (prevV && G.T > prevV.T) { const dt = G.T - prevV.T, k = Math.min(1, dt * 4); acc.x += ((s.vx - prevV.x) / dt - acc.x) * k; acc.y += ((s.vy - prevV.y) / dt - acc.y) * k; }
  prevV = { x: s.vx, y: s.vy, T: G.T };
}
/** 지금 떠날 때 τ 초 뒤 자리 */
function flyAt(hx, hy, t) { const s = G.ship, v = spd(); return [s.x + hx * v * t + acc.x * t * t / 2, s.y + hy * v * t + acc.y * t * t / 2]; }
/** 지금 떠나면 처음 붙잡힐 행성(붙잡을 수 없는 행성은 지나친다). 블랙홀에 먼저 닿거나 산소가 떨어지기 전에 못 닿으면 null */
function flyHit(hx, hy) {
  if (fieldPhysics()) return trace(G.ship);
  const s = G.ship, T = o2max() * .85;
  for (let t = .05; t <= T; t += .05) {
    const [x, y] = flyAt(hx, hy, t);
    for (const h of G.holes) if (Math.hypot(h.x - x, h.y - y) < h.r + 40) return null;
    for (const q of G.planets) if (q !== s.p && !q.dead && !q.ghost && !sooted(q) && !twinBlocked(q) && Math.hypot(q.x - x, q.y - y) < capOf(q) * .7) return q;
  }
  return null;
}

/** 지금 발사하면 목표(탈출 행성·갈아탈 행성·보스, 아니면 처음 닿을 위쪽 행성)에 닿을 정렬인가 */
function aimed() {
  const s = G.ship, p = s.p, hx = -Math.sin(s.a) * s.dir, hy = Math.cos(s.a) * s.dir;
  let tx, ty, tr;
  const cl = climbTarget(), en = escapeNext();
  if (en) { tx = en.x; ty = en.y; tr = capOf(en) * .5; }
  else if (G.boss && G.boss.esc && G.boss.esc.ph === 'run') return false;
  else if (cl) { tx = cl.x; ty = cl.y; tr = capOf(cl) * .5; }
  else if (G.boss) { tx = G.boss.x; ty = G.boss.y; tr = G.boss.R + 2; }
  else { const q = flyHit(hx, hy); return !!q && q.y < p.y - 20 && !nextBlast(q); }   // 위로 나아가는 행성이면 본 행성이어도 간다(못 닿을 미방문 행성만 노리다 갇히지 않게). 내리자마자 터질 예고가 걸린 행성은 피한다
  const dx = tx - s.x, dy = ty - s.y, tp = dx * hx + dy * hy, perp = Math.abs(dx * hy - dy * hx);
  return (tp > 0 && perp < tr) || s.r < p.R + 13;
}

/** 행성 q(둘로 나뉘었으면 그 거울 짝도)의 궤도가 다음 착지에 터질 예고(남은 턴 1)나 지금 차오르는 존 안에 드는가: 사람은 그런 행성에 내리지 않는다 */
function nextBlast(q) {
  const f = foe(); if (!f || (f.state !== 'fight' && !f.pre)) return false;   // 가는 길(미리 나온 보스)도 예고를 미리 그린다
  const ro = capOf(q) * .6, pts = [];
  for (const sx of G.twin ? [q.x, G.w - q.x] : [q.x]) { pts.push({ x: sx, y: q.y }); for (const rr of [ro, capOf(q)]) for (let i = 0; i < 12; i++) pts.push({ x: sx + Math.cos(i * Math.PI / 6) * rr, y: q.y + Math.sin(i * Math.PI / 6) * rr }); }   // 궤도 안쪽·바깥쪽 둘 다
  for (const a of f.q) {
    if (a.t > 1) continue;
    const shapes = a.zones ? a.zones.map(z => place(z, f)) : a.zs ? a.zs.map(z => ({ shape: 'c', x: z.x, y: z.y, r: z.r })) : [];
    if (shapes.some(h => pts.some(pt => inZone(h, pt)))) return true;
  }
  for (const h of G.haz) if (h.k === 'zone' && h.t < h.delay + h.fuse + h.blast && pts.some(pt => inZone(h, pt))) return true;   // 이미 차오르는 예고가 덮은 행성에도 내리지 않는다
  return false;
}

/* ---------- 봇의 피하기: 지금 머무를 때와 지금 떠날 때의 앞으로 1.2초 자리를 예고 범위(존)·날아오는 것과 맞대 본다 ---------- */
const LOOK = 1.2, LOOK_DT = .1, STUCK = 6;   // 내다보는 시간 · 간격 · 한 행성에 이만큼 머물면 위로 아무렇게나 떠난다
/** τ 초 뒤 (x, y) 가 맞는 자리인가: 터지는 시간대의 존, 곧게 날아오는 것(속도가 있는 위험) */
function danger(x, y, tau) {
  if (G.twin && dangerAt(G.w - x, y, tau)) return true;   // 둘로 나뉘었으면 거울 쪽 기체도 본다(twin.js)
  return dangerAt(x, y, tau);
}
/** 사람 반응 시간 흉내(BOT.rt 초): 막 나타난 예고는 아직 못 본 것으로 친다 */
export const BOT = { rt: 0 };
function dangerAt(x, y, tau) {
  const pad = shipR() * .6 + 6;
  for (const h of G.haz) {
    if (h.out != null || h.t < BOT.rt) continue;
    if (h.k === 'zone') { const t1 = h.delay + h.fuse, t2 = t1 + h.blast, at = h.t + tau; if (at >= t1 - .08 && at <= t2 && inZone(h, { x, y })) return true; }
    else if (h.x != null && (h.vx || h.vy)) { if (Math.hypot(h.x + h.vx * tau - x, h.y + h.vy * tau - y) < (h.r || 10) + pad) return true; }
  }
  for (const h of G.holes) if (Math.hypot(h.x - x, h.y - y) < h.r + pad + 30) return true;   // 블랙홀은 끌어당기니 넉넉히

  return false;
}
/** 길 f(τ) → [x, y] 가 위험해지는 첫 시각(없으면 0) */
function riskOf(f) { for (let t = LOOK_DT; t <= LOOK + 1e-6; t += LOOK_DT) { const [x, y] = f(t); if (danger(x, y, t)) return t; } return 0; }
/** 머무를 때의 길(궤도를 지금 빠르기로 돈다)과 지금 떠날 때의 길(접선으로 곧게) */
function paths() {
  const s = G.ship, p = s.p, w = angularSpeed(s), v = spd();
  const hx = -Math.sin(s.a) * s.dir, hy = Math.cos(s.a) * s.dir;
  return { stay: t => { const a = s.a + s.dir * w * t; return [p.x + Math.cos(a) * s.r, p.y + Math.sin(a) * s.r]; }, go: t => G.boss ? [s.x + hx * v * t, s.y + hy * v * t] : flyAt(hx, hy, t), hy };
}
let stuckP = null, stuckT = 0;
const launch = () => { pressStart(); if (G.ship.charging) pressEnd(); };

/** 한 프레임 분량의 봇 입력. 돌격 기체는 보스전에서 차지가 찬 뒤 정렬되면 놓는다 */
function botAct() {
  const s = G.ship;
  if (G.st === 'title' || G.st === 'map') { pointerDown(0, 0, true); return; }
  if (G.st === 'pick') { if (G.pickT > .5) choose(0); return; }
  if (G.st === 'clear' && G.clearT > 1) { pointerDown(0, 0, true); return; }   // 보상창은 줄이 다 나온 뒤에만 넘어간다
  if (G.st === 'dead' && G.deadT > .8) { pointerDown(0, 0, true); return; }
  senseAcc();
  if (G.st !== 'play' || s.mode !== 'orb') { stuckP = null; return; }
  if (G.boss && G.boss.state !== 'fight') return;
  if (stuckP !== s.p) { stuckP = s.p; stuckT = G.T; }
  const P = paths(), rs = riskOf(P.stay), rg = riskOf(P.go);
  if (rs && !rg) { if (s.charging) pressEnd(); else launch(); return; }   // 머무르면 맞고 떠나면 안 맞는다: 바로 떠난다
  if (rg && !rs) return;   // 떠나면 맞는다: 기다린다(차지 중이면 들고 있는다)
  if (G.T - stuckT > STUCK && P.hy < -.5) { if (s.charging) pressEnd(); else launch(); return; }   // 오래 갇혔다: 위로 향할 때 떠난다
  if (s.charging) { if (aimed() && (s.charge > .7 || !G.boss)) pressEnd(); return; }
  if (curDef().dash && G.boss && !climbTarget()) { pressStart(); return; }   // 보스전: 먼저 차지를 시작해 두고 정렬을 기다린다 (갈아탈 때는 차지 없이 바로)
  if (aimed()) { pressStart(); if (s.charging) pressEnd(); }
}

export function installDebug() {
  const api = {
    G, measureFlight,
    get: () => ({
      st: G.st, score: G.score, hops: G.hops, combo: G.combo, mode: G.ship.mode, stats: Object.assign({}, G.stats), tier: G.tier, shipId: G.shipId,
      biome: G.biome, kills: G.kills, bo2: G.bo2, nextBi: G.nextBi, vz: +G.vz.toFixed(2),
      boss: G.boss && { n: G.boss.d.n, hp: G.boss.hp, max: G.boss.max, state: G.boss.state, turn: G.boss.turn, q: G.boss.q.map(a => a.k + a.t), phase: G.boss.phase, stage: G.boss.stage },
      haz: G.haz.length
    }),
    /** 지정한 보스(BOSSES 인덱스)와 바로 싸운다 */
    jump(bi) { if (G.st === 'title') G.st = 'play'; const sl = bossSlot(bi); G.node = sl.node; G.kills = sl.kills; G.nextBi = bi; G.hops = Math.max(G.hops, 1); G.nextBoss = 0; },
    sim(sec, o) { o = o || {}; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { if (!o.nobot) botAct(); step(1 / 60); if (o.draw && i % o.draw === 0) draw(); } return this.get(); },
    draw: () => draw(),
    set(o) { if (o.hp != null && G.boss) G.boss.hp = o.hp; if (o.o2 != null) G.bo2 = o.o2; if (o.shield != null) G.stats.shield = o.shield; if (o.hops != null) G.hops = o.hops; if (o.stats) Object.assign(G.stats, o.stats); },
    ev: () => ({ freeze: G.freeze, ts: G.ts, shake: G.shake, zoom: G.zoom, flashA: G.flashA }),
    /** 지정한 단계까지 진화시킨다. path 는 각 단계에서 고를 후보 번호 */
    tier(n, path) { path = path || [0, 0, 0]; while (G.tier < n) { const o = SHIPS[SHIPS[G.shipId].kids[path[G.tier - 1] || 0]]; if (!o) break; evolveTo(o); } },
    ship: () => ({ tier: G.tier, shipId: G.shipId, stats: Object.assign({}, G.stats), nextOffer: G.nextOffer, dash: curDef().dash }),
    atk: (k, t) => forceTele(k, t), turn: () => bossTurn(), knock: (nx, ny, mul) => knock(nx, ny, mul),
    down: () => pressStart(), up: () => pressEnd(), tapDown: () => pointerDown(0, 0, true), tapUp: () => pointerUp(),
    /** 상점 테스트: give(n) 별 조각 지급 · own(id) 공짜로 보유+장착 · open() 상점 열기 · settle() 정산 */
    shop: { SHOP, give: n => grantShards(n), own: (id, t) => { SHOP.own[id] = 1; equip(ITEMS[id], t); }, buy: id => buy(ITEMS[id]), open: openShop, preview: previewItem, settle: settleRun },
    bot: botAct, BOT, BOSSES
  };
  // 테스트 봇·자동 검사용. 손대는 순간 그 판의 기록은 저장하지 않는다(콘솔로 별 조각을 넣고 저장하는 길을 막는다)
  if (auto()) Object.defineProperty(window, '__dbg', { get() { taint(); return api; }, configurable: false });   // 자동 검사 브라우저에만 연다
}
