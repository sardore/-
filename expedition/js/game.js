// 규칙. 방장이 몬스터·문·상자·아이템을 정하고(host*), 각자 자기 캐릭터의 이동과 맞았는지는 자기 기기에서 정한다.
import { build, W, H, key, rng } from './dungeon.js';
export const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // 남 동 북 서
export const HERO = {
  knight: { n: '기사', d: '앞 세 칸을 벤다', hp: 7, cd: 0.42, dmg: 2, cells: (x, y, d) => { const [i, j] = DIR[d]; return [[x + i, y + j], [x + i + j, y + j + i], [x + i - j, y + j - i]]; } },
  barbarian: { n: '야만전사', d: '둘레 여덟 칸을 휩쓴다', hp: 8, cd: 0.72, dmg: 2, cells: (x, y) => [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([i, j]) => [x + i, y + j]) },
  mage: { n: '마법사', d: '다섯 칸을 꿰뚫는다', hp: 5, cd: 0.62, dmg: 2, line: 5, pierce: 1 },
  ranger: { n: '궁수', d: '여덟 칸까지 쏜다', hp: 5, cd: 0.5, dmg: 2, line: 8 },
};
export const MOB = {
  minion: { n: '해골 병사', f: 'skel', hp: 5, step: 0.44, s: 1 }, smage: { n: '불타는 해골', f: 'skull', hp: 4, step: 0.6, s: 1 },
  elite: { n: '외눈 문지기', f: 'cy', hp: 16, step: 0.5, s: 2 }, boss: { n: '붉은 성주', f: 'bo', hp: 60, step: 0.55, s: 2.4 },
};
export const ITEM = { heart: '체력 +3', atk: '공격력 +1', max: '최대 체력 +2', key: '왕좌의 방 열쇠' };
const MOVE = 0.19, now = () => performance.now() / 1000;
export const FLOORS = 3;

export class Game {
  constructor(fx) { this.fx = fx; this.players = new Map(); this.me = -1; this.host = false; this.cast = () => {}; this.up = () => {}; this.in = { d: -1, atk: false }; this.t = 0; }
  load(seed, floor) {
    this.seed = seed; this.floor = floor; const m = this.m = build(seed); this.doorAt = new Int16Array(W * H).fill(-1); for (const d of m.doors) for (const [x, y] of d.cells) this.doorAt[key(x, y)] = d.id;
    this.chestAt = new Map(m.chests.map(c => [key(c.x, c.y), c])); this.mobs = new Map(); this.items = new Map(); this.tels = []; this.hasKey = false; this.pit = false; this.over = 0; this.ver = (this.ver || 0) + 1; this.nid = 100; this.R = rng(seed ^ 0x5bd1e995);
  }
  newPlayer(i, name, hero) { const h = HERO[hero] || HERO.knight; return { i, name: String(name || '모험가').slice(0, 8), hero: HERO[hero] ? hero : 'knight', x: 0, y: 0, vx: 0, vy: 0, d: 0, hp: h.hp, mx: h.hp, atk: 0, st: 'ok', aq: 0, an: 'idle', at: 0 }; }
  spot(i) { const [x, y] = this.m.start, o = [[0, 0], [1, 0], [-1, 0], [0, 1]][i % 4]; return [x + o[0], y + o[1]]; }
  place(p, x, y) { p.x = p.vx = x; p.y = p.vy = y; }
  get self() { return this.players.get(this.me); }

  // ── 지도 질문
  floorAt(x, y) { const k = key(x, y); if (x < 0 || y < 0 || x >= W || y >= H || !this.m.g[k] || this.m.solid[k]) return false; const d = this.doorAt[k]; return d < 0 || this.m.doors[d].open; }
  clear(x, y) { const k = key(x, y); if (!this.m.g[k]) return false; const d = this.doorAt[k]; return d < 0 || this.m.doors[d].open; } // 시야가 지나는가
  mobAt(x, y) { for (const m of this.mobs.values()) if (m.x === x && m.y === y) return m; }
  los(x0, y0, x1, y1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 1; i < n; i++) if (!this.clear(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n))) return false; return true; }
  room(x, y) { const r = this.m.at[key(x, y)]; return r < 0 ? null : this.m.rooms[r]; }
  heroCells(p) { const h = HERO[p.hero]; if (h.cells) return h.cells(p.x, p.y, p.d).filter(([x, y]) => this.clear(x, y) || this.doorAt[key(x, y)] >= 0); const c = [], [i, j] = DIR[p.d]; for (let n = 1; n <= h.line; n++) { const x = p.x + i * n, y = p.y + j * n; const dr = this.doorAt[key(x, y)]; if (!this.clear(x, y)) { if (dr >= 0) c.push([x, y]); break; } c.push([x, y]); if (!h.pierce && this.mobAt(x, y)) break; } return c; }

  // ── 매 프레임
  update(dt) {
    this.t += dt; const T = this.t; this.control(dt);
    const slide = (o, sp) => { const dx = o.x - o.vx, dy = o.y - o.vy, l = Math.hypot(dx, dy); if (l > 5) { o.vx = o.x; o.vy = o.y; return false; } const s = sp * dt * (l > 1.2 ? 1.6 : 1); if (l <= s) { o.vx = o.x; o.vy = o.y; return l > 0.001; } o.vx += dx / l * s; o.vy += dy / l * s; return true; };
    for (const p of this.players.values()) { const mv = slide(p, p.i === this.me ? (T < (p.dashT || 0) ? 11 : 1 / MOVE) : T < (p.dashT || 0) ? 12 : 1 / MOVE * 1.04); if (mv) p.mvT = T; const a = p.st !== 'ok' ? 'die' : T < (p.dashT || 0) ? 'dash' : T < (p.atkT || 0) ? 'atk' : T < (p.hitT || 0) ? 'hit' : T - (p.mvT || -9) < 0.06 ? 'run' : 'idle'; if (a !== p.an) { p.an = a; p.at = T; } }
    for (const m of this.mobs.values()) { const mv = slide(m, 1 / MOB[m.k].step * 1.1); const a = T < (m.atkT || 0) ? 'atk' : m.wind > T ? 'wind' : T < (m.hitT || 0) ? 'hit' : mv ? 'run' : 'idle'; if (a !== m.an) { m.an = a; m.at = T; } }
    for (let i = this.tels.length - 1; i >= 0; i--) { const t = this.tels[i]; if (T < t.end) continue; this.tels.splice(i, 1); const m = this.mobs.get(t.id); if (m) { m.atkT = T + 0.35; m.wind = 0; } this.fx('boom', t); const p = this.self; if (p && p.st === 'ok' && T > (p.safe || 0) && t.cells.some(([x, y]) => x === p.x && y === p.y)) this.hurt(t.dmg); }
    if (this.host) this.hostStep(dt);
  }
  hurt(n) { const p = this.self; p.hp = Math.max(0, p.hp - n); p.safe = this.t + 0.7; p.hitT = this.t + 0.25; this.reviving = null; this.fx('hurt', p, n); if (!p.hp) { p.st = 'down'; this.fx('down', p); } this.tell(); }
  tell() { const p = this.self; if (this.host) return; this.up({ t: 'p', f: this.seed, x: p.x, y: p.y, d: p.d, hp: p.hp, mx: p.mx, st: p.st, aq: p.aq, ds: this.t < (p.dashT || 0) ? 1 : 0 }); this.told = this.t; }
  control() {
    const p = this.self; if (!p || this.over) return; const T = this.t;
    if (!this.host && T - (this.told || 0) > 0.5) this.tell();
    if (p.st !== 'ok') return;
    if (T > (p.pick || 0)) for (const it of this.items.values()) if (it.x === p.x && it.y === p.y && T - it.t > 0.25) { p.pick = T + 0.4; this.act({ t: 'k', k: it.id }); break; } // 발밑에 떨어진 것도 줍는다
    const moving = Math.abs(p.x - p.vx) + Math.abs(p.y - p.vy) > 0.12;
    if (this.in.dash) { this.in.dash = false; if (T > (p.dashCd || 0)) { const d = this.in.d >= 0 ? this.in.d : p.d, [i, j] = DIR[d]; p.d = d; let n = 0; while (n < 2 && this.floorAt(p.x + i, p.y + j) && !this.mobAt(p.x + i, p.y + j)) { p.x += i; p.y += j; n++; } p.dashT = T + 0.26; p.safe = Math.max(p.safe || 0, T + 0.4); p.dashCd = T + 2; this.fx('dash', p); this.tell(); this.arrive(); return; } }
    if (this.in.atk && T > (p.cd || 0) && T > (p.dashT || 0)) this.attack(p);
    if (moving || T < (p.root || 0) || T < (p.dashT || 0)) return;
    const d = this.in.d; if (d >= 0) {
      const [i, j] = DIR[d], x = p.x + i, y = p.y + j, turn = p.d !== d; p.d = d;
      if (this.floorAt(x, y) && !this.mobAt(x, y)) { p.x = x; p.y = y; this.tell(); this.arrive(); this.fx('step', p); }
      else { if (turn) this.tell(); if (T > (p.bump || 0)) { const dr = this.doorAt[key(x, y)], c = this.chestAt.get(key(x, y)); if (dr >= 0 && !this.m.doors[dr].open) { p.bump = T + 0.35; const D = this.m.doors[dr]; if (D.kind === 'gate' && !this.hasKey) this.fx('say', '잠겨 있다. 열쇠를 찾아야 한다'); else if (D.kind === 'crack') this.fx('say', '벽에 금이 가 있다. 때려 보자'); else this.act({ t: 'b', d: dr }); } else if (c && !c.open) { p.bump = T + 0.35; this.act({ t: 'c', c: c.id }); } } }
    }
    // 쓰러진 동료 살리기: 옆에서 4초
    let near = null; for (const q of this.players.values()) if (q.st === 'down' && q !== p && Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) <= 1) near = q;
    if (!near) this.reviving = null; else if (!this.reviving || this.reviving.i !== near.i) this.reviving = { i: near.i, t0: T }; else if (T - this.reviving.t0 > 4) { this.reviving = { i: near.i, t0: T + 99 }; this.act({ t: 'r', i: near.i }); }
  }
  arrive() { const p = this.self; for (const it of this.items.values()) if (it.x === p.x && it.y === p.y) this.act({ t: 'k', k: it.id }); }
  // 덩치 큰 적은 보이는 만큼 넓게 맞는다
  attack(p) { const T = this.t, h = HERO[p.hero]; p.cd = T + h.cd; p.atkT = T + Math.min(0.36, h.cd); p.root = T + 0.13; p.aq++; p.an = ''; const cells = this.heroCells(p), S = new Set(cells.map(([x, y]) => key(x, y))), ids = []; for (const m of this.mobs.values()) { const z = MOB[m.k].s > 1 ? 1 : 0; let on = false; for (let j = -z; j <= 0 && !on; j++) for (let i = -z; i <= z && !on; i++) on = S.has(key(m.x + i, m.y + j)) || S.has(key(Math.round(m.vx) + i, Math.round(m.vy) + j)); if (on) ids.push(m.id); } const cr = cells.map(([x, y]) => this.doorAt[key(x, y)]).find(d => d >= 0 && this.m.doors[d].kind === 'crack' && !this.m.doors[d].open);
    this.fx('swing', p, cells); for (const id of ids) this.fx('tick', this.mobs.get(id)); this.tell(); if (ids.length || cr >= 0) this.act({ t: 'h', ids, dmg: h.dmg + p.atk, cr: cr ?? -1 }); }
  act(m) { if (this.host) this.hostAct(this.me, m); else this.up(m); }

  // ── 방장이 정한 일을 모두가 똑같이 적용
  emit(e) { this.cast({ t: 'e', e }); this.apply(e); }
  apply(e) {
    const m = this.m, T = this.t;
    switch (e.k) {
      case 'door': m.doors[e.d].open = true; this.ver++; this.fx('door', m.doors[e.d]); break;
      case 'crack': m.doors[e.d].hp = e.hp; this.fx('crack', m.doors[e.d]); break;
      case 'chest': { const c = m.chests[e.c]; c.open = true; this.fx('chest', c); break; }
      case 'item': this.items.set(e.id, { id: e.id, k: e.it, x: e.x, y: e.y, t: T }); break;
      case 'got': { const it = this.items.get(e.id); this.items.delete(e.id); if (!it) break; const p = this.players.get(e.i); if (it.k === 'key') this.hasKey = true; else if (e.i === this.me && p) { if (it.k === 'heart') p.hp = Math.min(p.mx, p.hp + 3); if (it.k === 'atk') p.atk++; if (it.k === 'max') { p.mx += 2; p.hp += 2; } this.tell(); } this.fx('got', it, p); break; }
      case 'mob': this.mobs.set(e.m.id, { ...e.m, vx: e.m.x, vy: e.m.y, an: 'idle', at: T }); this.fx('mob', e.m); break;
      case 'hit': { const o = this.mobs.get(e.id); if (o) { o.hp = e.hp; o.hitT = T + 0.16; o.flash = T + 0.12; this.fx('hit', o, e.n); } break; }
      case 'die': { const o = this.mobs.get(e.id); if (o) { this.mobs.delete(e.id); this.tels = this.tels.filter(t => t.id !== e.id); this.fx('die', o); } break; }
      case 'tel': { const o = this.mobs.get(e.id); if (o) { o.d = e.d; o.wind = T + e.ms / 1000; } this.tels.push({ id: e.id, cells: e.c, t0: T, end: T + e.ms / 1000, dmg: e.n, kind: e.w }); break; }
      case 'rev': { const p = this.players.get(e.i); if (p) { p.st = 'ok'; p.hp = 3; p.safe = T + 1.5; p.revT = T + 1; this.fx('rev', p); if (e.i === this.me) this.tell(); } break; }
      case 'pit': this.pit = true; this.fx('pit'); break;
      case 'wake': this.fx('wake', this.mobs.get(e.id)); break;
      case 'floor': { this.load(e.seed, e.floor); for (const p of this.players.values()) { if (p.st !== 'ok' || e.reset) { const n = this.newPlayer(p.i, p.name, p.hero); Object.assign(p, n); p.fresh = !e.reset; } else p.hp = Math.min(p.mx, p.hp + 2); this.place(p, ...this.spot(p.i)); } if (this.host) this.populate(); this.fx('floor'); if (this.self) this.tell(); break; }
      case 'over': this.over = e.win ? 2 : 1; this.fx('over', e.win); break;
      case 'leave': this.players.delete(e.i); this.fx('party'); break;
      case 'join': if (e.p.i !== this.me) { this.players.set(e.p.i, { ...e.p, vx: e.p.x, vy: e.p.y, an: 'idle', at: T }); this.fx('join', e.p); } break;
    }
  }

  // ── 방장
  populate() { for (const s of this.m.spawns) { const id = this.nid++, d = MOB[s.k], n = Math.max(1, this.players.size), hp = s.k === 'boss' ? Math.round((d.hp + this.floor * 12) * (1 + 0.5 * (n - 1))) : Math.round((d.hp + this.floor) * (1 + 0.3 * (n - 1))); this.emit({ k: 'mob', m: { id, k: s.k, x: s.x, y: s.y, d: 0, hp, mx: hp } }); Object.assign(this.mobs.get(id), { next: 0, room: s.room, n: 0 }); } }
  start(seed, floor = 0) { this.load(seed, floor); for (const p of this.players.values()) this.place(p, ...this.spot(p.i)); this.populate(); }
  state(you) { const m = this.m, P = p => ({ i: p.i, name: p.name, hero: p.hero, x: p.x, y: p.y, d: p.d, hp: p.hp, mx: p.mx, atk: p.atk, st: p.st, aq: p.aq }); return { t: 'S', you, seed: this.seed, floor: this.floor, doors: m.doors.filter(d => d.open).map(d => d.id), ch: m.chests.filter(c => c.open).map(c => c.id), key: this.hasKey, pit: this.pit, items: [...this.items.values()], mobs: [...this.mobs.values()].map(o => ({ id: o.id, k: o.k, x: o.x, y: o.y, d: o.d, hp: o.hp, mx: o.mx })), pl: [...this.players.values()].map(P) }; }
  restore(s) { this.me = s.you; this.load(s.seed, s.floor); for (const d of s.doors) this.m.doors[d].open = true; for (const c of s.ch) this.m.chests[c].open = true; this.hasKey = s.key; this.pit = s.pit; for (const i of s.items) this.items.set(i.id, { ...i, t: this.t }); for (const o of s.mobs) this.mobs.set(o.id, { ...o, vx: o.x, vy: o.y, an: 'idle', at: 0 }); this.players.clear(); for (const p of s.pl) this.players.set(p.i, { ...p, vx: p.x, vy: p.y, an: 'idle', at: 0 }); }
  snap() { return { t: 's', p: [...this.players.values()].map(p => [p.i, p.x, p.y, p.d, p.hp, p.mx, p.st, p.aq, this.t < (p.dashT || 0) ? 1 : 0]), m: [...this.mobs.values()].filter(o => o.awake).map(o => [o.id, o.x, o.y, o.d]) }; }
  merge(s) { for (const [i, x, y, d, hp, mx, st, aq, ds] of s.p) if (i !== this.me) this.remote(this.players.get(i), { x, y, d, hp, mx, st, aq, ds }); for (const [id, x, y, d] of s.m) { const o = this.mobs.get(id); if (o) { o.x = x; o.y = y; if (!(o.wind > this.t)) o.d = d; } } }
  remote(p, q) { if (!p) return; const T = this.t; if (q.aq > p.aq) { p.atkT = T + 0.34; p.an = ''; p.d = q.d; p.x = q.x; p.y = q.y; this.fx('swing', p, this.heroCells(p)); } if (q.ds) p.dashT = T + 0.15; if (q.hp < p.hp) p.hitT = T + 0.2; if (q.st === 'down' && p.st === 'ok') this.fx('down', p); Object.assign(p, { x: q.x | 0, y: q.y | 0, d: q.d & 3, hp: +q.hp, mx: +q.mx, st: q.st === 'down' ? 'down' : 'ok', aq: +q.aq || 0 }); }
  hostAct(i, a) {
    const m = this.m, p = this.players.get(i); if (!p) return;
    if (a.t === 'p') { if (a.f !== this.seed || (a.st === 'down' && this.t < (p.revT || 0))) return; if (this.floorAt(a.x | 0, a.y | 0) || (a.x === p.x && a.y === p.y)) this.remote(p, a); }
    else if (a.t === 'b') { const d = m.doors[a.d]; if (d && !d.open && d.kind !== 'crack' && (d.kind !== 'gate' || this.hasKey)) { this.emit({ k: 'door', d: a.d }); this.field = null; } }
    else if (a.t === 'c') { const c = m.chests[a.c]; if (c && !c.open) { this.emit({ k: 'chest', c: a.c }); if (c.key) this.drop('key', c.x, c.y); const good = ['atk', 'max']; if (c.gold || this.R() < 0.55) this.drop(good[this.R() * 2 | 0], c.x, c.y); if (!c.key || this.R() < 0.5) this.drop('heart', c.x, c.y); } }
    else if (a.t === 'k') { if (this.items.has(a.k)) this.emit({ k: 'got', id: a.k, i }); }
    else if (a.t === 'r') { if (this.players.get(a.i)?.st === 'down') this.emit({ k: 'rev', i: a.i }); }
    else if (a.t === 'h') {
      const n = Math.min(20, Math.max(1, a.dmg | 0)); for (const id of (a.ids || []).slice(0, 30)) { const o = this.mobs.get(id); if (!o) continue; o.hp -= n; this.wake(o); this.emit({ k: 'hit', id, hp: o.hp, n }); if (o.hp <= 0) { const boss = o.k === 'boss'; this.emit({ k: 'die', id }); if (this.R() < (o.k === 'elite' ? 1 : 0.13)) this.drop('heart', o.x, o.y); if (boss) { for (const q of [...this.mobs.values()].filter(q => q.room === o.room)) this.emit({ k: 'die', id: q.id }); this.drop('max', o.x, o.y); if (this.floor + 1 >= FLOORS) this.emit({ k: 'over', win: true }); else this.emit({ k: 'pit' }); } } }
      const d = m.doors[a.cr]; if (d && d.kind === 'crack' && !d.open) { this.emit({ k: 'crack', d: a.cr, hp: d.hp - 1 }); if (d.hp <= 0) this.emit({ k: 'door', d: a.cr }); }
    }
  }
  drop(it, x, y) { for (let r = 1; r < 5; r++) { const c = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (this.floorAt(x + i, y + j) && this.doorAt[key(x + i, y + j)] < 0 && ![...this.items.values()].some(q => q.x === x + i && q.y === y + j) && this.los(x, y, x + i, y + j)) c.push([x + i, y + j]); if (c.length) { const [i, j] = c[this.R() * c.length | 0]; this.emit({ k: 'item', id: this.nid++, it, x: i, y: j }); return; } } }
  wake(o) { if (o.awake) return; o.awake = true; o.next = this.t + 0.35; this.emit({ k: 'wake', id: o.id }); for (const q of this.mobs.values()) if (!q.awake && q.room === o.room && Math.hypot(q.x - o.x, q.y - o.y) < (o.k === 'boss' ? 20 : 4)) this.wake(q); }
  flow(T) { const D = new Int16Array(W * H).fill(999), q = []; for (const p of this.players.values()) if (p.st === 'ok') { D[key(p.x, p.y)] = 0; q.push(key(p.x, p.y)); } for (let h = 0; h < q.length; h++) { const k = q[h], v = D[k] + 1; if (v > 40) break; for (const n of [k + 1, k - 1, k + W, k - W]) if (D[n] > v && this.floorAt(n % W, n / W | 0)) { D[n] = v; q.push(n); } } this.field = D; this.fT = T; }
  hostStep() {
    const T = this.t; if (this.over || !this.players.size) return; const P = [...this.players.values()], up = P.filter(p => p.st === 'ok');
    if (!up.length) { if (!this.wipe) this.wipe = T; else if (T - this.wipe > 1.6) this.emit({ k: 'over', win: false }); return; } this.wipe = 0;
    if (this.pit) { const [px, py] = this.m.pit, on = p => p.x >= px && p.x <= px + 1 && p.y >= py && p.y <= py + 1, nr = p => Math.hypot(p.x - px, p.y - py) < 5; if (up.some(on) && up.every(nr)) { this.emit({ k: 'floor', seed: (this.seed * 31 + 977) >>> 0, floor: this.floor + 1 }); return; } }
    if (!this.field || T - this.fT > 0.22) this.flow(T); const occ = new Set(P.map(p => key(p.x, p.y))); for (const o of this.mobs.values()) occ.add(key(o.x, o.y));
    for (const o of this.mobs.values()) {
      if (!o.awake) { if (T > o.next) { o.next = T + 0.25; if (up.some(p => Math.hypot(p.x - o.x, p.y - o.y) < (o.k === 'boss' ? 9 : 7) && (o.k !== 'boss' || this.room(p.x, p.y)?.id === o.room) && this.los(o.x, o.y, p.x, p.y))) this.wake(o); } continue; }
      if (T < o.next) continue; let g = null, b = 1e9; for (const p of up) { const l = Math.abs(p.x - o.x) + Math.abs(p.y - o.y); if (l < b) { b = l; g = p; } } const dx = g.x - o.x, dy = g.y - o.y, face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2, [i, j] = DIR[face], see = this.los(o.x, o.y, g.x, g.y);
      const cells = L => L.filter(([x, y]) => this.clear(x, y)), tel = (c, ms, n, rest, w) => { o.d = face; o.next = T + ms / 1000 + rest; o.n++; this.emit({ k: 'tel', id: o.id, d: face, c: cells(c), ms, n, w }); };
      const line = n => { const c = []; for (let k = 1; k <= n; k++) { if (!this.clear(o.x + i * k, o.y + j * k)) break; c.push([o.x + i * k, o.y + j * k]); } return c; };
      if (o.k === 'minion' && b === 1) { tel([[o.x + i, o.y + j], [o.x + i + j, o.y + j + i], [o.x + i - j, o.y + j - i]], 700, 1, 0.55); continue; }
      if (o.k === 'elite' && b <= 2 && see) { const c = []; for (let k = 1; k <= 2; k++) for (let s = -1; s <= 1; s++) c.push([o.x + i * k + j * s, o.y + j * k + i * s]); tel(c, 850, 2, 0.6, 'slam'); continue; }
      if (o.k === 'smage' && b <= 7 && (dx === 0 || dy === 0) && see) { tel(line(8), 950, 1, 1.1, 'bolt'); continue; }
      if (o.k === 'boss' && T > (o.cd || 0) && see) {
        o.cd = T + 2.1 - this.floor * 0.15; if (o.hp < o.mx / 2 && !o.called) { o.called = 1; o.next = T + 0.8; const S = this.m.rooms[o.room]; for (const [x, y] of [[S.x0 + 1, S.y1 - 1], [S.x1 - 1, S.y1 - 1], [S.x0 + 1, S.y0 + 5], [S.x1 - 1, S.y0 + 5]]) if (this.floorAt(x, y) && !occ.has(key(x, y))) { const id = this.nid++; this.emit({ k: 'mob', m: { id, k: 'minion', x, y, d: 0, hp: 4, mx: 4 } }); Object.assign(this.mobs.get(id), { awake: true, next: T + 0.8, room: o.room, n: 0 }); } continue; }
        const c = []; if (o.n % 3 === 2) { for (const p of up) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) c.push([p.x + x, p.y + y]); tel(c, 1000, 2, 0.35, 'meteor'); }
        else if (b <= 3) { for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x || y) c.push([o.x + x, o.y + y]); tel(c, 1050, 2, 0.45, 'slam'); }
        else { for (let k = 1; k <= 9; k++) for (let s = -1; s <= 1; s++) c.push([o.x + i * k + j * s, o.y + j * k + i * s]); tel(c, 950, 2, 0.4, 'slam'); } continue;
      }
      // 다가가기
      o.next = T + MOB[o.k].step; o.d = face; if (b === 1) continue; let best = null, bv = this.field[key(o.x, o.y)]; if (bv > 60) { o.next = T + 0.6; continue; }
      if (o.k === 'smage' && b < 3) bv = -99; for (let d = 0; d < 4; d++) { const x = o.x + DIR[d][0], y = o.y + DIR[d][1], k = key(x, y); if (!this.floorAt(x, y) || occ.has(k)) continue; let v = this.field[k]; if (o.k === 'smage') { if (b < 3) v = -v; else v -= (x === g.x || y === g.y) ? 1.5 : 0; } if (o.k === 'smage' && b < 3 ? (!best || v < best.v) : v < bv + (best ? 0 : 0.5) && (!best || v < best.v)) best = { x, y, d, v, k }; }
      if (best) { occ.delete(key(o.x, o.y)); o.x = best.x; o.y = best.y; o.d = best.d; occ.add(best.k); }
    }
  }
}
