import { cloneWorld, runTurn, inside, scaleAt, duckPos } from './sim.js';

// 여러 방향을 물리로 직접 쏴 보고 가장 나은 것을 고른다. skill 0~1: 시도 횟수와 손떨림이 달라진다.
export function botAims(world, o, skill = 0.6, rnd = Math.random) {
  const mine = world.stones.filter(s => s.a && s.o === o), foes = world.stones.filter(s => s.a && s.o !== o);
  if (!foes.length) return {};
  const jit = (a, k) => { const e = (1 - skill) * 0.16 * k * (rnd() + rnd() - 1), m = 1 + (1 - skill) * 0.3 * (rnd() - 0.5); return [Math.round((a[0] - a[1] * e) * m), Math.round((a[1] + a[0] * e) * m)]; };
  const toward = (x, y) => {
    const f = foes[Math.floor(rnd() * foes.length)], spread = 26;
    const dx = f.x + (rnd() - 0.5) * 2 * spread - x, dy = f.y + (rnd() - 0.5) * 2 * spread - y, l = Math.sqrt(dx * dx + dy * dy) || 1, p = 450 + rnd() * 550;
    return [dx / l * p, dy / l * p];
  };
  if (!mine.length) { const p = duckPos(o); const a = toward(p.x, p.y), l = Math.sqrt(a[0] ** 2 + a[1] ** 2); return { d: jit([a[0] / l * 1000, a[1] / l * 1000], 1.4) }; }
  const mains = mine.filter(s => s.k === 's'), use = mains.length ? mains : mine, out = {};
  const tries = Math.round((8 + 22 * skill) / Math.sqrt(use.length)), s2 = scaleAt(world.lv + (world.willShrink ? 1 : 0));
  for (const s of use) {
    let best = null, bv = -1e9;
    for (let k = 0; k < tries; k++) {
      let a = [0, 0];
      if (k > 0) {
        if (k % 5 === 4 || (world.coin && k % 6 === 3)) { // 안쪽(또는 별)으로 피신
          const c = world.coin && k % 6 === 3 ? world.coin : { x: (rnd() - 0.5) * 200, y: (rnd() - 0.5) * 200 };
          const dx = c.x - s.x, dy = c.y - s.y, l = Math.sqrt(dx * dx + dy * dy) || 1, p = Math.min(1000, Math.sqrt(2 * 900 * l) / 1080 * 1000);
          a = [dx / l * p, dy / l * p];
        } else a = toward(s.x, s.y);
      }
      const w = cloneWorld(world); runTurn(w, { [o]: { ...out, [s.i]: a } });
      let v = k ? 0 : -0.35;
      for (const q of w.outs) v += q.o === o ? -2.6 : q.by === o ? 1.7 : 0.7;
      v += w.got.filter(g => g === o).length * 0.8;
      for (const q of w.stones) if (q.a) {
        const d = Math.sqrt(q.x * q.x + q.y * q.y) / 300;
        if (q.o === o) { v -= d * 0.45; if (!inside(world.map, s2, q.x, q.y)) v -= 1.8; } else v += d * 0.18;
      }
      v += rnd() * (1 - skill) * 0.5;
      if (v > bv) { bv = v; best = a; }
    }
    out[s.i] = Math.abs(best[0]) + Math.abs(best[1]) < 40 ? [0, 0] : jit(best, 1);
  }
  return out;
}
export function botCard(offer, rnd = Math.random) { return offer[Math.floor(rnd() * offer.length)]; }
