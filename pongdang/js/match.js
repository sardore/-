// 방장 쪽 경기 진행. 네트워크도 화면도 모른다. 단계가 바뀔 때마다 전체 상태를 emit 한다.
import { CARDS, MAP_ORDER, MAXP, TARGET, BOT_NAMES, VER } from './data.js';
import { makeStone, statsOf, cloneWorld, runTurn, crumble, inside, scaleAt, HZ } from './sim.js';
import { botAims, botCard } from './bot.js';

export const REVEAL = 850, TAIL = 900;
const clampAim = a => {
  if (!Array.isArray(a) || a.length !== 2) return null;
  let x = Math.round(+a[0]), y = Math.round(+a[1]); if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const l = Math.sqrt(x * x + y * y); if (l > 1000) { x = Math.trunc(x * 1000 / l); y = Math.trunc(y * 1000 / l); }
  return [x, y];
};
export const cleanName = n => (String(n ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim() || '이름없음').slice(0, 8);

export class Match {
  constructor({ emit, peek = () => {}, now = Date.now, rnd = Math.random, quick = false, skill = 0.6, fill = 4, demo = false }) {
    Object.assign(this, { emit, peek, now, rnd, demo });
    this.aims = {}; this.deadline = 0;
    this.S = { v: VER, ph: 'lobby', quick, skill, fill, target: TARGET, players: [], round: 0, turn: 0, map: 'board', lv: 0, stones: [], urchins: [], coin: null };
  }
  static restore(S, opt) { // 방장이 나가면 남은 사람이 마지막 상태로 이어받는다
    const m = new Match(opt); m.S = JSON.parse(JSON.stringify(S));
    const s = m.S;
    if (s.ph === 'fire') { m.aims = s.aims; m.resolve(); }
    m.deadline = s.ph === 'lobby' && !s.quick ? 0 : opt.now ? opt.now() + 3500 : Date.now() + 3500;
    if (s.ph === 'aim' || s.ph === 'draft') { m.deadline += 6000; m.aims = {}; for (const p of s.players) if (s.ph === 'aim') p.rd = 0; m.botPlan(); }
    m.send(); return m;
  }
  world() { const s = this.S; return { map: s.map, lv: s.lv, stones: s.stones, urchins: s.urchins, coin: s.coin, cards: s.players.map(p => p.cards), willShrink: s.turn >= 3 }; }
  send() { this.S.left = this.deadline ? Math.max(0, Math.round(this.deadline - this.now())) : 0; this.emit(this.S); }
  humans() { return this.S.players.filter(p => !p.bot); }
  newPlayer(id, name, bot) { return { id, name: cleanName(name), bot: bot ? 1 : 0, score: 0, cards: [], rd: 0, kills: 0 }; }

  join(id, name) {
    const s = this.S, P = s.players;
    let i = P.findIndex(p => p.id === id);
    if (i < 0) i = P.findIndex(p => p.bot && !p.away); // 봇 자리를 이어받는다
    if (i < 0) i = P.findIndex(p => p.bot);
    if (i >= 0) { Object.assign(P[i], { id, name: cleanName(name), bot: 0, away: 0 }); }
    else if (P.length < MAXP) { P.push(this.newPlayer(id, name, false)); i = P.length - 1; if (s.ph !== 'lobby') { P[i].rd = 1; } }
    else return -1;
    if (s.ph === 'aim' && this.aims[i]) { delete this.aims[i]; P[i].rd = 0; }
    if (s.ph === 'lobby' && s.quick && !this.deadline) this.deadline = this.now() + 6000;
    this.send(); return i;
  }
  leave(id) {
    const P = this.S.players, i = P.findIndex(p => p.id === id && !p.bot); if (i < 0) return;
    if (this.S.ph === 'lobby') P.splice(i, 1);
    else { P[i].bot = 1; P[i].away = 1; if (this.S.ph === 'aim' && !P[i].rd) this.planOne(i); if (this.S.ph === 'draft') this.autoPick(i); }
    this.send();
  }
  setOpt(k, v) { if (this.S.ph !== 'lobby') return; if (k === 'fill') this.S.fill = Math.max(2, Math.min(MAXP, v | 0)); if (k === 'skill') this.S.skill = Math.max(0, Math.min(1, +v || 0)); this.send(); }

  start() {
    const s = this.S; if (s.ph !== 'lobby' && s.ph !== 'final') return;
    s.players = s.players.filter(p => !p.bot);
    const names = BOT_NAMES.slice().sort(() => this.rnd() - 0.5);
    while (s.players.length < Math.max(2, s.fill) && s.players.length < MAXP) s.players.push(this.newPlayer('bot' + Math.floor(this.rnd() * 1e9), names.pop(), true));
    for (const p of s.players) Object.assign(p, { score: 0, cards: [], kills: 0 });
    s.round = 0; s.winner = -1; s.maps = MAP_ORDER.slice(1).sort(() => this.rnd() - 0.5); s.maps.unshift('board');
    this.draft(-1);
  }
  toLobby() { const s = this.S; s.ph = 'lobby'; s.players = s.players.filter(p => !p.bot); s.stones = []; s.urchins = []; s.coin = null; s.lv = 0; s.map = 'board'; this.deadline = s.quick ? this.now() + 6000 : 0; this.send(); }

  draft(skip) {
    const s = this.S; s.ph = 'draft'; s.skip = skip; s.offers = {};
    s.players.forEach((p, i) => {
      if (i === skip) { p.rd = 1; return; }
      const pool = Object.keys(CARDS).filter(c => p.cards.filter(q => q === c).length < CARDS[c].max);
      const of = []; while (of.length < 3 && pool.length) of.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
      s.offers[i] = of; p.rd = 0; if (p.bot) this.autoPick(i);
    });
    this.deadline = this.now() + 16000; this.send();
  }
  autoPick(i) { const p = this.S.players[i], of = this.S.offers?.[i]; if (p.rd || !of) return; p.cards.push(botCard(of, this.rnd)); p.rd = 1; }
  pick(i, card) {
    const s = this.S, p = s.players[i]; if (s.ph !== 'draft' || !p || p.rd || !s.offers[i]?.includes(card)) return;
    p.cards.push(card); p.rd = 1; this.send();
  }

  startRound() {
    const s = this.S, n = s.players.length; s.round++; s.turn = 0; s.lv = 0; s.map = s.maps[(s.round - 1) % s.maps.length];
    s.urchins = []; s.coin = null; s.stones = []; s.order = []; s.gain = s.players.map(() => 0);
    const per = n === 2 ? 3 : n === 3 ? 2 : 1, tot = n * per, off = this.rnd() * 6.283;
    let id = 1; const R = s.map === 'cross' ? 235 : 215;
    for (let k = 0; k < tot; k++) {
      const o = k % n; let x, y;
      if (s.map === 'cross') { const arm = k % 4, d = k < 4 ? R : 120; x = [d, 0, -d, 0][arm]; y = [0, d, 0, -d][arm]; }
      else { const a = off + k / tot * 6.283185; x = Math.round(Math.cos(a) * R); y = Math.round(Math.sin(a) * R); }
      const st = statsOf(s.players[o].cards); s.stones.push(makeStone(id++, o, x, y, st));
      if (k < n) for (let c = 0; c < st.clone; c++) { // 쫄병은 본체보다 살짝 안쪽 옆
        const l = Math.sqrt(x * x + y * y), g = st.r * 1.62 + 5, sd = c ? -1 : 1;
        s.stones.push(makeStone(id++, o, Math.round(x - x / l * 34 - y / l * g * sd), Math.round(y - y / l * 34 + x / l * g * sd), st, true));
      }
    }
    s.ph = 'intro'; this.deadline = this.now() + 2300; this.send();
  }
  aimPhase() {
    const s = this.S; s.turn++; s.ph = 'aim'; s.aims = null; this.aims = {};
    if (s.turn % 2 === 0 && !s.coin) for (let g = 0; g < 20; g++) {
      const x = Math.round((this.rnd() - 0.5) * 360), y = Math.round((this.rnd() - 0.5) * 360);
      if (inside(s.map, scaleAt(s.lv + 1) * 0.92, x, y) && s.stones.every(q => !q.a || (q.x - x) ** 2 + (q.y - y) ** 2 > 90 * 90)) { s.coin = { x, y }; break; }
    }
    s.players.forEach(p => { p.rd = 0; });
    const most = Math.max(1, ...this.humans().map(p => s.stones.filter(q => q.a && q.k === 's' && q.o === s.players.indexOf(p)).length));
    this.deadline = this.now() + (this.demo ? 1300 : (s.turn === 1 ? 14000 : 10000) + (most - 1) * 3500);
    this.botPlan(); this.send();
  }
  botPlan() { this.todo = this.S.ph === 'aim' ? this.S.players.map((p, i) => p.bot ? i : -1).filter(i => i >= 0) : []; }
  planOne(i) { this.aims[i] = botAims(this.world(), i, this.S.skill, this.rnd); this.S.players[i].rd = 1; this.sendPeek(); }
  sendPeek() { this.S.players.forEach((p, i) => { if (!p.bot && p.cards.includes('psychic')) this.peek(i, this.aims); }); }
  setAim(i, aims, ready) {
    const s = this.S, p = s.players[i]; if (s.ph !== 'aim' || !p || p.bot || !aims || typeof aims !== 'object') return;
    const out = {}; for (const q of s.stones) if (q.a && q.o === i) { const a = clampAim(aims[q.i]); if (a) out[q.i] = a; }
    const d = clampAim(aims.d); if (d && !s.stones.some(q => q.a && q.o === i)) out.d = d;
    this.aims[i] = out; const was = p.rd; p.rd = ready ? 1 : 0; this.sendPeek();
    if (was !== p.rd) this.emit({ t: 'rd', rd: s.players.map(q => q.rd) });
  }
  resolve() { // 결과를 미리 끝까지 계산해 둔다
    const w = cloneWorld(this.world()); runTurn(w, this.aims); this.res = w; return w;
  }
  fire() {
    const s = this.S; for (const i of this.todo) this.planOne(i); this.todo = [];
    s.ph = 'fire'; s.aims = this.aims; const w = this.resolve();
    this.deadline = this.now() + REVEAL + w.tick / HZ * 1000 + TAIL; this.send();
  }
  settle() {
    const s = this.S, w = this.res, wasAlive = i => s.stones.some(q => q.a && q.o === i);
    const before = s.players.map((_, i) => wasAlive(i)), outs = w.outs.slice();
    for (const o of w.got) this.pt(o, 1);
    s.stones = w.stones; s.urchins = w.urchins; s.coin = w.coin;
    s.crumbled = 0;
    if (s.turn >= 3) { s.lv++; s.crumbled = 1; const c = cloneWorld(this.world()); crumble(c); s.stones = c.stones; s.urchins = c.urchins; s.coin = c.coin; outs.push(...c.outs); }
    for (const q of outs) if (q.k === 's' && q.by >= 0 && q.by !== q.o) { this.pt(q.by, 1); s.players[q.by].kills++; }
    // 이번 턴 탈락자: 먼저 빠진 순, 판이 무너져 빠졌으면 바깥쪽부터
    const last = i => outs.filter(q => q.o === i).reduce((a, q) => Math.max(a, q.t === 1e6 ? 1e6 + (1e4 - q.d) : q.t), 0);
    s.players.map((_, i) => i).filter(i => before[i] && !wasAlive(i)).sort((a, b) => last(a) - last(b)).forEach(i => s.order.push(i));
    const live = s.players.map((_, i) => i).filter(wasAlive);
    if (live.length > 1) return this.aimPhase();
    const win = live.length ? live[0] : s.order[s.order.length - 1]; this.pt(win, 2);
    s.ph = 'end'; s.rw = win; this.deadline = this.now() + 4200; this.send();
  }
  pt(o, n) { this.S.players[o].score += n; this.S.gain[o] = (this.S.gain[o] || 0) + n; }
  afterRound() {
    const s = this.S, top = Math.max(...s.players.map(p => p.score)), lead = s.players.filter(p => p.score === top);
    if ((top >= s.target && lead.length === 1) || s.round >= 10) {
      s.winner = s.players.indexOf(lead.find(p => s.players.indexOf(p) === s.rw) || lead[0]); s.ph = 'final'; this.deadline = this.now() + (this.demo ? 100 : s.quick ? 12000 : 60000); return this.send();
    }
    this.draft(s.rw);
  }
  tick() {
    const s = this.S, t = this.now();
    if (s.ph === 'aim' && this.todo.length) this.planOne(this.todo.shift()); // 한 번에 하나씩 계산해 끊김을 막는다
    if (s.ph === 'aim' && !this.todo.length && !this.demo && s.players.every(p => p.rd)) {
      if (!this.allAt) this.allAt = t; if (t - this.allAt > 450) { this.allAt = 0; return this.fire(); }
    } else this.allAt = 0;
    if (s.ph === 'draft' && s.players.every(p => p.rd) && this.deadline - t > 700) { this.deadline = t + 700; return; }
    if (!this.deadline || t < this.deadline) return;
    switch (s.ph) {
      case 'lobby': if (s.quick) this.start(); break;
      case 'draft': s.players.forEach((_, i) => this.autoPick(i)); this.startRound(); break;
      case 'intro': this.aimPhase(); break;
      case 'aim': if (t > this.deadline + (this.humans().length > 1 ? 500 : 60)) this.fire(); break;
      case 'fire': this.settle(); break;
      case 'end': this.afterRound(); break;
      case 'final': if (this.demo) this.start(); else this.toLobby(); break;
    }
  }
}
