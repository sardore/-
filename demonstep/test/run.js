// 검사.  node test/run.js
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { LEVEL as L, PARTS, BARS, RHYTHM } from '../js/level.js'; import { step, clone, DX, HZ } from '../js/sim.js'; import { DEMO } from '../js/demo.js'; import { solve, run, windows } from '../tools/solve.js'; import { human, holdBot } from '../tools/hard.js';
let bad = 0; const test = (n, f) => { try { f(); console.log('통과 ', n); } catch (e) { bad++; console.log('실패 ', n, '\n   ', e.message); } };
test('맵은 60마디, 노래와 길이가 같다', () => { assert.equal(BARS, 60); assert.equal(L.steps / HZ, 96); assert.equal(PARTS.length, 11); });
test('시범 악보로 끝까지 가고 별 셋을 다 얻는다', () => { const p = run(DEMO); assert(!p.dead, `마디 ${p.n / 384}`); assert.equal(p.coins, 7); });
test('어느 부분도 가만히 있거나 누르고만 있어서는 못 지나간다', () => { for (let q = 0; q < 10; q++) for (const h of [true, false]) assert(holdBot(q, h) < 2.1, `${PARTS[q].name} ${holdBot(q, h)}`); });
test('조금만 틀려도 한 번에 못 깬다. 하지만 부분마다 지나갈 수는 있다', () => { let all = 1; for (let q = 0; q < 10; q++) { let k = 0, e = 0; for (let i = 0; i < 60; i++) { k += human(q, 20); e += human(q, 8); } all *= k / 60; assert(e > 0, PARTS[q].name); } assert(all < 0.002, `${all}`); });
test('지금 맵도 풀이가 있다', () => { const r = solve(); assert(r.ev, `막힘 ${r.fail}`); });
test('박자: 네모와 공은 정해 둔 박자에 누른다', () => { let on = 0, all = 0; const p = L.start(); let i = 0, h = false; while (p.n < L.steps) { while (i < DEMO.length && DEMO[i][0] <= p.n) { h = !!DEMO[i][1]; if (h && (p.m === 'cube' || p.m === 'ball')) { all++; if (RHYTHM.some(x => Math.abs(x - p.x) < 0.9)) on++; } i++; } step(L, p, h); } assert(on / all > 0.85, `${on}/${all}`); });
test('한 프레임(60분의 1초)보다 빡빡한 점프가 없다', () => { const w = windows(DEMO).filter(a => a.ms < 17); assert.equal(w.length, 0, JSON.stringify(w)); });
test('누르고 있으면 점프 하나가 정확히 한 박이다', () => { const p = { ...L.start(), n: 0 }, E = { ...L, cols: [], portals: [], hall: () => null }; let last = 0, d = []; for (let i = 0; i < 480; i++) { step(E, p, true); if (p.ev & 1) { d.push(p.n - last); last = p.n; } } for (const q of d.slice(1)) assert(Math.abs(q - 96) <= 1, d.join()); });
test('파일이 다 있다', () => { for (const f of ['snd/song.mp3', 'snd/death.mp3', 'snd/coin.mp3', 'snd/win.mp3', 'snd/click.mp3', 'fonts/bhs.woff2', 'fonts/OFL.txt']) assert(existsSync(new URL('../' + f, import.meta.url)), f); });
if (bad) process.exit(1); console.log('모두 통과');
