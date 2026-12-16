/* 블랙쉽 보스 스킬(ops-skills.js)의 그리기: 발동 후(skillDraw)와 예고(skillDrawTele). draw-boss.js 가 부른다 */
import { G, g } from './state.js';
import { PI, TAU, clamp, hexA } from './util.js';
import { fs, arenaK } from './stats.js';
import { txt, disc, ring, line, dashed, solid } from './gfx.js';
import { QUAKE, quakeR, ricoPts, scanAng } from './ops-skills.js';

/* ---------- 그리기: 발동 후 ---------- */
const jag = (x1, y1, x2, y2, amp, seed) => {   // 번개처럼 꺾인 선분 점들
  const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(3, Math.round(L / 20)), nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1), f = Math.floor(G.T * 22), pts = [[x1, y1]];
  for (let i = 1; i < n; i++) { const r = Math.sin((i * 127.1 + f * 311.7 + seed * 74.7)) * 43758.5453, o = ((r - Math.floor(r)) - .5) * 2 * amp; pts.push([x1 + (x2 - x1) * i / n + nx * o, y1 + (y2 - y1) * i / n + ny * o]); }
  pts.push([x2, y2]); return pts;
};
const poly = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };

export function skillDraw(h) {
  const b = G.boss, fk = fs(), T = G.T, pul = .5 + .5 * Math.sin(T * 9);
  switch (h.k) {
    case 'o_scan': { // 탐조등: 예고 동안은 시작 각도에서 가는 점선, 훑기 시작하면 밝은 부채꼴
      if (!b) break;
      const live = h.t > h.fuse, a = h.a, hf = h.half * (live ? 1 : .5 + .5 * clamp(h.t / h.fuse, 0, 1)), ap = live ? clamp(Math.min((h.t - h.fuse) / .12, (h.fuse + h.blast + .3 - h.t) / .3), 0, 1) : .55 + .3 * pul;
      g.save(); g.globalAlpha = ap;
      g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, h.len, a - hf, a + hf); g.closePath(); g.clip();
      const gg = g.createLinearGradient(b.x, b.y, b.x + Math.cos(a) * h.len, b.y + Math.sin(a) * h.len);
      gg.addColorStop(0, 'rgba(255,255,255,.95)'); gg.addColorStop(.25, hexA(h.col, live ? .7 : .22)); gg.addColorStop(.8, hexA(h.col, live ? .22 : .05)); gg.addColorStop(1, hexA(h.col, 0));
      g.fillStyle = gg; g.fillRect(b.x - h.len, b.y - h.len, h.len * 2, h.len * 2); g.restore();
      g.save(); g.globalAlpha = live ? ap : .7; g.strokeStyle = hexA('#fff', .8); g.lineWidth = live ? 2.2 : 1.4; if (!live) dashed(9, 8, -T * 30);
      for (const e of [-1, 1]) line(b.x, b.y, b.x + Math.cos(a + e * hf) * h.len, b.y + Math.sin(a + e * hf) * h.len); solid(); g.restore(); break;
    }
    case 'o_turret': { // 행성 위의 포대
      const p = h.p, R = p.R, a = h.ang, ap = h.born;
      g.save(); g.globalAlpha *= ap; g.strokeStyle = hexA(h.col, .55); g.lineWidth = 2; dashed(5, 6, -T * 20); ring(p.x, p.y, R + 9 * fk); solid();
      g.translate(p.x + Math.cos(a) * R * .85, p.y + Math.sin(a) * R * .85); g.rotate(a);
      g.fillStyle = '#2a2d34'; g.strokeStyle = '#9aa2ac'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 8 * fk, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#4a4f58'; g.fillRect(0, -3 * fk, 17 * fk, 6 * fk); g.strokeRect(0, -3 * fk, 17 * fk, 6 * fk);
      g.fillStyle = h.aim > 0 ? '#fff' : h.col; disc(0, 0, 3 * fk); if (h.aim > 0) { g.globalAlpha = ap * (.4 + .6 * pul); disc(18 * fk, 0, 5 * fk); }
      g.restore();
      if (h.aim > 0) {   // 조준선: 마지막 .25초는 굵은 실선(잠김)
        const lock = h.aim <= .25, ox = p.x + Math.cos(a) * (R + 8), oy = p.y + Math.sin(a) * (R + 8);
        g.save(); g.strokeStyle = hexA(h.col, lock ? .95 : .35 + .3 * pul); g.lineWidth = lock ? 3 : 1.4; if (!lock) dashed(8, 8, -T * 40); line(ox, oy, ox + Math.cos(a) * 900, oy + Math.sin(a) * 900); solid(); g.restore();
      }
      if (h.turns != null) txt(String(h.turns), p.x, p.y - R - 14 * fk, 13, '#ffd0b0', 'center', 800); break;
    }
    case 'o_bolt': {
      const a = Math.atan2(h.vy, h.vx);
      g.save(); g.translate(h.x, h.y); g.rotate(a); g.shadowColor = h.col; g.shadowBlur = 12;
      const tl = g.createLinearGradient(0, 0, -22 * fk, 0); tl.addColorStop(0, hexA(h.col, .8)); tl.addColorStop(1, hexA(h.col, 0)); g.fillStyle = tl; g.beginPath(); g.moveTo(0, -3.5 * fk); g.lineTo(-22 * fk, 0); g.lineTo(0, 3.5 * fk); g.closePath(); g.fill(); g.fillStyle = '#fff'; disc(0, 0, 5 * fk); g.fillStyle = h.col; disc(0, 0, 3 * fk); g.restore(); break;
    }
    case 'o_crate': { // 컨테이너: 줄무늬 상자. 아직 터지지 않았지만 십자 범위가 옅게 보이고, 마지막 턴에는 깜빡인다
      const last = h.turns <= 1, bl = last ? .5 + .5 * Math.sin(T * 16) : 0, s = 13 * fk * h.born;
      g.save(); g.strokeStyle = hexA(h.col, last ? .35 + .3 * bl : .13); g.lineWidth = 2; dashed(10, 10, -T * 25); line(0, h.y, G.w, h.y); line(h.x, G.arenaTop, h.x, G.arenaBot); solid();
      g.translate(h.x, h.y); g.fillStyle = last ? '#7a4a2a' : '#5a4630'; g.strokeStyle = last ? '#fff' : h.col; g.lineWidth = 2; g.fillRect(-s, -s, s * 2, s * 2); g.strokeRect(-s, -s, s * 2, s * 2);
      g.strokeStyle = hexA(h.col, .8); g.lineWidth = 2; for (let i = -1; i <= 1; i++) line(-s, i * s * .6 + s * .3, s, i * s * .6 - s * .3);
      if (last) { g.fillStyle = hexA('#ff6a4a', .25 + .35 * bl); g.fillRect(-s, -s, s * 2, s * 2); } g.restore();
      txt(String(h.turns), h.x, h.y - s - 10 * fk, 13, last ? '#ff9a8a' : '#ffe0c0', 'center', 800); break;
    }
    case 'o_arc': { // 연쇄 방전
      const n = h.pts.length - 1, T0 = h.t; g.save();
      if (T0 < h.fuse + n * h.step) { // 예고: 사슬 전체가 옅게 깜빡이고 마디마다 고리
        g.strokeStyle = hexA(h.col, .25 + .3 * pul); g.lineWidth = 2; dashed(8, 7, -T * 40); poly(h.pts); solid();
        h.pts.slice(1).forEach(q => { g.strokeStyle = hexA(h.col, .5 + .4 * pul); g.lineWidth = 2; ring(q[0], q[1], 18 * fk + 4 * pul); });
      }
      for (let i = 0; i < n; i++) {
        const t0 = h.fuse + i * h.step, e = T0 - t0; if (e < 0 || e > .36) continue;
        const a = 1 - e / .36, pts = jag(h.pts[i][0], h.pts[i][1], h.pts[i + 1][0], h.pts[i + 1][1], 14 * fk, i);
        g.shadowColor = h.col; g.shadowBlur = 16; g.globalAlpha = a; g.strokeStyle = hexA(h.col, .9); g.lineWidth = h.w * .5; poly(pts); g.strokeStyle = '#fff'; g.lineWidth = 3; poly(pts);
      }
      g.restore(); break;
    }
    case 'o_missile': {
      g.save(); g.translate(h.x, h.y); g.rotate(h.ang); g.shadowColor = h.col; g.shadowBlur = 10;
      g.fillStyle = '#d8dce2'; g.strokeStyle = '#555c66'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(11 * fk, 0); g.lineTo(-4 * fk, -5 * fk); g.lineTo(-8 * fk, -3 * fk); g.lineTo(-8 * fk, 3 * fk); g.lineTo(-4 * fk, 5 * fk); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = h.col; disc(4 * fk, 0, 2.2 * fk); g.globalAlpha = .6 + .4 * pul; g.fillStyle = '#ffb070'; g.beginPath(); g.moveTo(-8 * fk, -2.5 * fk); g.lineTo(-17 * fk - 5 * pul, 0); g.lineTo(-8 * fk, 2.5 * fk); g.closePath(); g.fill(); g.restore(); break;
    }
    case 'o_rico': { // 반사 레일
      const live = h.t > h.fuse, ap = live ? clamp(Math.min((h.t - h.fuse) / .08, (h.fuse + h.blast + .3 - h.t) / .3), 0, 1) : 1; g.save();
      if (!live) { const f = h.t / h.fuse; g.strokeStyle = hexA(h.col, .18 + .35 * f * (.6 + .4 * pul)); g.lineWidth = h.w * 2; g.lineJoin = 'round'; poly(h.pts); g.strokeStyle = hexA('#fff', .4 + .5 * pul); g.lineWidth = 2; dashed(10, 8, -T * 40); poly(h.pts); solid(); }
      else {
        g.globalAlpha = ap; g.lineJoin = 'round'; g.shadowColor = h.col; g.shadowBlur = 20; g.strokeStyle = hexA(h.col, .75); g.lineWidth = h.w * 2; poly(h.pts); g.strokeStyle = '#fff'; g.lineWidth = h.w * .8; poly(h.pts);
      }
      g.restore();
      h.pts.slice(1, -1).forEach(q => { g.fillStyle = hexA('#fff', .6 + .4 * pul); disc(q[0], q[1], 7 * fk); }); break;
    }
    case 'o_quake': { // 지축 균열: 각 행성 둘레의 충격 범위. 다음 충격이 가까울수록 진해지고, 남은 횟수를 점으로 보인다
      const nxt = h.n < h.at.length ? h.at[h.n] - h.t : 99, f = h.n < h.at.length ? 1 - clamp(nxt / .5, 0, 1) : 0, since = h.last != null ? h.t - h.last : 99;
      g.save();
      for (const p of h.ps) {
        if (p.dead || !G.planets.includes(p)) continue;
        const R = quakeR(p, fk);
        g.fillStyle = hexA(h.col, .05 + .16 * f); disc(p.x, p.y, R);
        g.strokeStyle = hexA(h.col, .4 + .5 * f); g.lineWidth = 2 + 2 * f; dashed(8, 7, -T * 30); ring(p.x, p.y, R); solid();
        if (since < QUAKE.flash) { const q = since / QUAKE.flash; g.strokeStyle = hexA('#fff', .9 * (1 - q)); g.lineWidth = 5 * (1 - q) + 1; ring(p.x, p.y, p.R + (R - p.R) * q); }
        for (let i = 0; i < h.at.length; i++) { g.fillStyle = hexA(i >= h.n ? '#fff' : h.col, i >= h.n ? .85 : .3); disc(p.x + (i - (h.at.length - 1) / 2) * 9 * fk, p.y - p.R - 14 * fk, 3 * fk); }
      }
      g.restore(); break;
    }
  }
}

/* ---------- 그리기: 예고(drawTele 안에서 부른다) ---------- */
/** ui: drawTele 의 도우미 { c, urgent, pul, gr, shape(path), cnt(x,y,sz), warn(x,y,sz) } */
export function skillDrawTele(a, b, ui) {
  const { c, shape, cnt, warn, gr, pul } = ui, fk = fs();
  switch (a.k) {
    case 'scan': {
      const r0 = scanAng(a.dir), L = 950 * arenaK() * gr;
      for (const an of [r0.a0, r0.a1]) shape(() => { g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, L, an - .1, an + .1); g.closePath(); });
      const r = 130 * fk;   // 훑는 방향 화살표(시작 → 끝)
      g.strokeStyle = hexA(c, .75); g.lineWidth = 2.5; g.beginPath(); g.arc(b.x, b.y, r, r0.a0, r0.a1, a.dir < 0); g.stroke();
      g.fillStyle = hexA(c, .9); disc(b.x + Math.cos(r0.a1) * r, b.y + Math.sin(r0.a1) * r, 5);
      cnt(clamp(b.x, 24, G.w - 24), b.y + b.hr + 60 * fk); break;
    }
    case 'turret': for (const p of a.ps) { shape(() => { g.beginPath(); g.arc(p.x, p.y, (p.R + 12 * fk) * gr, 0, TAU); }); warn(p.x, p.y - p.R - 18 * fk, 20); } cnt(a.ps[0].x, a.ps[0].y + a.ps[0].R + 16 * fk); break;
    case 'crate': for (const q of a.cs) {
      shape(() => { g.beginPath(); g.arc(q.x, q.y, 26 * fk * gr, 0, TAU); });
      g.strokeStyle = hexA(c, .3); g.lineWidth = 1.5; dashed(6, 8, -G.T * 20); line(0, q.y, G.w, q.y); line(q.x, G.arenaTop, q.x, G.arenaBot); solid();
    } warn(a.cs[0].x, a.cs[0].y - 2, 22); cnt(a.cs[0].x, a.cs[0].y + 38 * fk); break;
    case 'arc': {
      const pts = [[b.x, b.y + b.hr * .6], ...a.ps.map(p => [p.x, p.y])];
      g.save(); g.strokeStyle = hexA(c, .4 + .3 * pul); g.lineWidth = 2; dashed(8, 7, -G.T * 30); poly(pts); solid(); g.restore();
      a.ps.forEach((p, i) => { shape(() => { g.beginPath(); g.arc(p.x, p.y, (p.R + 14 * fk) * gr, 0, TAU); }); txt(String(i + 1), p.x, p.y - p.R - 20 * fk, 15, c, 'center', 800); });
      cnt(G.w - 24 * fk, a.ps[0].y); break;
    }
    case 'homing': { const n = a.n; for (let i = 0; i < n; i++) { const an = PI / 2 + (i - (n - 1) / 2) * .95; g.strokeStyle = hexA(c, .6); g.lineWidth = 2.5; dashed(7, 7, -G.T * 40); line(b.x, b.y + b.hr * .5, b.x + Math.cos(an) * 110 * fk, b.y + Math.sin(an) * 110 * fk); solid(); g.fillStyle = hexA(c, .8); disc(b.x + Math.cos(an) * 110 * fk, b.y + Math.sin(an) * 110 * fk, 5 * fk); }
      cnt(clamp(b.x, 24, G.w - 24), b.y + b.hr + 60 * fk); break; }
    case 'ricochet': {
      const pts = ricoPts(b, a.wall, a.ty, a.nb);
      g.save(); g.lineJoin = 'round'; g.strokeStyle = hexA(c, .1 + .12 * pul); g.lineWidth = 40 * fk; poly(pts); g.strokeStyle = hexA(c, .6); g.lineWidth = 2; dashed(9, 8, -G.T * 35); poly(pts); solid(); g.restore();
      pts.slice(1, -1).forEach(q => { g.fillStyle = hexA(c, .8); disc(q[0], q[1], 6 * fk); });
      cnt(clamp(pts[1][0] + (a.wall > 0 ? -24 : 24), 22, G.w - 22), pts[1][1]); break;
    }
    case 'quake': {
      for (const p of a.ps) { shape(() => { g.beginPath(); g.arc(p.x, p.y, quakeR(p, fk) * gr, 0, TAU); }); g.strokeStyle = hexA(c, .55 + .3 * pul); g.lineWidth = 2; dashed(8, 7, -G.T * 30); ring(p.x, p.y, quakeR(p, fk)); solid(); }
      cnt(clamp(b.x, 24, G.w - 24), b.y + b.hr + 60 * fk); break;
    }
  }
}
