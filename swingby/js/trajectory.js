/* 실제 조작과 가상 발사가 같은 한 틱을 사용한다. 예측은 기체 복사본만 변경한다. */
import { G } from './state.js';
import { PI, TAU } from './util.js';
import { spd, orbSpd, capOf, minOrbit, maxOrbit, timeMul, decRate, fs, curDef, shipR, o2max } from './stats.js';
import { SPECIAL, megaPull } from './special.js';
import { DASH_MIN } from './impact.js';
import { sooted } from './star-skills.js';
import { twinBlocked } from './twin.js';
import { heatMul, bounceHeat } from './heat.js';
import { fieldForces } from './zone-gim.js';
import { viewBot } from './camera.js';

export const fieldPhysics = () => !G.boss && !G.ops && !G.tuto && !G.twin && !G.pre;

// 고정된 일반 행성에서 기준을 구한다. 새 행성이 생겨도 비행 도중 분모가 바뀌지 않는다.
export function scales(planets = G.planets) {
  let sum = 0, n = 0, gap = 0, pairs = 0, prev;
  for (const p of planets) {
    if (p.dead || p.ghost || p.sp || p.gm || p.drift || p.noCap) { prev = null; continue; }
    if (p.t === 'n') { sum += (minOrbit(p) + maxOrbit(p)) / 2; n++; }
    if (prev && p.y < prev.y) { gap += Math.hypot(p.x - prev.x, p.y - prev.y); pairs++; }
    prev = p;
  }
  const p = G.ship.p;
  const radius = n ? sum / n : (minOrbit(p) + maxOrbit(p)) / 2;
  return { radius, gap: pairs ? gap / pairs : radius * 2 };
}

export function angularSpeed(s) {
  const p = s.p, r = Math.max(s.r, 8);
  const divisor = fieldPhysics() ? Math.sqrt(r * scales().radius) : r;
  return orbSpd() * (G.boss ? .58 : 1) * (p.sp?.orb || 1) * timeMul(p) / divisor;
}

export function advanceOrbit(s, dt) {
  const p = s.p, boss = G.boss;
  if ((!boss || (p.sp && p.sp.arena)) && !(s.grace > 0)) s.r -= decRate(p) * dt;   // 보스전에도 아레나의 웜홀은 궤도가 줄어든다(shield.js)
  const mo = maxOrbit(p); if (s.r > mo) s.r += (mo - s.r) * Math.min(1, dt * 5);   // 너무 먼 궤도로 붙었으면 부드럽게 끌려 들어온다
  const da = angularSpeed(s) * dt;
  s.a += s.dir * da; s.swept += da;
  s.x = p.x + Math.cos(s.a) * s.r; s.y = p.y + Math.sin(s.a) * s.r;
}

const CHARGE_T = .6;      // 돌진 세기 1.0 인 기체의 차지가 가득 차는 시간(초). 세기에 반비례한다(강한 돌진일수록 빨리 찬다)
export const chargeTime = () => CHARGE_T / curDef().dash;


export function launch(s, charge, gap) {
  const from = s.p, boost = 1 + curDef().dash * Math.max(0, (charge - .1) / .9), v = spd() * boost * (from.sp && from.sp.k === 'sling' ? SPECIAL.sling : 1);   // 새총 행성은 더 빠르게 쏜다(special.js). 돌격 판정(boost)은 그대로
  s.grace = 0; s.fallT = .4; s.mode = 'free'; s.vx = -Math.sin(s.a) * s.dir * v; s.vy = Math.cos(s.a) * s.dir * v;
  s.last = from; s.air = 0; s.hitF = false; s.boost = boost; s.charging = false;
  s.travel = 0; s.gap = fieldPhysics() ? (gap || scales().gap) : 0;
  s.gd = 0; s.gSkip = null; s.net = false; s.bumped = false;
  if (boost > DASH_MIN) {
    const f = boost - 1;
    s.gd = Math.max(capOf(from) * 1.1 + 20 * fs(), f * 300 * fs());
    s.gSkip = G.planets.filter(q => q !== from && Math.hypot(q.x - from.x, q.y - from.y) < capOf(from) + capOf(q));
  }
  return boost;
}

const DASH_TAU = .55;            // 돌격 속도가 원래 속도로 돌아오는 시간 상수
/** 비행 속도 보정: 돌격 속도는 서서히 원래대로, 보스전에서는 바람·블랙홀로 과속하지 않게 */
export function regulateSpeed(s, dt, base) {
  const m = Math.hypot(s.vx, s.vy);
  if (s.boost > 1.003) {
    s.boost = 1 + (s.boost - 1) * Math.exp(-dt / DASH_TAU);
    if (m > 0) { const k = base * s.boost * heatMul(s) / m; s.vx *= k; s.vy *= k; }
  } else if (G.boss && !s.worm) {   // 보스전에서 웜홀로 쏘아진 동안은 그 속도 그대로(shield.js)
    const mx = base * 1.25 * heatMul(s); if (m > mx) { s.vx *= mx / m; s.vy *= mx / m; }
  }
}

export function move(s, dt) {
  const distance = Math.hypot(s.vx, s.vy) * dt;
  s.travel = (s.travel || 0) + distance;
  s.x += s.vx * dt; s.y += s.vy * dt; s.air += dt;
  if (s.gd > 0) s.gd -= distance;
}

export function reflect(s, top, bounce) {
  const boss = G.boss;
  if (s.x < 6 && s.vx < 0) { s.x = 6; s.vx *= -1; s.gd = 0; bounce(0); }
  if (s.x > G.w - 6 && s.vx > 0) { s.x = G.w - 6; s.vx *= -1; s.gd = 0; bounce(PI); }
  if (boss && s.y < top + 10 && s.vy < 0) { s.y = top + 10; s.vy *= -1; s.gd = 0; s.worm = false; bounce(PI / 2); }
  if (s.last && Math.hypot(s.x - s.last.x, s.y - s.last.y) > capOf(s.last) + 8) s.last = null;
}

export function reach(s, p) {
  const cap = capOf(p);
  if (!fieldPhysics() || !s.gap || !s.travel || s.mode !== 'free' || s.worm || s.net || s.bumped) return cap;
  return p.R + (cap - p.R) / Math.hypot(1, s.travel / s.gap);
}

export function contact(s, planets = G.planets, time = 0, gone) {
  for (const p of planets) {
    if (p === s.last || gone?.has(p) || p.dead || p.ghost || p.noCap || sooted(p) || (s.worm && p !== s.wormTo) || twinBlocked(p)) continue;   // 그을음이 앉은 행성은 붙잡을 수 없다(star-skills.js) · 웜홀로 나는 동안은 출구 행성만 · noCap: 잠시 붙잡을 수 없는 행성(외피 탈출 도입 중의 목적지, escape.js)
    const drift = p.drift;
    const x = time && drift ? drift.x0 + Math.sin(drift.t + time * drift.sp) * drift.amp : p.x;
    const y = time && p.sp?.k === 'lift' ? p.sp.y0 + Math.sin(p.sp.t + time * p.sp.w) * p.sp.A : p.y;
    const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy);
    if (d >= reach(s, p)) continue;
    if (d < p.R * .4) return { crash: true };
    if (s.gd > 0 && d > p.R + 10 && s.gSkip && s.gSkip.includes(p)) continue;   // 몸체에 닿을 만큼 박으면 그대로 붙잡힌다
    if (dx * s.vx + dy * s.vy >= 0 || d < p.R + 10) return { p, dx, dy, d };
  }
  return null;
}

// 한 프레임을 두 번 적분하는 game.step의 60Hz 기준. 화면·소리·난수·턴 처리는 건드리지 않는다.
const DT = 1 / 120;
export function trace(source, options = {}) {
  const { planets = G.planets, charge = 0, wait = 0, path, unsafe, gap, direct } = options;
  const s = { ...source }, b = G.boss, speed = spd();
  const end = options.end ?? (b ? G.bo2 : o2max());
  if (!Number.isFinite(end) || end <= 0) return null;
  const stop = b ? G.arenaBot : viewBot(), gone = new Set();
  const hazards = b ? G.haz.filter(h => !h.dead && h.out == null && (h.k === 'wind' || h.k === 'hole')) : [];
  let fired = false, bounced = false, landed = null;
  const bounce = () => { bounced = true; if (b) bounceHeat(s); };
  for (let tick = 0; tick * DT < end; tick++) {
    const t = (tick + 1) * DT, scroll = b ? (b.sv || 0) * t : 0;
    if (unsafe && unsafe(s, t, scroll, gone)) return null;
    if (!fired && tick * DT >= wait) {
      launch(s, charge, gap);
      if (s.p.brittle) gone.add(s.p);
      fired = true;
    }
    if (s.mode === 'orb') {
      advanceOrbit(s, DT);
      if (s.r <= s.p.R + 3 || (b && s.y > stop - scroll + 40)) return null;
      continue;
    }
    for (const h of hazards) {
      if (h.k === 'wind') s.vx += h.dir * 230 * fs() * DT;
      else {
        const dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy);
        if (d < h.r + shipR() - 1) return null;
        if (d < (h.pull || 150 * fs())) {
          const a = (h.str || 16000) * fs() / (d / fs() + 40);
          s.vx += dx / d * a * DT; s.vy += dy / d * a * DT;
        }
      }
    }
    regulateSpeed(s, DT, speed);
    if (!b) megaPull(s, DT);
    move(s, DT);
    reflect(s, G.arenaTop - scroll, bounce);
    if (path) path.push([s.x, s.y]);
    if (direct && bounced) return null;
    if (b && Math.hypot(s.x - b.x, s.y - b.y + scroll) < b.hr + shipR() + 3) return null;
    if (!b && G.holes.some(h => Math.hypot(s.x - h.x, s.y - h.y) < h.r + 6)) return null;
    const hit = contact(s, planets, t, gone);
    if (hit?.crash) return null;
    if (hit) {
      landed = hit.p;
      if (!unsafe) return landed;
      Object.assign(s, { mode: 'orb', p: landed, r: Math.max(hit.d, minOrbit(landed)),
        a: Math.atan2(hit.dy, hit.dx), dir: hit.dx * s.vy >= hit.dy * s.vx ? 1 : -1 });
    } else {
      if (s.air > (b ? G.bo2 : o2max()) || (s.air >= .4 && s.y > stop - scroll + 40)) return null;
      if (!b && G.gim.some(o => o.k === 'prism' && !(o.hit > t) && Math.hypot(s.x - o.x, s.y - o.y) < o.r + shipR())) return null;
      if (!b) fieldForces(s, DT, fs(), s.p.z || G.biome);
    }
    if (options.length && s.travel >= options.length) return null;
  }
  return unsafe ? (landed || true) : null;
}

function atAngle(p, r, dir, a) {
  return { p, r, a, dir, x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a),
    mode: 'orb', swept: 0, heat: 0, worm: false };
}

// 목표를 가로지르는 접선 양쪽을 검사한다. 한 점만 맞는 배치는 통과시키지 않는다.
export function routeOpen(from, to, planets) {
  const dx = to.x - from.x, dy = to.y - from.y, distance = Math.hypot(dx, dy);
  const r = (minOrbit(from) + maxOrbit(from)) / 2;
  if (distance <= r + to.R || distance <= from.R + minOrbit(to)) return false;
  const { gap } = scales(planets);
  const margin = (capOf(to) - to.R) / Math.hypot(1, distance / gap);
  const end = Math.min(o2max(), (distance + capOf(to)) / spd());
  for (const dir of [-1, 1]) {
    let center = false, open = false;
    for (const offset of [0, .5, -.5, 1, -1]) {
      const a = Math.atan2(dy, dx) - dir * Math.acos(Math.min(1, (r + margin * offset) / distance));
      const hit = trace(atAngle(from, r, dir, a), { planets, gap, end, direct: true }) === to;
      if (hit && center) { open = true; break; }
      if (offset === 0) center = hit;
      if (!center) break;
    }
    if (!open) return false;
  }
  return true;
}

// 현재 궤도 반지름을 고정하고 전방위 발사와 다음 행성을 겨냥한 발사를 비교한다.
export function measureFlight(samples = 180) {
  const s = G.ship;
  if (!fieldPhysics() || s.mode !== 'orb' || !Number.isSafeInteger(samples) || samples < 1) return null;
  const next = G.planets.filter(p => p.y < s.p.y && !p.dead && !p.ghost && !p.noCap)
    .sort((a,b) => b.y - a.y)[0];
  if (!next) return null;
  const { gap } = scales();
  let forward = 0, skip = 0, aimed = 0, hits = 0, streak = 0, best = 0, first = 0;
  for (let i = 0; i < samples; i++) {
    const q = atAngle(s.p, s.r, s.dir, TAU * i / samples);
    const dx = next.x - q.x, dy = next.y - q.y;
    const aiming = s.dir * (dy * Math.cos(q.a) - dx * Math.sin(q.a)) > 0 &&
      Math.abs(dx * Math.cos(q.a) + dy * Math.sin(q.a)) < next.R;
    const hit = trace(q, { gap });
    if (aiming) { aimed++; if (hit === next) hits++; }
    if (hit && hit.y < s.p.y) { forward++; if (hit.y < next.y) skip++; }
    streak = hit === next ? streak + 1 : 0;
    if (streak === i + 1) first++;
    best = Math.max(best, streak);
  }
  const arc = TAU * Math.min(samples, Math.max(best, first + streak)) / samples;
  return { samples, forward: forward / samples, skip: skip / samples, aimed,
    accuracy: aimed ? hits / aimed : null, windowMs: arc * 1000 / angularSpeed(s) };
}

// 이미 예고한 위치는 바꾸지 않는다. 기존 존과 새 공격을 함께 검사하고
// 연속으로 피할 수 있는 발사 시점이 없으면 한 공전 내에서 예고 시간을 늘려 재검사한다.
export function checkVolley(fresh, inZone) {
  const b = G.boss, s = G.ship;
  if (!b || !fresh.length || s.mode !== 'orb' || G.twin || G.ops || G.tuto || b.tw || b.esc) return;
  const zones = G.haz.filter(h => h.k === 'zone' && !h.dead && h.t < h.delay + h.fuse + h.blast);
  const period = TAU / angularSpeed(s);
  const lead = Math.min(...fresh.map(h => h.delay + h.fuse));
  const active = zones.map(h => ({ h, start: h.delay + h.fuse - h.t, added: fresh.includes(h) }));
  const local = { x: 0, y: 0 };
  function test(extra, baseline = false) {
    let end = 0;
    for (const z of active) {
      z.on = z.start + (z.added ? extra : 0);
      z.off = z.on + z.h.blast;
      end = Math.max(end, z.off);
    }
    function unsafe(ship, t, scroll, gone) {
      for (const z of active) {
        if (t < z.on || (baseline && z.added)) continue;
        const h = z.h;
        if (h.p) {
          gone.add(h.p);
          if (ship.mode === 'orb' && ship.p === h.p) return true;
        }
        if (t >= z.off) continue;
        local.x = ship.x; local.y = ship.y + (h.anchor ? scroll : 0);
        if (inZone(h, local)) return true;
      }
      return false;
    }
    if (trace(s, { unsafe, end, wait: Infinity })) return true;
    const window = Math.min(period, lead + extra);
    for (const held of [false, true]) {
      let prev = false;
      for (let i = 1; i <= 24; i++) {
        const wait = i * window / 24;
        const charge = held ? Math.min(1, wait / chargeTime()) : 0;
        const ok = !!trace(s, { unsafe, end, wait, charge });
        if (ok && prev) return true;
        prev = ok;
      }
    }
    return false;
  }
  const stats = b.dodgeChecks ||= { checked: 0, extended: 0, unresolved: 0, prior: 0 };
  stats.checked++;
  if (test(0)) return;
  if (!test(0, true)) { stats.prior++; return; }
  const overlap = Math.max(0, ...active.filter(z => !z.added).map(z => z.off - lead));
  const delays = [period / 4, period / 2, period];
  if (overlap > 0 && overlap < period) delays.push(overlap);
  for (const extra of delays.sort((a,b) => a - b)) {
    if (!test(extra)) continue;
    for (const h of fresh) h.fuse += extra;
    stats.extended++;
    return;
  }
  // 한 번의 발사로 풀지 못해도 돌격·연속 발사 등은 가능하다. 공격을 삭제하지 않는다.
  stats.unresolved++;
}
