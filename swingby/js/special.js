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
 * 어떤 종류가 더 자주 나오는지는 SPECIAL.w(기본 1)와 노드의 spw 가중치가 정하고, 노드의 spFrom·spRate 로 그 스테이지만 더 일찍·자주 나오게 한다.
 * 가로 시야가 잘리지 않도록 모든 종류가 가장 멀리 퍼졌을 때의 범위가 벽 안에 들어오게 x 를 고른다. */
import { G } from './state.js';
import { rnd, clamp, TAU } from './util.js';
import { fs, spd } from './stats.js';
import { MAP } from './data.js';
import { viewTop } from './camera.js';
import { mkPair, stepPair, placePair, pairBlast } from './binary.js';
import { shatter } from './planets.js';
import { flingShip } from './impact.js';
import { burst, sparks, ringFx, shakeAdd, flashScreen, punch } from './fx.js';
import { beep, thump, noise, vibe } from './audio.js';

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
  tier: { lift: 1, pulse: 1, sling: 2, moon: 3, bomb: 4, spin: 5, binary: 6, mirage: 7 },   // 종류마다 처음 나오는 성도 단계(MAP 의 tier)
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
    case 'spin': p.sp = { k: 'spin', t: rnd(0, TAU), w: 1, dec: SPECIAL.spinDec }; p.hue = 48; break;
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
  return { post, moon };
}

/** 매 프레임: 특수 행성을 움직인다 */
export function animateSpecial(p, dt) {
  const q = p.sp; if (!q) return;
  if (G.boss) { freezeSpecial(p); return; }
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
