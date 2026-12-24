// 협동 모험. 안개 낀 바다의 섬을 골라 다니며 여의주 3개를 모아 해골 왕을 물리친다.
import { Match, cleanName } from './match.js';
import { CARDS, MONS, BIOMES, BOT_NAMES, ISLE_A, ISLE_B } from './data.js';
import { makeStone, statsOf, cloneWorld, runTurn, inside, FOE, ROCK, TILE, GRID } from './sim.js';

const W = 5, H = 6, BOARD = ['fight', 'chest', 'puzzle', 'pearl', 'boss'];
const pickOf = (a, r) => a[Math.floor(r() * a.length)];
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function genSea(rnd) {
  const START = 2 + 5 * W, BOSS = 2, near = i => { const x = i % W, y = i / W | 0, o = []; if (x) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (y) o.push(i - W); if (y < H - 1) o.push(i + W); return o; };
  const dist = (on, from) => { const d = { [from]: 0 }, q = [from]; while (q.length) { const i = q.shift(); if (i === BOSS && from !== BOSS) continue; for (const j of near(i)) if (on.has(j) && !(j in d)) { d[j] = d[i] + 1; q.push(j); } } return d; }; // 소굴을 거쳐 가는 길은 치지 않는다
  const on = new Set(Array.from({ length: W * H }, (_, i) => i));
  for (const i of shuffle([...on], rnd)) { if (on.size <= 21) break; if (i === START || i === BOSS) continue; on.delete(i); if (Object.keys(dist(on, START)).length !== on.size) on.add(i); }
  const d = dist(on, START), rest = shuffle([...on].filter(i => i !== START && i !== BOSS), rnd), t = { [START]: 'start', [BOSS]: 'boss' };
  const far = rest.filter(i => d[i] >= 3).sort((a, b) => a % W - b % W), pearls = []; // 왼쪽·가운데·오른쪽에 하나씩
  for (let k = 0; k < 3; k++) { const part = far.slice(Math.floor(far.length * k / 3), Math.floor(far.length * (k + 1) / 3)); pearls.push(pickOf(part, rnd)); }
  pearls.forEach(i => { t[i] = 'pearl'; });
  const kinds = ['shrine', 'shrine', 'tower', 'tower', 'shop', 'shop', 'chest', 'chest', 'chest', 'puzzle', 'puzzle', 'puzzle'], left = rest.filter(i => !t[i]);
  const first = left.filter(i => d[i] === 1); first.forEach((i, k) => { t[i] = k % 3 === 1 ? 'chest' : 'fight'; });
  left.filter(i => !t[i]).forEach((i, k) => { t[i] = kinds.length && k % 3 !== 2 ? kinds.splice(Math.floor(rnd() * kinds.length), 1)[0] : 'fight'; });
  const A = shuffle(ISLE_A.slice(), rnd), B = shuffle(ISLE_B.slice(), rnd), ids = [...on].sort((a, b) => a - b); let pk = 0;
  return ids.map((i, k) => ({ x: i % W + (i === START || i === BOSS ? 0 : (rnd() - 0.5) * 0.36), y: (i / W | 0) + (rnd() - 0.5) * 0.3, t: t[i], see: i === START || i === BOSS ? 1 : 0, done: i === START ? 1 : 0, d: d[i], n: near(i).filter(j => on.has(j)).map(j => ids.indexOf(j)), name: i === START ? '나루터' : i === BOSS ? '해골 왕의 성' : `${A[k % 16]} ${B[(k * 7 + (k >> 4)) % 16]}섬`, b: i === BOSS ? 4 : Math.floor(rnd() * 4), pk: t[i] === 'pearl' ? pk++ : 0 }));
}

// 섬 땅 모양: 가운데에서 자라나는 덩어리. 칸 사이가 끊기지 않는다.
export function genIsle(rnd, biome, size) {
  const c = GRID >> 1, on = new Set(), key = (x, y) => y * GRID + x;
  for (let x = c - 1; x <= c + 1; x++) for (let y = c - 2; y <= c + 2; y++) on.add(key(x, y));
  while (on.size < size) { const x = Math.floor(rnd() * (GRID - 1)), y = Math.floor(rnd() * (GRID - 1)); if (Math.hypot(x + 0.5 - c, y + 0.5 - c) > 5.6) continue; const q = [key(x, y), key(x + 1, y), key(x, y + 1), key(x + 1, y + 1)], n = q.filter(k => on.has(k)).length; if (n >= 1 && n < 4) q.forEach(k => on.add(k)); } // 2×2 로만 붙여 외길 폭을 확보
  let s = 'T' + biome; for (let i = 0; i < GRID * GRID; i++) s += on.has(i) ? '1' : '0'; return s;
}
const safe = (map, x, y, m) => inside(map, 1, x - m, y) && inside(map, 1, x + m, y) && inside(map, 1, x, y - m) && inside(map, 1, x, y + m);

export class Adventure extends Match {
  constructor(o) { super(o); Object.assign(this.S, { mode: 'adv', fill: o.fill ?? 3 }); }
  static restore(S, opt) {
    const m = new Adventure(opt); m.S = JSON.parse(JSON.stringify(S)); const s = m.S; if (s.ph === 'fire') { m.aims = s.aims; m.resolve(); }
    m.deadline = s.ph === 'lobby' ? 0 : m.now() + 3500; if (['aim', 'draft', 'map'].includes(s.ph)) m.deadline += 8000; if (s.ph === 'aim') { m.aims = {}; for (const p of s.players) p.rd = 0; } m.botPlan(); m.send(); return m;
  }
  world() { const s = this.S; return { map: s.map, lv: 0, stones: s.stones, urchins: s.urchins, coin: null, cards: s.players.map(p => p.cards), coop: 1, rocks: s.rocks, items: s.items, plates: s.plates }; }
  start() {
    const s = this.S, r = this.rnd; if (s.ph !== 'lobby' && s.ph !== 'final') return;
    s.players = s.players.filter(p => !p.bot); const names = shuffle(BOT_NAMES.slice(), r);
    while (s.players.length < s.fill) s.players.push(this.newPlayer('bot' + Math.floor(r() * 1e9), names.pop(), true));
    for (const p of s.players) Object.assign(p, { score: 0, cards: [], kills: 0, vote: -1 });
    Object.assign(s, { sea: genSea(r), stars: 0, pearls: 0, round: 0, win: 0, stones: [], items: [], rocks: [], plates: [], urchins: [], t0: 0 });
    s.maxH = 6 + s.players.length; s.hearts = s.maxH; s.cur = s.sea.findIndex(n => n.t === 'start'); this.reveal(s.cur, 1); this.draft(-1);
  }
  toLobby() { super.toLobby(); }
  reveal(i, r) { const n = this.S.sea; let f = [i]; n[i].see = 1; while (r-- > 0) { f = f.flatMap(k => n[k].n); f.forEach(k => { n[k].see = 1; }); } }
  open() { const s = this.S, o = new Set(); s.sea.forEach(n => { if (n.done) n.n.forEach(k => { if (!s.sea[k].done && (s.sea[k].t !== 'boss' || s.pearls >= 3)) o.add(k); }); }); if (!o.size) s.sea.forEach((n, k) => { if (n.t === 'boss' && !n.done) o.add(k); }); return [...o]; }
  toMap() {
    const s = this.S; s.ph = 'map'; s.open = this.open(); s.stones = []; s.players.forEach(p => { p.rd = 0; p.vote = -1; }); this.deadline = this.now() + 20000;
    s.players.forEach((p, i) => { if (p.bot && !this.humans().length) this.voteFor(i); }); this.send();
  }
  voteFor(i) { const s = this.S, v = k => { const t = s.sea[k].t; return (t === 'boss' ? 9 : t === 'pearl' ? (s.players[0].cards.length > 2 ? 6 : 1) : t === 'shrine' ? (s.hearts < s.maxH - 1 ? 7 : 0) : t === 'chest' || t === 'puzzle' ? 5 : t === 'shop' ? (s.stars >= 5 ? 6 : 0) : t === 'tower' ? 4 : 3) + this.rnd() * 2; }; s.players[i].vote = s.open.slice().sort((a, b) => v(b) - v(a))[0]; s.players[i].rd = 1; }
  vote(i, k) { const s = this.S, p = s.players[i]; if (s.ph !== 'map' || !p || !s.open.includes(k)) return; p.vote = k; p.rd = 1; this.send(); }
  sail() {
    const s = this.S, c = {}; this.humans().forEach(p => { if (p.vote >= 0) c[p.vote] = (c[p.vote] || 0) + 1; }); if (!Object.keys(c).length) s.players.forEach((_, i) => { this.voteFor(i); const v = s.players[i].vote; if (v >= 0) c[v] = (c[v] || 0) + 1; }); if (!Object.keys(c).length) c[s.open[0] ?? s.sea.findIndex(n => n.t === 'boss')] = 1;
    const top = Math.max(...Object.values(c)); s.from = s.cur; s.cur = +pickOf(Object.keys(c).filter(k => c[k] === top), this.rnd); s.ph = 'sail'; this.deadline = this.now() + 1700; this.send();
  }
  arrive() {
    const s = this.S, n = s.sea[s.cur]; s.round++; n.see = 1; if (BOARD.includes(n.t)) return this.startRound();
    n.done = 1; let m = ''; this.after = 0;
    if (n.t === 'shrine') { const h = Math.min(3, s.maxH - s.hearts); s.hearts += h; if (h) m = `맑은 샘물을 마셨다. 하트 +${h}`; else { s.maxH++; s.hearts++; m = '기운이 넘친다. 최대 하트 +1'; } }
    if (n.t === 'tower') { this.reveal(s.cur, 3); m = '등대 불빛이 안개를 걷어 냈다. 멀리 있는 섬까지 보인다'; }
    if (n.t === 'shop') { if (s.stars >= 5) { s.stars -= 5; m = '금화 5개를 내고 모두 카드를 한 장씩 고른다'; this.after = 1; } else { s.stars += 2; m = '금화가 모자라네? 너구리가 외상으로 금화 2개를 쥐여 줬다'; } }
    this.reveal(s.cur, 1); s.msg = m; s.shop = this.after; s.ph = 'event'; this.deadline = this.now() + 4000; this.send();
  }
  startRound() {
    const s = this.S, r = this.rnd, n = s.sea[s.cur], P = s.players.length, big = n.t === 'boss' || n.t === 'pearl';
    s.turn = 0; s.lv = 0; s.urchins = []; s.coin = null; s.items = []; s.rocks = []; s.plates = []; s.stones = []; s.aims = null; s.foe = null; s.gain = s.players.map(() => 0); s.card = 0;
    s.map = genIsle(r, n.b, big ? 84 : 58 + Math.floor(r() * 16)); let id = 1; const used = [];
    const spot = (m, gap, f = () => true) => { for (let g = 0; g < 400; g++) { const x = Math.round((r() - 0.5) * 620), y = Math.round((r() - 0.5) * 620); if (safe(s.map, x, y, m) && f(x, y) && used.every(u => Math.hypot(u[0] - x, u[1] - y) > gap + u[2])) { used.push([x, y, m]); return { x, y }; } } return null; };
    s.players.forEach((p, o) => { const st = statsOf(p.cards), q = spot(st.r, 8, (x, y) => y > 60) || spot(st.r, 4) || { x: 0, y: 60 }; const b = makeStone(id++, o, q.x, q.y, st); b.hx = q.x; b.hy = q.y; s.stones.push(b); for (let c = 0; c < st.clone; c++) { const z = spot(20, 3, (x, y) => Math.hypot(x - q.x, y - q.y) < 140); if (z) s.stones.push(makeStone(id++, o, z.x, z.y, st, true)); } });
    const mon = (t, at) => { const M = MONS[t], q = at || spot(M.r, 26, (x, y) => y < 40) || spot(M.r, 8); if (!q) return; const hp = M.boss ? M.hp + Math.round(P * (t === 'drake' ? 2 : 0.8)) : M.hp; s.stones.push({ i: id++, o: FOE, k: 'e', t, x: q.x, y: q.y, vx: 0, vy: 0, r: M.r, m: M.m, a: 1, by: -1, tb: 0, hp, mh: hp, ...(M.boss ? { boss: 1 } : {}) }); };
    if (n.t === 'pearl') { used.push([0, -90, 60]); mon(['bcrab', 'bocto', 'bturt'][n.pk], { x: 0, y: -90 }); }
    if (n.t === 'boss') { used.push([0, -100, 70]); mon('drake', { x: 0, y: -100 }); }
    if (n.t === 'puzzle') for (let k = 0; k < 1 + (P > 2 || n.d > 4 ? 1 : 0); k++) { const q = spot(62, 26, (x, y) => Math.hypot(x, y) < 210) || spot(40, 10), z = spot(34, 30, (x, y) => { if (!q) return true; const d = Math.hypot(x - q.x, y - q.y); if (d < 120 || d > 300) return false; for (let i = 1; i < 12; i++) if (!safe(s.map, q.x + (x - q.x) * i / 12, q.y + (y - q.y) * i / 12, 26)) return false; return true; }); if (q && z) { s.stones.push({ i: id++, o: ROCK, k: 'b', x: q.x, y: q.y, hx: q.x, hy: q.y, vx: 0, vy: 0, r: 33, m: 1.25, a: 1, by: -1, tb: 0 }); s.plates.push([z.x, z.y]); } }
    let bud = n.t === 'boss' ? 1.5 : n.t === 'pearl' ? P * 0.2 : n.t === 'puzzle' ? n.d * 0.22 : 1.4 + P * 0.62 + n.d * 0.42 + s.round * 0.08;
    const pool = Object.keys(MONS).filter(t => !MONS[t].boss && (n.d > 1 || t === 'crab' || t === 'puff') && (n.d > 2 || t !== 'turt'));
    for (let g = 0; g < 9 && bud >= 1; g++) { const t = pickOf(pool, r); if (MONS[t].c > bud + 0.3) continue; bud -= MONS[t].c; mon(t); }
    for (let k = 0; k < (big ? 3 : 2 + Math.floor(r() * 3)); k++) { const q = spot(36, 22); if (q && !s.stones.some(b => b.k === 'b' && s.plates.some(p => { const L = Math.hypot(p[0] - b.x, p[1] - b.y) || 1, t = Math.max(0, Math.min(1, ((q.x - b.x) * (p[0] - b.x) + (q.y - b.y) * (p[1] - b.y)) / L / L)); return Math.hypot(b.x + (p[0] - b.x) * t - q.x, b.y + (p[1] - b.y) * t - q.y) < 75; }))) s.rocks.push([q.x, q.y, 22 + Math.floor(r() * 12)]); }
    const item = k => { const q = spot(28, 14); if (q) s.items.push({ k, ...q }); }; for (let k = 0; k < 2 + Math.floor(r() * 2); k++) item('star'); if (n.t === 'chest') item('chest'); if (r() < 0.3) item('heart');
    this.nid = id; s.ph = 'intro'; this.deadline = this.now() + 2600; this.send();
  }
  aimPhase() {
    const s = this.S; s.turn++; s.ph = 'aim'; s.aims = null; this.aims = {}; s.players.forEach(p => { p.rd = 0; });
    s.players.forEach((p, o) => { const m = s.stones.find(q => q.o === o && q.k === 's'); if (m && m.a) return; if (s.hearts <= 0) return; const st = statsOf(p.cards); s.stones = s.stones.filter(q => q !== m); const b = makeStone(m ? m.i : this.nid++, o, 0, 0, st); Object.assign(b, this.free(m?.hx ?? 0, m?.hy ?? 0, st.r)); b.tb = m ? 0 : b.tb; b.hx = m?.hx ?? b.x; b.hy = m?.hy ?? b.y; s.stones.push(b); });
    for (const q of s.stones) if (q.k === 'b' && !q.a && !q.lk) { Object.assign(q, this.free(q.hx, q.hy, q.r)); q.a = 1; }
    const boss = s.stones.find(q => q.a && q.t === 'drake'); if (boss && s.turn > 1 && s.turn % 4 === 0) for (let k = 0; k < 2; k++) if (s.stones.filter(q => q.a && q.o === FOE).length < 5) { const t = pickOf(['crab', 'puff', 'octo'], this.rnd), M = MONS[t], at = this.free((this.rnd() - 0.5) * 400, (this.rnd() - 0.5) * 300 - 60, M.r); this.nid = Math.max(this.nid || 0, ...s.stones.map(q => q.i)) + 1; s.stones.push({ i: this.nid++, o: FOE, k: 'e', t, ...at, vx: 0, vy: 0, r: M.r, m: M.m, a: 1, by: -1, tb: 0, hp: M.hp, mh: M.hp }); }
    s.foe = this.foePlan(); this.deadline = this.now() + (s.turn === 1 ? 20000 : 14000); this.botPlan(); this.send();
  }
  free(x, y, r) { const s = this.S, ok = (a, b) => safe(s.map, a, b, r) && s.stones.every(q => !q.a || Math.hypot(q.x - a, q.y - b) > q.r + r + 3) && s.rocks.every(q => Math.hypot(q[0] - a, q[1] - b) > q[2] + r + 2); if (ok(x, y)) return { x, y }; for (let g = 0; g < 600; g++) { const d = 30 + g, a = Math.round(x + (this.rnd() - 0.5) * d * 2), b = Math.round(y + (this.rnd() - 0.5) * d * 2); if (ok(a, b)) return { x: a, y: b }; } return { x: Math.round(x), y: Math.round(y) }; }
  foePlan() { // 몬스터의 다음 행동은 조준 시간에 미리 보여 준다
    const s = this.S, r = this.rnd, out = { shots: [] }, us = s.stones.filter(q => q.a && q.o < FOE); if (!us.length) return out;
    for (const e of s.stones) {
      if (!e.a || e.o !== FOE || e.t === 'puff' || e.t === 'jelly') continue;
      const T = us.slice().sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)), t = T[Math.min(T.length - 1, r() < 0.7 ? 0 : 1)], dx = t.x - e.x, dy = t.y - e.y, l = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
      const spray = e.t === 'bocto' || (e.t === 'drake' && s.turn % 2 === 0);
      if (spray || e.t === 'octo') { const n = spray ? 7 : 1; for (let k = 0; k < n; k++) { const a = ang + (n > 1 ? k / n * 6.283 : (r() - 0.5) * 0.12); out.shots.push([e.i, Math.round(Math.cos(a) * 850), Math.round(Math.sin(a) * 850)]); } if (e.t !== 'bocto' || s.turn % 3) continue; }
      if (e.t === 'bcrab' && s.turn % 2 === 0) continue;
      const mu = BIOMES[+s.map[1]].mu || 1; let best = null, bv = -9; // 스스로 빠지는 돌진은 되도록 피한다
      for (let k = 0; k < 5; k++) { const a = ang + (r() - 0.5) * 0.2 * k, pw = Math.min(e.t === 'turt' ? 620 : 900, Math.sqrt(2 * 900 * mu * (l + 60 + r() * 130)) / 1080 * 1000), A = [Math.round(Math.cos(a) * pw), Math.round(Math.sin(a) * pw)], w = cloneWorld(this.world()); runTurn(w, { [FOE]: { [e.i]: A } }); const v = w.outs.reduce((z, q) => z + (q.o < FOE ? 1 : -1.5), 0) - (e.boss && w.stones.find(q => q.i === e.i)?.hp < e.hp ? 2 : 0) + r() * 0.3; if (v > bv) { bv = v; best = A; } }
      if (bv > -1.2) out[e.i] = best;
    }
    return out;
  }
  planOne(i) { this.aims[i] = this.buddy(i); this.S.players[i].rd = 1; }
  buddy(o) { // 동료 봇: 몬스터·보물·석상을 노리되 물에는 안 빠지려 한다
    const s = this.S, r = this.rnd, me = s.stones.filter(q => q.a && q.o === o), u = me.filter(q => q.k === 's'), use = u.length ? u : me, out = {}, foes = s.stones.filter(q => q.a && q.o === FOE), st = s.stones.filter(q => q.k === 'b' && q.a);
    for (const q of use) {
      let best = [0, 0], bv = -1e9; const n = 10 + Math.round(14 * s.skill);
      for (let k = 0; k < n; k++) {
        let g = null; const c = r(); if (st.length && c < 0.6) { const b = pickOf(st, r), pl = this.plateOf(b), d = Math.hypot(pl[0] - b.x, pl[1] - b.y) || 1; g = { x: b.x - (pl[0] - b.x) / d * 55, y: b.y - (pl[1] - b.y) / d * 55 }; } else if (foes.length && (c < 0.75 || !s.items.length)) g = pickOf(foes, r); else if (s.items.length) g = pickOf(s.items, r); else if (foes.length) g = pickOf(foes, r);
        let a = [0, 0]; if (k && g) { const dx = g.x + (r() - 0.5) * 50 - q.x, dy = g.y + (r() - 0.5) * 50 - q.y, l = Math.hypot(dx, dy) || 1, p = 250 + r() * 750; a = [Math.round(dx / l * p), Math.round(dy / l * p)]; }
        const w = cloneWorld(this.world()); runTurn(w, { [FOE]: s.foe || {}, [o]: { ...out, [q.i]: a } }); let v = k ? 0 : -0.3;
        for (const z of w.outs) v += z.o === FOE ? 0 : z.o === ROCK ? -0.6 : z.k === 's' ? -2.6 : -0.6; v += (w.plates.filter(p => p[2]).length - s.plates.filter(p => p[2]).length) * 3; v += w.kills.length * 1.4 + Object.values(w.dmg).reduce((x, y) => x + y, 0) * 0.8 + w.loot.length * 0.9;
        for (const b of w.stones) if (b.k === 'b' && b.a) { const pl = this.plateOf(b); v -= Math.hypot(pl[0] - b.x, pl[1] - b.y) / 90; } v += r() * (1 - s.skill); if (v > bv) { bv = v; best = a; }
      }
      out[q.i] = best;
    }
    return out;
  }
  plateOf(b) { return this.S.plates.filter(p => !p[2]).sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.y) - Math.hypot(q[0] - b.x, q[1] - b.y))[0] || [b.x, b.y]; }
  sendPeek() { this.S.players.forEach((p, i) => { if (!p.bot) this.peek(i, this.aims); }); } // 한편이라 서로의 조준이 보인다
  fire() { for (const i of this.todo) this.planOne(i); this.todo = []; this.aims[FOE] = this.S.foe || {}; super.fire(); }
  settle() {
    const s = this.S, w = this.res, n = s.sea[s.cur]; s.stones = w.stones; s.urchins = w.urchins; s.items = w.items; s.plates = w.plates;
    for (const o in w.dmg) if (s.players[o]) s.players[o].score += w.dmg[o]; for (const k of w.kills) if (s.players[k.by]) { s.players[k.by].kills++; s.players[k.by].score += 2; }
    for (const l of w.loot) this.take(l.k, l.o);
    for (const q of w.outs) if (q.o < FOE && q.k === 's') s.hearts = Math.max(0, s.hearts - 1);
    const foes = s.stones.filter(q => q.a && q.o === FOE), set = s.plates.every(p => p[2]);
    const alive = s.stones.some(q => q.a && q.o < FOE);
    if (!alive && s.hearts <= 0) { s.win = 0; s.ph = 'end'; s.ok = -1; this.deadline = this.now() + 3200; return this.send(); }
    const clear = n.t === 'boss' || n.t === 'pearl' ? !foes.some(q => q.boss) : !foes.length && (n.t !== 'puzzle' || set) && !s.items.some(i => i.k === 'chest');
    if (!clear && s.turn < (n.t === 'boss' || n.t === 'pearl' ? 40 : 15)) return this.aimPhase();
    s.ok = clear ? 1 : 0; n.done = clear || n.t !== 'pearl' ? 1 : 0; if (n.done) this.reveal(s.cur, 1); for (const i of s.items) if (clear && i.k !== 'chest') this.take(i.k, -1); s.items = [];
    for (const q of foes) q.a = 0; if (clear) { s.stars += 1; if (n.t === 'chest' || n.t === 'puzzle') s.hearts = Math.min(s.maxH, s.hearts + 1); if (n.t === 'pearl') { s.pearls++; s.hearts = Math.min(s.maxH, s.hearts + 2); } s.fights = (s.fights || 0) + (n.t === 'fight' ? 1 : 0); }
    s.card = clear && n.t !== 'boss' && (n.t !== 'fight' || s.fights % 2 === 1) ? 1 : 0; if (clear && n.t === 'boss') s.win = 1;
    s.ph = 'end'; this.deadline = this.now() + 3400; this.send();
  }
  take(k, o) { const s = this.S; if (k === 'star') s.stars++; if (k === 'heart') s.hearts = Math.min(s.maxH, s.hearts + 1); if (s.players[o]) s.players[o].score += k === 'chest' ? 3 : 1; }
  finish() { const s = this.S; s.ph = 'final'; s.found = s.sea.filter(n => n.done).length; s.winner = s.players.reduce((a, p, i) => p.score > s.players[a].score ? i : a, 0); this.deadline = this.now() + (this.demo ? 1500 : this.S.quick ? 20000 : 120000); this.send(); }
  tick() {
    const s = this.S, t = this.now();
    if (s.ph === 'map') { const h = this.humans(); if (h.length && h.every(p => p.rd) && this.deadline - t > 900) this.deadline = t + 900; if (t >= this.deadline) this.sail(); return; }
    if (['sail', 'event', 'end', 'draft'].includes(s.ph)) {
      if (s.ph === 'draft' && s.players.every(p => p.rd) && this.deadline - t > 600) this.deadline = t + 600;
      if (t < this.deadline) return;
      if (s.ph === 'sail') return this.arrive(); if (s.ph === 'event') return s.shop ? this.draft(-1) : this.toMap();
      if (s.ph === 'draft') { s.players.forEach((_, i) => this.autoPick(i)); return this.toMap(); }
      if (s.win || s.ok < 0) return this.finish(); return s.card ? this.draft(-1) : this.toMap();
    }
    super.tick();
  }
}
const _d = Match.prototype.draft; // 모험에서 쓸모없는 카드는 빼고 뽑는다
Adventure.prototype.draft = function (skip) { const ban = new Set(['psychic', 'flock', 'drown']); const keep = this.S.players.map(p => p.cards); this.S.players.forEach(p => { p.cards = [...p.cards, ...[...ban].flatMap(b => Array(CARDS[b].max).fill(b))]; }); const send = this.send; this.send = () => {}; _d.call(this, skip); this.send = send; this.S.players.forEach((p, i) => { p.cards = [...keep[i], ...p.cards.slice(keep[i].length + 3)]; }); this.send(); };
export { cleanName };
