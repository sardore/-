/* 독수리 성운(M16): 항로가 정해진 순서(EAGLE.route)로 이어진다.
 *   norm  평범한 행성 n 개(world.js 의 지형 패턴 그대로)
 *   split 가운데 선 위의 붉은 이중 웜홀 → 맵 가운데 선을 경계로 거울 짝 행성 n 쌍(twin.js 의 둘째 기체가 짝을 탄다).
 *         pre 번째 짝에 닿으면 다음 보스가 길 중간에 미리 나온다
 *   merge 가운데 선 위의 보라 웜홀: 두 기체가 같이 빨려 들어 하나로 합쳐지고 곧장 위로 쏘아진다
 *   boss  여기 닿으면 보스전
 * 미리 나온 보스(G.pre)는 화면 위쪽을 따라 오가며 보스전과 같은 규칙(착지 한 번이 한 턴)으로 공격한다. 보스전이 아니라 산소가
 * 거의 없어(EAGLE.pre.o2) 맞으면 사실상 끝이다 — 둘 중 하나만 맞아 넉백으로 대칭이 깨지는 일을 막는 장치이기도 하다.
 * 공격은 두 기체 어느 쪽이든 맞히므로(대칭이 아니다) 양쪽을 다 봐야 한다. 이때 깎은 체력은 보스전에 그대로 남는다(G.preDmg). */
import { G } from './state.js';
import { rnd, clamp, PI, TAU } from './util.js';
import { fs, shipR, gearTier } from './stats.js';
import { MAP, BOSSES, nodeBosses } from './data.js';
import { viewTop, viewBot } from './camera.js';
import { mkPlanet } from './planets.js';
import { aimAt, SPECIAL } from './special.js';
import { addStars } from './scatter.js';
import { midX, mirX, shipViews, toPrime } from './twin.js';
import { queueAttack, bossTurn, updateHaz } from './boss-attacks.js';
import { bossHp } from './boss-arena.js';
import { impactDamage, bounceShip, standoff, bounceSpeed } from './impact.js';
import { beep, thump, noise, vibe } from './audio.js';
import { burst, sparks, ringFx, hitstop, shakeAdd, flashScreen, punch } from './fx.js';

export const EAGLE = {
  /** 보스마다(그 스테이지의 몇 번째 보스인가) 앞 구간의 순서. split 의 셋째 값은 보스가 미리 나오는 짝 번호(0부터) */
  route: [
    [['norm', 5], ['split', 9, 3], ['merge'], ['norm', 2], ['boss']],
    [['norm', 4], ['split', 7, 2], ['merge'], ['norm', 3], ['split', 10, 2], ['merge'], ['norm', 2], ['boss']]
  ],
  half: { lo: 64, hi: 78 },          // 거울 짝 행성의 x: 바깥 벽에서 lo, 가운데 선에서 hi 만큼 떨어진 사이
  dy: [150, 196],                    // 짝 사이 세로 간격
  wormD: [330, 400],                 // 웜홀에서 다음 행성까지
  splitA: .5,                        // 이중 웜홀 화살표가 위에서 벌어진 각
  pre: {
    o2: .5,                          // 미리 나온 보스에게 맞을 때 남은 산소(초): 어떤 공격이든 이보다 세다
    pats: ['meteor', 'comet', 'beam', 'jet', 'flare'],   // 보스의 패턴 중 길 위에서 쓰는 것(아레나 행성·스크롤에 기대지 않는 것)
    top: 118,                        // 화면 위에서 보스 중심까지(화면 픽셀)
    intro: 1.4, sway: .38
  }
};

/** 이번 노드가 독수리 성운인가 */
const eagleNode = () => !G.ops && !G.tuto && !!MAP[G.node].eagle;

/** k 번째 보스까지의 항로를 깐다(판 시작·보스 격파 뒤). 보스는 boss 단계에서 부른다 */
export function eagleRoute(k) {
  if (!eagleNode()) { G.eagle = null; return false; }
  const steps = (EAGLE.route[k] || EAGLE.route[EAGLE.route.length - 1]).map(a => a.slice());
  G.eagle = Object.assign(G.eagle || { lock: 0, lines: [], gates: [] }, { steps, prevL: null, cues: [] });
  G.nextBoss = Infinity;
  return true;
}

/* ---------- 항로 만들기(world.js gen 이 부른다) ---------- */
/** 다음 행성 자리를 항로 순서대로 만든다. 평범한 행성 차례면 false(지형 패턴에 맡긴다) */
export function eagleGen(prev) {
  const E = G.eagle, st = E.steps[0]; if (!st) return false;
  const k = fs(), z = G.biome, mid = midX();
  switch (st[0]) {
    case 'norm': if (--st[1] <= 0) E.steps.shift(); return false;
    case 'boss': {
      const p = mkPlanet(G.genI++, rnd(.35, .65) * G.w, prev.y - rnd(...EAGLE.dy) * k, z, 'n'); cue(p, 'boss');
      push(p, prev); E.steps.shift(); return true;
    }
    case 'split': {
      if (st.i == null) {   // 붉은 이중 웜홀과 그 화살표 끝의 첫 짝
        E.lock++;   // 나뉜 구간을 다 지나 하나로 합쳐질 때까지 필드 폭을 멈춘다(가운데 선이 움직이지 않게)
        const w = wormPlanet(mid, prev.y - rnd(...EAGLE.dy) * k, 'r'), a = -PI / 2 - EAGLE.splitA;
        w.sp.split = true; w.mir = w; E.gates.push(w.i);   // 이 웜홀을 타기 전에는 그 너머를 붙잡지 못한다(twin.js twinBlocked)
        const D = rnd(...EAGLE.wormD) * k, L = pair(clamp(mid + Math.cos(a) * D, lo(), hi()), w.y + Math.sin(a) * D, z);
        aimAt(w, L, -1); if (st[2] === 0) cue(L, 'pre');
        E.lines.push({ y0: w.y, y1: null });
        push(w, prev); push(L, w); E.prevL = L; st.i = 1;
        return true;
      }
      const P = E.prevL; let x, n = 0;
      do { x = rnd(lo(), hi()); } while (Math.abs(x - P.x) < 46 * k && n++ < 20);
      const L = pair(x, P.y - rnd(...EAGLE.dy) * k, z);
      if (st.i === st[2]) cue(L, 'pre');
      push(L, P); E.prevL = L;
      if (++st.i >= st[1]) E.steps.shift();
      return true;
    }
    case 'merge': {   // 가운데 선 위의 보라 웜홀(거울 짝이 자기 자신) → 곧장 위로. 다음 행성은 화살표가 포획 범위 안쪽을 지나도록 옆으로 비켜 둔다
      const P = E.prevL, w = wormPlanet(mid, P.y - rnd(...EAGLE.dy) * 1.15 * k, 'v'); w.mir = w; cue(w, 'preEnd');
      const q = mkPlanet(G.genI++, mid, w.y - rnd(...EAGLE.wormD) * k, z, 'n'), side = Math.random() < .5 ? -1 : 1;
      q.x = mid + side * (q.R + (q.cap - q.R) * .55); cue(q, 'joined');
      w.sp.a = -PI / 2; w.sp.to = q; w.sp.ax = mid; w.sp.ay = q.y;
      E.lines[E.lines.length - 1].y1 = w.y;
      push(w, P); push(q, w); E.prevL = null; E.steps.shift();
      return true;
    }
  }
  return false;
}
/** 항로 신호: 기체가 행성 p 또는 그보다 뒤에 만든 행성에 닿으면 k 가 일어난다(행성을 건너뛰어도 놓치지 않는다) */
const cue = (p, k) => G.eagle.cues.push({ i: p.i, k });
const lo = () => EAGLE.half.lo * fs(), hi = () => midX() - EAGLE.half.hi * fs();
/** 웜홀 행성: 가운데 선 위, col 색. 화살표·다음 행성은 부른 쪽이 정한다 */
function wormPlanet(x, y, col) {
  const p = mkPlanet(G.genI++, x, y, G.biome, 'n');
  p.hue = col === 'r' ? 356 : 286;
  p.sp = { k: 'worm', col, trap: null, a: -PI / 2, t: 0, w: 1, dec: SPECIAL.worm.dec, orb: 1 };
  return p;
}
/** 왼쪽 행성과 그 거울 짝(오른쪽). 짝은 크기·포획 범위·색이 같다 */
function pair(x, y, z) {
  const L = mkPlanet(G.genI++, x, y, z, 'n'), M = mkPlanet(G.genI++, mirX(x), y, z, 'n');
  Object.assign(M, { R: L.R, cap: L.cap, hue: L.hue, ph: L.ph });
  L.mir = M; M.mir = L;
  return L;
}
/** 행성(짝이 있으면 짝도)을 넣고 그 앞 구간에 별을 놓는다(짝 쪽 별은 거울로) */
function push(p, prev) {
  G.planets.push(p); if (p.mir && p.mir !== p) G.planets.push(p.mir);
  G.genY = Math.min(G.genY, p.y);
  const n0 = G.stars.length; addStars(prev, p);
  if (p.mir && p.mir !== p) for (const t of G.stars.slice(n0)) { t.x = clamp(t.x, 14, midX() - 14); G.stars.push(Object.assign({}, t, { x: mirX(t.x) })); }
}

/* ---------- 착지(player.js latch 가 부른다) ---------- */
export function eagleLand(p) {
  if (p.mir && p.mir !== p) { p.mir.pulse = 1; p.mir.sq = .55; p.mir.seen = true; }   // 둘째 기체도 짝에 내려앉는다
  const E = G.eagle; if (!E || G.boss) return;
  const i = Math.max(p.i, p.mir ? p.mir.i : 0);
  while (E.cues.length && E.cues[0].i <= i) {
    const k = E.cues.shift().k;
    if (k === 'pre') startPre();
    else if (k === 'preEnd') endPre();
    else if (k === 'joined') E.lock = Math.max(0, E.lock - 1);
    else if (k === 'boss') { endPre(); E.lock = 0; G.nextBoss = G.hops; }   // checkProgress 가 보스전을 건다
  }
  if (G.pre && G.pre.state === 'fight') bossTurn();   // 착지 한 번이 한 턴
}
/** 나뉜 구간을 만들고 있거나 아직 합쳐지지 않았으면 필드 폭을 멈춘다(world.js growField) */
export const widthLocked = () => !!(G.eagle && (G.eagle.lock > 0 || G.twin));

/* ---------- 길 중간에 미리 나온 보스 ---------- */
/** 지금 차례의 보스가 화면 위쪽에 나타난다. 체력은 보스전 체력에서 앞서 깎인 만큼 뺀 값(0 까지는 깎이지 않는다) */
function startPre() {
  if (G.pre) return;
  const n = MAP[G.node], bi = nodeBosses(n)[G.kills - n.stage]; if (bi == null) return;
  const d0 = BOSSES[bi], fk = fs(), max = bossHp(d0, 0, gearTier());
  const d = Object.assign({}, d0, { R: d0.R * fk, pat: d0.pat.filter(k => EAGLE.pre.pats.includes(k)) });
  if (!d.pat.length) d.pat = ['meteor'];
  G.pre = { bi, d, R: d.R, hr: d.R, x: midX(), y: viewTop() - d.R * 2, max, hp: Math.max(1, max - (G.preDmg[bi] || 0)), loop: 0, stage: 0,
    state: 'intro', st: 0, q: [], turn: 0, phase: 0, idle: 0, last: '', cast: 0, flash: 0, sq: 0, mt: 0, mv: 1, ph: rnd(0, TAU), pre: true };
  G.bo2 = EAGLE.pre.o2;
  G.banner = { t: 0, dur: 2.4, a: 'WARNING', b: d.n, c: 'hsl(' + d.hue + ',100%,70%)', sub: d.line };
  thump(70, 28, 1.2, .4); noise(1.2, .2, 900, 60); vibe([40, 30, 80]); flashScreen(.25, 'hsl(' + d.hue + ',100%,70%)');
}
/** 위로 물러난다: 남은 예고는 거두고, 이미 터지고 있는 공격은 끝까지 간다 */
export function endPre() { const b = G.pre; if (b && b.state !== 'leave') { b.state = 'leave'; b.st = 0; b.q = []; } }

/** 매 프레임(보스전이 아닐 때, game.js) */
export function updatePre(dt) {
  const b = G.pre; if (!b) return;
  b.st += dt; for (const a of b.q) a.age += dt;
  if (b.flash > 0) b.flash -= dt; if (b.sq > 0) b.sq = Math.max(0, b.sq - dt * 5); if (b.cast > 0) b.cast = Math.max(0, b.cast - dt);
  const fk = fs(), x0 = b.x, y0 = b.y, ty = viewTop() + EAGLE.pre.top / G.vz;
  const planted = G.haz.some(h => h.anchor && !h.dead && h.t < h.delay + h.fuse + h.blast);
  b.mv += ((planted ? 0 : 1) - b.mv) * Math.min(1, dt * 5); b.mt += dt * b.mv;
  b.x = midX() + (midX() - b.hr - 30 * fk) * Math.sin(b.mt * EAGLE.pre.sway + b.ph);   // 화면 위쪽을 따라 좌우로 오간다
  if (b.state === 'intro') {
    b.y = ty - (1 - Math.min(1, b.st / EAGLE.pre.intro)) ** 3 * (b.R * 3 + 120);
    if (b.st >= EAGLE.pre.intro) { b.state = 'fight'; b.st = 0; queueAttack().t = 2; }
  } else if (b.state === 'leave') {
    b.y = ty - b.st * b.st * 900 * fk;
    if (b.y < viewTop() - b.R * 4) { G.pre = null; G.haz = []; return; }
  } else b.y = ty;
  for (const h of G.haz) if (h.anchor && h.y != null) { h.y += b.y - y0; if (!planted) h.x += b.x - x0; }   // 보스에 붙은 광선·플레어는 보스를 따라간다
  G.arenaTop = viewTop(); G.arenaBot = viewBot();   // 공격 자리는 지금 화면 안에서 고른다(boss-attacks.js)
  updateHaz(dt, b);
}

/** 기체(둘 중 어느 쪽이든)가 미리 나온 보스에 부딪혔다: 체력을 깎고(보스전에 그대로 남는다) 튕겨 나온다. 부딪혔으면 true */
export function preTouch() {
  const b = G.pre, s = G.ship; if (!b || b.state !== 'fight' || s.ramT > 0) return false;
  for (const v of shipViews()) {
    const dx = v.s.x - b.x, dy = v.s.y - b.y, d = Math.hypot(dx, dy) || 1;
    if (d >= b.hr + shipR() + 3) continue;
    const dmg = Math.min(impactDamage(), b.hp - 1); b.hp -= dmg; G.preDmg[b.bi] = (G.preDmg[b.bi] || 0) + dmg;
    const ox = toPrime(b.x, v.mir), nx = (s.x - ox) / d, ny = dy / d;   // 둘째 기체가 부딪혔으면 거울에 비춘 보스에서 첫째를 튕긴다
    bounceShip(ox, b.y, nx, ny, standoff(b.hr, 5), bounceSpeed()); s.ramT = .35; s.worm = false; s.net = true;
    b.flash = .18; b.sq = 1;
    const col = 'hsl(' + b.d.hue + ',100%,70%)', hx = b.x + dx / d * b.hr, hy = b.y + dy / d * b.hr;
    hitstop(.07); shakeAdd(9); punch(.04); burst(hx, hy, col, 16, 220); sparks(hx, hy, '#fff', 12, 420, Math.atan2(dy, dx), .9); ringFx(b.x, b.y, col, b.hr, b.hr + 50, .45, 3);
    thump(190, 38, .3, .4); beep(820, .05, 'square', .07);
    if (dmg > 0) G.texts.push({ x: hx + dx / d * 22, y: hy + dy / d * 22, t: 0, s: '-' + dmg, c: '#ffe27a', sz: 20 });
    return true;
  }
  return false;
}
