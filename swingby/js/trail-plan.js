// 별의 일주: 한 경로에서 각 고리를 지나는 모든 순간의 허용 각도를 교차한다.
import { G } from './state.js';
import { fs, shipR } from './stats.js';
import { TAU, rnd, dist } from './util.js';
import { STRAIL, GUIDE } from './star-tricks.js';
import { aroundR } from './star-skills.js';
import { advanceScroll } from './boss-arena.js';
import { moveBoss } from './boss.js';
import { trace, DT, chargeTime, angularSpeed } from './trajectory.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const end = STRAIL.arm + STRAIL.dur;

export function planTrails(fresh, inZone) {
  const s = G.ship, b = G.boss;
  if (!b || s.mode !== 'orb') return null;
  const fk = fs(), sr = shipR(), width = STRAIL.band * fk / 2 + sr * .6;
  const copy = { ...b, q: [] }, frames = [];
  let scroll = 0;
  for (let j = 0; j * DT < end; j++) {
    scroll += advanceScroll(copy, DT);
    copy.hy = G.arenaTop - scroll + b.off;
    moveBoss(DT, copy, j * DT);
    frames.push({ x: copy.x, y: copy.y, scroll });
  }
  const hazards = G.haz.filter(h => !h.dead && h.out == null);
  const zones = hazards.filter(h => h.k === 'zone');
  const guides = hazards.filter(h => h.k === 's_guide' && h.boom < 0);
  const rings = hazards.filter(h => h.k === 's_trail').flatMap(h =>
    h.rings.map(q => ({ q, h, fixed: !fresh.includes(h) })));
  const local = {};
  function unsafe(ship, t, dy, gone, center) {
    for (const h of zones) {
      const age = h.t + t - h.delay - h.fuse;
      if (age < 0) continue;
      if (h.p) {
        gone.add(h.p);
        if (ship.mode === 'orb' && ship.p === h.p) return true;
      }
      if (age >= h.blast) continue;
      local.x = ship.x; local.y = ship.y + (h.anchor ? dy : 0);
      if (inZone(h, local)) return true;
    }
    for (const h of guides) {
      const age = h.t + t - h.fuse;
      if (Math.abs(age) <= DT && (gone.has(h.p) || dist(ship, h.p) > aroundR(h.p, fk) + GUIDE.safe * fk)) return true;
    }
    const d = dist(ship, center);
    for (const r of rings) {
      const { q, h } = r;
      if (t + h.t <= STRAIL.arm || t + h.t >= end) continue;
      const moving = Math.min(t, t + h.t - STRAIL.arm);
      const radius = Math.max(b.hr + 30 * fk, q.r - STRAIL.drift * fk * moving);
      if (Math.abs(d - radius) > width + sr * .5) continue;
      const angle = Math.atan2(ship.y - center.y, ship.x - center.x) - q.w * t;
      const half = h.gap / 2 - Math.atan2(sr, d);
      if (r.fixed) {
        if (Math.abs(wrap(angle - q.g)) > half) return true;
        continue;
      }
      // ±π 경계를 가로질러도 같은 틈으로 처리한다.
      r.origin ??= angle;
      const offset = wrap(angle - r.origin);
      r.lo = Math.max(r.lo, offset - half);
      r.hi = Math.min(r.hi, offset + half);
      if (r.lo > r.hi) return true;
    }
    return false;
  }

  function tryPath(wait, held) {
    for (const r of rings) { r.origin = null; r.lo = -Infinity; r.hi = Infinity; }
    const charge = held ? Math.min(1, wait / chargeTime()) : 0;
    if (!trace(s, { frames, end, wait, charge, unsafe })) return null;
    for (const r of rings) if (!r.fixed) {
      // 이 경로가 닿지 않는 고리는 각도 제약이 없다.
      r.q.g = r.origin == null ? rnd(0, TAU) : r.origin + rnd(r.lo, r.hi);
    }
    return { wait, charge };
  }
  const stay = tryPath(Infinity, false);
  if (stay) return stay;
  const period = Math.min(end, TAU / angularSpeed(s));
  for (let i = 1; i <= 32; i++) {
    const wait = period * i / 32;
    const plan = tryPath(wait, false) || tryPath(wait, true);
    if (plan) return plan;
  }
  // 다른 공격이 모든 후보를 막으면 이번에 추가한 고리만 생략한다.
  return null;
}
