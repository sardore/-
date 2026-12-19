// node swingby/tools/trail-test.mjs (Node 22+). 렌더러와 오디오 없이 실제 게임 모듈을 실행한다.
import assert from 'node:assert/strict';
const noop = () => {};
const canvas = { style: {}, addEventListener: noop, getContext: () => ({}) };
Object.assign(globalThis, {
  window: globalThis, innerWidth: 420, innerHeight: 860, devicePixelRatio: 1,
  location: { search: '' }, localStorage: { getItem: () => null, setItem: noop },
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  document: { createElement: () => ({...canvas}), getElementById: () => canvas, addEventListener: noop },
  addEventListener: noop, requestAnimationFrame: noop
});
let seed = 123;
Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
await import('../js/main.js');
const { G } = window.__dbg;
const { startRun } = await import('../js/progress.js');
const { planTrails } = await import('../js/trail-plan.js');
const { inZone } = await import('../js/boss-attacks.js');
const { DT } = await import('../js/trajectory.js');
const { updateBoss } = await import('../js/boss.js');
const { stepShip, pressStart, pressEnd } = await import('../js/player.js');
const { STRAIL } = await import('../js/star-tricks.js');
const d = window.__dbg;
let casts = 0, flights = 0, skipped = 0;
for (const id of [8, 30]) for (let i = 0; i < 24; i++) {
  startRun(); d.jump(id); d.sim(4, { nobot: true });
  const b = G.boss, s = G.ship;
  assert.equal(b.state, 'fight');
  b.q = []; G.haz = []; s.inv = 0;
  const planets = G.planets.filter(p => !p.ghost && !p.dead);
  const p = planets[i % planets.length];
  const a = Math.random() * Math.PI * 2, r = (p.R + p.cap) / 2;
  Object.assign(s, { mode:'orb', p, r, a, dir: i % 2 ? 1 : -1, x:p.x+r*Math.cos(a), y:p.y+r*Math.sin(a) });
  d.atk('startrail', 1); d.turn();
  const h = G.haz.find(o => o.k === 's_trail');
  if (!h) { skipped++; continue; }
  assert.equal(h.rings.length, 2);
  assert.ok(h.rings.every(q => Number.isFinite(q.g)));
  const plan = planTrails([h], inZone);
  assert.ok(plan);
  casts++;
  if (Number.isFinite(plan.wait)) flights++;
  b.q = [];
  for (let j = 0; j * DT < STRAIL.arm + STRAIL.dur; j++) {
    if (j === Math.ceil(plan.wait / DT)) { pressStart(); s.charge = plan.charge; pressEnd(); }
    updateBoss(DT); stepShip(DT);
    assert.ok(!(s.inv > 0), 'ring hit ' + id + '/' + i);
    assert.equal(G.st, 'play');
  }
}
console.log({ casts, flights, skipped });
assert.equal(casts, 48); assert.ok(flights > 0);
// 경기장 전체를 덮는 기존 공격은 그대로 남고 새 고리만 취소된다.
startRun(); d.jump(30); d.sim(4, { nobot: true });
G.boss.q = [];
const blocked = { k:'zone', shape:'c', x:0, y:0, r:1e6, t:0, delay:0, fuse:.2, blast:5 };
G.haz = [blocked];
d.atk('startrail', 1); d.turn();
assert.deepEqual(G.haz, [blocked]);
