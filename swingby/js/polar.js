/* 북극성 항구(MAP '9', 지대 harbor): 밝음·어둠 행성과 북극성(BOSSES 의 pole)의 세 번 만남. 그리기는 draw-polar.js
 *
 * 밝음·어둠 행성: 빙결 항로의 얼음 조각 행성(zone-gim.js shard) 장치를 그대로 쓴다(p.gm.k === 'shard', 잔해 구름 ↔ 행성).
 *   지대의 일반 행성은 GIM.pole.p 확률로 밝음(0)·어둠(1) 중 하나가 되고, 만들어지는 차례대로 번갈아 색이 정해진다.
 *   밝은 행성에 앉으면 어두운 행성이 모두 살아나고, 앉은 행성을 뺀 밝은 행성은 다시 잔해가 된다. 어두운 행성은 그 반대.
 *   아무 색에도 앉지 않았을 때(G.pole.cur == null)는 둘 다 살아 있다. 색 없는 항구 행성(가스·소행성·평범한 행성)은 늘 그대로다.
 *   기체 둘레 GIM.pole.reach 안의 행성만 눈앞에서 모이고 흩어지고, 먼 행성은 바로 바뀐다.
 *
 * 북극성은 이 스테이지의 유일한 보스로 세 번 만난다(MAP 의 boss [30,30,30], BOSSES 의 enc).
 *   1번째: 체력이 절반이 되면 위로 달아난다(startFlee) → 다음 보스까지 흑백의 극야(bw): 화면이 흑과 백으로만 갈리고,
 *          빛은 기체의 등불 · 밝은 행성 · 하늘에서 내려와 좌우로 훑는 북극성의 등대 빛뿐이다(draw-polar.js polarNight).
 *   2번째: 더 강한 패턴(enc[1]). 절반에서 다시 위로 올라가 다음 보스까지 항로에 개입한다(mid):
 *          화면 위에 머물며 왼쪽·오른쪽 가장자리를 세로로 길게 태우는 북극광(닿으면 추락)을 쏘고(그래서 행성은 가운데로만 놓인다),
 *          사이사이 별똥 낙하(앞쪽 행성을 노린 예고 원, 맞으면 궤도에서 튕겨 나가고 밝음·어둠 행성은 잠깐 잔해가 된다)와
 *          극 반전(밝음·어둠이 잠깐 뒤집힌다)을 건다.
 *   3번째: 끝까지 싸운다(enc[2]). */
import { G } from './state.js';
import { rnd, clamp, PI, TAU, pickOf, smooth } from './util.js';
import { GIM } from './data.js';
import { fs, shipR, spd } from './stats.js';
import { viewTop, arenaH } from './camera.js';
import { flingShip } from './impact.js';
import { burst, sparks, ringFx, shakeAdd, flashScreen, punch, slowmo, toast } from './fx.js';
import { beep, thump, noise, sweep, vibe } from './audio.js';
import { die } from './death.js';

/** 밝음·어둠 행성의 색(hue) · 항로 개입 수치
 *  beam  북극광: w 가장자리에서 태우는 폭(필드 폭 배수) · warn 예고 · on 지속 · gap 다음 광선까지 · both 양쪽 동시 확률 · from 개입이 시작되고 몇 행성 뒤부터
 *  fall  별똥 낙하: n 개수 · r 반지름 · fuse 예고 · blast 폭발 · stun 맞은 밝음·어둠 행성이 잔해로 있는 시간
 *  flip  극 반전: warn 예고 · dur 뒤집혀 있는 시간
 *  pat   패턴 사이 간격 */
export const POLE = {
  hue: [48, 268],
  beam: { w: .15, warn: 1.4, on: 3.3, gap: [3.8, 5.6], both: .35, from: 1 },
  fall: { n: [2, 3], r: 46, fuse: 1.6, blast: .35, stun: 3.2, reach: 520 },
  flip: { warn: 1.9, dur: 4.6 },
  pat: [5.5, 7.5],
  flee: { shake: .55, rise: 1.75, end: 2.5 }
};

function fresh() {
  return { cur: null, free: false, alt: 0, bw: false, bwA: 0, mid: false, midA: 0, hop0: 0, bt: 3, pt: 5, beams: [], falls: [], flip: null, flipWarn: 0, flipBack: null, lastPat: '', t: 0 };
}
/** 이 판의 북극성 항구 상태(처음 부를 때 만든다) */
export const pole = () => G.pole || (G.pole = fresh());
export const isPole = p => !!(p && p.gm && p.gm.k === 'shard' && p.gm.pole != null);

/* ---------- 밝음·어둠 행성 ---------- */
/** 살고 죽는 규칙이 따르는 색: 거울 짝(eagle.js)은 보이는 색(pole)이 서로 반대지만 같은 열쇠(key)로 함께 살고 죽는다 */
const keyOf = m => m.key ?? m.pole;
/** 이 행성이 지금 살아 있어야 하는가 */
function wantOf(p) {
  const P = G.pole, m = p.gm, s = G.ship;
  if (s && s.mode === 'orb' && (s.p === p || s.p === p.mir)) return true;   // 서 있는 행성(둘로 나뉘었으면 그 거울 짝도)은 늘 남는다
  if (m.stun > 0) return false;
  return P.cur == null || keyOf(m) !== P.cur;
}
/** 행성에 밝음·어둠 색 k 를 붙인다. key 는 규칙이 따르는 색(없으면 k) */
function setPole(p, k, key = k) {
  p.gm = { k: 'shard', pole: k, key, a: 1, on: false, out: 0, w: true, stun: 0 };
  p.hue = POLE.hue[k]; p.brittle = false; delete p.geo;
  const on = wantOf(p); p.gm.a = on ? 1 : 0; p.gm.w = on; p.ghost = !on;
}
/** 방금 만든 지대 행성(placeGim 이 평범한 행성만 넘긴다)에 색을 붙인다 */
export function assignPole(p) {
  const P = pole(), c = GIM.pole;
  if (G.genI < c.from || Math.random() >= c.p) return;
  const k = P.alt; P.alt ^= 1;
  setPole(p, k);
}
/** 거울 짝(L 과 그 짝 L.mir, eagle.js)에 색을 붙인다: 왼쪽은 k, 거울 건너편은 반대색으로 보이고 규칙은 둘 다 k 를 따른다.
 *  두 기체가 각자 자기 쪽 색으로 같은 규칙을 따르니 양쪽이 늘 함께 살고 죽는다 */
export function polePair(L) {
  const P = pole(), k = P.alt; P.alt ^= 1;
  setPole(L, k); setPole(L.mir, 1 - k, k);
}
/** 기체가 행성 p 에 앉았다: 그 색의 반대가 살아나고 같은 색은 잔해가 된다 */
export function poleLand(p) {
  const P = G.pole; if (!P) return;
  if (!isPole(p)) { if (P.free && !p.dead) P.cur = null; return; }   // free(정해진 항로의 색 짝, eagle.js): 색 없는 행성에 앉으면 둘 다 살아난다 — 건너뛰거나 보스전을 지나도 앞길이 잔해로 막히지 않는다
  P.flipBack = null;
  if (P.cur === keyOf(p.gm)) return;
  P.cur = keyOf(p.gm);
  const bright = p.gm.pole === 0;
  ringFx(p.x, p.y, bright ? 'rgba(255,240,190,.95)' : 'rgba(190,150,255,.95)', p.R, p.R + 150 * fs(), .55, 4);
  if (bright) { beep(1568, .16, 'sine', .06); beep(2093, .22, 'triangle', .04); sweep(700, 1700, .35, .05, 'triangle'); }
  else { beep(196, .3, 'sine', .08); thump(90, 40, .35, .22); sweep(600, 160, .4, .05, 'sawtooth'); }
}
/** 한 프레임: 모이고 흩어진다 */
export function poleStep(p, m, dt) {
  if (m.stun > 0) m.stun -= dt;
  const want = wantOf(p), c = GIM.pole, near = Math.abs(p.y - G.ship.y) < c.reach * fs();
  if (want !== m.w) {   // 바뀌는 순간: 살아나면 빛 고리, 잔해가 되면 파편
    m.w = want;
    if (near) {
      if (want) ringFx(p.x, p.y, m.pole ? 'rgba(180,140,255,.8)' : 'rgba(255,236,170,.85)', p.R * .6, p.R * 2, .45, 3);
      else { burst(p.x, p.y, m.pole ? '#9a7aff' : '#ffe6a0', 12, 170); if (m.pole) sparks(p.x, p.y, '#2a1050', 8, 200, rnd(0, TAU), PI); }
    }
  }
  const k = near ? dt / (c.dur * (want ? 1 : .75)) : 1;
  m.a = want ? Math.min(1, m.a + k) : Math.max(0, m.a - k);
  p.ghost = m.a < .8;
}

/* ---------- 북극성의 퇴각(1·2번째 만남) ---------- */
/** 체력 절반: 보스가 떨다가 위로 솟아 사라진다. 공격은 모두 거둔다 */
export function startFlee(b) {
  b.state = 'flee'; b.st = 0; b.q = []; b.fled = true; b.fx0 = b.x; b.fy0 = b.y; b.sv = 0;
  G.haz = []; G.casts = [];
  const second = b.enc > 0;
  G.banner = second
    ? { t: 0, dur: 2.6, a: '북극성이 하늘로 오른다', b: '북극광이 항로를 덮친다', c: '#fff3c0', sub: '가장자리의 빛기둥을 피해 가운데로' }
    : { t: 0, dur: 2.6, a: '북극성이 달아난다', b: '빛이 사라진 항로 — 극야', c: '#f4f4f4', sub: '밝은 별과 등대 빛을 따라가라' };
  flashScreen(.6, '#fffbe8'); slowmo(.4, 1); shakeAdd(14); punch(.06); vibe([40, 30, 120]);
  sweep(180, 1600, 2, .12, 'triangle'); thump(60, 24, 1.2, .4); noise(1.6, .2, 4000, 300);
}
/** 퇴각 한 프레임(b.st 는 updateBoss 가 올린다). 다 사라졌으면 true */
export function stepFlee(b, dt) {
  const F = POLE.flee, t = b.st, fk = fs();
  if (t < F.shake) { b.x = b.fx0 + rnd(-3, 3) * fk * (t / F.shake); b.y = b.fy0 + rnd(-3, 3) * fk; }
  else {
    const f = clamp((t - F.shake) / F.rise, 0, 1);
    b.x = b.fx0 + (G.w / 2 - b.fx0) * smooth(Math.min(1, f * 2));
    b.y = b.fy0 - f * f * f * arenaH() * 1.5;
    if (!b.whoosh) { b.whoosh = true; sweep(300, 2400, 1, .1); noise(1, .18, 6000, 600); }
    const n = Math.random() < dt * 70 ? 2 : 0;
    for (let i = 0; i < n; i++) G.parts.push({ x: b.x + rnd(-.5, .5) * b.R, y: b.y + b.R * rnd(.2, 1), vx: rnd(-30, 30), vy: rnd(60, 240), t: 0, l: rnd(.5, 1), c: Math.random() < .5 ? '#fffbe0' : '#ffe08a', s: rnd(2, 3.5) * fk });
  }
  return t > F.end;
}
/** 퇴각한 보스전이 끝났다: 다음 보스까지의 구간을 바꾼다 */
export function poleAfterFlee(b) {
  const P = pole();
  if (b.enc === 0) P.bw = true;
  else { P.mid = true; P.hop0 = G.hops; P.bt = 2.5; P.pt = 6.5; }
}
/** 보스전이 시작된다: 구간 효과를 거둔다(흑백·개입은 서서히 걷힌다) */
export function poleBossStart() {
  const P = G.pole; if (!P) return;
  P.bw = false; P.mid = false; P.beams = []; P.falls = []; P.flipWarn = 0;
  if (P.flipBack) { P.cur = P.flipBack.from; P.flipBack = null; }
}

/* ---------- 항로 개입(2번째 퇴각 뒤) ---------- */
/** 북극광이 덮는 폭(월드) */
export const beamW = () => G.w * POLE.beam.w;
/** 개입 중에 새로 만드는 행성은 북극광이 닿지 않게 가운데로 모은다(포획 범위까지 비켜 둔다) */
export function poleClamp(p) {
  const P = G.pole; if (!P || !P.mid) return;
  const lo = beamW() + p.cap + 16 * fs(), hi = G.w - lo, x0 = p.x;
  p.x = lo < hi ? clamp(G.w / 2 + (p.x - G.w / 2) * (hi - lo) / G.w * 1.4, lo, hi) : G.w / 2;
  if (p.drift) { p.drift.x0 += p.x - x0; p.drift.amp = Math.max(0, Math.min(p.drift.amp, p.x - lo, hi - p.x)); }
}
/** 매 프레임(보스전 중에도 불러서 흑백·개입이 서서히 걷히게 한다) */
export function poleUpdate(dt) {
  const P = G.pole; if (!P) return;
  P.t += dt;
  const bwOn = P.bw && !G.boss, midOn = P.mid && !G.boss;
  P.bwA = bwOn ? Math.min(1, P.bwA + dt * .7) : Math.max(0, P.bwA - dt * 1.4);
  P.midA = midOn ? Math.min(1, P.midA + dt * .8) : Math.max(0, P.midA - dt * 1.6);
  if (P.flipBack && (P.flipBack.t -= dt) <= 0) {   // 극 반전이 풀린다(그 사이 다른 색에 앉았으면 이미 풀렸다)
    if (P.cur === P.flipBack.to) { P.cur = P.flipBack.from; sweep(1200, 400, .4, .05, 'triangle'); }
    P.flipBack = null;
  }
  if (!midOn || G.st !== 'play') return;
  beamsStep(P, dt);
  fallsStep(P, dt);
  if (P.flipWarn > 0 && (P.flipWarn -= dt) <= 0) doFlip(P);
  if ((P.pt -= dt) <= 0 && G.hops >= P.hop0 + 1) castPattern(P);
}

function beamsStep(P, dt) {
  const B = POLE.beam, s = G.ship;
  for (const m of P.beams) {
    m.t += dt;
    if (m.st === 'warn' && m.t >= B.warn) { m.st = 'on'; m.t = 0; thump(50, 30, .8, .45); noise(1.2, .25, 2600, 200); shakeAdd(9); flashScreen(.18, '#fff6d0'); }
    else if (m.st === 'on' && m.t >= B.on) { m.st = 'off'; m.t = 0; }
  }
  P.beams = P.beams.filter(m => m.st !== 'off');
  if (!P.beams.length && (P.bt -= dt) <= 0 && G.hops >= P.hop0 + B.from) {
    const sides = Math.random() < B.both ? [-1, 1] : [pickOf([-1, 1])];
    for (const sd of sides) P.beams.push({ sd, st: 'warn', t: 0 });
    P.bt = rnd(...B.gap);
    sweep(120, 900, B.warn, .07, 'sawtooth'); beep(880, .1, 'square', .05);
  }
  if (s.inv > 0 || s.grace > 0) return;
  const w = beamW(), r = shipR() * .5;
  for (const m of P.beams) if (m.st === 'on' && (m.sd < 0 ? s.x < w + r : s.x > G.w - w - r)) {
    burst(s.x, s.y, '#fff6d0', 30, 300); sparks(s.x, s.y, '#ffffff', 20, 420, m.sd < 0 ? 0 : PI, .7);
    die('북극광에 휩쓸림'); return;
  }
}

function castPattern(P) {
  const k = P.cur != null && P.lastPat !== 'flip' && Math.random() < .45 ? 'flip' : 'fall';
  P.lastPat = k; P.pt = rnd(...POLE.pat);
  if (k === 'flip') { P.flipWarn = POLE.flip.warn; sweep(400, 1400, POLE.flip.warn, .06, 'triangle'); beep(660, .12, 'square', .05); toast('극 반전 — 밝음과 어둠이 뒤집힌다', '#e8e0ff'); return; }
  const F = POLE.fall, s = G.ship, fk = fs(), base = s.mode === 'orb' ? s.p : null;
  const ahead = G.planets.filter(p => !p.dead && p !== base && p.y < s.y + 40 * fk && s.y - p.y < F.reach * fk && p.y > viewTop() - 40 * fk);
  const tg = ahead.sort(() => Math.random() - .5).slice(0, Math.round(rnd(...F.n)));
  if (base && Math.random() < .5) tg.push(base);
  if (!tg.length) { P.pt = 1.5; return; }
  for (const [i, p] of tg.entries()) P.falls.push({ x: p.x + rnd(-.3, .3) * p.R, y: p.y + rnd(-.3, .3) * p.R, r: F.r * fk, p, t: -i * .22, hit: false });
  beep(990, .1, 'square', .05); sweep(1800, 500, .6, .05);
}
function fallsStep(P, dt) {
  const F = POLE.fall, s = G.ship;
  for (const f of P.falls) {
    f.t += dt;
    if (!f.hit && f.t >= F.fuse) {
      f.hit = true;
      burst(f.x, f.y, '#fff6d0', 22, 280); burst(f.x, f.y, '#ffd060', 12, 200); ringFx(f.x, f.y, '#fff', f.r * .3, f.r * 1.4, .4, 4);
      thump(80, 30, .4, .35); noise(.5, .25, 3000, 200); shakeAdd(6);
      if (isPole(f.p) && !(s.mode === 'orb' && s.p === f.p)) f.p.gm.stun = F.stun;   // 맞은 밝음·어둠 행성은 잠깐 잔해가 된다
      const dx = s.x - f.x, dy = s.y - f.y, d = Math.hypot(dx, dy) || 1;
      if (d < f.r + shipR() * .6 && !(s.inv > 0)) {   // 궤도에서 튕겨 나간다: 바깥(가운데 쪽)으로
        const v = spd() * .95, nx = dx / d, ny = dy / d, cx = G.w / 2 - s.x, side = Math.sign(cx) || 1;
        flingShip((nx * .6 + side * .4) * v, (ny * .6 - .4) * v);
        s.inv = Math.max(s.inv || 0, .6);
        flashScreen(.25, '#fff2b0'); punch(.04); vibe(40); beep(220, .14, 'sawtooth', .07);
      }
    }
  }
  P.falls = P.falls.filter(f => f.t < F.fuse + F.blast + .5);
}
function doFlip(P) {
  if (P.cur == null) return;
  const from = P.cur; P.cur = 1 - from; P.flipBack = { from, to: P.cur, t: POLE.flip.dur };
  flashScreen(.4, '#ffffff'); shakeAdd(8); thump(70, 30, .6, .35); sweep(1500, 300, .5, .08, 'triangle'); vibe([30, 30, 60]);
}
/** 극 반전이 남은 비율(그리기용, 0~1) */
export const flipLeft = () => { const P = G.pole; return P && P.flipBack ? P.flipBack.t / POLE.flip.dur : 0; };
