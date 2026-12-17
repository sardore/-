/* 특수 행성: 스테이지마다 섞어 쓰는 행성 종류 기믹. 보스 1 격파 뒤부터 나오기 시작해 보스를 잡을수록 자주 나온다.
 * 어떤 종류가 나오는지는 성도 노드의 sp 목록(data.js MAP)이 정한다 — 같은 종류를 여러 스테이지가 돌려 쓰고, 조합이 스테이지마다 다르다.
 * 보스전에는 나오지 않고(freezeSpecial), 보스가 시작되면 평범한 행성으로 굳는다. 그림은 draw-special.js
 *   lift   승강기:   세로로 크게 오르내린다. 다음 행성은 승강기가 가장 올라갔을 때만 닿는 거리에 두고, 대신 궤도 붕괴가 느리다
 *   moon   위성:     행성(host)의 포획 범위가 확 줄어든 대신 그 둘레를 도는 작은 위성이 있고, 위성의 궤도를 타고 나아간다
 *   pulse  맥동:     커졌다 작아졌다 한다. 일반 모드는 포획 링 폭이 그대로 따라 커지고, 블랙쉽은 링이 고정이라 몸이 부풀수록 링이 좁아진다 (더 빠르고 더 크게 출렁인다)
 *   bomb   폭발:     붙잡는 순간 도화선이 타기 시작해 bomb.fuse 초 뒤 터진다. 그때 돌고 있으면 바깥으로 날려 가고, 행성은 사라진다
 *   mirage 신기루:   일정한 박자로 흐려졌다 돌아온다. 흐린 동안은 붙잡을 수 없고, 돌던 기체는 접선 방향으로 미끄러져 떨어진다
 *   sling  새총:     떠날 때 sling 배로 빠르게 쏘아진다. 다음 행성은 그만큼 멀리 둔다
 *   spin   고속 자전: 도는 속도가 spin 배라 겨눌 틈이 짧다. 대신 궤도 붕괴가 느리다
 *   binary 쌍성:     두 행성이 큰 원을 그리며 마주 돌다가, 화면에 다 들어오면 점점 가까워지며 빨라져(빛 꼬리가 길어진다) 끝내 부딪혀 터진다(binary.js).
 *                    그때 둘 중 하나를 돌고 있으면 바깥으로 날려 가고, 한가운데에 둘이 합쳐진 별 하나가 남는다
 *   worm   웜홀:     궤도가 아주 빠르게 줄어들고, 바닥에 닿으면 추락하는 대신 행성 속 화살표 방향으로 아주 빠르게 쏘아진다(그동안은
 *                    메가 블랙홀의 인력을 받지 않는다). 화살표 끝에는 늘 다음 행성이 있고, 옆으로 메가 블랙홀이 지나간다.
 *                    가끔은 함정이라 화살표가 메가 블랙홀 한가운데(hole)나 뒤(back)를 가리킨다. 함정은 몰래 조금 느리게 돌고
 *                    덜 빨리 줄어들어, 그 틈에 접선으로 떠나 옆의 안전한 행성으로 가야 한다(wormLink 가 그 자리를 정한다)
 * 어떤 종류가 더 자주 나오는지는 SPECIAL.w(기본 1)와 노드의 spw 가중치가 정하고, 노드의 spFrom·spRate 로 그 스테이지만 더 일찍·자주 나오게 한다.
 * 가로 시야가 잘리지 않도록 모든 종류가 가장 멀리 퍼졌을 때의 범위가 벽 안에 들어오게 x 를 고른다. */
import { G } from './state.js';
import { rnd, clamp, TAU, PI } from './util.js';
import { fs, spd } from './stats.js';
import { MAP } from './data.js';
import { viewTop } from './camera.js';
import { mkPair, stepPair, placePair, pairBlast } from './binary.js';
import { shatter } from './planets.js';
import { flingShip } from './impact.js';
import { burst, sparks, ringFx, shakeAdd, flashScreen, punch } from './fx.js';
import { beep, thump, noise, vibe } from './audio.js';
import { splitShip, mergeShip } from './twin.js';

export const SPECIAL = {
  from: 1,                 // 이 보스 수 이상 격파해야 나온다
  base: .12, step: .06, max: .45,   // 새 행성이 특수일 확률: 보스 1 격파 12% → 한 보스마다 +6%p → 최대 45%
  leadOff: 3,              // 다음 보스까지 이만큼(행성 수) 남았으면 만들지 않는다
  ringFac: 1.5,            // 포획 링은 인력 능력치로 이만큼까지 커질 수 있다: 가로 여유 계산용
  liftDec: .5, moonDec: .8, // 궤도 붕괴 속도 배율 (승강기는 이것만 거쳐 가는 배치라 느리게)
  bomb: { fuse: 2.3, fling: 1.3, blast: 110 },   // 도화선(초) · 날려 보내는 속도(기본 속도 배) · 폭발 반지름(비행 중이면 밀려남)
  mirage: { per: 3.4, off: 1.2, fade: .3 },      // 한 박자 · 그중 흐린 시간 · 흐려지고 돌아오는 시간
  sling: 1.6, slingGap: 70,                      // 떠나는 속도 배 · 다음 행성까지 더 벌리는 간격
  spin: 1.85, spinDec: .7,                       // 도는 속도 배 · 궤도 붕괴 배율
  binary: { D: 100, tc: 8 },                     // 중심에서 각 행성까지(처음) · 화면에 다 들어온 뒤 합쳐질 때까지(초)
  worm: { dec: 15, v: 2.4, D: [430, 520], trap: .2, trapDec: 6, trapOrb: .6, safe: { dx: [85, 105], dy: [135, 155] } },   // 궤도 붕괴 배율 · 쏘아지는 속도(기본 속도 배) · 다음 행성까지 · 함정 확률 · 함정의 붕괴 배율·도는 속도 배 · 함정 옆 안전 행성 자리(옆·위)
  mega: { r: 30, pull: 280, acc: 4000, pass: 64, trapGap: [80, 120] },   // 메가 블랙홀: 몸 반지름 · 인력 범위 · 가장 센 인력 가속 · 웜홀 길이 몸 가장자리에서 떨어져 지나가는 거리 · 함정 행성에서 인력 범위 바깥으로 더 떨어진 거리
  tier: { lift: 1, pulse: 1, sling: 2, moon: 3, bomb: 4, spin: 5, binary: 6, mirage: 7, worm: 12 },   // 종류마다 처음 나오는 성도 단계(MAP 의 tier)
  w: { binary: .3 }   // 뽑힐 가중치(없으면 1). 쌍성은 쌍성의 춤(노드 spw) 말고는 드물게
};
const ALL = ['lift', 'moon', 'pulse', 'bomb', 'mirage', 'sling', 'spin', 'binary'], OPS = ['lift', 'moon', 'pulse'];

/** 이번에 만들 행성이 특수 행성이면 그 종류, 아니면 null */
export function pickSpecial(prev) {
  const k = G.kills, n = G.ops ? null : MAP[G.node], from = n && n.spFrom != null ? n.spFrom : SPECIAL.from;
  if (G.tuto || G.boss || k < from || prev.sp || prev.drift) return null;
  if (G.nextBoss - G.hops <= SPECIAL.leadOff) return null;
  if (Math.random() >= Math.min((SPECIAL.base + SPECIAL.step * Math.max(0, k - SPECIAL.from)) * ((n && n.spRate) || 1), SPECIAL.max)) return null;
  const pool = G.ops ? OPS : ((n && n.sp) || ALL).filter(k => SPECIAL.tier[k] <= (n ? n.tier : 99));   // 블랙쉽은 처음 세 종류, 안개(무한)는 전부. 단계가 모자라는 종류는 빠진다
  return pickW(pool, n);
}

/** 가중치대로 하나 고른다: 노드의 spw 가 있으면 그것, 없으면 SPECIAL.w, 둘 다 없으면 1 */
function pickW(pool, n) {
  if (!pool.length) return null;
  const w = pool.map(k => (n && n.spw && n.spw[k] != null) ? n.spw[k] : (SPECIAL.w[k] ?? 1)), sum = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) return pool[i];
  return pool[pool.length - 1];
}

const reach = (R, ring) => R + ring * SPECIAL.ringFac;   // 포획 링이 가장 넓게 퍼졌을 때 중심에서의 거리

/** p(방금 만든 평범한 행성)를 특수 행성으로 바꾼다. mk = 행성 생성 함수(위성용). 반환: { post: 다음 행성 앞에 더 비울 간격, moon: 같이 만든 위성 }  */
export function applySpecial(kind, p, mk) {
  const k = fs(), ring = p.cap - p.R;
  let pre = 0, post = 0, ext = 0, moon = null;
  switch (kind) {
    case 'lift': {
      const A = rnd(88, 112) * k;
      pre = A; post = A * .9; ext = reach(p.R, ring);
      p.y -= pre; p.hue = 178;
      p.sp = { k: 'lift', y0: p.y, A, w: rnd(.75, .95), t: rnd(0, TAU), dec: SPECIAL.liftDec };
      break;
    }
    case 'moon': {
      const Rm = p.R + 64 * k;
      moon = mk(p.i, p.x, p.y, p.z, 'n');
      moon.R = rnd(13, 16) * k; moon.cap = moon.R + 52 * k; moon.hue = 268;
      p.cap = p.R + Math.max(ring * .38, 26 * k); p.hue = 262;   // 위성이 도는 행성은 포획 범위가 확 줄어든다
      pre = Rm * .6; post = Rm * .6; ext = Rm + reach(moon.R, moon.cap - moon.R);
      p.y -= pre;
      p.sp = { k: 'host', moon, dec: 1 };
      moon.sp = { k: 'moon', host: p, Rm, w: (Math.random() < .5 ? -1 : 1) * rnd(.6, .8), t: rnd(0, TAU), dec: SPECIAL.moonDec };
      break;
    }
    case 'bomb': p.sp = { k: 'bomb', f: -1, dec: 1 }; p.hue = 14; break;
    case 'mirage': p.sp = { k: 'mirage', t: rnd(0, SPECIAL.mirage.per - SPECIAL.mirage.off), w: 1, a: 1, dec: 1 }; p.hue = 190; break;
    case 'sling': p.sp = { k: 'sling', t: 0, w: 1, dec: 1 }; p.hue = 140; post = SPECIAL.slingGap * k; break;
    case 'spin': p.sp = { k: 'spin', t: rnd(0, TAU), w: 1, dec: SPECIAL.spinDec, orb: SPECIAL.spin }; p.hue = 48; break;
    case 'worm': {   // 다음 행성 자리만 정해 둔다. 화살표·메가 블랙홀은 그 행성이 생긴 뒤 wormLink 가 정한다
      const c = SPECIAL.worm, trap = Math.random() < c.trap ? (Math.random() < .6 ? 'hole' : 'back') : null;
      p.hue = 286; p.sp = { k: 'worm', trap, a: -PI / 2, t: 0, w: 1, dec: trap ? c.trapDec : c.dec, orb: trap ? c.trapOrb : 1 };
      ext = reach(p.R, ring); break;
    }
    case 'binary': {   // 짝 행성을 하나 더 만든다(위성처럼 world.js 가 같이 넣는다). 금빛·푸른빛 두 별
      const r0 = reach(p.R, ring);
      moon = mk(p.i, p.x, p.y, p.z, 'n'); moon.R = p.R * rnd(.82, .94); moon.cap = moon.R + ring; moon.hue = 212; p.hue = 42;
      const D = Math.max(60 * k, Math.min(SPECIAL.binary.D * k, G.w / 2 - r0 - 6));
      ext = D + r0; pre = D * .75; post = D * .8; p.y -= pre;
      const q = mkPair(p, moon, p.x, p.y, D, { tc: SPECIAL.binary.tc });
      p.sp = { k: 'binary', q, i: 0, dec: 1 }; moon.sp = { k: 'binary', q, i: 1, dec: 1 };
      break;
    }
    default: {   // pulse
      const o = !!G.ops, R0 = p.R, hi = o ? 1.7 : 1.55;
      p.sp = { k: 'pulse', v: o ? 'o' : 'n', R0, ring0: ring, cap0: p.cap, lo: o ? .5 : .62, hi, w: o ? 2.1 : 1.35, t: rnd(0, TAU), dec: 1 };
      p.hue = o ? 150 : 325;
      ext = o ? reach(R0 * .5, p.cap - R0 * .5) : reach(R0 * hi, ring);   // 블랙쉽은 링이 고정이라 몸이 가장 작을 때 가장 넓다
      pre = post = R0 * (hi - 1) * .5; p.y -= pre;
    }
  }
  p.x = G.w < 2 * ext + 12 ? G.w / 2 : clamp(p.x, ext + 6, G.w - ext - 6);   // 가장 퍼졌을 때도 좌우 벽 안에 들어오게
  if (kind === 'binary') { const q = p.sp.q; q.cx = p.x; q.cy = p.y; placePair(q); }
  else if (moon) animateSpecial(moon, 0);
  let next = null;
  if (kind === 'worm') {   // 보통은 화살표 끝 멀리, 함정이면 옆의 가까운 곳(접선으로 떠나 닿는 거리)
    const q = p.sp;
    if (q.trap) { const S = SPECIAL.worm.safe; q.side = Math.random() < .5 ? -1 : 1; next = { x: clamp(p.x - q.side * rnd(S.dx[0], S.dx[1]) * k, 60 * k, G.w - 60 * k), y: p.y - rnd(S.dy[0], S.dy[1]) * k }; }
    else { const D = rnd(SPECIAL.worm.D[0], SPECIAL.worm.D[1]) * k, a = -PI / 2 + rnd(-.6, .6); next = { x: clamp(p.x + Math.cos(a) * D, 70 * k, G.w - 70 * k), y: p.y + Math.sin(a) * D }; }
  }
  return { post, moon, next };
}

/** 웜홀 행성 p 와 그 다음 행성 q 를 잇는다: 화살표 방향과 메가 블랙홀 자리. 반환: 블랙홀을 놓았으면 다음 행성들이 시작할 높이 상한.
 *  보통: q 의 포획 범위 안쪽(몸에서 조금 떨어진 자리)을 겨눠 정면충돌 없이 붙잡히게 하고, 길 옆으로 메가 블랙홀이 지나간다.
 *  함정 hole: 화살표가 메가 블랙홀 한가운데를 가리킨다(블랙홀은 q 반대쪽 앞). 함정 back: 화살표가 아래(지나온 쪽)를 가리킨다 */
export function wormLink(p, q) {
  const k = fs(), w = p.sp, M = SPECIAL.mega, r = M.r * k, wall = r + 24 * k, inX = x => clamp(x, wall, G.w - wall);
  let hole = null;
  if (!w.trap) {
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), side = Math.random() < .5 ? -1 : 1;
    aimAt(p, q, side);
    // 메가 블랙홀: 길 가운데쯤, 겨눈 쪽 반대 옆으로 몸 가장자리에서 pass 만큼 떨어져(인력 범위 안이라 웜홀 없이는 끌려간다)
    const ux = Math.cos(w.a), uy = Math.sin(w.a), m = d * rnd(.42, .55), sd = -side, gap = r + M.pass * k;
    let hx = p.x + ux * m - uy * sd * gap, hy = p.y + uy * m + ux * sd * gap;
    if (hx !== inX(hx)) { hx = p.x + ux * m + uy * sd * gap; hy = p.y + uy * m - ux * sd * gap; }   // 벽 밖이면 반대 옆
    if (hx === inX(hx)) hole = { x: hx, y: hy };
  } else if (w.trap === 'hole') {   // 함정 행성 자체는 인력 범위 밖에 둔다
    w.a = -PI / 2 + w.side * rnd(.35, .55);
    const D = (M.pull + rnd(M.trapGap[0], M.trapGap[1])) * k; hole = { x: inX(p.x + Math.cos(w.a) * D), y: p.y + Math.sin(w.a) * D }; w.a = Math.atan2(hole.y - p.y, hole.x - p.x); w.ax = hole.x; w.ay = hole.y;
  } else w.a = PI / 2 + rnd(-.45, .45);   // 지나온 쪽으로: 그대로 두면 심우주로 떨어진다
  if (!hole) return null;
  G.holes.push({ z: null, mega: true, x: hole.x, y: hole.y, r, pull: M.pull * k, acc: M.acc * k, ph: rnd(0, TAU) });
  return hole.y - r - 40 * k;   // 다음 행성들은 이보다 위에서 이어 만든다(궤도가 블랙홀 몸에 걸리지 않게)
}

/** 웜홀 p 의 화살표가 다음 행성 q 의 포획 범위 안쪽(몸에서 옆으로 조금 떨어진 자리)을 겨누게 한다: 정면충돌 없이 붙잡힌다. side(±1)는 q 의 어느 옆인가 */
export function aimAt(p, q, side) {
  const w = p.sp, dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, off = q.R + (q.cap - q.R) * .55;
  const ax = q.x + nx * side * off, ay = q.y + ny * side * off; w.a = Math.atan2(ay - p.y, ax - p.x); w.to = q; w.ax = ax; w.ay = ay;
}
/** 웜홀 색: v 보라(기본) · r 빨강. 붉은 이중 웜홀(split)은 화살표가 둘이다 */
export const WORM_HEX = { v: '#c890ff', r: '#ff6a6a' };

/** 궤도가 바닥에 닿았을 때: 웜홀이면 화살표 방향으로 쏘아 보내고 true(추락하지 않는다).
 *  기체는 행성 중심으로 빨려 들어가 그 자리에서 화살표 방향(w.a: 중심에서 겨눈 자리로)으로 나간다. 나는 동안은 출구(to)만 붙잡는다(player.js) */
export function wormGo(p) {
  if (!p.sp || p.sp.k !== 'worm') return false;
  const s = G.ship, w = p.sp, b = G.boss, a = w.arena && b ? Math.atan2(b.y - p.y, b.x - p.x) : w.a, v = spd() * SPECIAL.worm.v, hex = WORM_HEX[w.col || 'v'];   // 보스전의 웜홀은 보스를 겨눈다(shield.js)
  if (w.split) splitShip();                                // 붉은 이중 웜홀: 둘로 나뉜다(twin.js)
  else if (G.twin && p.mir === p) { mergeShip(); burst(p.x, p.y, '#fff', 26, 300); ringFx(p.x, p.y, '#fff', p.R * 2.4, p.R * .6, .45, 4); }   // 가운데 선 위의 웜홀에 둘이 같이 빨려 들었다: 하나로
  s.x = p.x; s.y = p.y; s.mode = 'free'; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.last = p; s.air = 0; s.fallT = .4; s.boost = 1; s.worm = true; s.wormTo = w.to || null; s.wormC = w.col || 'v';
  s.charging = false; s.charge = 0; s.gd = 0; s.gSkip = null; s.net = false; s.bumped = false;
  burst(p.x, p.y, hex, 30, 360); sparks(s.x, s.y, '#fff', 16, 520, a, .3); ringFx(p.x, p.y, hex, p.R, p.R * 2.4, .4, 4);
  if (w.split) sparks(s.x, s.y, '#fff', 16, 520, PI - a, .3);
  sweepUp(); shakeAdd(6); punch(.03); flashScreen(.12, hex); vibe(30); p.pulse = 1;
  return true;
}
const sweepUp = () => { thump(120, 60, .3, .3); noise(.4, .25, 6000, 600); beep(1200, .12, 'sine', .08); };

/** 비행 중 메가 블랙홀의 인력. 웜홀로 쏘아진 동안은 받지 않는다 */
export function megaPull(s, dt) {
  if (s.worm) return;
  for (const h of G.holes) {
    if (!h.mega) continue;
    const dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < h.pull) { const a = h.acc * (1 - d / h.pull); s.vx += dx / d * a * dt; s.vy += dy / d * a * dt; }
  }
}

/** 매 프레임: 특수 행성을 움직인다 */
export function animateSpecial(p, dt) {
  const q = p.sp; if (!q) return;
  if (G.boss && !q.arena) { freezeSpecial(p); return; }   // 보스전에 쓰려고 아레나에 놓은 웜홀(shield.js)만 남는다
  q.t += dt * (q.w || 0);
  switch (q.k) {
    case 'lift': p.y = q.y0 + Math.sin(q.t) * q.A; break;
    case 'moon': p.x = q.host.x + Math.cos(q.t) * q.Rm; p.y = q.host.y + Math.sin(q.t) * q.Rm; break;
    case 'pulse': {
      const R = q.R0 * (q.lo + (q.hi - q.lo) * (Math.sin(q.t) + 1) / 2), dR = R - p.R, s = G.ship;
      p.R = R; p.cap = q.v === 'o' ? q.cap0 : R + q.ring0;
      if (dR > 0 && s.mode === 'orb' && s.p === p) s.r += dR;   // 몸이 부풀면 도는 기체를 바깥으로 민다
      break;
    }
    case 'bomb': {
      const s = G.ship, c = SPECIAL.bomb;
      if (q.f < 0) { if (s.mode === 'orb' && s.p === p) { q.f = 0; q.tick = 0; thump(90, 40, .25, .3); beep(880, .06, 'square', .05); } break; }
      q.f += dt; q.tick -= dt;
      if (q.tick <= 0) { const left = 1 - q.f / c.fuse; q.tick = .1 + .4 * left; beep(700 + 700 * (1 - left), .04, 'square', .05); p.pulse = Math.max(p.pulse, .5); }   // 터질 때가 가까울수록 빠르게 째깍인다
      if (q.f >= c.fuse) bombBlast(p);
      break;
    }
    case 'binary': {
      const pq = q.q; if (q.i) break;   // 짝 둘 중 첫째만 쌍을 움직인다
      const s = G.ship, on = s.mode === 'orb' && pq.a.includes(s.p);
      if (pq.t < 0 && (on || pq.cy - pq.D > viewTop() + 20 * fs())) pq.t = 0;   // 둘 다 화면에 들어오면(또는 기체가 붙잡으면) 조여 들기 시작
      if (stepPair(pq, dt)) binaryMerge(pq);
      break;
    }
    case 'nova': if (q.t > 3) p.sp = null; break;   // 합쳐진 별: 둘레 성운이 옅어지면 평범한 행성
    case 'mirage': {
      const c = SPECIAL.mirage, k = q.t % c.per, on = c.per - c.off, s = G.ship;
      q.a = k < on ? Math.min(1, k / c.fade) : Math.max(0, 1 - (k - on) / c.fade);   // 1 = 단단함, 0 = 흐림
      const was = p.ghost; p.ghost = k >= on; p.fa = .25 + .75 * q.a;
      if (p.ghost && !was) {
        if (s.mode === 'orb' && s.p === p) { const v = spd() * .75; flingShip(-Math.sin(s.a) * s.dir * v, Math.cos(s.a) * s.dir * v); sparks(s.x, s.y, '#bff4ff', 10, 200, Math.atan2(s.vy, s.vx) + Math.PI, .6); }   // 돌던 기체는 접선으로 미끄러져 떨어진다
        noise(.3, .08, 2400, 900);
      }
      break;
    }
  }
}

/** 폭발 행성이 터진다: 돌던 기체는 바깥으로 날려 가고, 근처를 날던 기체는 밀려난다 */
function bombBlast(p) {
  const s = G.ship, c = SPECIAL.bomb, f = fs(), R = c.blast * f, dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy) || 1, v = spd() * c.fling;
  if (s.mode === 'orb' && s.p === p) flingShip(dx / d * v, dy / d * v);
  else if (s.mode === 'free' && d < R) { s.vx += dx / d * v * .6 * (1 - d / R); s.vy += dy / d * v * .6 * (1 - d / R); }
  shatter(p); p.sp = null;
  burst(p.x, p.y, '#ff7a30', 46, 420); burst(p.x, p.y, '#ffe0a0', 24, 260); sparks(p.x, p.y, '#fff', 18, 520, 0, Math.PI);
  ringFx(p.x, p.y, '#fff', p.R, R, .35, 6); ringFx(p.x, p.y, '#ff7a30', p.R, R * 1.4, .55, 4);
  thump(55, 24, .6, .5); noise(.7, .35, 2600, 160); shakeAdd(14); flashScreen(.18, '#ff9a50'); punch(.04); vibe(60);
}

/** 쌍성이 합쳐진다: 둘 중 하나를 돌던 기체는 바깥으로 날려 가고, 근처를 날던 기체는 밀려난다. 짝은 부서지고 첫째가 한가운데에 합쳐진 별로 남는다 */
function binaryMerge(q) {
  const s = G.ship, [a, b] = q.a, { x, y, R } = pairBlast(q), v = spd() * SPECIAL.bomb.fling, dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy) || 1;
  if (s.mode === 'orb' && q.a.includes(s.p)) flingShip(dx / d * v, dy / d * v);
  else if (s.mode === 'free' && d < R) { s.vx += dx / d * v * .6 * (1 - d / R); s.vy += dy / d * v * .6 * (1 - d / R); }
  shatter(b); b.sp = null;
  const ring = a.cap - a.R; a.x = x; a.y = y; a.R = Math.max(a.R, b.R) * 1.18; a.cap = a.R + ring; a.pulse = 1; a.sq = 1;
  a.sp = { k: 'nova', t: 0, w: 1, dec: 1 };
}

/** 보스전이 시작될 때: 움직임을 멈추고 평범한 행성으로 굳힌다 */
export function freezeSpecial(p) {
  const q = p.sp; if (!q) return;
  if (q.k === 'pulse') {
    p.R = q.R0; p.cap = q.cap0;
    const s = G.ship; if (s && s.mode === 'orb' && s.p === p) s.r = Math.max(s.r, p.R + 16 * fs());
  }
  if (q.k === 'mirage') { p.ghost = false; p.fa = 1; }
  if (q.k === 'binary') for (const o of q.q.a) if (o !== p && o.sp && o.sp.k === 'binary') o.sp = null;   // 짝도 같이 멈춘다
  p.sp = null;
}
