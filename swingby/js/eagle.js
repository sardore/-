/* 정해진 항로(MAP 노드의 route → ROUTES): 독수리 성운(M16)과 시리우스 쌍성계가 같이 쓴다. 항로는 정해진 순서로 이어진다.
 *   norm  평범한 행성 n 개(world.js 의 지형 패턴 그대로)
 *   split 가운데 선 위의 붉은 이중 웜홀 → 맵 가운데 선을 경계로 거울 짝 행성 n 쌍(twin.js 의 둘째 기체가 짝을 탄다). 가끔 짝 대신 가운데 선 위 행성 하나(EAGLE.mid)를 두 기체가 같이 탄다.
 *         pre 번째 짝에 닿으면 다음 보스가 길 중간에 미리 나온다
 *   merge 가운데 선 위의 보라 웜홀: 두 기체가 같이 빨려 들어 하나로 합쳐지고 곧장 위로 쏘아진다
 *   boss  여기 닿으면 보스전
 * 미리 나온 보스(G.pre)는 화면 위쪽을 따라 오가며 보스전과 같은 규칙(착지 한 번이 한 턴)으로 공격한다. 보스전이 아니라 산소가
 * 거의 없어(EAGLE.pre.o2) 맞으면 사실상 끝이다 — 둘 중 하나만 맞아 넉백으로 대칭이 깨지는 일을 막는 장치이기도 하다.
 * 공격은 두 기체 어느 쪽이든 맞히므로(대칭이 아니다) 양쪽을 다 봐야 한다. 이때 깎은 체력은 보스전에 그대로 남는다(G.preDmg). */
import { G } from './state.js';
import { rnd, clamp, PI } from './util.js';
import { fs, shipR, gearTier } from './stats.js';
import { MAP, BOSSES, nodeBosses } from './data.js';
import { viewTop, viewBot } from './camera.js';
import { mkPlanet } from './planets.js';
import { pole, polePair } from './polar.js';
import { aimAt, SPECIAL } from './special.js';
import { addStars } from './scatter.js';
import { midX, mirX, shipViews, toPrime } from './twin.js';
import { queueAttack, bossTurn, updateHaz, disarmAll } from './boss-attacks.js';
import { bossHp, bossState } from './boss-arena.js';
import { tickBoss } from './boss.js';
import { thump, noise, vibe } from './audio.js';
import { flashScreen } from './fx.js';

/** 노드별 항로. steps: 보스마다(그 스테이지의 몇 번째 보스인가) 앞 구간의 순서. split 의 셋째 값은 보스가 미리 나오는 짝 번호(0부터)
 *  pole: 나뉜 구간의 짝 행성이 밝음·어둠 행성(polar.js)이 되는 확률. 거울 건너편은 색이 뒤집혀 보인다(밝음의 짝은 어둠) —
 *        두 기체가 각자 자기 쪽에서 같은 규칙(앉은 색의 반대가 살아난다)을 따르면 양쪽이 늘 함께 살고 죽는다(p.gm.key 가 같다) */
export const ROUTES = {
  eagle: {
    steps: [
      [['norm', 4], ['split', 22, 2], ['merge'], ['norm', 2], ['boss']],
      [['norm', 3], ['split', 18, 2], ['merge'], ['norm', 2], ['split', 26, 2], ['merge'], ['norm', 2], ['boss']]
    ]
  },
  sirius: {   // 시리우스 쌍성계: 먼저 시리우스가, 다음엔 그 짝 시리우스 B(백색 왜성)가 길 중간에 미리 나오고, 마지막엔 둘이 함께 나온다. 항성풍(draft)이 늘 아래로 민다
    steps: [
      [['norm', 4], ['split', 18, 2], ['merge'], ['norm', 3], ['boss']],
      [['norm', 3], ['split', 16, 2], ['merge'], ['norm', 3], ['boss']],
      [['norm', 3], ['split', 18], ['merge'], ['norm', 3], ['boss']]   // 마지막(시리우스 쌍성): 미리 나오지 않는다
    ],
    pole: .7
  }
};
export const EAGLE = {
  half: { lo: 64, hi: 78 },          // 거울 짝 행성의 x: 바깥 벽에서 lo, 가운데 선에서 hi 만큼 떨어진 사이
  stars: .15,                        // 행성 사이에 별 줄을 놓을 확률: 항로가 다른 스테이지의 두 배 길이이고 간격이 짧아 다 놓으면 별 조각이 3~4배가 된다(이 값에서 이웃 스테이지와 비슷)
  mid: .28,                          // 나뉜 구간에서 짝 대신 가운데 선 위에 행성 하나를 놓을 확률(두 기체가 한 행성을 마주 돈다. 연달아 놓지 않는다)
  dy: [150, 196],                    // 짝 사이 세로 간격
  wormD: [330, 400],                 // 웜홀에서 다음 행성까지
  splitA: .5,                        // 이중 웜홀 화살표가 위에서 벌어진 각
  pre: {
    o2: .5,                          // 미리 나온 보스에게 맞을 때 남은 산소(초): 어떤 공격이든 이보다 세다
    top: 118,                        // 화면 위에서 보스 중심까지(화면 픽셀)
    intro: 1.4, sway: .38
  }
};

/** 이번 노드의 정해진 항로(없으면 null) */
const routeOf = () => !G.ops && !G.tuto && ROUTES[MAP[G.node].route] || null;

/** k 번째 보스까지의 항로를 깐다(판 시작·보스 격파 뒤). 보스는 boss 단계에서 부른다 */
export function eagleRoute(k) {
  const R = routeOf(); if (!R) { G.eagle = null; return false; }
  const steps = (R.steps[k] || R.steps[R.steps.length - 1]).map(a => a.slice());
  G.eagle = Object.assign(G.eagle || { lock: 0, gates: [], merges: [] }, { steps, prevL: null, cues: [], pole: R.pole || 0 });
  if (R.pole) pole().free = true;   // 색 없는 행성이 색 상태를 비운다(polar.js poleLand)
  G.nextBoss = Infinity;
  return true;
}

/** 보스까지 남은 행성 수(HUD). 항로가 정해져 있어 G.nextBoss 로 세지 않고, 앞에 만들어 둔 행성(짝은 한 줄로)과 아직 만들지 않은 단계를 센다 */
export function eagleLeft() {
  const E = G.eagle; if (!E) return 0;
  const s = G.ship, y0 = s.mode === 'orb' && s.p ? s.p.y : s.y, m = midX(), bc = E.cues.find(c => c.k === 'boss');
  let n = 0;
  for (const p of G.planets) if (!p.seen && !p.dead && !p.ghost && p.y < y0 - 1 && !(p.mir && p.mir !== p && p.x > m) && (!bc || p.i <= bc.i)) n++;
  if (!bc) for (const st of E.steps) n += st[0] === 'norm' ? st[1] : st[0] === 'split' ? st[1] - (st.i || 0) + (st.i == null ? 1 : 0) : st[0] === 'merge' ? 2 : 1;
  return n;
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
        push(w, prev); push(L, w); E.prevL = L; st.i = 1;
        return true;
      }
      const P = E.prevL, y = P.y - rnd(...EAGLE.dy) * k;
      let L;
      if (P.mir !== P && st.i !== st[2] && st.i < st[1] - 1 && Math.random() < EAGLE.mid) { L = mkPlanet(G.genI++, mid, y, z, 'n'); L.mir = L; }   // 가운데 행성: 거울 짝이 자기 자신
      else { let x, n = 0; do { x = rnd(lo(), hi()); } while (Math.abs(x - P.x) < 46 * k && n++ < 20); L = pair(x, y, z); if (Math.random() < E.pole) polePair(L); }   // 웜홀 화살표가 노리는 첫 짝은 색을 붙이지 않는다(잔해면 화살표가 허공을 가리킨다)
      if (st.i === st[2]) cue(L, 'pre');
      push(L, P); E.prevL = L;
      if (++st.i >= st[1]) E.steps.shift();
      return true;
    }
    case 'merge': {   // 가운데 선 위의 보라 웜홀(거울 짝이 자기 자신) → 곧장 위로. 다음 행성은 화살표가 포획 범위 안쪽을 지나도록 옆으로 비켜 둔다
      const P = E.prevL, w = wormPlanet(mid, P.y - rnd(...EAGLE.dy) * 1.15 * k, 'v'); w.mir = w; E.merges.push(w.i); cue(w, 'preEnd');   // 나뉜 채로는 이 웜홀 너머를 붙잡지 못한다(twin.js twinBlocked)
      const q = mkPlanet(G.genI++, mid, w.y - rnd(...EAGLE.wormD) * k, z, 'n'), side = Math.random() < .5 ? -1 : 1;
      q.x = mid + side * (q.R + (q.cap - q.R) * .55); cue(q, 'joined');
      w.sp.a = -PI / 2; w.sp.to = q; w.sp.ax = mid; w.sp.ay = q.y;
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
const paired = p => !!(p && p.mir && p.mir !== p);
/** 행성(짝이 있으면 짝도)을 넣고 그 앞 구간에 별을 놓는다(짝 쪽 별은 거울로) */
function push(p, prev) {
  G.planets.push(p); if (p.mir && p.mir !== p) G.planets.push(p.mir);
  G.genY = Math.min(G.genY, p.y);
  const n0 = G.stars.length; if (Math.random() < EAGLE.stars) addStars(prev, p);
  if (paired(p) || paired(prev)) for (const t of G.stars.slice(n0)) { t.x = clamp(t.x, 14, midX() - 14); const m = Object.assign({}, t, { x: mirX(t.x), mir: t }); t.mir = m; G.stars.push(m); }   // 짝 별(mir): 둘이 한 별이다. 두 기체가 늘 같이 주우니 한쪽만 셈한다(player.js grabStar)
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
  const d = Object.assign({}, d0, { R: d0.R * fk });   // 패턴은 보스전과 같다(eagle-zones.js: 양쪽 절반이 엇갈려 둘 다 봐야 한다)
  G.pre = bossState(bi, d, Math.max(1, max - (G.preDmg[bi] || 0)), max, { x: midX(), y: viewTop() - d.R * 2, pre: true });
  G.bo2 = EAGLE.pre.o2;
  G.banner = { t: 0, dur: 2.4, a: 'WARNING', b: d.n, c: 'hsl(' + d.hue + ',100%,70%)', sub: d.line };
  thump(70, 28, 1.2, .4); noise(1.2, .2, 900, 60); vibe([40, 30, 80]); flashScreen(.25, 'hsl(' + d.hue + ',100%,70%)');
}
/** 위로 물러난다(합치는 웜홀에 닿았을 때·보스전 직전): 남은 예고도, 이미 깔린 공격도 모두 거둔다 — 합쳐진 기체가 곧장 위로 쏘아지므로 물러나는 보스의 공격에 맞지 않게 */
export function endPre() { const b = G.pre; if (b && b.state !== 'leave') { b.state = 'leave'; b.st = 0; b.q = []; disarmAll(); } }

/** 매 프레임(보스전이 아닐 때, game.js) */
export function updatePre(dt) {
  const b = G.pre; if (!b) return;
  tickBoss(b, dt);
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

/** 기체(둘 중 어느 쪽이든)가 미리 나온 보스에 닿았으면 첫째 기체가 부딪힐 몸의 자리(둘째가 닿았으면 거울에 비춘 보스), 아니면 null.
 *  부딪힘 자체는 보스전과 같은 ram(boss.js)이 처리한다(깎인 체력은 보스전에 남는다) */
export function preBody() {
  const b = G.pre; if (!b || b.state !== 'fight' || G.ship.ramT > 0) return null;
  for (const v of shipViews()) if (Math.hypot(v.s.x - b.x, v.s.y - b.y) < b.hr + shipR() + 3) return { x: toPrime(b.x, v.mir), y: b.y, r: b.hr };
  return null;
}
