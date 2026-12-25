// 규칙. 단위는 블록과 초. 1초에 10칸(빠른 구간 15칸), 한 걸음은 1/240초. 16분음표 하나 = 한 칸 (150 BPM, 빠른 구간은 한 칸 반).
export const HZ = 240, SPEED = 10, DT = 1 / HZ, DX = SPEED / HZ;
const G = 115, JUMP = 23, PAD = 31, FALL = 26;
// 물체 종류 → 부딪히는 범위
export const isSolid = k => k === '#' || k === '-' || k === 'M';
export class Level {
  constructor(objs, portals, end) {
    this.objs = objs; this.portals = portals; this.end = end; this.cols = []; objs.forEach((o, i) => { o.id = i; const r = o.k === '*' ? 2 : 1; for (let c = Math.floor(o.x) - (r > 1 ? 1 : 0); c <= Math.floor(o.x) + (r > 1 ? 1 : 0); c++) if (c >= 0) (this.cols[c] ||= []).push(o); });
  }
  // 웨이브 길: seg = [x0, x1, 아래0, 아래1, 위0, 위1]
  waves(W) { this.wv = W; this.wc = []; W.forEach((w, i) => { for (let c = Math.floor(w[0]); c <= Math.floor(w[1]); c++) (this.wc[c] ||= []).push(w); }); }
  hall(x) { const A = this.wc?.[Math.floor(x)]; if (A) for (const w of A) if (x >= w[0] && x < w[1]) { const k = (x - w[0]) / (w[1] - w[0]); return [w[2] + (w[3] - w[2]) * k, w[4] + (w[5] - w[4]) * k]; } return null; }
  // 방 안의 마름모 섬 [x, y, 반지름]
  islands(I) { this.isl = I; this.ic = []; for (const q of I) for (let c = Math.floor(q[0] - q[2] - 1); c <= q[0] + q[2] + 1; c++) (this.ic[c] ||= []).push(q); }
  isle(x, y, m) { const A = this.ic?.[Math.floor(x)]; if (A) for (const q of A) if (Math.abs(x - q[0]) + Math.abs(y - q[1]) < q[2] + m) return true; return false; }
  start() { return { n: 0, x: 0, k: 1, y: 0.5, v: 0, s: 1, m: 'cube', on: true, buf: false, hold: false, orb: -1, pad: -1, pi: 0, lo: 0, hi: 0, dead: false, ev: 0, coins: 0 }; }
}
const clone = s => ({ ...s }); export { clone };
// ev: 이번 걸음에 일어난 일 (1 점프 2 노란 구슬 4 파란 구슬 8 노란 발판 16 파란 발판 32 차원문 64 착지 128 별 256 뒤집기)
export function step(L, p, hold) {
  p.ev = 0; if (hold && !p.hold) p.buf = true; if (!hold) p.buf = false; p.hold = hold; p.n++; const x = p.x += DX * p.k;
  while (p.pi < L.portals.length && L.portals[p.pi].x <= x + 1e-6) { const q = L.portals[p.pi++]; if (q.k) p.k = q.k; if (q.m) { if (q.m !== p.m) p.v *= 0.5; p.m = q.m; if (q.m === 'wave') p.y = Math.max(0.5, p.y); p.lo = q.lo || 0; p.hi = q.hi || 0; p.on = false; p.buf = false; } if (q.s) p.s = q.s; p.ev |= 32; }
  const m = p.m; let s = p.s;
  if (m === 'wave') { p.buf = false; p.v = (hold ? 1 : -1) * s * SPEED * p.k; p.y += p.v * DT; p.on = false; if (p.y < p.lo + 0.3) p.y = p.lo + 0.3; if (p.hi && p.y > p.hi - 0.3) p.y = p.hi - 0.3;
    for (const d of [-0.16, 0.16]) { const h = L.hall(x + d); if (h && (p.y - 0.19 < h[0] || p.y + 0.19 > h[1])) { p.dead = true; return p; } }
    if (L.isle(x, p.y, 0.25)) { p.dead = true; return p; }
    const A = L.cols[Math.floor(x)]; if (A) for (const o of A) { const dx = Math.abs(x - o.x - 0.5), dy = Math.abs(p.y - o.y - 0.5); if (o.k === 'C' && dx < 0.95 && dy < 0.95 && !(p.coins >> o.n & 1)) { p.coins |= 1 << o.n; p.ev |= 128; } if (o.k === '*' && dx * dx + dy * dy < 1.1) { p.dead = true; return p; } } return p; }
  // 발로 누르는 것
  if (m === 'cube') { if (p.on && hold) { p.v = JUMP * s; p.on = false; p.buf = false; p.ev |= 1; } }
  else if (m === 'ball') { if (p.on && p.buf) { s = p.s = -s; p.v = -4 * s; p.on = false; p.buf = false; p.ev |= 256; } }
  else if (m === 'ufo') { if (p.buf) { p.v = 14 * s; p.on = false; p.buf = false; p.ev |= 1; } }
  const g = m === 'cube' ? G : m === 'ship' ? (hold ? -40 : 34) : 70; const was = p.on;
  p.y += p.v * DT - 0.5 * g * s * DT * DT; p.v -= g * s * DT;
  if (m === 'ship') { const u = p.v * s; if (u > 12.5) p.v = 12.5 * s; if (u < -11) p.v = -11 * s; } else if (p.v * s < -(m === 'cube' ? FALL : 18)) p.v = -(m === 'cube' ? FALL : 18) * s;
  p.on = false; const slide = m !== 'cube';
  if (p.y < p.lo + 0.5 && p.v <= 0) { p.y = p.lo + 0.5; p.v = 0; if (s > 0) p.on = true; }
  if (p.hi && p.y > p.hi - 0.5 && p.v >= 0) { p.y = p.hi - 0.5; p.v = 0; if (s < 0) p.on = true; }
  if (m === 'ship') for (const d of [-0.3, 0.3]) { const h = L.hall(x + d); if (h && (p.y - 0.33 < h[0] || p.y + 0.33 > h[1])) { p.dead = true; return p; } }
  if (p.y > 16) { p.dead = true; return p; }
  const c0 = Math.floor(x - 0.5 + 1e-6), c1 = Math.floor(x + 0.5 - 1e-6), C = L.cols;
  for (let c = c0; c <= c1; c++) { const A = C[c]; if (!A) continue; for (let i = 0; i < A.length; i++) { const o = A[i], k = o.k; if (k !== '#' && k !== '-' && k !== 'M') continue; const y1 = o.y + 1, y0 = k === '-' ? o.y + 0.5 : o.y; if (p.y - 0.5 >= y1 - 1e-9 && !(p.y - 0.5 < y1 + 1e-6 && s > 0) || p.y + 0.5 <= y0 + 1e-9 && !(p.y + 0.5 > y0 - 1e-6 && s < 0)) continue;
    if (p.v <= 0 && (s > 0 || slide) && p.y - 0.5 >= y1 - 0.32) { p.y = y1 + 0.5; p.v = 0; if (s > 0) p.on = true; } else if (p.v >= 0 && (s < 0 || slide) && p.y + 0.5 <= y0 + 0.32) { p.y = y0 - 0.5; p.v = 0; if (s < 0) p.on = true; }
    else if (p.y + 0.16 > y0 && p.y - 0.16 < y1 && x + 0.16 > o.x && x - 0.16 < o.x + 1) { p.dead = true; return p; } } }
  if (p.on && !was) p.ev |= 64;
  for (let c = c0; c <= c1; c++) { const A = C[c]; if (!A) continue; for (let i = 0; i < A.length; i++) { const o = A[i]; const dx = Math.abs(x - o.x - 0.5), dy = p.y - o.y - 0.5; switch (o.k) {
    case '^': if (dx < 0.57 && dy < 0.6 && dy > -0.7) { p.dead = true; return p; } break;
    case 'v': if (dx < 0.57 && dy > -0.6 && dy < 0.7) { p.dead = true; return p; } break;
    case ',': if (dx < 0.55 && dy < 0.23 && dy > -0.9) { p.dead = true; return p; } break;
    case '*': { const ax = Math.max(0, dx - 0.42), ay = Math.max(0, Math.abs(dy) - 0.42); if (ax * ax + ay * ay < 0.72) { p.dead = true; return p; } break; }
    case 'o': if (hold && p.buf && p.orb !== o.id && dx < 1.1 && Math.abs(dy) < 1.1) { p.v = JUMP * p.s; p.buf = false; p.orb = o.id; p.on = false; p.ev |= 2; } break;
    case 'c': if (hold && p.buf && p.orb !== o.id && dx < 1.1 && Math.abs(dy) < 1.1) { p.s = -p.s; p.v = -6 * p.s; p.buf = false; p.orb = o.id; p.on = false; p.ev |= 4; } break;
    case 'p': if (p.pad !== o.id && dx < 0.8 && dy < 0.4 && dy > -0.8) { p.v = PAD; p.pad = o.id; p.on = false; p.ev |= 8; } break;
    case 'P': if (p.pad !== o.id && dx < 0.8 && dy > -0.4 && dy < 0.8) { p.v = -PAD; p.pad = o.id; p.on = false; p.ev |= 8; } break;
    case 'g': if (p.pad !== o.id && dx < 0.8 && dy < 0.4 && dy > -0.8 && p.s > 0) { p.s = -1; p.v = 6; p.pad = o.id; p.on = false; p.ev |= 16; } break;
    case 'G': if (p.pad !== o.id && dx < 0.8 && dy > -0.4 && dy < 0.8 && p.s < 0) { p.s = 1; p.v = -6; p.pad = o.id; p.on = false; p.ev |= 16; } break;
    case 'C': if (dx < 0.95 && Math.abs(dy) < 0.95 && !(p.coins >> o.n & 1)) { p.coins |= 1 << o.n; p.ev |= 128; } break;
  } } }
  return p;
}
export const px = p => p.x;
