import { COLORS, MAPS as PV, BIOMES } from './data.js';
import { HZ, scaleAt, cloneWorld, beginTurn, step, duckPos, drumsOf, preview, inside, mapOf, TILE, GRID, CORNER, landAt } from './sim.js';
import { REVEAL } from './match.js';
import * as A from './art.js';
import { play } from './sfx.js';
const MAPS = new Proxy({}, { get: (_, m) => mapOf(m) });
const TAU = Math.PI * 2, INK = A.INK; let PY = 0.84, TH = 40, ZS = 1;
export const setProj = (py, th, zs) => { const o = [PY, TH, ZS]; PY = py; TH = th; ZS = zs; return o; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const faller = { stone(c, x, y, r, o, p, f) { if (o < 6) A.stone(c, x, y, r, o, p); else if (o === 7) A.statue(c, x, y, r); else if (f.tp) A.monster(c, f.tp, x, y, r, p.t, { shadow: false }); } };
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

export function outline(map, s) {
  const p = [];
  if (map === 'cross') { const a = 135 * s, b = 325 * s; for (const [x, y] of [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]) p.push([x, y]); }
  else if (map === 'round' || map === 'hole' || map === 'swirl') for (let i = 0; i < 72; i++) p.push([Math.cos(i / 72 * TAU) * 325 * s, Math.sin(i / 72 * TAU) * 325 * s]);
  else { const h = 300 * s; p.push([-h, -h], [h, -h], [h, h], [-h, h]); }
  return p;
}
const SKIN = {
  board: ['#e9b765', '#d99b45', '#8a5423', '#5f3512'], round: ['#a8382a', '#86261d', '#571511', '#350a08'], ice: ['#e6f8fb', '#b9e4ee', '#6cb3cb', '#3d849f'],
  hole: ['#d9cbb0', '#bfae8d', '#83745a', '#574b38'], drum: ['#f0d9a4', '#dcbc7a', '#377a5c', '#1f4f3a'], cross: ['#f4e6c4', '#e2cd9c', '#a0713c', '#6a4520'], swirl: ['#7fb8a4', '#5d9c88', '#33685a', '#1e463b'],
};

export class View {
  constructor(cv) {
    this.cv = cv; this.c = cv.getContext('2d'); this.t = 0; this.W = null; this.S = null; this.me = -1; this.fx = []; this.falls = []; this.debris = []; this.duckT = {};
    this.draft = {}; this.peek = null; this.drag = null; this.playing = false; this.shake = 0; this.em = {}; this.top = 70; this.bot = 90; this.freeze = 0; this.slow = 0; this.boards = new Map(); this.onIdle = () => {}; this.onKill = () => {}; this.onVote = () => {}; this.rush = 1;
    const r = rng(7); this.pads = Array.from({ length: 7 }, (_, i) => ({ a: i / 7 * TAU + r() * 0.5, d: 0.9 + r() * 0.35, r: 26 + r() * 26, f: r() < 0.45, s: r() })); this.koi = Array.from({ length: 4 }, () => ({ x: r(), y: r(), a: r() * TAU, c: r() < 0.5 ? '#ff8a5c' : '#ffe3cf', s: r() }));
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (this.cv.width !== Math.round(w * d) || this.cv.height !== Math.round(h * d)) { this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); }
    this.d = d; this.w = w; this.h = h; this.k = Math.min((w - 12) / 690, (h - this.top - this.bot) / 775); this.cx = w / 2; this.cy = this.top + (h - this.top - this.bot) / 2 - 4; this.boards.clear();
    const g = document.createElement('canvas'); g.width = 1; g.height = 256; const c = g.getContext('2d'), l = c.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#5fd0c2'); l.addColorStop(0.45, '#2fb0ad'); l.addColorStop(1, '#127a90'); c.fillStyle = l; c.fillRect(0, 0, 1, 256); this.bg = g;
  }
  insets(t, b) { if (Math.abs(t - this.top) > 2 || Math.abs(b - this.bot) > 2) { this.top = t; this.bot = b; this.resize(); } }
  X(x) { return this.cx + x * this.k; } Y(y, z = 0) { return this.cy + y * this.k * PY - z * this.k * ZS; }
  toWorld(px, py) { return [(px - this.cx) / this.k, (py - this.cy) / this.k / PY]; }

  worldOf(S) { return { map: S.map, lv: S.lv, stones: S.stones, urchins: S.urchins, coin: S.coin, cards: S.players.map(p => p.cards), ...(S.mode === 'adv' ? { coop: 1, rocks: S.rocks, items: S.items, plates: S.plates } : {}) }; }
  apply(S, me) {
    const old = this.S, oW = this.W; this.S = S; this.me = me;
    if (S.ph !== 'aim' || !old || old.ph !== 'aim' || old.turn !== S.turn) { this.draft = {}; this.peek = null; this.drag = null; this.sel = null; this.pv = null; }
    const W = cloneWorld(this.worldOf(S));
    if (old && oW && old.round === S.round && (S.ph === 'aim' || S.ph === 'end') && old.ph === 'fire') {
      if (S.mode !== 'adv' && S.lv > old.lv) { this.crumbleFx(S.map, old.lv, S.lv); play('crack'); this.shake = 9; }
      for (const s of W.stones) if (!s.a) { const q = oW.stones.find(z => z.i === s.i); if (q && q.a) this.fall({ ...q, vx: 0, vy: 0 }, 0.25); }
    }
    if (S.ph === 'intro') { this.duckT = {}; this.falls = []; this.debris = []; this.fx = []; this.introT = 0; }
    this.W = W;
    if (S.ph === 'fire') { this.playing = true; this.ft = 0; this.acc = 0; this.begun = false; this.freeze = this.slow = 0; }
    else this.playing = false;
    if (S.ph === 'sail') { this.sailT = 0; play('go'); }
    if (S.mode === 'adv' && S.ph === 'end') { const T = S.ok > 0 ? [S.sea[S.cur].t === 'pearl' ? '여의주를 찾았다!' : S.sea[S.cur].t === 'boss' ? '바다가 맑아졌다!' : '섬을 구했다!', '#ffd23f'] : S.ok < 0 ? ['모두 퐁당…', '#ff8a70'] : ['밀물이 들어와 떠났다', '#fff']; this.text(0, -40, T[0], T[1], 3, 36); if (S.ok > 0) for (const s of W.stones) if (s.a && s.o < 6) this.confetti(s.x, s.y, 14); }
    else if (S.ph === 'end') { const p = S.players[S.rw]; for (const s of W.stones) if (s.a && s.o === S.rw) this.confetti(s.x, s.y, 26); this.text(0, -30, `${p.name} 생존!`, COLORS[S.rw].c, 2.4, 34); }
  }
  text(x, y, s, col = '#fff', life = 1, size = 22) { this.fx.push({ k: 'txt', x, y, s, col, t: 0, life, size }); }
  ring(x, y, r, col, life = 0.45, w = 8) { this.fx.push({ k: 'ring', x, y, r, col, t: 0, life, w }); }
  confetti(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 260; this.fx.push({ k: 'dot', x, y, z: 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 250 + Math.random() * 250, col: COLORS[Math.random() * 6 | 0].c, r: 5, t: 0, life: 1.5 }); } }
  splash(x, y, r) {
    for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 110; this.fx.push({ k: 'dot', x, y, z: -TH, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 160 + Math.random() * 240, col: i % 3 ? '#eafffb' : '#9be8e0', r: 3 + Math.random() * r * 0.16, t: 0, life: 0.9, wet: 1 }); }
    for (let i = 0; i < 3; i++) this.fx.push({ k: 'wave', x, y, r: r * (1.4 + i * 0.9), t: -i * 0.12, life: 1.1 });
  }
  fall(s, delay = 0) { if (s.tp === undefined && s.k === 'e') s.tp = s.t; this.falls.push({ ...s, z: 0, vz: 60, t: -delay, back: s.y < 0 && !(MAPS[this.S.map].hole && s.x * s.x + s.y * s.y < 1e4), hole: !!MAPS[this.S.map].hole && s.x * s.x + s.y * s.y < 1e4 }); }
  crumbleFx(map, a, b) {
    const s0 = scaleAt(a), s1 = scaleAt(b), g = 40;
    for (let x = -320; x <= 320; x += g) for (let y = -320; y <= 320; y += g) if (inside(map, s0, x, y) && !inside(map, s1, x, y)) this.debris.push({ x, y, z: 0, vz: 30 + Math.random() * 80, r: 13 + Math.random() * 12, a: Math.random() * 3, va: Math.random() * 6 - 3, t: -Math.random() * 0.3, back: y < 0 });
  }
  handle(e) {
    const c = i => COLORS[i].c;
    switch (e.e) {
      case 'hit': if (e.p > 0.03) play('hit', e.p); this.ring(e.x, e.y, 20 + e.p * 60, '#fff', 0.25, 3 + e.p * 9); if (e.p > 0.35) { for (let i = 0; i < 7 * e.p; i++) { const a = Math.random() * TAU; this.fx.push({ k: 'dot', x: e.x, y: e.y, z: 14, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, vz: 120, col: '#fff3b0', r: 4, t: 0, life: 0.35 }); } this.shake = Math.max(this.shake, e.p * 9); if (this.rush === 1 && this.froz < 5) { this.froz++; this.freeze = 0.045 * e.p; } } { const q = this.W.stones.find(s => (s.i === e.a || s.i === e.b) && s.o === this.me); if (q && e.p > 0.3 && this.me >= 0) try { navigator.vibrate?.(18); } catch {} } break;
      case 'go': play('go'); this.ring(e.x, e.y, 46, 'rgba(255,255,255,.7)', 0.3, 5); break;
      case 'dmg': play('punch', e.n); this.text(e.x + (Math.random() - 0.5) * 30, e.y - 44, '-' + e.n, '#ff8a70', 0.8, 32); break;
      case 'die': play('pop'); this.confetti(e.x, e.y, 16); this.ring(e.x, e.y, e.r * 2, '#fff', 0.35, 14); break;
      case 'rock': play('hit', e.p * 0.5); break;
      case 'zap': play('urchin'); this.ring(e.x, e.y, 70, '#fff27a', 0.3, 9); break;
      case 'seal': play('win'); this.confetti(e.x, e.y, 30); this.text(e.x, e.y - 50, '쏙!', '#ffd23f', 1.4, 40); break;
      case 'loot': play('coin'); this.text(e.x, e.y - 24, { star: '금화 +1', heart: '하트 +1', chest: '보물 발견!' }[e.k] || '', e.k === 'heart' ? '#ff8a9a' : '#ffd23f', 1.3, 30); if (e.k === 'chest') this.confetti(e.x, e.y, 34); break;
      case 'out': { play('splash'); this.fall({ ...e }); if (this.S.mode === 'adv') { if (e.o < 6 && e.k === 's') this.text(Math.max(-230, Math.min(230, e.x)), e.y - 40, '하트 -1', '#ff8a70', 1.3, 32); else if (e.o === 6 && e.k === 'e') this.text(Math.max(-230, Math.min(230, e.x)), e.y - 40, '퐁당!', '#ffd23f', 1.2, 34); break; } const k = e.k === 's' && e.by >= 0 && e.by !== e.o; if (e.k === 's') this.onKill(e.o, e.by); if (k) this.text(Math.max(-230, Math.min(230, e.x)), e.y - 40, '+1', c(e.by), 1.2, 34); if (new Set(this.W.stones.filter(s => s.a && s.k !== 'p').map(s => s.o)).size === 1 && !this.slowed) { this.slowed = true; if (this.rush === 1) this.slow = 0.45; } break; }
      case 'boom': play('boom'); this.shake = 13; this.ring(e.x, e.y, e.r, '#ff8a1f', 0.45, 22); this.ring(e.x, e.y, e.r * 0.7, '#ffe06a', 0.35, 16); break;
      case 'slam': play('slam'); this.shake = Math.max(this.shake, 7); this.ring(e.x, e.y, e.r, '#fff', 0.4, 12); break;
      case 'drum': play('drum', e.p); this.drumHit = this.drumHit || {}; this.drumHit[e.x + ',' + e.y] = 1; break;
      case 'coin': play('coin'); this.text(e.x, e.y - 20, '금화 +1', c(e.o), 1.1, 28); break;
      case 'rocket': play('rocket'); this.ring(e.x, e.y, 60, '#ff8a1f', 0.3, 10); break;
      case 'tube': play('tube'); this.text(e.x, e.y - 30, '나무통!', '#fff', 0.9, 26); this.splash(e.x, e.y, 24); break;
      case 'urchin': play('urchin'); this.ring(e.x, e.y, 60, '#c5a0ff', 0.3, 10); break;
      case 'drown': play('drown'); this.ring(e.x, e.y, e.r, '#127a90', 0.6, 16); break;
      case 'eat': play('eat'); this.text(e.x, e.y - 40, '냠!', '#fff', 0.9, 26); break;
      case 'plop': play('plop'); this.fx.push({ k: 'wave', x: e.x, y: e.y, r: 30, t: 0, life: 0.7 }); break;
    }
  }
  tickSim(dt) {
    const S = this.S; this.ft += dt * this.rush;
    if (this.ft < REVEAL / 1000 && !this.begun) return;
    if (!this.begun) { this.begun = true; this.froz = 0; this.slowed = false; beginTurn(this.W, S.aims || {}); }
    if (this.freeze > 0) { this.freeze -= dt; return; }
    let sp = this.rush; if (this.slow > 0) { this.slow -= dt; sp *= 0.35; }
    this.acc += dt * sp;
    while (this.acc >= 1 / HZ && !this.W.done) { this.acc -= 1 / HZ; const n = this.W.ev.length; step(this.W); for (let i = n; i < this.W.ev.length; i++) this.handle(this.W.ev[i]); }
    if (this.W.done) { this.playing = false; this.onIdle(); }
  }

  // ── 입력 ─────────────────────────────
  mine() { return this.W && this.me >= 0 ? this.W.stones.filter(s => s.a && s.o === this.me) : []; }
  units() { const m = this.mine(), b = m.filter(s => s.k === 's'); return b.length ? b : m; } // 직접 조준하는 알
  down(px, py) {
    if (this.S?.ph === 'map' && this.me >= 0) { let b = -1, bd = this.mapR * 1.7; for (const i of this.S.open || []) { const [x, y] = this.nodeXY(this.S.sea[i]), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; b = i; } } if (b >= 0) this.onVote(b); return false; }
    if (!this.S || this.S.ph !== 'aim' || this.me < 0) return false;
    const u = this.units(); let id = 'd';
    if (u.length) {
      const [x, y] = this.toWorld(px, py); let b = null, bd = 95; for (const s of u) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = s; } }
      b = b || u.find(s => s.i === this.sel) || u.find(s => !this.draft[s.i]) || u[0]; id = b.i;
    }
    this.sel = id; this.drag = { id, x: px, y: py, a: null }; return true;
  }
  move(px, py) {
    const d = this.drag; if (!d) return; let dx = d.x - px, dy = (d.y - py) / PY; const l = Math.hypot(dx, dy), full = Math.min(170, Math.min(this.w, this.h) * 0.36);
    if (l < 12) { d.a = null; this.pv = null; return; }
    const m = Math.min(1000, (l - 6) / full * 1000); const a = [Math.round(dx / l * m), Math.round(dy / l * m)];
    const mt = Math.floor(m / 100); if (mt !== d.mt) { d.mt = mt; play('tap'); }
    if (!d.a || a[0] !== d.a[0] || a[1] !== d.a[1]) { d.a = a; this.pv = preview(this.worldOf(this.S), this.me, d.id, a); }
  }
  up(cancel) {
    const d = this.drag; this.drag = null; this.pv = null; if (!d || cancel) return null;
    if (d.a) this.draft[d.id] = d.a; else return null;
    const u = this.units(); const nx = u.find(s => !this.draft[s.i]); this.sel = nx ? nx.i : d.id;
    return { ...this.draft };
  }

  // ── 그리기 ───────────────────────────
  boardImg(map, s) {
    const key = map + s.toFixed(3); let b = this.boards.get(key); if (b) return b; if (map[0] === 'T') return this.isleImg(map, key);
    if (this.boards.size > 5) this.boards.delete(this.boards.keys().next().value);
    const k = this.k * this.d, w = Math.ceil(700 * k), h = Math.ceil((680 * PY + TH + 30) * k), cv = document.createElement('canvas'); cv.width = Math.max(1, w); cv.height = Math.max(1, h); const c = cv.getContext('2d'), ox = w / 2, oy = 340 * PY * k, sk = SKIN[map], pts = outline(map, s);
    const path = z => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(ox + p[0] * k, oy + p[1] * k * PY + z * k) : c.moveTo(ox + p[0] * k, oy + p[1] * k * PY + z * k)); c.closePath(); };
    const hole = z => { if (MAPS[map].hole) { c.moveTo(ox + MAPS[map].hole * k, oy + z * k); c.ellipse(ox, oy + z * k, MAPS[map].hole * k, MAPS[map].hole * k * PY, 0, 0, TAU, true); } };
    c.lineJoin = 'round'; c.fillStyle = 'rgba(5,50,66,.32)'; path(TH + 12); hole(TH + 12); c.fill('evenodd');
    for (let z = TH; z > 0; z -= 1 / this.k) { c.fillStyle = z > TH * 0.55 ? sk[3] : sk[2]; path(z); hole(z); c.fill('evenodd'); }
    c.save(); path(0); hole(0); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]); c.fillStyle = g; c.fill('evenodd'); c.clip('evenodd');
    const R = rng(map.length * 977), T = (x, y) => [ox + x * k, oy + y * k * PY], L = (p, close) => { c.beginPath(); p.forEach((q, i) => { const t = T(q[0], q[1]); i ? c.lineTo(t[0], t[1]) : c.moveTo(t[0], t[1]); }); if (close) c.closePath(); c.stroke(); };
    if (map === 'ice') { c.strokeStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 26; i++) { c.lineWidth = (1 + R() * 3) * k; const x = R() * 600 - 300, y = R() * 600 - 300, l = 40 + R() * 110; L([[x, y], [x + l, y - l * 0.5]]); } }
    else if (map !== 'swirl') { c.strokeStyle = sk[3]; c.globalAlpha = 0.1; for (let i = 0; i < 46; i++) { c.lineWidth = (1 + R() * 3) * k; const y = R() * 700 - 350, a = R() * 12; L([[-340, y], [-110, y + a], [110, y - a], [340, y + a / 2]]); } c.globalAlpha = 1; }
    if (map === 'board' || map === 'ice') {
      c.strokeStyle = map === 'ice' ? 'rgba(61,132,159,.5)' : 'rgba(60,30,8,.72)'; c.lineWidth = 2.2 * k; for (let i = -4; i <= 4; i++) { L([[i * 64, -256], [i * 64, 256]]); L([[-256, i * 64], [256, i * 64]]); }
      c.fillStyle = c.strokeStyle; for (const x of [-128, 0, 128]) for (const y of [-128, 0, 128]) { const t = T(x, y); c.beginPath(); c.ellipse(t[0], t[1], 7 * k, 6 * k, 0, 0, TAU); c.fill(); }
    } else if (map === 'round') {
      c.strokeStyle = '#e9b765'; for (const [r, w2] of [[292, 5], [276, 2], [120, 3]]) { c.lineWidth = w2 * k; c.beginPath(); c.ellipse(ox, oy, r * k, r * k * PY, 0, 0, TAU); c.stroke(); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, t = T(Math.cos(a) * 200, Math.sin(a) * 200); c.fillStyle = i % 2 ? '#d9f2ea' : '#f3d9ea'; c.beginPath(); c.ellipse(t[0], t[1], 15 * k, 6 * k, Math.atan2(Math.sin(a) * PY, Math.cos(a)), 0, TAU); c.fill(); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, t = T(Math.cos(a) * 52, Math.sin(a) * 52); c.fillStyle = '#d9f2ea'; c.beginPath(); c.ellipse(t[0], t[1], 28 * k, 11 * k, Math.atan2(Math.sin(a) * PY, Math.cos(a)), 0, TAU); c.fill(); }
    } else if (map === 'hole') { c.strokeStyle = 'rgba(87,75,56,.55)'; c.lineWidth = 4 * k; for (const r of [140, 205, 268]) { c.beginPath(); c.ellipse(ox, oy, r * k, r * k * PY, 0, 0, TAU); c.stroke(); } for (let r = 0; r < 4; r++) for (let i = 0; i < 10 + r * 4; i++) { const a = (i + r * 0.5) / (10 + r * 4) * TAU, q = [78, 140, 205, 268, 330]; L([[Math.cos(a) * q[r], Math.sin(a) * q[r]], [Math.cos(a) * q[r + 1], Math.sin(a) * q[r + 1]]]); } }
    else if (map === 'cross') { c.strokeStyle = 'rgba(106,69,32,.6)'; c.lineWidth = 4 * k; for (let i = -5; i <= 5; i++) for (const v of [0, 1]) { if (v && !i) continue; const t = v ? T(0, i * 56) : T(i * 56, 0); c.beginPath(); c.ellipse(t[0], t[1], (i ? 17 : 34) * k, (i ? 17 : 34) * k * PY, 0, 0, TAU); c.stroke(); } }
    else if (map === 'swirl') { c.strokeStyle = 'rgba(235,255,240,.5)'; c.lineWidth = 7 * k; c.lineCap = 'round'; for (let j = 0; j < 5; j++) { const p = []; for (let i = 0; i <= 26; i++) { const r = 40 + i * 10, a = j / 5 * TAU - i * 0.075; p.push([Math.cos(a) * r, Math.sin(a) * r]); } L(p); } }
    else { c.strokeStyle = 'rgba(55,122,92,.55)'; c.lineWidth = 6 * k; L([[-262, -262], [262, -262], [262, 262], [-262, 262]], 1); L([[0, -80], [80, 0], [0, 80], [-80, 0]], 1); }
    c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3 * k; path(0); c.stroke(); c.strokeStyle = 'rgba(23,50,58,.55)'; c.lineWidth = 1.6 * k; if (MAPS[map].hole) { c.beginPath(); c.ellipse(ox, oy, 78 * k, 78 * k * PY, 0, 0, TAU); c.stroke(); }
    b = { cv, ox, oy }; this.boards.set(key, b); return b;
  }
  isleImg(map, key) { // 칸으로 된 땅을 둥글게 불려 섬처럼 그린다
    if (this.boards.size > 5) this.boards.delete(this.boards.keys().next().value);
    const k = this.k * this.d, w = Math.max(1, Math.ceil(740 * k)), h = Math.max(1, Math.ceil((740 * PY + TH + 40) * k)), B = BIOMES[+map[1]], mk = () => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; }, cv = mk(), c = cv.getContext('2d'), ox = w / 2, oy = 370 * PY * k, H = GRID / 2, land = (i, j) => landAt(map, i, j), cor = (i, j) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => !land(i + a, j) && !land(i, j + b) ? CORNER : 0);
    const shape = (q, grow, col, z = 0) => { q.save(); q.translate(ox, oy + z * k); q.scale(k, k * PY); q.fillStyle = q.strokeStyle = col; q.lineJoin = 'round'; q.lineWidth = grow * 2; q.beginPath(); for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) if (land(i, j)) q.roundRect((i - H) * TILE - 0.3, (j - H) * TILE - 0.3, TILE + 0.6, TILE + 0.6, cor(i, j)); q.fill(); if (grow > 0) q.stroke(); q.restore(); };
    shape(c, 24, 'rgba(255,255,255,.28)', TH); shape(c, 15, 'rgba(255,255,255,.4)', TH); for (let z = TH; z > 0; z -= 1 / this.k) shape(c, 8, z > TH * 0.5 ? B.side2 : B.side, z); shape(c, 8, B.rim);
    const g = mk(), q = g.getContext('2d'); shape(q, 0.5, B.top); q.globalCompositeOperation = 'source-atop'; const R = rng(map.length * 31 + parseInt(map.slice(40, 60), 2)); q.save(); q.translate(ox, oy); q.scale(k, k * PY);
    for (let i = 0; i < 26; i++) { q.fillStyle = B.top2; q.globalAlpha = 0.5; q.beginPath(); q.ellipse(R() * 660 - 330, R() * 660 - 330, 20 + R() * 44, 14 + R() * 26, 0, 0, TAU); q.fill(); } q.globalAlpha = 1; q.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const x = R() * 640 - 320, y = R() * 640 - 320, f = R(); if (+map[1] === 0 && f < 0.75) { q.strokeStyle = '#4f9a35'; q.lineWidth = 3; q.beginPath(); q.moveTo(x - 6, y - 7); q.lineTo(x, y); q.lineTo(x + 1, y - 11); q.moveTo(x, y); q.lineTo(x + 7, y - 7); q.stroke(); } else if (+map[1] === 0) for (let a = 0; a < 5; a++) { q.fillStyle = ['#fff', '#ffd1e3', '#fff0a8'][i % 3]; q.beginPath(); q.arc(x + Math.cos(a * 1.257) * 5, y + Math.sin(a * 1.257) * 5, 4, 0, TAU); q.fill(); } else { q.fillStyle = q.strokeStyle = [0, '#cfa85e', '#ffffff', '#ffd9cf', '#4d5678'][+map[1]]; q.lineWidth = 3; if (f < 0.6) { q.beginPath(); q.arc(x, y, 2 + f * 5, 0, TAU); q.fill(); } else { q.beginPath(); q.moveTo(x - 14, y); q.quadraticCurveTo(x, y - 9, x + 14, y); q.stroke(); } } } q.restore();
    q.globalCompositeOperation = 'destination-out'; q.save(); q.translate(ox, oy); q.scale(k, k * PY); q.lineWidth = 20; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) if (land(i, j)) { const x = (i - H) * TILE, y = (j - H) * TILE; for (const [a, b, X, Y, U, V] of [[-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1], [0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1]]) if (!land(i + a, j + b)) { const K = cor(i, j), p = K[X + Y * 2 === 3 ? 2 : X ? 1 : Y ? 3 : 0], z = K[U + V * 2 === 3 ? 2 : U ? 1 : V ? 3 : 0], h = U - X, v = V - Y; q.moveTo(x + X * TILE + h * p, y + Y * TILE + v * p); q.lineTo(x + U * TILE - h * z, y + V * TILE - v * z); } cor(i, j).forEach((r, z) => { if (!r) return; const X = x + (z === 1 || z === 2 ? TILE - r : r), Y = y + (z > 1 ? TILE - r : r), a = [Math.PI, -Math.PI / 2, 0, Math.PI / 2][z]; q.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); q.arc(X, Y, r, a, a + Math.PI / 2); }); } q.stroke(); q.restore();
    c.drawImage(g, 0, 0); const b = { cv, ox, oy }; this.boards.set(key, b); return b;
  }
  // ── 바다 지도 ────────────────────────
  nodeXY(n) { const h = this.h - this.top - this.bot, w = Math.min(this.w - 20, h * 0.95, 620); return [this.w / 2 + (n.x - 2) * w / 5.05, this.top + h * (0.11 + n.y / 5 * 0.79)]; }
  sea(c, dt) {
    const S = this.S, N = S.sea, t = this.t, h = this.h - this.top - this.bot, r = Math.min((this.w - 20) / 5, h / 6.4, 110) * 0.4, seen = i => N[i].see; this.mapR = r;
    c.lineCap = 'round'; N.forEach((n, i) => n.n.forEach(j => { if (j < i || !(seen(i) && seen(j))) return; const a = this.nodeXY(n), b = this.nodeXY(N[j]); c.strokeStyle = n.done && N[j].done ? 'rgba(255,246,224,.95)' : 'rgba(255,255,255,.5)'; c.lineWidth = n.done && N[j].done ? 4 : 3; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]); }));
    N.forEach((n, i) => {
      const [x, y] = this.nodeXY(n); if (!n.see) return; const B = BIOMES[n.b], open = S.ph === 'map' && S.open?.includes(i), mine = S.players[this.me]?.vote === i;
      if (open) { const q = 1 + Math.sin(t * 4 + i) * 0.05; c.fillStyle = mine ? 'rgba(255,194,31,.9)' : 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x, y + r * 0.2, r * 1.32 * q, r * 1.02 * q, 0, 0, TAU); c.fill(); }
      c.globalAlpha = n.done && S.cur !== i ? 0.75 : 1; c.fillStyle = B.side; c.beginPath(); c.ellipse(x, y + r * 0.36, r * 1.08, r * 0.7, 0, 0, TAU); c.fill(); c.fillStyle = B.rim; c.beginPath(); c.ellipse(x, y + r * 0.2, r * 1.08, r * 0.7, 0, 0, TAU); c.fill(); c.fillStyle = B.top; c.beginPath(); c.ellipse(x, y + r * 0.17, r * 0.92, r * 0.56, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
      if (n.done && n.t !== 'start') { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + r * 0.25); c.lineTo(x, y - r * 0.5); c.stroke(); c.fillStyle = '#ffc21f'; c.beginPath(); c.moveTo(x, y - r * 0.5); c.lineTo(x + r * 0.5, y - r * 0.3); c.lineTo(x, y - r * 0.1); c.fill(); c.stroke(); } else A.nodeIcon(c, n, x, y, r, t);
      if (n.t === 'boss' && S.pearls < 3) this.label(c, `여의주 ${S.pearls}/3`, x, y + r * 1.15, 13, '#ffd23f');
      const V = S.players.map((p, o) => p.vote === i && !p.bot && S.ph === 'map' ? o : -1).filter(o => o >= 0); V.forEach((o, z) => A.stone(c, x + (z - (V.length - 1) / 2) * 17, y - r * 1.05, 9, o, { t, shadow: false }));
    });
    this.fogA ||= {}; N.forEach((n, i) => { const f = this.fogA[i] = Math.max(0, Math.min(1, (this.fogA[i] ?? 1) + (n.see ? -dt * 1.4 : dt * 5))); if (f <= 0) return; const [x, y] = this.nodeXY(n); c.globalAlpha = f; for (let j = 0; j < 5; j++) { const a = j * 1.3 + i; c.fillStyle = j < 2 ? '#c9e6e6' : '#eefafa'; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.62 + Math.sin(t * 0.7 + i + j) * 4, y + Math.sin(a * 2) * r * 0.28 - j * 2 + 5, r * 0.62, r * 0.44, 0, 0, TAU); c.fill(); } this.label(c, '?', x, y, r * 0.62, '#fff'); c.globalAlpha = 1; });
    let [bx, by] = this.nodeXY(N[S.cur]); if (S.ph === 'sail' && N[S.from]) { this.sailT += dt; const q = Math.min(1, this.sailT / 1.4), e = q * q * (3 - 2 * q), a = this.nodeXY(N[S.from]); bx = a[0] + (bx - a[0]) * e; by = a[1] + (by - a[1]) * e; if (Math.random() < 0.3) this.wakes = [...(this.wakes || []), { x: bx, y: by + r * 0.6, t: 0 }]; }
    this.wakes = (this.wakes || []).filter(q => (q.t += dt) < 0.9); for (const q of this.wakes) { c.strokeStyle = `rgba(255,255,255,${0.8 - q.t})`; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, 6 + q.t * 18, 3 + q.t * 9, 0, 0, TAU); c.stroke(); } A.boat(c, bx + (S.ph === 'sail' ? 0 : r * 0.7), by + r * 0.62, r * 0.72, S.players.map((_, o) => o), t);
  }
  water(c) {
    c.drawImage(this.bg, 0, 0, this.w, this.h); const t = calm ? 0 : this.t;
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const f = this.koi[i], a = f.a + t * (0.1 + f.s * 0.08) * (i % 2 ? 1 : -1), R = Math.min(this.w, this.h) * (0.42 + f.s * 0.12), x = this.w * (0.2 + f.x * 0.6) + Math.cos(a) * R * 0.7, y = this.h * (0.15 + f.y * 0.7) + Math.sin(a) * R * 0.6, d = a + (i % 2 ? 1 : -1) * Math.PI / 2, wg = Math.sin(t * 5 + i) * 0.35; c.save(); c.translate(x, y); c.rotate(d); c.globalAlpha = 0.5; c.fillStyle = f.c; c.beginPath(); c.ellipse(0, 0, 24, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-20, 0); c.lineTo(-38, -9 + wg * 14); c.lineTo(-34, wg * 10); c.lineTo(-38, 9 + wg * 14); c.fill(); if (f.s > 0.4) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(5, 0, 7, 6, 0, 0, TAU); c.fill(); } c.restore(); }
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3; for (let i = 0; i < 22; i++) { const y = (i * 97 % 100) / 100 * this.h, x = ((i * 61 % 100) / 100 * (this.w + 120) + t * (5 + i % 4 * 2)) % (this.w + 120) - 60, l = 14 + i % 5 * 8; c.beginPath(); c.moveTo(x - l, y); c.quadraticCurveTo(x, y - 6 - Math.sin(t + i) * 3, x + l, y); c.stroke(); }
    for (const p of this.pads) { const x = this.cx + Math.cos(p.a) * Math.max(this.w * 0.5, 400 * this.k) * p.d, y = this.cy + Math.sin(p.a) * Math.max(this.h * 0.5, 500 * this.k) * p.d + Math.sin(t * 0.8 + p.s * 9) * 3, r = p.r; c.fillStyle = 'rgba(5,50,66,.25)'; c.beginPath(); c.ellipse(x + 3, y + 5, r, r * 0.8, 0, 0, TAU); c.fill(); c.fillStyle = '#3f9d4e'; c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, r, r * 0.8, 0, p.s * 6, p.s * 6 + TAU - 0.45); c.closePath(); c.fill(); c.strokeStyle = '#7ccb74'; c.lineWidth = 1.5; for (let i = 1; i < 7; i++) { const a = p.s * 6 + i * 0.85; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.64); c.stroke(); } if (p.f) { for (const [n, q, col] of [[7, 0.5, '#ffb3cf'], [5, 0.3, '#ffe0ec']]) { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * r * q * 0.6, y - 4 + Math.sin(a) * r * q * 0.45, r * q * 0.5, r * q * 0.26, a, 0, TAU); c.fill(); } } c.fillStyle = '#ffc21f'; c.beginPath(); c.arc(x, y - 4, r * 0.12, 0, TAU); c.fill(); } }
  }
  drawFalls(c, back) {
    const k = this.k;
    for (const d of this.debris) if (d.back === back && d.t >= 0) { c.save(); c.translate(this.X(d.x), this.Y(d.y, d.z)); c.rotate(d.a); c.fillStyle = SKIN[this.S.map][1]; c.fillRect(-d.r * k, -d.r * k * 0.7, d.r * 2 * k, d.r * 1.4 * k); c.fillStyle = SKIN[this.S.map][2]; c.fillRect(-d.r * k, d.r * k * 0.4, d.r * 2 * k, d.r * 0.5 * k); c.restore(); }
    for (const f of this.falls) if (f.back === back && !f.hole) faller.stone(c, this.X(f.x), this.Y(f.y, f.z), f.r * k * Math.max(0.5, 1 + f.z / 260), f.o, { mood: 'hurt', shadow: false, t: this.t, lx: 0 }, f);
  }
  frame(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; if (this.playing) { this.tickSim(dt); }
    const c = this.c, k = this.k, S = this.S, W = this.W; c.setTransform(this.d, 0, 0, this.d, 0, 0);
    this.shake *= Math.pow(0.002, dt); this.water(c); if (!S || !W) return;
    if (!calm && this.shake > 0.3) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    for (const f of this.falls) { f.t += dt; if (f.t < 0) continue; f.vz -= 620 * dt; f.z += f.vz * dt; f.x += f.vx * 0.55 * dt; f.y += f.vy * 0.55 * dt; if (f.z < -TH) { f.dead = 1; this.splash(f.x, f.y, f.r); if (f.vx === 0 && f.vy === 0) play('splash'); } }
    this.falls = this.falls.filter(f => !f.dead);
    for (const d of this.debris) { d.t += dt; if (d.t < 0) continue; d.vz -= 620 * dt; d.z += d.vz * dt; d.a += d.va * dt; if (d.z < -TH) { d.dead = 1; this.fx.push({ k: 'wave', x: d.x, y: d.y, r: 34, t: 0, life: 0.7 }); } }
    this.debris = this.debris.filter(d => !d.dead);
    const adv = S.mode === 'adv'; if (adv && ['map', 'sail', 'event', 'draft', 'final'].includes(S.ph)) { this.sea(c, dt); this.effects(c, dt); return; }
    const showBoard = S.ph !== 'lobby', s = scaleAt(S.lv);
    for (const f of this.fx) if (f.k === 'wave') { f.t += dt; if (f.t > 0) { const q = f.t / f.life; c.globalAlpha = Math.max(0, 1 - q); c.strokeStyle = '#fff'; c.lineWidth = 3 * k + 1; c.beginPath(); c.ellipse(this.X(f.x), this.Y(f.y, -TH), f.r * q * 1.6 * k, f.r * q * 1.3 * k, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
    if (showBoard) {
      this.drawFalls(c, true);
      if (S.stones.length) this.ducks(c, dt, true);
      if (s > 0) { const b = this.boardImg(S.map, s); if (MAPS[S.map].hole) for (const f of this.falls) if (f.hole) faller.stone(c, this.X(f.x), this.Y(f.y, f.z), f.r * k * 0.9, f.o, { mood: 'hurt', shadow: false, t: this.t }, f); c.drawImage(b.cv, this.cx - b.ox / this.d, this.cy - b.oy / this.d, b.cv.width / this.d, b.cv.height / this.d); }
      if (!adv && S.turn >= 3 && (S.ph === 'aim' || S.ph === 'fire')) this.warn(c, S.map, s, scaleAt(S.lv + 1));
      this.drums(c, s); if (!this.on3) for (const u of W.urchins) A.urchin(c, this.X(u.x), this.Y(u.y), 20 * k, u.o, this.t);
      if (adv && !this.on3) { W.plates.forEach(p => { A.plate(c, this.X(p[0]), this.Y(p[1]), 36 * k, this.t, p[2]); if (p[2]) A.statue(c, this.X(p[0]), this.Y(p[1]) - 8 * k, 30 * k, 1); }); W.items.forEach(u => A.thing(c, u.k, this.X(u.x), this.Y(u.y), 19 * k, this.t)); }
      if (W.coin && !this.on3) A.coin(c, this.X(W.coin.x), this.Y(W.coin.y), 19 * k, this.t);
      if (S.ph === 'aim' || (S.ph === 'fire' && !this.begun)) this.aims(c);
      this.stones(c, dt, adv); this.drawFalls(c, false); if (S.stones.length) this.ducks(c, dt, false);
    }
    this.effects(c, dt); this.bubbles(c, dt); if (S.ph === 'aim') this.guide(c);
  }
  warn(c, map, s, s2) {
    c.save(); c.beginPath(); for (const [q, rv] of [[outline(map, s), 0], [outline(map, s2), 1]]) { (rv ? q.slice().reverse() : q).forEach((p, i) => i ? c.lineTo(this.X(p[0]), this.Y(p[1])) : c.moveTo(this.X(p[0]), this.Y(p[1]))); c.closePath(); }
    c.fillStyle = `rgba(242,50,30,${0.26 + 0.14 * Math.sin(this.t * 6)})`; c.fill('evenodd'); c.setLineDash([9, 7]); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); outline(map, s2).forEach((p, i) => i ? c.lineTo(this.X(p[0]), this.Y(p[1])) : c.moveTo(this.X(p[0]), this.Y(p[1]))); c.closePath(); c.stroke(); c.restore();
  }
  drums(c, s) {
    const k = this.k; for (const d of drumsOf(this.S.map, s)) {
      const h = this.drumHit?.[d[0] + ',' + d[1]] || 0; if (h) this.drumHit[d[0] + ',' + d[1]] = Math.max(0, h - 0.06); const r = 36 * k * (1 + h * 0.12), x = this.X(d[0]), y = this.Y(d[1]);
      c.fillStyle = 'rgba(40,20,5,.3)'; c.beginPath(); c.ellipse(x + 4 * k, y + 8 * k, r * 1.05, r * 0.9, 0, 0, TAU); c.fill(); c.fillStyle = '#c8322b'; c.beginPath(); c.ellipse(x, y, r, r * PY, 0, 0, Math.PI); c.ellipse(x, y - 24 * k, r, r * PY, 0, Math.PI, 0, false); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4 * k; c.stroke();
      c.fillStyle = '#fff6e6'; c.beginPath(); c.ellipse(x, y - 24 * k, r, r * PY, 0, 0, TAU); c.fill(); c.stroke(); const q = r * 0.55, yy = y - 24 * k; c.save(); c.translate(x, yy); c.scale(1, PY); c.rotate(0.5); c.fillStyle = '#e0342b'; c.beginPath(); c.arc(0, 0, q, Math.PI, 0); c.fill(); c.fillStyle = '#2458a8'; c.beginPath(); c.arc(0, 0, q, 0, Math.PI); c.fill(); c.fillStyle = '#e0342b'; c.beginPath(); c.arc(-q / 2, 0, q / 2, 0, Math.PI); c.fill(); c.fillStyle = '#2458a8'; c.beginPath(); c.arc(q / 2, 0, q / 2, Math.PI, 0); c.fill(); c.restore();
    }
  }
  drawTree(c, d) { A.tree(c, this.X(d[0]), this.Y(d[1]), d[2] * this.k, +this.S.map[1], this.t); }
  stones(c, dt, adv) {
    const S = this.S, W = this.W, k = this.k, L = W.stones.filter(s => s.a).sort((a, b) => a.y - b.y), top = Math.max(...S.players.map(p => p.score)), moving = this.playing && this.begun; this.introT = (this.introT || 0) + dt;
    const trees = adv ? this.S.rocks.slice().sort((a, b) => a[1] - b[1]) : [];
    for (const s of L) {
      while (trees.length && trees[0][1] < s.y) this.drawTree(c, trees.shift());
      if (s.k === 'b') { A.statue(c, this.X(s.x), this.Y(s.y), s.r * k); continue; }
      if (s.k === 'e') { const q = S.foe?.[s.i], v = Math.hypot(s.vx, s.vy), n = q ? Math.hypot(q[0], q[1]) || 1 : 1; let z = 0; if (S.ph === 'intro') { const e = Math.max(0, 1 - (this.introT - s.i * 0.07) / 0.4); z = e * e * 260 * k; if (this.introT < s.i * 0.07) continue; } A.monster(c, s.t, this.X(s.x), this.Y(s.y), s.r * k, this.t, { lx: v > 30 ? s.vx / v : q ? q[0] / n : 0, ly: v > 30 ? s.vy / v : q ? q[1] / n : 0.3, hp: s.hp, mh: s.mh, z }); continue; }
      if (s.k === 'p' && s.o === 6) { c.fillStyle = '#3c2a5c'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(this.X(s.x), this.Y(s.y), s.r * k, 0, TAU); c.fill(); c.stroke(); continue; }
      if (s.k === 'p') { A.pebble(c, this.X(s.x), this.Y(s.y), s.r * k); continue; }
      const p = S.players[s.o], v = Math.hypot(s.vx, s.vy); let lx = 0, ly = 0, mood = 'calm', z = 0;
      const a = s.o === this.me && S.ph === 'aim' ? (this.drag?.id === s.i ? this.drag.a : null) || this.draft[s.i] : null;
      if (moving && v > 30) { lx = s.vx / v; ly = s.vy / v; mood = s.src === s.o ? 'angry' : 'fear'; }
      else if (a) { const l = Math.hypot(a[0], a[1]) || 1; lx = a[0] / l; ly = a[1] / l; mood = 'angry'; }
      else { let bd = 1e9; for (const q of L) if ((adv ? q.o === 6 : q.o !== s.o) && q.k !== 'p') { const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < bd) { bd = d; lx = (q.x - s.x) / d; ly = (q.y - s.y) / d; } } if (!inside(S.map, scaleAt(S.lv) * 0.86, s.x, s.y) || (!adv && S.turn >= 3 && !inside(S.map, scaleAt(S.lv + 1), s.x, s.y))) mood = 'fear'; }
      if (S.ph === 'end') { mood = 'happy'; z = Math.abs(Math.sin(this.t * 7)) * 26 * k; ly = 0.3; lx = 0; }
      if (S.ph === 'intro') { const q = Math.max(0, 1 - (this.introT - s.i * 0.07) / 0.4); z = q * q * 260 * k; if (this.introT < s.i * 0.07) continue; }
      if (s.o === this.me && S.ph !== 'end') { c.strokeStyle = '#fff'; c.lineWidth = 3.5 * k + 1; c.setLineDash([7, 5]); c.lineDashOffset = -this.t * 14; c.beginPath(); c.ellipse(this.X(s.x), this.Y(s.y) + s.r * k * 0.12, s.r * k * 1.32, s.r * k * 1.16, 0, 0, TAU); c.stroke(); c.setLineDash([]); if (this.units().length > 1 && this.sel === s.i) { c.lineWidth = 3; c.strokeStyle = '#ffc21f'; c.stroke(); } }
      A.stone(c, this.X(s.x), this.Y(s.y), s.r * k, s.o, { lx, ly, mood, z, t: this.t, cards: p.cards, tb: s.tb, mini: s.k === 'm', crown: !adv && s.k === 's' && p.score === top && top > 0 && S.players.filter(q => q.score === top).length === 1 });
      if (s.an && moving) { c.fillStyle = '#fff'; this.label(c, '닻', this.X(s.x), this.Y(s.y) + s.r * k * 1.5, 12); }
      if (s.k === 's' && !moving && S.ph !== 'end') this.label(c, s.o === this.me ? '나' : p.name, this.X(s.x), this.Y(s.y) - (s.r * 1.5 + (p.cards.includes('boom') ? 14 : 0)) * k - z, Math.max(11, 20 * k), s.o === this.me ? '#ffc21f' : '#fff');
    }
    for (const d of trees) this.drawTree(c, d);
  }
  label(c, s, x, y, size, col = '#fff') { if (this.nolabel) return; c.font = `${size}px Jua,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = size * 0.28; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
  isDuck(o) { return !this.W.stones.some(s => s.a && s.o === o && s.k !== 'p') && !this.falls.some(f => f.o === o); }
  ducks(c, dt, back) {
    this.S.players.forEach((p, o) => {
      const d = duckPos(o); if ((d.y < 0) !== back || !this.isDuck(o) || this.S.ph === 'intro' || this.S.ph === 'draft') return;
      if (!this.duckT[o]) { this.duckT[o] = 0.001; if (this.S.ph !== 'lobby') play('quack'); } const q = this.duckT[o] = Math.min(1, this.duckT[o] + dt * 1.4), side = (o % 3 === 2 || (o % 3 === 1 && o > 2) ? 1 : -1) * (1 - q) * 260; const x = this.X(d.x + side), y = this.Y(d.y);
      A.duck(c, x, y, 26 * this.k, o, d.x > 0 ? -1 : 1, this.t, { pebble: this.S.ph === 'aim' });
      this.label(c, o === this.me ? '나' : p.name, x, y + 36 * this.k, Math.max(11, 19 * this.k), o === this.me ? '#ffc21f' : '#fff');
    });
  }
  aims(c) {
    const S = this.S, k = this.k, rev = S.ph === 'fire';
    if (S.mode === 'adv' && S.foe) { const q = 0.92 + Math.sin(this.t * 6) * 0.08, one = (id, dx, dy, w, f) => { const e = this.W.stones.find(s => s.i === +id && s.a), l = Math.hypot(dx, dy); if (!e || l < 40) return; const X = dx / l, Y = dy / l * PY; A.arrow(c, this.X(e.x) + X * e.r * k, this.Y(e.y) + Y * e.r * k, X, Y, (f ? 46 : 44 + l * 0.14) * k * q, w * k, f ? '#7a5cc0' : '#f2321e'); }; for (const z of S.foe.shots || []) one(z[0], z[1], z[2], 9, 1); for (const id in S.foe) if (id !== 'shots') one(id, S.foe[id][0], S.foe[id][1], 15); }
    const arrow = (o, id, a, q = 1, alpha = 1) => {
      const l = Math.hypot(a[0], a[1]); const st = id === 'd' ? { ...duckPos(o), r: 24 } : this.W.stones.find(s => s.i == id && s.a); if (!st) return;
      if (l < 40) { if (rev) this.label(c, '쉼', this.X(st.x), this.Y(st.y) + st.r * k * 1.5, Math.max(12, 20 * k)); return; }
      const dx = a[0] / l, dy = a[1] / l * PY; c.globalAlpha = alpha; A.arrow(c, this.X(st.x) + dx * st.r * k * 0.8, this.Y(st.y) + dy * st.r * k * 0.8, dx, dy, (40 + l * 0.15) * k * q, 15 * k, COLORS[o].c); c.globalAlpha = 1;
    };
    if (rev) { const q = Math.min(1, this.ft / 0.22), e = 1 - (1 - q) ** 3 + Math.sin(q * Math.PI) * 0.25; for (const o in S.aims) if (+o < 6) for (const id in S.aims[o]) arrow(+o, id, S.aims[o][id], e); for (const o in S.aims) if (+o < 6 && !Object.keys(S.aims[o]).length) { const s = this.W.stones.find(z => z.a && z.o == o); if (s) arrow(+o, s.i, [0, 0]); } return; }
    if (this.peek) for (const o in this.peek) if (+o !== this.me) for (const id in this.peek[o]) arrow(+o, id, this.peek[o][id], 0.85, 0.55);
    for (const id in this.draft) if (!(this.drag && this.drag.a && String(this.drag.id) === id)) arrow(this.me, id, this.draft[id]);
    const d = this.drag; if (d?.a && this.pv) {
      const pv = this.pv, P = pv.pts; arrow(this.me, d.id, d.a);
      for (let i = 1; i < P.length; i++) { c.fillStyle = pv.out && i > P.length - 5 ? '#f2321e' : '#fff'; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.arc(this.X(P[i][0]), this.Y(P[i][1]), Math.max(1.8, 5 * k), 0, TAU); c.fill(); c.stroke(); }
      const e = P[P.length - 1]; if (pv.r) { c.strokeStyle = pv.out ? '#f2321e' : '#fff'; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath(); c.ellipse(this.X(e[0]), this.Y(e[1]), pv.r * k, pv.r * k * 0.9, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
      if (pv.out) this.label(c, '퐁당!', this.X(Math.max(-280, Math.min(280, e[0]))), this.Y(e[1]) - 30 * k, 16, '#ff8a70');
      if (pv.kick) A.arrow(c, this.X(pv.kick.x), this.Y(pv.kick.y), pv.kick.dx, pv.kick.dy * PY, pv.kick.l * k + 14, 8 * k + 1, '#ffffffcc');
    }
  }
  guide(c) {
    const d = this.drag; if (d?.a) { const l = Math.min(1, Math.hypot(d.a[0], d.a[1]) / 1000); this.label(c, Math.round(l * 100) + '%', d.x, d.y - 34, 20, l > 0.85 ? '#ff8a70' : '#fff'); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(d.x, d.y, 9, 0, TAU); c.stroke(); }
    else if (this.teach && this.me >= 0 && !this.drag && !Object.keys(this.draft).length) { const u = this.units()[0], p = u || duckPos(this.me), q = (this.t * 0.6) % 1, e = Math.min(1, q * 1.7), x = this.X(p.x), y = this.Y(p.y), L = 90 * e, sx = p.x > 0 ? 1 : -1, sy = p.y > 0 ? 0.6 : -0.6, hx = x + sx * L * 0.8, hy = y + sy * L * 0.8; c.globalAlpha = q > 0.85 ? (1 - q) / 0.15 : 1; c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x, y); c.lineTo(hx, hy); c.stroke(); c.setLineDash([]); A.arrow(c, x, y, -sx, -sy, 20 + L * 0.5, 9, '#ffc21f'); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(hx, hy, 13, 0, TAU); c.fill(); c.stroke(); c.globalAlpha = 1; }
  }
  effects(c, dt) {
    const k = this.k; for (const f of this.fx) {
      if (f.k !== 'wave') f.t += dt; const q = f.t / f.life; if (q < 0 || q > 1) continue;
      if (f.k === 'ring') { c.globalAlpha = 1 - q; c.strokeStyle = f.col; c.lineWidth = f.w * k * (1 - q * 0.6); c.beginPath(); c.ellipse(this.X(f.x), this.Y(f.y), f.r * k * (0.3 + 0.7 * Math.sqrt(q)), f.r * k * PY * (0.3 + 0.7 * Math.sqrt(q)), 0, 0, TAU); c.stroke(); }
      else if (f.k === 'dot') { f.vz -= 700 * dt; f.z += f.vz * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.wet && f.z < -TH) f.t = f.life + 1; c.globalAlpha = Math.min(1, (1 - q) * 2); c.fillStyle = f.col; c.beginPath(); c.arc(this.X(f.x), this.Y(f.y, f.z), f.r * k + 0.6, 0, TAU); c.fill(); }
      else if (f.k === 'txt') { c.globalAlpha = Math.min(1, (1 - q) * 3); const p = Math.min(1, f.t / 0.15); this.label(c, f.s, this.X(f.x), this.Y(f.y) - q * 34, Math.max(15, f.size * k * 1.25) * (1.4 - 0.4 * p), f.col === COLORS[0].c ? '#aab6d8' : f.col); }
      c.globalAlpha = 1;
    }
    this.fx = this.fx.filter(f => f.t < f.life);
  }
  emote(o, s) { this.em[o] = { s, t: 0 }; }
  bubbles(c, dt) {
    for (const o in this.em) {
      const e = this.em[o]; e.t += dt; if (e.t > 2.2 || !this.S.players[o]) { delete this.em[o]; continue; } if (this.S.ph === 'lobby') continue;
      const s = this.W.stones.find(q => q.a && q.o == o), p = s || duckPos(+o), x = Math.max(44, Math.min(this.w - 44, this.X(p.x))), y = this.Y(p.y) - 62 * this.k - 10, q = Math.min(1, e.t / 0.12);
      c.font = '17px Jua,sans-serif'; const w = c.measureText(e.s).width / 2 + 12; c.save(); c.translate(x, y); c.scale(q, q); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.roundRect(-w, -16, w * 2, 30, 13); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-6, 13); c.lineTo(0, 23); c.lineTo(7, 13); c.fill(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.s, 0, 0); c.restore();
    }
  }
}
