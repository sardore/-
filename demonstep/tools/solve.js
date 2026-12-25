// 맵을 깰 수 있는지 찾는다. 누르는 때는 박자에 가까울수록 좋게 친다.  node tools/solve.js [저장] [별]
import { LEVEL as L, PARTS } from '../js/level.js'; import { step, clone, DX } from '../js/sim.js'; import { writeFileSync } from 'node:fs';
export function solve(want = 0, from = L.start(), T = 4) {
  let layer = [{ p: from, c: 0, h: null }]; const total = Math.ceil(L.end / DX);
  for (let n = from.n; n < total; n += T) {
    const next = new Map(); globalThis.REACH ||= new Map(); for (const a of layer) { const k = Math.floor(a.p.n * DX) + ',' + Math.floor(a.p.y); REACH.set(k, 1); }
    for (const a of layer) for (const hold of [false, true]) { const p = clone(a.p), ch = hold !== p.hold; let c = a.c; if (ch) { const x = p.n * DX; if (p.m === 'ship') c += 0.6; else if (hold) { const d = Math.abs(x / 2 - Math.round(x / 2)) * 2, e = Math.abs(x / 4 - Math.round(x / 4)) * 4; c += 1 + d * 3 + Math.min(1, e) * 0.6; } } if (p.m === 'ship') { const lo = 0; c += Math.abs(p.v) * 0.004; }
      for (let i = 0; i < T && !p.dead; i++) step(L, p, hold); if (p.dead) continue; const q = p.m === 'ship' ? 6 : 16, k = `${Math.round(p.y * q)},${Math.round(p.v * (p.m === 'ship' ? 0.7 : 1))},${p.s}${p.on ? 1 : 0}${hold ? 1 : 0}${p.buf ? 1 : 0},${p.m === 'cube' ? p.orb : ''},${p.coins & want}`; const o = next.get(k); if (!o || c < o.c) next.set(k, { p, c, h: ch ? { n, hold, prev: a.h } : a.h }); }
    if (!next.size) return { fail: n * DX, layer }; layer = [...next.values()]; if (layer.length > 6000) { layer.sort((a, b) => a.c - b.c); layer.length = 6000; }
    const ports = layer[0].p;
  }
  layer = layer.filter(a => (a.p.coins & want) === want); if (!layer.length) return { fail: -1 }; layer.sort((a, b) => a.c - b.c); const ev = []; for (let h = layer[0].h; h; h = h.prev) ev.unshift([h.n, h.hold ? 1 : 0]); return { ev, cost: layer[0].c, coins: layer[0].p.coins };
}
export function run(ev, to = Infinity) { const p = L.start(); let i = 0, hold = false; const end = Math.min(to, L.end / DX); while (p.n < end && !p.dead) { while (i < ev.length && ev[i][0] <= p.n) hold = !!ev[i++][1]; step(L, p, hold); } return p; }
export function windows(ev) { const W = []; for (let i = 0; i < ev.length; i++) { if (!ev[i][1]) continue; const next = ev.findIndex((e, j) => j > i && e[1]), to = (ev[next + 0]?.[0] ?? ev[i][0]) + 200; const ok = d => { const e = ev.map((q, j) => (j === i || j === i + 1 ? [q[0] + d, q[1]] : q)); if (d < 0 && i && e[i][0] <= e[i - 1][0]) return false; if (e[i + 2] && e[i + 1][0] >= e[i + 2][0]) return false; return !run(e, Math.min(to, ev[next]?.[0] + 20 || to)).dead; }; let a = 0, b = 0; while (a > -40 && ok(a - 1)) a--; while (b < 40 && ok(b + 1)) b++; W.push({ x: ev[i][0] * DX, ms: Math.round((b - a) * 1000 / 240), a, b }); } return W; }
if (process.argv[1]?.endsWith('solve.js')) {
  const t = Date.now(), r = solve(); if (r.fail) { const b = r.fail / 16 | 0; console.log('막힘 x', r.fail.toFixed(1), '마디', b, '칸', (r.fail % 16).toFixed(1), PARTS.filter(p => p.bar <= b).pop().name, r.layer?.slice(0, 5).map(a => `y${a.p.y.toFixed(2)} v${a.p.v.toFixed(1)} s${a.p.s}`).join(' | ')); for (let bb = Math.max(0, b - 1); bb <= b + 1; bb++) { console.log('--', bb); for (let y = 9; y >= 0; y--) console.log(String(y), Array.from({ length: 16 }, (_, c) => { const o = L.objs.find(o => Math.floor(o.x) === bb * 16 + c && o.y === y); return o ? o.k : REACH.has((bb * 16 + c) + ',' + y) ? '~' : '.'; }).join('')); } process.exit(1); }
  console.log('깸', r.ev.filter(e => e[1]).length, '번 누름', Date.now() - t, 'ms, 별', r.coins.toString(2)); const W = windows(r.ev); for (const q of PARTS) { const n = PARTS[PARTS.indexOf(q) + 1]?.x ?? 1e9; const w = W.filter(a => a.x >= q.x && a.x < n); if (w.length) console.log(q.name, w.map(a => `${(a.x / 16 | 0)}.${(a.x % 16).toFixed(1)}:${a.ms}`).join(' ')); }
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(r.ev));
}
