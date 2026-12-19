/* 지대 전용 기믹: 스테이지 지대(BIOMES.gim)마다 하나. 수치는 data.js GIM, 그리기는 draw-zone-gim.js(얼음 조각 행성의 본체는 draw-planet2.js)
 *  shard 빙결 항로     얼음 조각 구름. 바로 앞 행성에 착지하면 조각이 모여 반투명한 임시 행성이 되고, 떠나면 다시 흩어진다
 *  gust  모래 폭풍대   행성 사이를 가로지르는 모래 돌풍 띠. 비행 중인 기체를 옆으로 민다
 *  vent  용암 지대     분화구 행성. 예고 뒤 한쪽으로 용암을 뿜어, 그 줄기에 있는 기체를 궤도에서 튕겨 낸다
 *  prism 결정 성단     항로 옆에 떠 있는 결정. 부딪히면 꺾여 튕기고 별 둘을 흩뿌린다
 *  flare 초거성 화염대 적색왜성이 주기적으로 충격파 고리를 내보내 비행 중인 기체를 바깥으로 민다
 *  lens  사건의 지평선 블랙홀 둘레의 중력 렌즈. 가까이 지나가면 블랙홀 쪽으로 휜다
 *  pole  북극성 항구     밝음·어둠 행성. 얼음 조각 행성 장치로 한쪽 색에 앉으면 반대색이 살아나고 같은 색은 잔해가 된다(polar.js)
 * 지대 전체에 늘 걸리는 효과(BIOMES.field, 값은 data.js FIELD): draft 내리부는 항성풍 · ripple 중력파에 출렁이는 행성 · stream 흘러가는 별 조각(맥동·시간 지연은 stats.js, 성운 장막은 그리기만)
 * 행성에 붙는 기믹은 p.gm, 행성 사이에 놓이는 것(돌풍·결정·충격파)은 G.gim 에 둔다 */
import { G, hereZone } from './state.js';
import { rnd, clamp, TAU } from './util.js';
import { BIOMES, GIM, FIELD } from './data.js';
import { viewTop } from './camera.js';
import { fs, shipR, spd } from './stats.js';
import { bounceShip, standoff, bounceSpeed, flingShip } from './impact.js';
import { burst, sparks, ringFx, shakeAdd, punch, addScore } from './fx.js';
import { beep, thump, noise, sweep, vibe } from './audio.js';
import { assignPole, poleLand, poleStep } from './polar.js';

export const gimOf = z => BIOMES[z] && BIOMES[z].gim;
/** 지금 자리에 늘 걸리는 힘(보스전에서는 없음) */
export const fieldHere = () => (G.boss ? null : BIOMES[hereZone()] && BIOMES[hereZone()].field) || null;
/** 분화구의 지금 상태: idle · warn(예고) · on(분출) 과 그 안에서의 진행(0~1) */
export function ventPhase(m) {
  const c = GIM.vent, t = m.t % c.per, w0 = c.per - c.on - c.warn;
  return t < w0 ? { st: 'idle', k: t / w0 } : t < c.per - c.on ? { st: 'warn', k: (t - w0) / c.warn } : { st: 'on', k: (t - w0 - c.warn) / c.on };
}

/** 방금 만든 행성 p(앞 행성 prev)에 그 지대의 기믹을 붙이거나 둘 사이에 놓는다 */
export function placeGim(prev, p) {
  const k = gimOf(p.z), c = GIM[k]; if (!c) return;
  const f = fs(), plain = p.t === 'n' && !p.drift && !p.sp && !p.giant;
  switch (k) {
    case 'shard':
      if (plain && G.genI >= c.from && !(prev.gm && prev.gm.k === 'shard') && Math.random() < c.p) { p.gm = { k, a: 0, on: false, out: 0 }; p.ghost = true; p.brittle = true; }
      break;
    case 'pole': if (plain) assignPole(p); break;
    case 'vent': if (plain && G.genI >= c.from && Math.random() < c.p) p.gm = { k, ang: rnd(0, TAU), t: rnd(0, c.per * .5), hit: false }; break;
    case 'flare': if (p.t === 'r' && !p.sp) p.gm = { k, t: rnd(0, c.per) }; break;
    case 'gust': {
      const y = (prev.y + p.y) / 2, last = G.gim.filter(o => o.k === 'gust').pop();
      if (G.genI >= c.from && (!last || last.y - y > c.gap * f) && Math.random() < c.p) G.gim.push({ k, y, h: c.h * f, dir: Math.random() < .5 ? -1 : 1, ph: rnd(0, 99) });
      break;
    }
    case 'prism': {
      if (G.genI < c.from || Math.random() >= c.p) break;
      const mx = (prev.x + p.x) / 2, my = (prev.y + p.y) / 2, dx = p.x - prev.x, dy = p.y - prev.y, L = Math.hypot(dx, dy) || 1;
      const side = Math.random() < .5 ? -1 : 1, off = rnd(...c.off) * f * side, r = c.r * f;
      const x = clamp(mx - dy / L * off, r + 14, G.w - r - 14), y = my + dx / L * off;
      if ([prev, p].every(q => Math.hypot(q.x - x, q.y - y) > q.cap + r + 8)) G.gim.push({ k, x, y, r, rot: rnd(0, TAU), hit: 0, fl: 0 });
      break;
    }
  }
}

/** 기체가 행성 p 에 착지했다: 앞쪽 가까운 얼음 조각 구름이 모이기 시작한다 */
export function landGim(p) {
  poleLand(p);   // 밝음·어둠 행성(polar.js)
  const reach = GIM.shard.reach * fs();
  for (const q of G.planets) {
    const m = q.gm;
    if (!m || m.k !== 'shard' || m.pole != null || m.on || q.dead || q.y >= p.y || p.y - q.y > reach) continue;
    m.on = true; sweep(500, 1500, .5, .06, 'triangle'); beep(1320, .12, 'sine', .05);
  }
}

/** 보스전이 시작된다: 행성 사이 기믹은 치우고, 서 있던 행성의 기믹도 떼어 평범한 행성으로 굳힌다 */
export function clearGim() {
  G.gim = [];
  for (const p of G.planets) { if (p.gm) { if (p.gm.k === 'shard') p.ghost = false; if (p.gm.pole != null) { p.hue = 214; delete p.geo; } delete p.gm; } delete p.wob; }   // 밝음·어둠 행성은 색 없는 항구 행성으로   // 중력파에 출렁이던 행성은 지금 자리에서 굳는다
}

export function updateGim(dt) {
  const s = G.ship, free = s.mode === 'free', f = fs();
  for (const p of G.planets) {
    const m = p.gm; if (!m) continue;
    if (m.k === 'shard') { if (m.pole != null) poleStep(p, m, dt); else shardStep(p, m, dt); }
    else if (m.k === 'vent') ventStep(p, m, dt, s, f);
    else if (m.k === 'flare') { m.t += dt; if (m.t >= GIM.flare.per) { m.t -= GIM.flare.per; G.gim.push({ k: 'wave', x: p.x, y: p.y, r: p.R, t: 0, hit: false }); thump(90, 40, .3, .18); noise(.4, .1, 1800, 200); } }
  }
  for (const o of G.gim) {
    if (o.k === 'prism') {
      o.rot += dt * .7; if (o.fl > 0) o.fl -= dt * 2.5; if (o.hit > 0) o.hit -= dt;
      else if (free && Math.hypot(s.x - o.x, s.y - o.y) < o.r + shipR()) hitPrism(o, s);
    } else if (o.k === 'wave') {
      o.t += dt; o.r += GIM.flare.v * f * dt; if (o.t > GIM.flare.life) o.dead = true;
      const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy) || 1;
      if (free && !o.hit && Math.abs(d - o.r) < 14 * f) {
        o.hit = true; const pw = GIM.flare.push * f * (1 - o.t / GIM.flare.life * .5);
        s.vx += dx / d * pw; s.vy += dy / d * pw; s.gd = 0;
        sparks(s.x, s.y, '#ffb070', 10, 260, Math.atan2(dy, dx), .7); shakeAdd(3); beep(240, .07, 'sawtooth', .05);
      }
    }
  }
  fieldStep(s, dt, f);
  if (free) fieldForces(s, dt, f, hereZone());
  G.gim = G.gim.filter(o => !o.dead);
}

/* ---------- 지대 전체에 늘 걸리는 효과(맥동·시간 지연은 stats.js, 장막은 그리기만) ---------- */
/** 중력파: 화면 오른쪽 위 쌍성 자리에서 퍼지는 파면의 중심·반지름 */
export function rippleNow() {
  const c = FIELD.ripple, f = fs();
  return { x: G.w * 1.05, y: viewTop() - 120 * f, r: (G.T % c.per) * c.v * f };
}
/** i 번째 성운 장막(높이마다 하나, 좌우로 엇갈린다) */
export function veilAt(i) {
  const c = FIELD.veil, f = fs(), h = k => { const x = Math.sin(i * 91.7 + k * 13.3) * 43758.5453; return x - Math.floor(x); };
  return { x: G.w * (.2 + .6 * h(1)) + Math.sin(G.T * .15 + i) * 20 * f, y: i * c.gap * f + (h(2) - .5) * 120 * f, R: (c.R[0] + (c.R[1] - c.R[0]) * h(3)) * f, i };
}
function fieldStep(s, dt, f) {
  const k = fieldHere(), c = FIELD[k]; if (!c) return;
  if (k === 'ripple') {   // 파면이 지나간 행성은 파면 방향으로 출렁였다 가라앉는다
    const o = rippleNow(), top = viewTop() - 200 * f;
    for (const p of G.planets) {
      if (p.drift || p.sp || p.dead || p.y < top || (BIOMES[p.z] || {}).field !== 'ripple') continue;
      const w = p.wob || (p.wob = { x0: p.x, y0: p.y }), dx = w.x0 - o.x, dy = w.y0 - o.y, d = Math.hypot(dx, dy) || 1, since = (o.r - d) / (c.v * f);
      const e = since > 0 ? Math.sin(since * 9) * Math.exp(-since / c.damp * 2.2) * c.amp * f : 0;
      p.x = w.x0 + dx / d * e; p.y = w.y0 + dy / d * e;
    }
  } else if (k === 'stream') {   // 별 조각이 높이마다 엇갈린 방향으로 흐른다
    const W = G.w, [v0, v1] = c.v;
    for (const t of G.stars) {
      if (t.got) continue;
      const dir = Math.floor(t.y / (c.band * f)) % 2 ? 1 : -1, h = Math.sin(t.ph * 7.3) * .5 + .5;
      t.x += dir * (v0 + (v1 - v0) * h) * f * dt;
      if (t.x > W - 10) t.x = 10; else if (t.x < 10) t.x = W - 10;
    }
  }
}

function shardStep(p, m, dt) {
  if (p.dead) { m.out = Math.min(1, m.out + dt / .8); return; }
  if (!m.on || m.a >= 1) return;
  m.a = Math.min(1, m.a + dt / GIM.shard.dur);
  if (m.a >= .8) p.ghost = false;   // 거의 다 모이면 붙잡을 수 있다
  if (m.a >= 1) { ringFx(p.x, p.y, 'rgba(200,245,255,.9)', p.R * .8, p.R * 1.9, .45, 3); burst(p.x, p.y, '#dff8ff', 14, 160); beep(1760, .1, 'sine', .05); }
}

function ventStep(p, m, dt, s, f) {
  const was = ventPhase(m).st; m.t += dt;
  const ph = ventPhase(m), c = GIM.vent;
  if (ph.st === 'warn' && was === 'idle') { m.hit = false; thump(60, 30, .9, .12); }
  if (ph.st !== 'on') return;
  if (was !== 'on') { thump(80, 26, .5, .35); noise(.6, .3, 1400, 120); shakeAdd(4); }
  const ca = Math.cos(m.ang), sa = Math.sin(m.ang), ox = p.x + ca * p.R, oy = p.y + sa * p.R;
  if (Math.random() < dt * 90) { const a = m.ang + rnd(-c.half, c.half) * .8, v = rnd(200, 360) * f; G.parts.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: rnd(.35, .55), c: 'hsl(' + rnd(12, 42) + ',100%,' + rnd(55, 72) + '%)', s: rnd(2, 4) }); }
  if (m.hit || s.inv > 0) return;
  const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy) || 1, sr = shipR();
  if (d < p.R || d > p.R + c.len * f + sr) return;
  const da = Math.abs(((Math.atan2(dy, dx) - m.ang) % TAU + TAU * 1.5) % TAU - Math.PI);
  if (da > c.half + sr / d) return;
  m.hit = true;
  const v = spd() * c.v;
  flingShip(ca * v, sa * v);
  sparks(s.x, s.y, '#ffd08a', 16, 380, m.ang, .6); burst(s.x, s.y, '#ff7a30', 14, 220); shakeAdd(7); punch(.03); vibe(30);
  beep(180, .12, 'sawtooth', .08);
}

function hitPrism(o, s) {
  const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy) || 1;
  bounceShip(o.x, o.y, dx / d, dy / d, standoff(o.r, 3), bounceSpeed(1.15));
  s.last = null; o.hit = .5; o.fl = 1;
  const a = Math.atan2(s.vy, s.vx);
  for (let i = 0; i < 6; i++) sparks(o.x, o.y, 'hsl(' + (i * 60) + ',100%,72%)', 3, 340, a + (i - 2.5) * .12, .12);
  ringFx(o.x, o.y, '#fff', o.r * .6, o.r * 3, .35, 2); shakeAdd(3); beep(1500, .06, 'triangle', .07); beep(2000, .08, 'sine', .04);
  for (let i = 0; i < 2; i++) { const b = a + (i ? .35 : -.35), r = o.r + 40 * fs(); G.stars.push({ x: clamp(o.x + Math.cos(b) * r, 14, G.w - 14), y: o.y + Math.sin(b) * r, got: false, ph: rnd(0, TAU), br: 'prism' }); }
  addScore(15, o.x, o.y - o.r - 12, '#cfe0ff', '굴절!', 16);
}

/** 가상 비행에서도 지대의 지속적인 힘만 적용한다. */
export function fieldForces(s, dt, f, zone) {
  for (const o of G.gim) {
    if (o.k === 'gust') {
      const u = Math.abs(s.y - o.y) / o.h;
      if (u < 1) s.vx += o.dir * GIM.gust.pow * f * dt * (1 - u * u);
    }
  }
  if (BIOMES[zone]?.field === 'draft') s.vy += FIELD.draft.pow * f * dt;
  for (const h of G.holes) { // 중력 렌즈
    if (gimOf(h.z) !== 'lens') continue;
    const R = GIM.lens.R * f, dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < R) { const a = GIM.lens.pull * f * (1 - d / R); s.vx += dx / d * a * dt; s.vy += dy / d * a * dt; }
  }
}
