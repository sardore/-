// 그림은 전부 코드로 그린다. 알·오리·카드 그림.
import { COLORS } from './data.js';
const TAU = Math.PI * 2;
export const INK = '#17323a';
const ell = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); };

function face(c, x, y, r, lx, ly, mood, dark, t) {
  const ex = r * 0.3, ew = r * 0.21, eh = r * 0.27, ox = x + lx * r * 0.2, oy = y - r * 0.1 + ly * r * 0.16;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const ink = dark ? '#fff' : INK;
  if (mood === 'happy' || mood === 'hurt') {
    c.strokeStyle = ink; c.lineWidth = r * 0.1;
    for (const s of [-1, 1]) {
      c.beginPath();
      if (mood === 'happy') c.arc(ox + s * ex, oy + r * 0.05, r * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      else { c.moveTo(ox + s * (ex + r * 0.13), oy - r * 0.13); c.lineTo(ox + s * (ex - r * 0.1), oy); c.lineTo(ox + s * (ex + r * 0.13), oy + r * 0.13); }
      c.stroke();
    }
  } else {
    const blink = (t * 0.27 + x * 0.013) % 1 > 0.965 ? 0.12 : 1;
    for (const s of [-1, 1]) {
      c.fillStyle = '#fff'; ell(c, ox + s * ex, oy, ew, eh * blink); c.fill(); c.strokeStyle = 'rgba(15,30,36,.55)'; c.lineWidth = r * 0.035; c.stroke();
      if (blink === 1) { const p = mood === 'fear' ? 0.065 : 0.125; c.fillStyle = '#0f1e24'; ell(c, ox + s * ex + lx * ew * 0.5, oy + ly * eh * 0.45, r * p, r * p * 1.15); c.fill(); if (mood !== 'fear') { c.fillStyle = '#fff'; ell(c, ox + s * ex + lx * ew * 0.5 - r * 0.04, oy + ly * eh * 0.45 - r * 0.05, r * 0.035, r * 0.035); c.fill(); } }
      if (mood === 'angry') { c.strokeStyle = ink; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(ox + s * (ex + r * 0.2), oy - eh * 1.35); c.lineTo(ox + s * (ex - r * 0.16), oy - eh * 0.85); c.stroke(); }
    }
  }
  const mx = ox + lx * r * 0.04, my = oy + r * 0.42; c.strokeStyle = ink; c.fillStyle = '#5b1420'; c.lineWidth = r * 0.085; c.beginPath();
  if (mood === 'happy') { c.arc(mx, my - r * 0.06, r * 0.2, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); }
  else if (mood === 'fear') { c.moveTo(mx - r * 0.2, my + r * 0.05); for (let i = 1; i <= 4; i++) c.lineTo(mx - r * 0.2 + i * r * 0.1, my + (i % 2 ? -1 : 1) * r * 0.05); c.stroke(); }
  else if (mood === 'hurt') { ell(c, mx, my, r * 0.12, r * 0.15); c.fill(); c.stroke(); }
  else if (mood === 'angry') { c.moveTo(mx - r * 0.14, my + r * 0.02); c.lineTo(mx + r * 0.14, my + r * 0.02); c.stroke(); }
  else { c.arc(mx, my - r * 0.12, r * 0.16, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
}

// o: {lx,ly 시선, mood, cards, t, crown, me, z}
export function stone(c, x, y, r, col, o = {}) {
  const C = COLORS[col], cd = o.cards || [], has = k => cd.includes(k), t = o.t || 0, z = o.z || 0;
  const lx = o.lx || 0, ly = o.ly || 0;
  if (o.shadow !== false) { c.fillStyle = 'rgba(40,20,5,.28)'; ell(c, x + r * 0.1, y + r * 0.42, r * 1.02, r * 0.66); c.fill(); }
  y -= z;
  if (has('rocket') && !o.mini) {
    const bx = x - lx * r * 0.95, by = y - ly * r * 0.8; c.save(); c.translate(bx, by); c.rotate(Math.atan2(-ly, -lx || 0.0001));
    c.fillStyle = '#ff8a1f'; c.beginPath(); c.moveTo(0, -r * 0.24); c.lineTo(r * (0.55 + 0.12 * Math.sin(t * 30)), 0); c.lineTo(0, r * 0.24); c.fill();
    c.fillStyle = '#8c98a0'; c.strokeStyle = INK; c.lineWidth = r * 0.07; c.beginPath(); c.rect(-r * 0.25, -r * 0.3, r * 0.34, r * 0.6); c.fill(); c.stroke(); c.restore();
  }
  c.fillStyle = C.d; ell(c, x, y + r * 0.13, r, r * 0.88); c.fill();
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.08, x, y, r * 1.08); g.addColorStop(0, C.l); g.addColorStop(0.45, C.c); g.addColorStop(1, col === 1 ? '#e2cfab' : C.c);
  c.fillStyle = g; ell(c, x, y - r * 0.03, r * 0.99, r * 0.89); c.fill();
  c.strokeStyle = 'rgba(15,30,36,.7)'; c.lineWidth = Math.max(1, r * 0.055); ell(c, x, y + r * 0.03, r, r * 0.95); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.62)'; ell(c, x - r * 0.45, y - r * 0.55, r * 0.22, r * 0.11, -0.6); c.fill();
  if (has('heavy')) { c.strokeStyle = 'rgba(15,30,36,.4)'; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(x + r * 0.5, y - r * 0.68); c.lineTo(x + r * 0.62, y - r * 0.35); c.lineTo(x + r * 0.48, y - r * 0.2); c.lineTo(x + r * 0.72, y + r * 0.05); c.stroke(); }
  if (has('oil')) { c.fillStyle = 'rgba(255,190,40,.85)'; ell(c, x + r * 0.62, y + r * 0.45, r * 0.13, r * 0.18); c.fill(); ell(c, x - r * 0.66, y + r * 0.38, r * 0.1, r * 0.14); c.fill(); }
  face(c, x, y, r, lx, ly, o.mood || 'calm', col === 0 || col === 5, t);
  if (has('grip')) { c.fillStyle = '#e88aa8'; c.strokeStyle = INK; c.lineWidth = r * 0.05; for (const s of [-0.62, 0, 0.62]) { ell(c, x + s * r, y + r * (0.86 - Math.abs(s) * 0.25), r * 0.15, r * 0.1); c.fill(); c.stroke(); } }
  if (has('tube') && o.tb !== 0) {
    c.lineWidth = r * 0.26; for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#fff' : '#ff4f5e'; c.beginPath(); c.ellipse(x, y + r * 0.3, r * 1.08, r * 0.62, 0, Math.PI * i / 6 - 0.02, Math.PI * (i + 1) / 6 + 0.02); c.stroke(); }
  }
  if (has('boom')) {
    c.strokeStyle = '#d8b27a'; c.lineWidth = r * 0.09; c.beginPath(); c.moveTo(x, y - r * 0.86); c.quadraticCurveTo(x + r * 0.05, y - r * 1.25, x + r * 0.35, y - r * 1.22); c.stroke();
    c.fillStyle = '#ffdf3a'; star(c, x + r * 0.38, y - r * 1.22, r * (0.2 + 0.05 * Math.sin(t * 22)), 5); c.fillStyle = '#ff6a1f'; ell(c, x + r * 0.38, y - r * 1.22, r * 0.07, r * 0.07); c.fill();
  }
  if (has('first') && !o.mini) { c.strokeStyle = '#f2542d'; c.lineWidth = r * 0.17; c.beginPath(); c.ellipse(x, y - r * 0.25, r * 0.93, r * 0.62, 0, Math.PI * 1.13, Math.PI * 1.87); c.stroke(); }
  if (o.crown) { const cy = y - r * 0.95; c.fillStyle = '#ffd23f'; c.strokeStyle = INK; c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(x - r * 0.42, cy + r * 0.1); c.lineTo(x - r * 0.48, cy - r * 0.38); c.lineTo(x - r * 0.2, cy - r * 0.12); c.lineTo(x, cy - r * 0.5); c.lineTo(x + r * 0.2, cy - r * 0.12); c.lineTo(x + r * 0.48, cy - r * 0.38); c.lineTo(x + r * 0.42, cy + r * 0.1); c.closePath(); c.fill(); c.stroke(); }
}
export function star(c, x, y, r, n = 5, rot = -Math.PI / 2, inr = 0.48) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * inr : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }

export function duck(c, x, y, r, col, dir, t, o = {}) {
  const b = Math.sin(t * 2.6 + x) * r * 0.07; y += b; const C = COLORS[col];
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = r * 0.08; ell(c, x, y + r * 0.5 - b, r * 1.25 + b * 1.4, r * 0.45); c.stroke();
  c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1);
  c.fillStyle = '#ffd84a'; c.strokeStyle = INK; c.lineWidth = r * 0.08; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-r * 1.02, -r * 0.18); c.quadraticCurveTo(-r * 0.9, r * 0.62, 0, r * 0.62); c.quadraticCurveTo(r * 0.92, r * 0.6, r * 0.85, -r * 0.05); c.quadraticCurveTo(r * 0.2, -r * 0.18, -r * 0.35, -r * 0.05); c.closePath(); c.fill(); c.stroke();
  ell(c, r * 0.45, -r * 0.55, r * 0.5, r * 0.48); c.fill(); c.stroke();
  c.strokeStyle = C.c; c.lineWidth = r * 0.19; c.beginPath(); c.ellipse(r * 0.45, -r * 0.62, r * 0.48, r * 0.3, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.fillStyle = C.c; c.strokeStyle = INK; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(0, -r * 0.78); c.lineTo(-r * 0.38, -r * 1.02); c.lineTo(-r * 0.32, -r * 0.62); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ff8a1f'; c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(r * 0.84, -r * 0.62); c.lineTo(r * 1.3, -r * 0.45); c.lineTo(r * 0.84, -r * 0.33); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = INK; ell(c, r * 0.58, -r * 0.6, r * 0.08, r * 0.1); c.fill();
  c.strokeStyle = INK; c.lineWidth = r * 0.08; c.beginPath(); c.moveTo(r * 0.44, -r * 0.8); c.lineTo(r * 0.68, -r * 0.71); c.stroke();
  c.strokeStyle = '#c9930f'; c.beginPath(); c.arc(-r * 0.2, r * 0.12, r * 0.3, 0.1, 2.4); c.stroke();
  c.restore();
  if (o.pebble) pebble(c, x + dir * r * 0.95, y + r * 0.12, r * 0.32);
}
export function pebble(c, x, y, r) { c.fillStyle = '#6f7f86'; ell(c, x, y + r * 0.15, r, r * 0.85); c.fill(); c.fillStyle = '#b9c7cc'; ell(c, x, y, r * 0.96, r * 0.8); c.fill(); c.strokeStyle = INK; c.lineWidth = Math.max(1, r * 0.12); ell(c, x, y + r * 0.06, r, r * 0.9); c.stroke(); }
export function urchin(c, x, y, r, col, t = 0) {
  c.strokeStyle = INK; c.lineWidth = r * 0.13; c.lineCap = 'round'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = r * (1.25 + 0.08 * Math.sin(t * 4 + i * 2)); c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.42); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.86); c.stroke(); }
  c.fillStyle = COLORS[col].c; ell(c, x, y, r * 0.72, r * 0.64); c.fill(); c.lineWidth = r * 0.1; c.stroke(); c.fillStyle = '#fff'; ell(c, x - r * 0.2, y - r * 0.05, r * 0.13, r * 0.16); c.fill(); ell(c, x + r * 0.2, y - r * 0.05, r * 0.13, r * 0.16); c.fill(); c.fillStyle = INK; ell(c, x - r * 0.18, y - r * 0.03, r * 0.06, r * 0.08); c.fill(); ell(c, x + r * 0.22, y - r * 0.03, r * 0.06, r * 0.08); c.fill();
}
export function coin(c, x, y, r, t) { const w = Math.abs(Math.cos(t * 2)) * 0.75 + 0.25; c.fillStyle = 'rgba(40,20,5,.25)'; ell(c, x, y + r * 0.75, r * 0.7, r * 0.3); c.fill(); const yy = y - Math.abs(Math.sin(t * 3)) * r * 0.3; c.save(); c.translate(x, yy); c.scale(w, 1); c.fillStyle = '#b67a00'; star(c, 0, r * 0.12, r * 1.15); c.fillStyle = '#ffd23f'; star(c, 0, 0, r * 1.15); c.fillStyle = '#fff3b0'; star(c, -r * 0.1, -r * 0.12, r * 0.5); c.restore(); }
export function arrow(c, x, y, dx, dy, L, w, fill) { // 끝이 굵어지는 화살표
  if (L < w) return; const a = Math.atan2(dy, dx); c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.moveTo(0, -w * 0.22); c.lineTo(L - w * 1.2, -w * 0.5); c.lineTo(L - w * 1.35, -w * 1.1); c.lineTo(L, 0); c.lineTo(L - w * 1.35, w * 1.1); c.lineTo(L - w * 1.2, w * 0.5); c.lineTo(0, w * 0.22); c.closePath();
  c.strokeStyle = INK; c.lineWidth = w * 0.42; c.lineJoin = 'round'; c.stroke(); c.fillStyle = fill; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = w * 0.09; c.stroke(); c.restore();
}

// 카드 그림: 실제 알에 그 카드의 효과를 입혀 그린다
export function cardArt(c, W, H, id, col, t) {
  c.clearRect(0, 0, W, H); const x = W / 2, y = H * 0.55, r = Math.min(W, H) * 0.25, foe = col === 2 ? 5 : 2;
  const line = (pts, color, w = r * 0.12, dash) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.setLineDash([]); };
  const S = (X, Y, R, o) => stone(c, X, Y, R, col, { t, lx: 0.4, ...o }), F = (X, Y, R, o) => stone(c, X, Y, R, foe, { t, mood: 'hurt', ...o });
  const speed = (X, Y, n = 3) => { for (let i = 0; i < n; i++) line([[X, Y + (i - 1) * r * 0.45], [X - r * (0.7 + (i === 1 ? 0.35 : 0)), Y + (i - 1) * r * 0.45]], 'rgba(255,255,255,.9)'); };
  const ring = (X, Y, R, color) => { c.strokeStyle = color; c.lineWidth = r * 0.14; ell(c, X, Y, R, R * 0.8); c.stroke(); };
  switch (id) {
    case 'heavy': line([[x - r * 1.2, y + r * 1.05], [x - r * 0.4, y + r * 0.95], [x, y + r * 1.1], [x + r * 0.6, y + r * 0.95], [x + r * 1.3, y + r * 1.1]], INK); S(x, y, r * 1.15, { cards: ['heavy'], mood: 'angry', lx: 0 }); break;
    case 'big': S(x, y, r * 1.55, { mood: 'happy', lx: 0 }); break;
    case 'tiny': speed(x - r * 0.7, y); S(x + r * 0.3, y, r * 0.62, { mood: 'angry' }); break;
    case 'power': { const p = []; for (let i = 0; i <= 8; i++) p.push([x - r * 1.75 + i * r * 0.16, y + (i % 2 ? -1 : 1) * r * 0.4]); line(p, INK, r * 0.26); line(p, '#dfe8ea', r * 0.13); S(x + r * 0.45, y, r, { mood: 'angry' }); break; }
    case 'punch': speed(x - r * 1.35, y, 3); F(x + r * 0.95, y - r * 0.25, r * 0.8); S(x - r * 0.65, y, r * 0.85, { mood: 'angry' }); c.fillStyle = '#ffd23f'; star(c, x + r * 0.2, y - r * 0.5, r * 0.5, 7); break;
    case 'grip': S(x, y - r * 0.1, r * 1.15, { cards: ['grip'], lx: 0 }); break;
    case 'boom': c.fillStyle = '#ff8a1f'; star(c, x, y, r * 1.85, 11, t, 0.68); c.fillStyle = '#ffe06a'; star(c, x, y, r * 1.45, 11, -t, 0.7); S(x, y, r * 0.95, { cards: ['boom'], mood: 'happy', lx: 0 }); break;
    case 'homing': c.strokeStyle = '#fff'; c.lineWidth = r * 0.13; c.setLineDash([r * 0.05, r * 0.28]); c.beginPath(); c.moveTo(x - r * 1.2, y + r * 0.6); c.quadraticCurveTo(x - r * 0.2, y - r * 1.8, x + r * 1.1, y - r * 0.1); c.stroke(); c.setLineDash([]); F(x + r * 1.15, y + r * 0.1, r * 0.65, { mood: 'fear' }); S(x - r * 0.95, y + r * 0.45, r * 0.8, { lx: 0.7, ly: -0.6 }); break;
    case 'clone': S(x + r * 0.95, y + r * 0.45, r * 0.58, { mood: 'angry', mini: 1 }); S(x - r * 0.35, y - r * 0.05, r * 1.05, { mood: 'angry' }); break;
    case 'rocket': speed(x - r * 1.2, y, 3); S(x + r * 0.4, y, r * 1.05, { cards: ['rocket'], lx: 1, mood: 'angry' }); break;
    case 'anchor': S(x, y - r * 0.2, r * 1.05, { lx: 0 }); c.save(); c.translate(x, y + r * 0.75); c.strokeStyle = INK; c.lineWidth = r * 0.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * 0.5); c.lineTo(0, r * 0.4); c.moveTo(-r * 0.3, -r * 0.2); c.lineTo(r * 0.3, -r * 0.2); c.moveTo(-r * 0.55, 0); c.quadraticCurveTo(-r * 0.4, r * 0.45, 0, r * 0.45); c.quadraticCurveTo(r * 0.4, r * 0.45, r * 0.55, 0); c.stroke(); c.restore(); break;
    case 'tube': S(x, y - r * 0.1, r * 1.1, { cards: ['tube'], mood: 'happy', lx: 0 }); break;
    case 'oil': c.fillStyle = 'rgba(255,190,40,.9)'; ell(c, x, y + r * 0.75, r * 1.7, r * 0.5); c.fill(); F(x, y, r * 1.0, { mood: 'fear', lx: 0.5 }); break;
    case 'drown': c.fillStyle = '#0d6f86'; ell(c, x, y + r * 0.6, r * 1.9, r * 0.7); c.fill(); S(x - r * 0.7, y + r * 0.25, r * 0.8, { mood: 'happy', shadow: false }); F(x + r * 0.8, y - r * 0.15, r * 0.75, { mood: 'fear', lx: -0.7 }); c.fillStyle = 'rgba(25,167,160,.75)'; ell(c, x, y + r * 0.95, r * 1.9, r * 0.45); c.fill(); break;
    case 'eater': S(x + r * 0.3, y - r * 0.05, r * 1.25, { mood: 'happy', lx: -0.4 }); F(x - r * 1.35, y + r * 0.5, r * 0.45, { mood: 'fear' }); break;
    case 'urchin': S(x + r * 0.75, y - r * 0.25, r * 0.85, { mood: 'happy', lx: -0.3 }); urchin(c, x - r * 0.8, y + r * 0.35, r * 0.75, col, t); break;
    case 'slam': ring(x, y + r * 0.35, r * 1.8, 'rgba(255,255,255,.55)'); ring(x, y + r * 0.35, r * 1.4, '#fff'); S(x, y - r * 0.1, r * 1.0, { mood: 'angry', lx: 0 }); break;
    case 'psychic': S(x - r * 0.75, y + r * 0.2, r * 0.9, { lx: 0.8 }); F(x + r * 0.95, y + r * 0.35, r * 0.6, { mood: 'angry', lx: 0.5, ly: -0.5 }); arrow(c, x + r * 1.05, y - r * 0.05, 0.35, -1, r * 1.15, r * 0.26, COLORS[foe].c); break;
    case 'pierce': speed(x - r * 1.0, y, 3); F(x + r * 0.55, y - r * 0.95, r * 0.5); F(x + r * 0.5, y + r * 0.95, r * 0.5); S(x + r * 0.1, y, r * 0.95, { mood: 'angry', lx: 1 }); break;
    case 'first': speed(x - r * 0.4, y, 3); S(x + r * 0.55, y, r * 1.05, { cards: ['first'], mood: 'angry', lx: 1 }); break;
    case 'flock': duck(c, x - r * 0.2, y + r * 0.3, r * 1.0, col, 1, t); for (let i = 0; i < 3; i++) pebble(c, x + r * (1.05 + (i % 2) * 0.35), y - r * 0.8 + i * r * 0.45, r * 0.2); break;
  }
}

// ── 모험: 몬스터와 사물 ──────────────────
const eyes = (c, x, y, d, r, lx = 0, ly = 0, mad) => { for (const s of [-1, 1]) { c.fillStyle = '#fff'; ell(c, x + s * d, y, r, r * 1.1); c.fill(); c.strokeStyle = INK; c.lineWidth = r * 0.22; c.stroke(); c.fillStyle = INK; ell(c, x + s * d + lx * r * 0.4, y + ly * r * 0.4, r * 0.5, r * 0.55); c.fill(); if (mad) { c.lineWidth = r * 0.42; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * (d + r), y - r * 1.5); c.lineTo(x + s * (d - r * 0.9), y - r * 0.8); c.stroke(); } } };
const blob = (c, fill, w) => { c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.stroke(); };
export function monster(c, k, x, y, r, t, o = {}) {
  const lx = o.lx || 0, ly = o.ly || 0, big = k[0] === 'b' || k === 'drake', w = Math.max(1.2, r * 0.07), bob = Math.sin(t * 4 + x) * r * 0.03; c.lineJoin = 'round'; c.lineCap = 'round';
  if (o.shadow !== false) { c.fillStyle = 'rgba(40,20,5,.28)'; ell(c, x + r * 0.08, y + r * 0.5, r * 1.05, r * 0.6); c.fill(); } y += bob - (o.z || 0);
  if (k === 'crab' || k === 'bcrab') {
    c.strokeStyle = INK; c.lineWidth = r * 0.17; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = Math.sin(t * 9 + i * 2) * r * 0.06; c.beginPath(); c.moveTo(x + s * r * 0.7, y + r * (0.1 + i * 0.2)); c.lineTo(x + s * r * 1.12, y + r * (0.2 + i * 0.26) + q); c.stroke(); }
    for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.95, y - r * 0.5, r * 0.36, s > 0 ? -0.5 : -2.1, s > 0 ? 4.3 : 2.7 + 0.0); c.lineTo(x + s * r * 0.92, y - r * 0.48); c.closePath(); blob(c, '#ff7a4d', w); }
    ell(c, x, y, r, r * 0.78); blob(c, '#f2542d', w); c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, x - r * 0.35, y - r * 0.42, r * 0.28, r * 0.12, -0.4); c.fill(); eyes(c, x, y - r * 0.18, r * 0.3, r * 0.19, lx, ly, 1); c.strokeStyle = INK; c.lineWidth = w * 1.3; c.beginPath(); c.arc(x, y + r * 0.5, r * 0.2, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  } else if (k === 'puff') {
    const q = r * (1 + Math.sin(t * 5) * 0.03); c.fillStyle = '#e8a600'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a - 0.14) * q * 0.9, y + Math.sin(a - 0.14) * q * 0.85); c.lineTo(x + Math.cos(a) * q * 1.24, y + Math.sin(a) * q * 1.12); c.lineTo(x + Math.cos(a + 0.14) * q * 0.9, y + Math.sin(a + 0.14) * q * 0.85); c.closePath(); blob(c, '#ffb300', w * 0.8); }
    ell(c, x, y, q, q * 0.92); blob(c, '#ffd23f', w); c.fillStyle = '#fff6d8'; ell(c, x, y + q * 0.42, q * 0.66, q * 0.4); c.fill(); eyes(c, x, y - q * 0.15, q * 0.4, q * 0.18, lx, ly); ell(c, x, y + q * 0.28, q * 0.16, q * 0.13); blob(c, '#ff8a70', w); c.fillStyle = 'rgba(242,84,45,.4)'; ell(c, x - q * 0.62, y + q * 0.14, q * 0.14, q * 0.1); c.fill(); ell(c, x + q * 0.62, y + q * 0.14, q * 0.14, q * 0.1); c.fill();
  } else if (k === 'jelly') {
    c.strokeStyle = '#e3b5ff'; c.lineWidth = r * 0.13; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * r * 0.32, y + r * 0.1); c.quadraticCurveTo(x + i * r * 0.36 + Math.sin(t * 5 + i) * r * 0.2, y + r * 0.6, x + i * r * 0.34, y + r * 0.95); c.stroke(); }
    c.beginPath(); c.moveTo(x - r, y + r * 0.2); c.bezierCurveTo(x - r, y - r * 1.25, x + r, y - r * 1.25, x + r, y + r * 0.2); for (let i = 3; i >= 0; i--) c.quadraticCurveTo(x - r + (i + 0.5) * r * 0.5, y + r * 0.45, x - r + i * r * 0.5, y + r * 0.2); blob(c, '#b98cf0', w); c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, x - r * 0.42, y - r * 0.42, r * 0.16, r * 0.26, 0.5); c.fill(); eyes(c, x, y - r * 0.12, r * 0.33, r * 0.17, lx, ly);
    c.strokeStyle = '#fff27a'; c.lineWidth = r * 0.09; for (const s of [-1, 1]) if (Math.sin(t * 7 + s) > 0.2) { c.beginPath(); c.moveTo(x + s * r * 1.05, y - r * 0.5); c.lineTo(x + s * r * 1.25, y - r * 0.3); c.lineTo(x + s * r * 1.1, y - r * 0.2); c.lineTo(x + s * r * 1.32, y + r * 0.05); c.stroke(); }
  } else if (k === 'octo' || k === 'bocto') {
    const f = k === 'octo' ? '#e0598b' : '#8a3f9d'; for (let i = -2; i <= 2; i++) { const q = Math.sin(t * 5 + i * 1.3) * r * 0.08; c.beginPath(); c.ellipse(x + i * r * 0.42, y + r * 0.62 + q, r * 0.25, r * 0.32, -i * 0.25, 0, TAU); blob(c, f, w); }
    c.beginPath(); c.moveTo(x - r * 0.72, y + r * 0.6); c.bezierCurveTo(x - r * 1.25, y - r * 1.3, x + r * 1.25, y - r * 1.3, x + r * 0.72, y + r * 0.6); c.closePath(); blob(c, f, w); c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, x - r * 0.4, y - r * 0.55, r * 0.15, r * 0.22, 0.5); c.fill(); eyes(c, x, y - r * 0.05, r * 0.32, r * 0.2, lx, ly, 1); ell(c, x, y + r * 0.35, r * 0.17, r * 0.14); blob(c, '#ffc2d8', w); c.fillStyle = INK; ell(c, x, y + r * 0.35, r * 0.07, r * 0.06); c.fill();
  } else if (k === 'turt' || k === 'bturt') {
    for (const [a, b] of [[-0.75, 0.45], [0.75, 0.45], [-0.8, -0.35], [0.8, -0.35]]) { ell(c, x + a * r, y + b * r, r * 0.27, r * 0.22); blob(c, '#8fce5a', w); } ell(c, x + lx * r * 0.3, y + r * 0.78, r * 0.36, r * 0.32); blob(c, '#a5dd70', w); eyes(c, x + lx * r * 0.3, y + r * 0.74, r * 0.16, r * 0.1, lx, ly);
    ell(c, x, y - r * 0.08, r * 0.95, r * 0.78); blob(c, big ? '#4b6b8a' : '#3f8f5c', w); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = w; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, p = [x + Math.cos(a) * r * 0.42, y - r * 0.1 + Math.sin(a) * r * 0.34]; i ? c.lineTo(...p) : c.moveTo(...p); } c.closePath(); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.42, y - r * 0.1 + Math.sin(a) * r * 0.34); c.lineTo(x + Math.cos(a) * r * 0.86, y - r * 0.09 + Math.sin(a) * r * 0.69); c.stroke(); }
  } else { // 이무기: 똬리를 튼 물뱀
    for (const [a, b, q] of [[0, 0.42, 1], [0.08, 0.12, 0.82], [-0.04, -0.14, 0.62]]) { ell(c, x + a * r, y + b * r, r * q, r * q * 0.55); blob(c, '#2f8f83', w); c.strokeStyle = '#8fe0c0'; c.lineWidth = r * 0.07; c.beginPath(); c.ellipse(x + a * r, y + b * r + r * 0.06, r * q * 0.82, r * q * 0.4, 0, 0.35, Math.PI - 0.35); c.stroke(); }
    const hy = y - r * 0.62 + Math.sin(t * 2) * r * 0.05; c.strokeStyle = '#fff3b0'; c.lineWidth = r * 0.07; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * 0.3, hy + r * 0.2); c.quadraticCurveTo(x + s * r * 0.8, hy + r * 0.05 + Math.sin(t * 3) * r * 0.1, x + s * r * 0.95, hy + r * 0.4); c.stroke(); c.beginPath(); c.moveTo(x + s * r * 0.2, hy - r * 0.32); c.lineTo(x + s * r * 0.42, hy - r * 0.78); c.lineTo(x + s * r * 0.44, hy - r * 0.2); c.closePath(); blob(c, '#ffe08a', w); }
    ell(c, x, hy, r * 0.56, r * 0.46); blob(c, '#3fae9c', w); ell(c, x, hy + r * 0.24, r * 0.4, r * 0.22); blob(c, '#a9ecd2', w); c.fillStyle = INK; ell(c, x - r * 0.12, hy + r * 0.18, r * 0.04, r * 0.05); c.fill(); ell(c, x + r * 0.12, hy + r * 0.18, r * 0.04, r * 0.05); c.fill(); eyes(c, x, hy - r * 0.1, r * 0.24, r * 0.13, lx, ly, 1);
  }
  if (o.hp !== undefined) { const n = o.mh, W2 = r * (big ? 2 : 1.5), h = Math.max(5, r * (big ? 0.15 : 0.22)), X0 = x - W2 / 2, Y0 = y - r * (big ? 1.5 : 1.3) - h; c.fillStyle = INK; c.beginPath(); c.roundRect(X0 - 2, Y0 - 2, W2 + 4, h + 4, h); c.fill(); c.fillStyle = '#ff5a5a'; const q = Math.max(0, o.hp / n); if (q > 0) { c.beginPath(); c.roundRect(X0, Y0, W2 * q, h, h / 2); c.fill(); } if (n < 9) { c.strokeStyle = INK; c.lineWidth = 1.5; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(X0 + W2 * i / n, Y0); c.lineTo(X0 + W2 * i / n, Y0 + h); c.stroke(); } } }
}
export function statue(c, x, y, r, done) {
  if (!done) { c.fillStyle = 'rgba(40,20,5,.28)'; ell(c, x + r * 0.1, y + r * 0.5, r * 1.05, r * 0.6); c.fill(); }
  const w = r * 0.08; ell(c, x, y + r * 0.15, r, r * 0.85); blob(c, '#7f8a8c', w); c.beginPath(); c.roundRect(x - r * 0.68, y - r * 0.95, r * 1.36, r * 1.6, r * 0.5); blob(c, done ? '#ffe9a8' : '#b4bebd', w);
  c.beginPath(); c.ellipse(x, y - r * 0.85, r * 0.86, r * 0.24, 0, 0, TAU); blob(c, done ? '#ffd23f' : '#98a3a3', w); c.beginPath(); c.ellipse(x, y - r * 0.95, r * 0.55, r * 0.4, 0, Math.PI, 0); c.closePath(); blob(c, done ? '#ffd23f' : '#98a3a3', w);
  for (const s of [-1, 1]) { ell(c, x + s * r * 0.27, y - r * 0.3, r * 0.19, r * 0.21); blob(c, done ? '#fff' : '#d8dfde', w * 0.8); c.fillStyle = INK; ell(c, x + s * r * 0.27, y - r * 0.27, r * 0.08, r * 0.1); c.fill(); } ell(c, x, y - r * 0.02, r * 0.16, r * 0.2); blob(c, done ? '#ffd98a' : '#a3adac', w * 0.8); c.strokeStyle = INK; c.lineWidth = w; c.beginPath(); c.moveTo(x - r * 0.2, y + r * 0.34); c.quadraticCurveTo(x, y + r * (done ? 0.5 : 0.34), x + r * 0.2, y + r * 0.34); c.stroke();
}
export function plate(c, x, y, r, t, done) { c.strokeStyle = INK; c.lineWidth = r * 0.1; ell(c, x, y, r * 1.2, r); blob(c, done ? '#ffd23f' : '#6d5a86', r * 0.1); ell(c, x, y, r * 0.88, r * 0.72); c.fillStyle = done ? '#fff3b0' : '#3c3056'; c.fill(); if (!done) { c.strokeStyle = `rgba(255,210,63,${0.6 + 0.4 * Math.sin(t * 4)})`; c.lineWidth = r * 0.12; c.setLineDash([r * 0.35, r * 0.25]); c.lineDashOffset = -t * r; ell(c, x, y, r * 1.02, r * 0.85); c.stroke(); c.setLineDash([]); } }
export function thing(c, k, x, y, r, t) {
  if (k === 'star') return coin(c, x, y, r, t); const b = Math.sin(t * 3 + x) * r * 0.1, w = r * 0.12; c.lineJoin = 'round'; c.fillStyle = 'rgba(40,20,5,.25)'; ell(c, x, y + r * 0.8, r * 0.9, r * 0.35); c.fill();
  if (k === 'heart') { y += b; c.beginPath(); c.moveTo(x, y + r * 0.85); c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.75, y - r * 1.2, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.75, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r * 0.85); blob(c, '#ff4f5e', w); c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, x - r * 0.45, y - r * 0.38, r * 0.18, r * 0.12, -0.6); c.fill(); }
  else if (k === 'chest') { r *= 1.3; c.beginPath(); c.roundRect(x - r, y - r * 0.15, r * 2, r * 0.95, r * 0.15); blob(c, '#a8632b', w); c.beginPath(); c.moveTo(x - r, y - r * 0.1); c.quadraticCurveTo(x - r, y - r * 0.95, x, y - r * 0.95); c.quadraticCurveTo(x + r, y - r * 0.95, x + r, y - r * 0.1); c.closePath(); blob(c, '#c9803a', w); c.fillStyle = '#ffd23f'; c.fillRect(x - r * 0.68, y - r * 0.78, r * 0.2, r * 1.5); c.fillRect(x + r * 0.48, y - r * 0.78, r * 0.2, r * 1.5); c.beginPath(); c.roundRect(x - r * 0.24, y - r * 0.32, r * 0.48, r * 0.52, r * 0.1); blob(c, '#ffd23f', w * 0.8); c.fillStyle = INK; ell(c, x, y - r * 0.08, r * 0.08, r * 0.12); c.fill(); }
  else if (k === 'pearl') { y += b; const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#bdf3ff'); g.addColorStop(1, '#b58cff'); ell(c, x, y, r, r); blob(c, g, w); c.strokeStyle = '#ffd23f'; c.lineWidth = w; for (let i = 0; i < 4; i++) { const a = t + i * TAU / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25); c.lineTo(x + Math.cos(a) * r * 1.55, y + Math.sin(a) * r * 1.55); c.stroke(); } }
  else if (k === 'tower') { r *= 1.25; c.save(); c.globalAlpha *= 0.55; c.fillStyle = '#fff3b0'; c.translate(x, y - r * 0.9); c.rotate(Math.sin(t) * 0.5); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 2.1, -r * 0.5); c.lineTo(r * 2.1, r * 0.5); c.fill(); c.restore(); c.beginPath(); c.moveTo(x - r * 0.5, y + r * 0.8); c.lineTo(x - r * 0.32, y - r * 0.7); c.lineTo(x + r * 0.32, y - r * 0.7); c.lineTo(x + r * 0.5, y + r * 0.8); c.closePath(); blob(c, '#fff6e6', w); c.fillStyle = '#f2542d'; c.fillRect(x - r * 0.4, y - r * 0.3, r * 0.8, r * 0.32); c.fillRect(x - r * 0.46, y + r * 0.3, r * 0.92, r * 0.32); c.beginPath(); c.rect(x - r * 0.28, y - r * 1.1, r * 0.56, r * 0.4); blob(c, '#ffd23f', w); c.beginPath(); c.moveTo(x - r * 0.42, y - r * 1.1); c.lineTo(x, y - r * 1.5); c.lineTo(x + r * 0.42, y - r * 1.1); c.closePath(); blob(c, '#f2542d', w); }
  else if (k === 'shrine') { ell(c, x, y + r * 0.2, r * 1.25, r * 0.75); blob(c, '#b4bebd', w); ell(c, x, y + r * 0.12, r * 0.92, r * 0.5); c.fillStyle = '#7fe3f2'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = w; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y - r * 0.1); c.quadraticCurveTo(x + s * r * 0.2, y - r * (1 + b * 0.02), x + s * r * 0.6, y - r * 0.05); c.stroke(); } c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - r * 0.8); c.stroke(); }
  else if (k === 'shop') { r *= 1.15; c.beginPath(); c.rect(x - r * 0.95, y - r * 0.4, r * 1.9, r * 1.1); blob(c, '#c9803a', w); ell(c, x, y - r * 0.05, r * 0.48, r * 0.42); blob(c, '#9a8570', w); c.fillStyle = '#3d3430'; ell(c, x - r * 0.2, y - r * 0.08, r * 0.17, r * 0.13, 0.3); c.fill(); ell(c, x + r * 0.2, y - r * 0.08, r * 0.17, r * 0.13, -0.3); c.fill(); c.fillStyle = '#fff'; ell(c, x - r * 0.18, y - r * 0.09, r * 0.05, r * 0.05); c.fill(); ell(c, x + r * 0.18, y - r * 0.09, r * 0.05, r * 0.05); c.fill(); c.fillStyle = INK; ell(c, x, y + r * 0.1, r * 0.07, r * 0.05); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - r * 1.15 + i * r * 0.575, y - r * 0.95); c.lineTo(x - r * 1.15 + (i + 1) * r * 0.575, y - r * 0.95); c.lineTo(x - r * 1.15 + (i + 1) * r * 0.575, y - r * 0.5); c.arc(x - r * 1.15 + (i + 0.5) * r * 0.575, y - r * 0.5, r * 0.2875, 0, Math.PI); c.closePath(); blob(c, i % 2 ? '#fff6e6' : '#f2542d', w * 0.8); } }
}
export function tree(c, x, y, r, biome, t) {
  const w = r * 0.09; c.fillStyle = 'rgba(40,20,5,.28)'; ell(c, x + r * 0.15, y + r * 0.35, r * 1.2, r * 0.7); c.fill(); c.lineJoin = 'round';
  if (biome === 2 || biome === 4 || r < 27) { c.beginPath(); c.moveTo(x - r, y + r * 0.35); c.lineTo(x - r * 0.8, y - r * 0.45); c.lineTo(x - r * 0.1, y - r * 0.95); c.lineTo(x + r * 0.7, y - r * 0.6); c.lineTo(x + r, y + r * 0.3); c.quadraticCurveTo(x, y + r * 0.95, x - r, y + r * 0.35); c.closePath(); blob(c, biome === 2 ? '#a5d8ea' : '#8f9a9c', w); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(x - r * 0.75, y - r * 0.4); c.lineTo(x - r * 0.1, y - r * 0.88); c.lineTo(x + r * 0.05, y - r * 0.25); c.lineTo(x - r * 0.5, y); c.closePath(); c.fill(); return; }
  if (biome === 3) { c.strokeStyle = INK; for (const [q, col] of [[r * 0.42, INK], [r * 0.28, '#ff5f8a']]) { c.strokeStyle = col; c.lineWidth = q; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + r * 0.4); c.lineTo(x, y - r * 0.9); c.moveTo(x, y); c.lineTo(x - r * 0.6, y - r * 0.4); c.lineTo(x - r * 0.65, y - r * 0.95); c.moveTo(x, y - r * 0.25); c.lineTo(x + r * 0.55, y - r * 0.6); c.lineTo(x + r * 0.6, y - r * 1.15); c.stroke(); } return; }
  c.beginPath(); c.moveTo(x - r * 0.22, y + r * 0.4); c.quadraticCurveTo(x - r * 0.05, y - r * 0.5, x + r * 0.05, y - r * 1.35); c.lineTo(x + r * 0.32, y - r * 1.3); c.quadraticCurveTo(x + r * 0.25, y - r * 0.4, x + r * 0.3, y + r * 0.4); c.closePath(); blob(c, '#b07a3f', w); for (let i = 0; i < 6; i++) { const a = -Math.PI * 0.05 - i * Math.PI * 0.18 + Math.sin(t * 1.4 + i) * 0.05, X = x + r * 0.18, Y = y - r * 1.35; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * r * 0.9, Y + Math.sin(a) * r * 0.9 - r * 0.25, X + Math.cos(a) * r * 1.5, Y + Math.sin(a) * r * 0.8 + r * 0.35); c.quadraticCurveTo(X + Math.cos(a) * r * 0.7, Y + Math.sin(a) * r * 0.5, X, Y); blob(c, i % 2 ? '#3f9d4e' : '#57b95a', w * 0.8); }
}
export function boat(c, x, y, r, cols, t) { y += Math.sin(t * 2.4) * r * 0.08; const w = r * 0.09; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y - r * 1.5); c.lineTo(x, y); c.strokeStyle = INK; c.lineWidth = w * 1.6; c.stroke(); c.beginPath(); c.moveTo(x + r * 0.06, y - r * 1.45); c.quadraticCurveTo(x + r * 1.05, y - r * 0.9, x + r * 0.06, y - r * 0.4); c.closePath(); blob(c, '#fff6e6', w); cols.slice(0, 6).forEach((k, i) => stone(c, x - r * 0.62 + i * r * 1.24 / Math.max(1, cols.length - 1 || 1), y - r * 0.2, r * 0.24, k, { shadow: false, t, mood: 'happy' })); c.beginPath(); c.moveTo(x - r * 1.05, y - r * 0.12); c.lineTo(x + r * 1.05, y - r * 0.12); c.quadraticCurveTo(x + r * 0.8, y + r * 0.5, x, y + r * 0.5); c.quadraticCurveTo(x - r * 0.8, y + r * 0.5, x - r * 1.05, y - r * 0.12); c.closePath(); blob(c, '#c9803a', w); }
// 섬 종류를 한눈에 보여 주는 작은 그림
export function nodeIcon(c, n, x, y, r, t) { if (n.t === 'fight') monster(c, ['crab', 'puff', 'jelly', 'octo'][n.b], x, y - r * 0.1, r * 0.62, t); else if (n.t === 'boss') monster(c, 'drake', x, y, r * 0.85, t); else if (n.t === 'puzzle') statue(c, x, y, r * 0.65); else if (n.t === 'start') { c.strokeStyle = INK; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(x, y + r * 0.3); c.lineTo(x, y - r); c.stroke(); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.7, y - r * 0.72); c.lineTo(x, y - r * 0.45); c.closePath(); blob(c, '#f2542d', r * 0.07); } else thing(c, n.t, x, y - r * 0.08, r * 0.52, t); }
