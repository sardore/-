import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../js/match.js';
import { Adventure, genSea, genIsle } from '../js/adventure.js';
import { runTurn, cloneWorld, preview, inside, ROCK } from '../js/sim.js';
import { CARDS } from '../js/data.js';

const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const play = (K, opt, seed, watch = () => {}) => { let t = 0; const m = new K({ now: () => t, rnd: rng(seed), emit: s => watch(s, m), ...opt }); m.start(); while (m.S.ph !== 'final' && t < 9e6) { t += 100; m.tick(); } return m; };

test('같은 입력이면 네트워크를 거친 상태로도 결과가 같다', () => {
  let n = 0; for (const [K, seed] of [[Match, 3], [Adventure, 5]]) play(K, { fill: 3, skill: 0.4 }, seed, (s, m) => { if (s.ph !== 'fire') return; n++; const w = cloneWorld(JSON.parse(JSON.stringify(m.world()))); runTurn(w, JSON.parse(JSON.stringify(s.aims))); assert.deepEqual(w.stones, m.res.stones); assert.equal(w.tick, m.res.tick); });
  assert.ok(n > 20);
});
test('난투는 봇끼리 끝까지 진행된다', () => { for (const n of [2, 3, 4, 6]) { const m = play(Match, { fill: n }, n * 11); assert.equal(m.S.ph, 'final'); assert.ok(m.S.players[m.S.winner].score > 0); for (const p of m.S.players) for (const c of p.cards) assert.ok(CARDS[c]); } });
test('모험은 인원과 상관없이 끝나고 좌표가 깨지지 않는다', () => { for (const n of [1, 3, 5]) for (let k = 0; k < 2; k++) { const m = play(Adventure, { fill: n }, n * 100 + k, s => { for (const q of s.stones) assert.ok(Number.isFinite(q.x) && Number.isFinite(q.y)); if (s.ph === 'map') assert.ok(s.open.length); }); assert.equal(m.S.ph, 'final'); } });
test('바다 지도: 소굴을 거치지 않고 모든 섬에 갈 수 있고 여의주 섬이 셋이다', () => {
  for (let k = 0; k < 400; k++) { const s = genSea(rng(k * 7 + 1)), boss = s.findIndex(n => n.t === 'boss'), q = [s.findIndex(n => n.t === 'start')], v = new Set(q); while (q.length) { const i = q.pop(); if (i !== boss) for (const j of s[i].n) if (!v.has(j)) { v.add(j); q.push(j); } } assert.equal(v.size, s.length); assert.equal(s.filter(n => n.t === 'pearl').length, 3); assert.equal(new Set(s.map(n => n.name)).size, s.length); }
});
test('섬 땅은 한 덩어리다', () => { for (let k = 0; k < 200; k++) { const m = genIsle(rng(k + 1), 0, 62), on = [...m.slice(2)].flatMap((c, i) => c === '1' ? [i] : []), S = new Set(on), q = [on[0]], v = new Set(q); while (q.length) { const i = q.pop(); for (const j of [i % 11 ? i - 1 : -1, i % 11 < 10 ? i + 1 : -1, i - 11, i + 11]) if (S.has(j) && !v.has(j)) { v.add(j); q.push(j); } } assert.equal(v.size, on.length); assert.ok(inside(m, 1, 0, 0)); } });
test('석상은 받침에 들어가면 끼워지고, 동료끼리는 피해가 없다', () => {
  const map = 'T0' + '1'.repeat(121), s = (i, o, k, x, y, e = {}) => ({ i, o, k, x, y, vx: 0, vy: 0, r: 30, m: 1, a: 1, by: -1, tb: 0, ...e });
  const w = { map, lv: 0, coop: 1, stones: [s(1, 0, 's', -150, 0), s(2, ROCK, 'b', 0, 0), s(3, 1, 's', -150, 200)], urchins: [], coin: null, items: [], rocks: [], plates: [[120, 0]], cards: [[], []] };
  let ok = false; for (let p = 400; p <= 1000 && !ok; p += 50) ok = !!runTurn(cloneWorld(w), { 0: { 1: [p, 0] } }).plates[0][2]; assert.ok(ok); assert.ok(preview(w, 0, 1, [700, 0]).hit);
  const f = runTurn(cloneWorld(w), { 1: { 3: [0, -1000] } }); assert.deepEqual(f.dmg, {});
});
test('손님이 보낸 이상한 입력은 걸러진다', () => {
  let t = 0; const m = new Adventure({ now: () => t, rnd: rng(9), emit() {}, fill: 1 }); assert.equal(m.join('a', '<b>\u202e이름이아주길어요'), 0); assert.ok(m.S.players[0].name.length <= 8); m.start(); m.pick(0, '없는카드'); assert.equal(m.S.players[0].cards.length, 0);
  m.pick(0, m.S.offers[0][0]); while (m.S.ph !== 'map') { t += 100; m.tick(); } m.vote(0, 999); m.vote(0, '__proto__'); assert.equal(m.S.players[0].vote, -1);
  while (m.S.ph !== 'aim') { t += 100; m.tick(); if (t > 1e6) break; } const id = m.S.stones[0].i; for (const a of [null, 5, { [id]: 'x' }, { [id]: [NaN, 1] }, { [id]: [1e9, 1e9] }, { 99: [1, 1] }]) m.setAim(0, a, false); const a = m.aims[0]; for (const k in a) assert.ok(Math.hypot(...a[k]) <= 1001); m.fire(); assert.equal(m.S.ph, 'fire');
});
test('나갔다 돌아오면 자리를 되찾고, 방장 교체 뒤에도 이어진다', () => {
  let t = 0; const o = { now: () => t, rnd: rng(4), emit() {}, fill: 3 }, m = new Adventure(o); m.join('a', '가'); m.join('b', '나'); m.start(); m.leave('b'); assert.equal(m.S.players[1].bot, 1); assert.equal(m.join('b', '나'), 1); assert.equal(m.S.players[1].bot, 0);
  while (m.S.ph !== 'fire') { t += 100; m.tick(); } const r = Adventure.restore(m.S, o); while (r.S.ph === 'fire') { t += 100; r.tick(); } assert.ok(['aim', 'end'].includes(r.S.ph));
});
