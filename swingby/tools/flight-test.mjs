// node swingby/tools/flight-test.mjs (Node 22+). 렌더러와 오디오 없이 실제 게임 모듈을 실행한다.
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
const { gen } = await import('../js/world.js');
const { stepShip, pressStart, pressEnd } = await import('../js/player.js');
const { spd, capOf, orbSpd } = await import('../js/stats.js');
const { trace, angularSpeed, reach, scales, measureFlight, checkVolley } = await import('../js/trajectory.js');

function reset() {
  startRun();
  G.st = 'play';
  gen();
  assert.equal(G.routeMisses, 0);
}
reset();
const s = G.ship, p = G.planets[1], { gap, radius } = scales();
assert.equal(angularSpeed(s), orbSpd() / Math.sqrt(s.r * radius));
const flying = { ...s, mode: 'free', travel: gap, gap };
assert.ok(Math.abs((reach(flying, p) - p.R) / (capOf(p) - p.R) - Math.SQRT1_2) < 1e-12);
assert.ok(reach({ ...flying, travel: gap * 2 }, p) < reach(flying, p));
assert.equal(reach({ ...flying, worm: true }, p), capOf(p));
const before = JSON.stringify([G.ship, G.planets, G.holes, seed]);
const report = measureFlight();
assert.ok(report.accuracy > report.forward && report.windowMs > 0);
assert.equal(JSON.stringify([G.ship, G.planets, G.holes, seed]), before);
G.boss = { sv: 0 };
assert.equal(reach(flying, p), capOf(p));
assert.equal(angularSpeed(s), orbSpd() * .58 / s.r);
G.arenaBot = 800; G.arenaTop = -100; G.bo2 = 20;
const z = { k: 'zone', t: 0, delay: 0, fuse: 1, blast: .2 };
G.haz = [z];
checkVolley([z], () => false);
assert.equal(z.fuse, 1);
assert.equal(G.boss.dodgeChecks.checked, 1);

// 초기 정적 필드, 양방향, 일반·충전·최대 돌격. 경로와 매 틱 좌표 및 첫 포획을 대조한다.
let trials = 0, catches = 0;
for (const dir of [-1, 1]) for (const charge of [0, .5, 1]) for (let i = 0; i < 60; i++) {
  reset();
  const ship = G.ship, a = Math.PI * i / 30, path = [];
  Object.assign(ship, { a, dir, x: ship.p.x + Math.cos(a) * ship.r, y: ship.p.y + Math.sin(a) * ship.r });
  const target = trace(ship, { path, charge });
  pressStart(); ship.charge = charge; pressEnd();
  if (!charge) assert.ok(Math.abs(Math.hypot(ship.vx, ship.vy) - spd()) < 1e-8);
  for (const [x, y] of path) {
    assert.equal(ship.mode, 'free');
    stepShip(1 / 120);
    assert.ok(Math.hypot(ship.x - x, ship.y - y) < 1e-8);
  }
  assert.equal(ship.mode === 'orb' ? ship.p : null, target);
  if (target) catches++;
  trials++;
}
assert.ok(catches > 0 && catches < trials);
console.log({ trials, catches, report });
