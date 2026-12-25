// 화면. 한 칸 = 16도트. 작은 화면에 도트 그대로 그린 뒤 정수배로 키운다.
import { W, H, key, ROOM } from './dungeon.js';
import { ART } from './atlas.js';
import { PNG } from './art.js';
import { HERO, MOB } from './game.js';
const T = 16, Q = 8, WQ = W * Q, HQ = H * Q; // 빛은 2도트 단위
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const COL = ['#ffd23f', '#6fd3ff', '#ff9d6c', '#a5e887'];
// 방 종류 → [바닥 무늬 (열, 행), 벽 색 (열, 행)]
const FL = { cream: [0, 0], sand: [11, 0], brick: [0, 6], green: [11, 6], cobble: [0, 12], dark: [11, 12] }, WL = { cream: [0, 0], orange: [5, 0], brown: [0, 6], green: [5, 6] };
const LOOK = { hall: ['green', 'green'], side: ['green', 'green'], entry: ['green', 'green'], throne: ['sand', 'brown'], chapel: ['green', 'green'], vault: ['cobble', 'brown'], dining: ['brick', 'brown'], kitchen: ['cream', 'orange'], barracks: ['brick', 'brown'], armory: ['dark', 'green'], library: ['brick', 'orange'], prison: ['dark', 'green'], cellar: ['dark', 'brown'], study: ['cream', 'orange'], storage: ['dark', 'brown'], guard: ['sand', 'brown'], guest: ['cream', 'orange'], ruin: ['dark', 'green'] };
let IMG; export const loadArt = () => new Promise((ok, no) => { IMG = new Image(); IMG.onload = ok; IMG.onerror = no; IMG.src = PNG; });
const cut = (c, id, sx, sy, w, h, x, y) => { const a = ART[id]; c.drawImage(IMG, a[0] + sx, a[1] + sy, w, h, Math.round(x), Math.round(y), w, h); };
const spr = (c, id, x, y) => { const a = ART[id]; c.drawImage(IMG, a[0], a[1], a[2], a[3], Math.round(x - a[2] / 2), Math.round(y - a[3]), a[2], a[3]); }; // 아래 가운데
const DC = [0, 3, 1, 2], BO = { idle: ['Idle', 6, 7, 44], run: ['Walk', 6, 9, 46], hit: ['Hit', 4, 12, 45], atk: ['Attack', 4, 11, 81], wind: ['Charge', 3, 5, 77] }, CY = { idle: ['Idle', 5, 6], run: ['Walk', 6, 9], hit: ['Hit', 3, 10], atk: ['Walk', 6, 14], wind: ['Hit', 3, 4] };
export const portrait = who => { const a = ART['f_' + who], c = document.createElement('canvas'); c.width = a[2]; c.height = a[3]; c.getContext('2d').drawImage(IMG, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); return c.toDataURL(); };
export const icon = (id, i = 0, w = 0) => { const a = ART[id], c = document.createElement('canvas'); w ||= a[2]; c.width = w; c.height = a[3]; c.getContext('2d').drawImage(IMG, a[0] + i * w, a[1], w, a[3], 0, 0, w, a[3]); return c.toDataURL(); };
export function frame(c, f, d, an, t, x, y) { // (x, y) = 발밑 가운데
  if (f === 'bo') { const b = BO[an] || BO.idle, L = b[0] === 'Attack' || b[0] === 'Charge', n = 'bo_' + b[0] + (L ? (d === 3 ? 'Left' : 'Right') : ''), i = L ? Math.min(b[1] - 1, Math.floor(t * b[2])) : Math.floor(t * b[2]) % b[1]; return cut(c, n, i * 96, 0, 96, ART[n][3], x - 48, y - b[3]); }
  if (f === 'cy') { const b = CY[an] || CY.idle; return cut(c, 'cy_' + b[0], Math.floor(t * b[2]) % b[1] * 50, 0, 50, 50, x - 25, y - 42); }
  if (f === 'skull') return cut(c, f, DC[d] * T, (Math.floor(t * 7) % 4) * T, T, T, x - 8, y - 16);
  if (an === 'die') return cut(c, f, 0, 6 * T, T, T, x - 8, y - 16);
  cut(c, f, DC[d] * T, (an === 'run' ? Math.floor(t * 10) % 4 : an === 'atk' ? 4 : an === 'wind' ? 5 : an === 'dash' ? 5 : 0) * T, T, T, x - 8, y - 16);
}

export class View {
  constructor(cv) { this.cv = cv; this.hc = cv.getContext('2d'); this.lo = document.createElement('canvas'); this.c = this.lo.getContext('2d'); this.lc = document.createElement('canvas'); this.lx = this.lc.getContext('2d'); this.fl = document.createElement('canvas'); this.fl.width = this.fl.height = 96; this.cx = this.cy = 0; this.p = []; this.txt = []; this.fxs = []; this.dead = []; this.shake = 0; this.vis = new Float32Array(W * H); this.seen = new Uint8Array(W * H); this.now = new Uint8Array(W * H); addEventListener('resize', () => this.size()); this.size(); }
  size() { this.w = innerWidth; this.h = innerHeight; this.dpr = Math.min(3, devicePixelRatio || 1); const c = this.cv; c.width = Math.round(this.w * this.dpr); c.height = Math.round(this.h * this.dpr); this.k = Math.max(1, Math.round(Math.min(c.width / (9.6 * T), c.height / (13.5 * T)))); this.lw = Math.ceil(c.width / this.k) + 2; this.lh = Math.ceil(c.height / this.k) + 2; this.lo.width = this.lw; this.lo.height = this.lh; this.mm = null; }

  // 층이 바뀔 때 한 번: 벽이 어느 방 것인지, 횃불 빛이 어디까지 닿는지
  prepare(G) {
    const m = G.m, g = m.g; this.mapSeed = m; this.vis.fill(0); this.seen.fill(0); this.now.fill(0); this.mm = null; this.dead = []; this.p = []; this.fxs = [];
    const own = this.own = new Int8Array(W * H).fill(-1); for (const r of m.rooms) for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) own[key(x, y)] = r.id;
    const L = this.L = new Float32Array(WQ * HQ); for (const [lx, ly, rad] of m.lights) { const x0 = Math.max(0, Math.floor((lx - rad) * Q)), x1 = Math.min(WQ - 1, Math.ceil((lx + rad) * Q)), y0 = Math.max(0, Math.floor((ly - rad) * Q)), y1 = Math.min(HQ - 1, Math.ceil((ly + rad) * Q)); const ok = new Map(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = (x + 0.5) / Q, py = (y + 0.5) / Q; if (!g[key(px | 0, py | 0)]) continue; const d = Math.hypot(px - lx, py - ly); if (d > rad) continue; const hk = (y >> 1) * WQ + (x >> 1); let v = ok.get(hk); if (v === undefined) { v = 1; const st = Math.ceil(d * 2.5); for (let i = 1; i < st; i++) if (!g[key((lx + (px - lx) * i / st) | 0, (ly + (py - ly) * i / st) | 0)]) { v = 0; break; } ok.set(hk, v); } if (v) { const q = 1 - d / rad; L[y * WQ + x] += q * q * 0.9 + q * 0.12; } } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = key(x, y); if (g[k] || own[k] < 0) continue; const r = m.rooms[own[k]]; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const sx = Math.max(r.x0 * Q, Math.min(r.x1 * Q + Q - 1, x * Q + i)), sy = Math.max(r.y0 * Q, Math.min(r.y1 * Q + Q - 1, y * Q + j)); L[(y * Q + j) * WQ + x * Q + i] = L[sy * WQ + sx] * 0.9; } }
    this.items = m.props.filter(p => !p.flat).map(p => ({ o: 'p', p, b: p.y, x: p.cx, y: p.cy })); this.flat = m.props.filter(p => p.flat).sort((a, b) => a.y - b.y); for (const c of m.chests) this.items.push({ o: 'c', c, b: c.y + 1, x: c.x, y: c.y });
  }
  look(G) { // 파티 모두의 시야를 합친다
    let sig = G.ver + ':'; for (const p of G.players.values()) sig += p.x + ',' + p.y + ';'; if (sig === this.sig) return; this.sig = sig; const n = this.now; n.fill(0);
    for (const p of G.players.values()) for (let y = Math.max(1, p.y - 11); y <= Math.min(H - 2, p.y + 11); y++) for (let x = Math.max(1, p.x - 9); x <= Math.min(W - 2, p.x + 9); x++) { const k = key(x, y); if (!n[k] && G.m.g[k] && Math.hypot(x - p.x, y - p.y) < 11 && G.los(p.x, p.y, x, y)) { n[k] = 1; this.seen[k] = 1; } }
    this.mm = null;
  }
  see(x, y) { return this.now[key(Math.round(x), Math.round(y))]; }

  draw(G, dt, t) {
    if (this.mapSeed !== G.m) this.prepare(G); this.look(G); const c = this.c, m = G.m, g = m.g, me = G.self, f = G.camOn || me || { vx: m.start[0], vy: m.start[1] };
    if (Math.hypot(f.vx - this.cx, f.vy - this.cy) > 6) { this.cx = f.vx; this.cy = f.vy; } const e = 1 - Math.exp(-dt * 12); this.cx += (f.vx - this.cx) * e; this.cy += (f.vy - this.cy) * e; this.shake *= Math.exp(-dt * 9);
    const CX = (this.cx + 0.5 + (Math.random() - 0.5) * this.shake) * T - this.cv.width / this.k / 2, CY = (this.cy + 0.5 + (Math.random() - 0.5) * this.shake) * T - this.cv.height / this.k * 0.48, ox = Math.floor(CX), oy = Math.floor(CY); this.ox = CX; this.oy = CY;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, this.lw, this.lh); c.translate(-ox, -oy); c.imageSmoothingEnabled = false;
    const X0 = Math.max(0, Math.floor(ox / T)), X1 = Math.min(W - 1, Math.floor((ox + this.lw) / T)), Y0 = Math.max(0, Math.floor(oy / T)), Y1 = Math.min(H - 1, Math.floor((oy + this.lh) / T)), sn = (x, y) => this.seen[key(x, y)];
    // 바닥: 방 하나를 액자처럼 두른 무늬
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const k = key(x, y); if (!g[k] || !this.seen[k]) continue; const r = m.rooms[m.at[k]]; if (!r) { this.gap(G, x, y); continue; } const [a, b] = FL[LOOK[r.type][0]], i = x === r.x0 ? 0 : x === r.x1 ? 2 : 1, j = y === r.y0 ? 0 : y === r.y1 ? 2 : 1, fl = LOOK[r.type][0]; let u = i, v = j; const mx = r.x0 + (r.w >> 1) - 2, my = r.type === 'throne' ? r.y0 + 6 : r.y0 + (r.h >> 1) - 2; if (r.w >= 8 && r.h >= 7 && fl !== 'dark' && fl !== 'cobble' && x >= mx && x < mx + 4 && y >= my && y < my + 4) { u = 4 + x - mx; v = y - my; } else if (i === 1 && j === 1 && (fl === 'dark' || fl === 'cobble')) { u = 5 + (h2(x, y) * 2 | 0); v = 1 + (h2(y, x) * 2 | 0); } else if (i === 1 && j === 1 && (fl === 'green' || fl === 'sand') && h2(x, y) < 0.07) { u = h2(y, x) < 0.6 ? 0 : 3; v = u ? 5 : 4; } cut(c, 'floors', (a + u) * T, (b + v) * T, T, T, x * T, y * T); }
    for (const r of m.rugs) this.rug(r, X0, X1, Y0, Y1, g);
    for (const p of this.flat) if (p.cx >= X0 - 3 && p.cx <= X1 + 3 && p.cy >= Y0 - 3 && p.cy <= Y1 + 3 && sn(p.cx, p.cy)) spr(c, p.id, p.x * T, p.y * T - 2);
    if (G.pit) { const [x, y] = m.pit; if (sn(x, y)) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) spr(c, 'stairs_down', (x + i + 0.5) * T, (y + j + 1) * T - 1); }
    // 벽: 방마다 한 바퀴. 문 옆은 마감이 있는 타일
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const k = key(x, y); if (g[k] || this.own[k] < 0) continue; const r = m.rooms[this.own[k]], nx = Math.max(r.x0, Math.min(r.x1, x)), ny = Math.max(r.y0, Math.min(r.y1, y)); if (!sn(nx, ny)) continue; this.wall(m, r, x, y); }
    for (const d of m.doors) if (d.x >= X0 - 2 && d.x <= X1 + 1 && d.y >= Y0 - 2 && d.y <= Y1 + 1 && this.nearDoor(d)) this.door(d, m);
    // 공격 예고
    for (const q of G.tels) { const a = Math.min(1, (t - q.t0) / (q.end - q.t0)), w = Math.round(7 * a); for (const [x, y] of q.cells) { if (!sn(x, y)) continue; c.fillStyle = 'rgba(200,16,60,.55)'; c.fillRect(x * T, y * T, T, T); c.fillStyle = 'rgba(255,190,70,.6)'; c.fillRect(x * T + 8 - w, y * T + 8 - w, w * 2, w * 2); } }
    // 세워진 것들
    const D = this.items.filter(o => o.x > X0 - 4 && o.x < X1 + 3 && o.y > Y0 - 2 && o.y < Y1 + 4 && sn(o.x, o.y)); for (const i of G.items.values()) if (sn(i.x, i.y)) D.push({ o: 'i', i, b: i.y + 0.7 }); for (const q of G.mobs.values()) if (this.see(q.vx, q.vy)) D.push({ o: 'm', q, b: q.vy + 0.99 }); for (const q of G.players.values()) D.push({ o: 'h', q, b: q.vy + 0.995 }); for (const q of this.dead) D.push({ o: 'x', q, b: q.vy + 0.6 });
    this.who = D.filter(o => o.o === 'm' || o.o === 'h' || o.o === 'i').map(o => { const q = o.q || o.i; return [((q.vx ?? q.x) + 0.5) * T, ((q.vy ?? q.y) + 0.6) * T]; });
    D.sort((a, b) => a.b - b.b); for (const o of D) this.thing(o, G, t);
    this.effects(G, dt, t); this.light(G, t, X0, X1, Y0, Y1); this.bright(G, t);
    // 정수배로 키워 붙인다
    const h = this.hc; h.setTransform(1, 0, 0, 1, 0, 0); h.imageSmoothingEnabled = false; h.drawImage(this.lo, Math.round((ox - CX) * this.k), Math.round((oy - CY) * this.k), this.lw * this.k, this.lh * this.k); this.labels(G, dt, t);
  }
  gap(G, x, y) { const c = this.c, d = G.m.doors[G.doorAt[key(x, y)]], r = G.m.rooms[this.own[key(x, y)]] || G.m.rooms[d.a], [a, b] = FL[LOOK[r.type][0]]; cut(c, 'floors', (a + 1) * T, (b + 1) * T, T, T, x * T, y * T); c.fillStyle = 'rgba(10,8,20,.35)'; c.fillRect(x * T, y * T, T, T); }
  wall(m, r, x, y) {
    const [a, b] = WL[LOOK[r.type][1]], o = (i, j) => m.g[key(x + i, y + j)] === 2 && this.own[key(x + i, y + j)] === r.id; let u, v; const L = x < r.x0, R = x > r.x1, U = y < r.y0, D = y > r.y1;
    if ((L || R) && (U || D)) { u = L ? 0 : 4; v = U ? 0 : 4; } else if (U || D) { v = U ? 0 : 4; u = o(1, 0) ? 1 : o(-1, 0) ? 2 : 3; } else { u = L ? 0 : 4; v = o(0, 1) ? 2 : o(0, -1) ? 3 : 1; }
    cut(this.c, 'walls', (a + u) * T, (b + v) * T, T, T, x * T, y * T);
  }
  rug([x, y, w, h], X0, X1, Y0, Y1, g) { const c = this.c; for (let j = Math.max(y, Y0); j < Math.min(y + h, Y1 + 1); j++) for (let i = Math.max(x, X0); i < Math.min(x + w, X1 + 1); i++) { const k = key(i, j); if (!g[k] || !this.seen[k]) continue; const l = i === x, r = i === x + w - 1, t = j === y, b = j === y + h - 1, X = i * T, Y = j * T; c.fillStyle = '#141b1b'; c.fillRect(X + (l ? 1 : 0), Y + (t ? 1 : 0), T - l - r, T - t - b); c.fillStyle = '#ffae5a'; c.fillRect(X + l * 2, Y + t * 2, T - (l + r) * 2, T - (t + b) * 2); c.fillStyle = '#b5273f'; c.fillRect(X + l * 4, Y + t * 4, T - (l + r) * 4, T - (t + b) * 4); c.fillStyle = '#e4394b'; c.fillRect(X + l * 5, Y + t * 5, T - (l + r) * 5, T - (t + b) * 5); if ((i + j) & 1) { c.fillStyle = '#b5273f'; c.fillRect(X + 7, Y + 5, 2, 6); c.fillRect(X + 5, Y + 7, 6, 2); } } }
  nearDoor(d) { for (const [x, y] of d.cells) for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (this.seen[key(x + i, y + j)]) return true; return false; }
  door(d, m) {
    const c = this.c, x = d.x * T, y = d.y * T; if (d.kind === 'open') return;
    if (d.kind === 'crack') { if (d.open) return; const lo = m.rooms[this.own[key(d.x, d.y + 1)]], up = m.rooms[this.own[key(d.x, d.y)]]; for (const [r, yy, v] of [[up, d.y, 4], [lo, d.y + 1, 0]]) { const [a, b] = WL[LOOK[r.type][1]]; cut(c, 'walls', (a + 3) * T, (b + v) * T, T, T, x, yy * T); } if (!this.seen[key(d.x, d.y + 2)]) return; c.fillStyle = '#0d1010'; const n = 4 - d.hp; for (const [i, j, w, h] of [[7, 4, 1, 4], [8, 7, 2, 1], [9, 8, 1, 4], [5, 7, 2, 1], [4, 8, 1, 3], [10, 5, 1, 2], [11, 4, 2, 1]].concat(n > 1 ? [[2, 6, 3, 1], [12, 8, 1, 4], [6, 10, 3, 1], [13, 6, 1, 2]] : [], n > 2 ? [[5, 3, 6, 2], [6, 6, 4, 4]] : [])) c.fillRect(x + i, y + T + j, w, h); return; }
    const dark = (i, j, w, h) => { c.fillStyle = '#141b1b'; c.fillRect(x + i, y + j, w, h); };
    if (!d.open) { if (d.o === 'h') { dark(0, 0, d.wide * T, 32); for (let i = 0; i < d.wide; i++) spr(c, d.kind === 'gate' ? 'lock' : 'door', x + i * T + 8, y + 32); } else { dark(0, 0, 32, d.wide * T); spr(c, 'plank', x + 16, y + 15); } }
    else if (d.o === 'h') for (let i = 0; i < d.wide; i++) { if (d.kind === 'door') cut(c, 'door', 0, 0, 4, 16, x, y + 15); } else cut(c, 'plank', 0, 0, 14, 4, x + 9, y);
  }
  thing(o, G, t) {
    const c = this.c; switch (o.o) {
      case 'p': { const p = o.p, a = ART[p.id], x = p.x * T, y = p.y * T - 1; if (a[3] > 20 && this.who.some(([i, j]) => Math.abs(i - x) < a[2] / 2 + 5 && j < y - 8 && j > y - a[3] + 3)) c.globalAlpha = 0.45; spr(c, p.id, x, y); c.globalAlpha = 1; if (p.food) p.food.forEach((f, i) => f && spr(c, f, x + (i - 1) * 15, y - 5)); break; } // 뒤에 누가 있으면 비쳐 보인다
      case 'c': { const big = o.c.gold || o.c.key; cut(c, big ? 'chest_gold' : 'chest', o.c.open ? 16 : 0, 0, 16, big ? 14 : 16, o.c.x * T, o.c.y * T + (big ? 1 : -1)); break; }
      case 'i': { const x = (o.i.x + 0.5) * T, y = (o.i.y + 0.85) * T - 2 + Math.round(Math.sin(t * 4 + o.i.id) * 1.5); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 4, (o.i.y + 0.88) * T, 8, 2); spr(c, { key: 'key', heart: 'meat', atk: 'w_knight', max: 'gem' }[o.i.k], x, y); break; }
      case 'x': { const q = o.q, a = t - q.dt; if (q.f === 'skel' && a < 0.9) { if (a < 0.5 || Math.floor(a * 20) % 2) frame(c, 'skel', 0, 'die', 0, (q.vx + 0.5) * T, (q.vy + 1) * T - 1); } else if ((q.f === 'bo' || q.f === 'cy') && a < 1.1 && Math.floor(a * 16) % 2) frame(c, q.f, q.d, 'hit', 0, (q.vx + 0.5) * T, (q.vy + 1) * T); const i = Math.floor(a * 12); if (i < 6) for (const [u, v] of q.f === 'bo' ? [[-18, -20], [18, -14], [0, -30], [0, 0]] : [[0, 0]]) cut(c, 'fx_smoke', i * 32, 0, 32, 32, (q.vx + 0.5) * T - 16 + u, (q.vy + 0.5) * T - 18 + v); break; }
      case 'm': case 'h': {
        const q = o.q, m = o.o === 'm', f = m ? MOB[q.k].f : q.hero, big = f === 'bo' ? 34 : f === 'cy' ? 22 : 12, x = Math.round((q.vx + 0.5) * T) + (q.an === 'wind' ? Math.round(Math.sin(t * 60)) : 0), y = Math.round((q.vy + 1) * T) - 1; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x - big / 2 + 1, y - 2, big - 2, 4); c.fillRect(x - big / 2, y - 1, big, 2); if (!m && G.players.size > 1) { c.fillStyle = COL[q.i]; c.fillRect(x - 5, y + 1, 10, 1); c.fillRect(x - 6, y, 1, 1); c.fillRect(x + 5, y, 1, 1); }
        const w = !m && q.st === 'ok', up = q.d === 2, wp = w && t < (q.atkT || 0); if (wp && up) this.weapon(q, t); if (!m && q.safe > t && q.st === 'ok' && !(t < (q.dashT || 0)) && Math.floor(t * 14) % 2) c.globalAlpha = 0.45;
        if (q.flash > t || (!m && q.hitT > t)) this.white(f, q.d, q.an, t - q.at, x, y); else frame(c, f, q.d, q.an || 'idle', t - (q.at || 0), x, y); c.globalAlpha = 1; if (wp && !up) this.weapon(q, t);
      }
    }
  }
  white(f, d, an, t, x, y) { const F = this.fl, q = F.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 96, 96); frame(q, f, d, an, t, 48, 72); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, 96, 96); this.c.drawImage(F, x - 48, y - 72); }
  weapon(q, t) { const c = this.c, a = ART['w_' + q.hero], k = 1 - Math.max(0, q.atkT - t) / 0.34, swing = HERO[q.hero].line ? 0 : (k < 0.4 ? -1 : k < 0.7 ? 0 : 1) * Math.PI / 4, bow = q.hero === 'ranger'; c.save(); c.translate(Math.round((q.vx + 0.5) * T), Math.round((q.vy + 0.5) * T) + 1); c.rotate([Math.PI, Math.PI / 2, 0, -Math.PI / 2][q.d] + swing); c.drawImage(IMG, a[0], a[1], a[2], a[3], -Math.round(a[2] / 2), -(bow ? 13 : a[3] + 5), a[2], a[3]); c.restore(); }

  light(G, t, X0, X1, Y0, Y1) {
    const w = (X1 - X0 + 1) * Q, h = (Y1 - Y0 + 1) * Q, g = G.m.g; if (this.lc.width !== w || this.lc.height !== h || !this.im) { this.lc.width = w; this.lc.height = h; this.im = this.lx.createImageData(w, h); } const D = this.im.data, V = this.vis, n = this.now, m = G.m;
    for (let y = Math.max(1, Y0 - 1); y <= Math.min(H - 2, Y1 + 1); y++) for (let x = Math.max(1, X0 - 1); x <= Math.min(W - 2, X1 + 1); x++) { const k = key(x, y); if (g[k]) { let a = n[k] ? 1 : this.seen[k] ? 0.42 : 0; if (!a && g[k] === 2) a = Math.max(n[k + 1], n[k - 1], n[k + W], n[k - W]) ? 1 : (this.seen[k + 1] | this.seen[k - 1] | this.seen[k + W] | this.seen[k - W]) ? 0.42 : 0; V[k] += (a - V[k]) * 0.18; } }
    const P = [...G.players.values()].map(p => [p.vx + 0.5, p.vy + 0.5]), fl = 1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 23) * 0.02; let o = 0;
    for (let y = 0; y < h; y++) { const wy = Y0 + (y + 0.5) / Q, cy = Y0 + Math.floor(y / Q); for (let x = 0; x < w; x++, o += 4) {
      const wx = X0 + (x + 0.5) / Q, cx = X0 + Math.floor(x / Q); let k = cy * W + cx; if (!g[k]) { const r = m.rooms[this.own[k]]; if (r) k = Math.max(r.y0, Math.min(r.y1, cy)) * W + Math.max(r.x0, Math.min(r.x1, cx)); } const v = V[k]; if (v < 0.02) { D[o] = D[o + 1] = D[o + 2] = 0; D[o + 3] = 255; continue; }
      let l = this.L[(Y0 * Q + y) * WQ + X0 * Q + x] * fl; for (const [a, b] of P) { const d = Math.hypot(wx - a, wy - b); if (d < 4.6) { const q = 1 - d / 4.6; l += q * 0.55; } } l = Math.min(1, Math.floor(l * 6 + 0.5) / 6); // 도트에 맞게 계단으로
      D[o] = 255 * v * (0.5 + l * 0.5); D[o + 1] = 255 * v * (0.47 + l * 0.5); D[o + 2] = 255 * v * (0.62 + l * 0.3); D[o + 3] = 255; } }
    this.lx.putImageData(this.im, 0, 0); const c = this.c; c.globalCompositeOperation = 'multiply'; c.drawImage(this.lc, X0 * T, Y0 * T, w * 2, h * 2); c.globalCompositeOperation = 'source-over';
  }
  bright(G, t) { const c = this.c; for (const q of G.tels) for (const [x, y] of q.cells) if (this.seen[key(x, y)]) { c.fillStyle = Math.floor(t * 12) % 2 ? '#ffd23f' : '#fff2dc'; const X = x * T + 1, Y = y * T + 1; for (const [i, j, w, h] of [[0, 0, 4, 1], [0, 0, 1, 4], [10, 0, 4, 1], [13, 0, 1, 4], [0, 13, 4, 1], [0, 10, 1, 4], [10, 13, 4, 1], [13, 10, 1, 4]]) c.fillRect(X + i, Y + j, w, h); }
    for (const o of this.items) if (o.p?.id === 'brazier' && this.vis[key(o.x, o.y)] > 0.3) { const x = o.p.x * T, y = o.p.y * T - 9, i = Math.floor(t * 9 + o.x * 3) % 4; c.globalAlpha = this.vis[key(o.x, o.y)]; cut(c, 'fire', [1, 2, 3, 2][i] * 8, 0, 8, 12, x - 4, y - 11); c.globalAlpha = 1; } }
  // ── 효과
  burst(x, y, n, col, sp = 3) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = sp * (0.4 + Math.random()); this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, l: 0.3 + Math.random() * 0.35, r: Math.random() < 0.4 ? 2 : 1, c: Array.isArray(col) ? col[Math.random() * col.length | 0] : col }); } }
  text(s, x, y, col, big) { this.txt.push({ s, x, y, c: col, t: 0, big }); }
  fxShape(f) { this.fxs.push({ t: 0, ...f }); }
  effects(G, dt, t) {
    const c = this.c; this.fxs = this.fxs.filter(f => (f.t += dt) < f.l); this.dead = this.dead.filter(q => t - q.dt < 1.2);
    for (const f of this.fxs) { const k = f.t / f.l; if (f.k === 'arc') { const a = ART[f.spin ? 'fx_spin' : 'fx_slash'], i = Math.min(3, Math.floor(k * 4)); c.save(); c.translate(Math.round(f.x * T), Math.round(f.y * T)); c.rotate(f.a); const s = f.spin ? 48 : 40; c.drawImage(IMG, a[0] + i * 32, a[1], 32, 32, f.spin ? -24 : -14, -s / 2, s, s); c.restore(); }
      else if (f.k === 'bolt') { const e = Math.min(1, k * 1.15), x = (f.x + (f.x1 - f.x) * e) * T, y = (f.y + (f.y1 - f.y) * e) * T, a = Math.atan2(f.y1 - f.y, f.x1 - f.x), A = ART[f.s], w = f.s === 'arrow' ? 13 : 16, i = f.s === 'arrow' ? 0 : Math.floor(f.t * 20) % 4; c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(a); c.drawImage(IMG, A[0] + i * w, A[1], w, A[3], -w / 2, -Math.floor(A[3] / 2), w, A[3]); c.restore(); }
      else if (f.k === 'cells') { c.fillStyle = k < 0.5 ? '#fff' : '#ffae5a'; c.globalAlpha = 0.85 - k * 0.6; for (const [x, y] of f.cells) if (this.see(x, y)) { const s = Math.round(14 - k * 8); c.fillRect(x * T + 8 - s / 2, y * T + 8 - s / 2, s, s); } c.globalAlpha = 1; } }
    this.p = this.p.filter(p => (p.l -= dt) > 0); for (const p of this.p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; c.fillStyle = p.c; c.fillRect(Math.round(p.x * T), Math.round(p.y * T), p.r, p.r); }
  }
  labels(G, dt, t) {
    const h = this.hc, k = this.k, u = Math.max(1, Math.round(this.dpr)), X = x => Math.round((x * T - this.ox) * k), Y = y => Math.round((y * T - this.oy) * k); h.textAlign = 'center'; h.lineJoin = 'round';
    const label = (s, x, y, z, col) => { h.font = `${12 * z * u}px Galmuri`; h.strokeStyle = '#141b1b'; h.lineWidth = 4 * u; h.strokeText(s, x, y); h.fillStyle = col; h.fillText(s, x, y); }, bar = (x, y, w, f, col) => { const X1 = X(x) - w * k / 2, Y1 = Y(y); h.fillStyle = '#141b1b'; h.fillRect(X1 - k, Y1 - k, (w + 2) * k, 4 * k); h.fillStyle = '#5a2b3a'; h.fillRect(X1, Y1, w * k, 2 * k); h.fillStyle = col; h.fillRect(X1, Y1, Math.round(w * Math.max(0, Math.min(1, f))) * k, 2 * k); };
    for (const o of G.mobs.values()) if (this.see(o.vx, o.vy) && o.k !== 'boss' && o.hp < o.mx) bar(o.vx + 0.5, o.vy - (o.k === 'elite' ? 1.4 : 0.35), o.k === 'elite' ? 24 : 12, o.hp / o.mx, '#e4394b');
    for (const p of G.players.values()) { if (p.i !== G.me) label(p.name, X(p.vx + 0.5), Y(p.vy - 0.25), 1, COL[p.i]); if (p.st === 'down') { label('살려 줘!', X(p.vx + 0.5), Y(p.vy + (p.i === G.me ? -0.25 : -1)), 1, '#ff9d8a'); const r = G.reviving; if (r?.i === p.i && r.t0 <= t) bar(p.vx + 0.5, p.vy + 1.2, 16, (t - r.t0) / 4, '#a5e887'); } }
    this.txt = this.txt.filter(q => (q.t += dt) < 0.8); for (const q of this.txt) label(q.s, X(q.x), Y(q.y) - Math.round(Math.sqrt(q.t) * 9) * k, q.big ? 2 : 1, q.c);
  }
  minimap(cv, G, big) { const sg = G.ver + this.sig + big + G.hasKey + G.pit; if (this.mm === sg) return; this.mm = sg; const q = big ? 8 : 3; cv.width = W * q; cv.height = H * q; const c = cv.getContext('2d'), m = G.m; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = key(x, y); if (!this.seen[k]) continue; const r = m.at[k] >= 0 ? m.rooms[m.at[k]].type : '', d = m.doors[G.doorAt[k]]; c.fillStyle = d?.kind === 'gate' && !d.open ? '#e4394b' : r === 'throne' ? '#b5475a' : r === 'hall' || r === 'side' || !r ? '#8d9a80' : r === 'vault' ? '#e6b04a' : '#c08a5c'; if (r && m.solid[k]) c.fillStyle = '#6a5148'; c.fillRect(x * q, y * q, q, q); }
    for (const d of m.doors) if ((d.kind === 'gate' || d.kind === 'door') && !d.open && this.nearDoor(d)) { c.fillStyle = d.kind === 'gate' ? '#ffd23f' : '#7a4a35'; for (const [x, y] of d.cells) c.fillRect(x * q, y * q, q, q); }
    for (const h of m.chests) if (!h.open && this.seen[key(h.x, h.y)]) { c.fillStyle = '#ffd23f'; c.fillRect(h.x * q - 1, h.y * q - 1, q + 2, q + 2); } if (G.pit) { c.fillStyle = '#6fd3ff'; c.fillRect(m.pit[0] * q, m.pit[1] * q, q * 2, q * 2); } for (const p of G.players.values()) { c.fillStyle = '#141b1b'; c.fillRect(p.x * q - 2, p.y * q - 2, q + 4, q + 4); c.fillStyle = COL[p.i]; c.fillRect(p.x * q - 1, p.y * q - 1, q + 2, q + 2); }
    if (big) { c.font = '12px Galmuri'; c.textAlign = 'center'; c.lineJoin = 'round'; for (const r of m.rooms) { let n = 0; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) n += this.seen[key(x, y)]; if (n < r.w * r.h * 0.35 || r.type === 'side') continue; const L = ROOM[r.type].n.split(' '), X = Math.round((r.x0 + r.w / 2) * q); L.forEach((s, i) => { const Y = Math.round((r.y0 + r.h / 2) * q + 4 + (i - (L.length - 1) / 2) * 13); c.strokeStyle = '#141b1b'; c.lineWidth = 4; c.strokeText(s, X, Y); c.fillStyle = '#fff'; c.fillText(s, X, Y); }); } } }
}
