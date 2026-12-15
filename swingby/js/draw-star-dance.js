/* 항성 보스 패턴 4부(star-dance.js)의 그리기: 발동 후(danceDraw)와 예고(danceDrawTele). draw-star-skills.js 가 부른다 */
import { G, g } from './state.js';
import { TAU, clamp, hexA, easeOut } from './util.js';
import { fs } from './stats.js';
import { disc, ring, line, dashed, solid } from './gfx.js';
import { aroundR } from './star-skills.js';
import { PROM, NEEDLE, ROCHE, srcOf, rocheAt, rocheCtl } from './star-dance.js';
import { drawPairBack, drawPairFront } from './draw-binary.js';

/** 불꽃 아치: (x0,y0) 에서 솟아 (x1,y1) 로 떨어지는 고리. u 0~1 만큼 그려진다 */
function promArc(x0, y0, x1, y1, sg, u, col, w, T) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0;
  const cx = mx - dy * .32 * sg, cy = my + dx * .32 * sg;   // 옆으로 휘어 솟는 고리
  const pt = v => { const r = 1 - v; return [r * r * x0 + 2 * r * v * cx + v * v * x1, r * r * y0 + 2 * r * v * cy + v * v * y1]; };
  const n = 30, m = Math.max(1, Math.round(n * u));
  for (const [wk, c, a] of [[2.4, col, .12], [1.2, col, .45], [.4, '#fff6d8', .85]]) {
    g.strokeStyle = hexA(c, a); g.lineWidth = w * wk; g.beginPath();
    for (let i = 0; i <= m; i++) { const v = i / n, [x, y] = pt(v), wob = Math.sin(v * 18 - T * 9) * w * .5; i ? g.lineTo(x + wob, y) : g.moveTo(x, y); }
    g.stroke();
  }
  const [hx, hy] = pt(Math.min(1, u)); return [hx, hy];
}

/* ---------- 발동 후 ---------- */
export function danceDraw(h) {
  const fk = fs(), T = G.T, b = G.boss;
  switch (h.k) {
    case 's_prom': {
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const q of h.arcs) {
        const u = h.t - q.at, p = q.p; if (u < 0 || q.gone) continue;
        if (!q.boom) {
          const k = clamp(u / PROM.rise, 0, 1), fill = clamp((u - PROM.rise) / PROM.boom, 0, 1), r = aroundR(p, fk) * PROM.r;
          const [hx, hy] = promArc(h.sx, h.sy, p.x, p.y, q.sg, easeOut(k), h.col, 3.5 * fk * (1 + fill * .4), T);
          if (k < 1) { g.fillStyle = 'rgba(255,240,200,.9)'; disc(hx, hy, 6 * fk); }
          // 끝 행성: 차오르는 불 원판과 바깥 경계
          g.fillStyle = hexA(h.col, .08 + .3 * fill * fill); disc(p.x, p.y, r * (.3 + .7 * fill));
          g.strokeStyle = hexA(h.col, .4 + .5 * fill * (.5 + .5 * Math.sin(T * (8 + 14 * fill)))); g.lineWidth = 3 + 3 * fill; ring(p.x, p.y, r);
        } else if (u < PROM.rise + PROM.boom + PROM.pool) {
          const f = 1 - (u - PROM.rise - PROM.boom) / PROM.pool, r = q.r * PROM.poolR;
          const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); gr.addColorStop(0, hexA('#fff0c0', .5 * f)); gr.addColorStop(.5, hexA(h.col, .4 * f)); gr.addColorStop(1, hexA(h.col, 0));
          g.fillStyle = gr; disc(q.x, q.y, r);
          g.strokeStyle = hexA(h.col, .5 * f); g.lineWidth = 2; dashed(6, 6, T * 40); ring(q.x, q.y, r); solid();
        }
      }
      g.restore(); break;
    }
    case 's_needle': {
      const L = 34 * fk, c = Math.cos(h.ang), s = Math.sin(h.ang);
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const gr = g.createLinearGradient(h.x - c * L, h.y - s * L, h.x, h.y); gr.addColorStop(0, hexA(h.col, 0)); gr.addColorStop(1, hexA(h.col, .9));
      g.strokeStyle = gr; g.lineWidth = NEEDLE.r * fk * 1.6; line(h.x - c * L, h.y - s * L, h.x, h.y);
      g.strokeStyle = '#fff'; g.lineWidth = NEEDLE.r * fk * .55; line(h.x - c * L * .45, h.y - s * L * .45, h.x, h.y);
      g.fillStyle = 'rgba(255,255,255,.95)'; disc(h.x, h.y, NEEDLE.r * fk * .8);
      g.restore(); break;
    }
    case 's_roche': {
      if (!b) break;
      const on = clamp(h.t / .5, 0, 1), end = clamp((ROCHE.dur - h.t) / .3, 0, 1);
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const q of h.st) {
        const p = q.p; if (p.dead) continue;
        const c = rocheCtl(b, p, q.sg, T), bw = ROCHE.band * fk;
        // 흐름: 세 겹(번짐 · 색 띠 · 흰 심), 결을 따라 흐르는 밝은 덩이
        for (const [wk, col, a] of [[2.6, h.col, .16], [1.2, h.col, .5], [.3, '#ffffff', .85]]) {
          g.strokeStyle = hexA(col, a * on * end); g.lineWidth = bw * wk; g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(c.x, c.y, p.x, p.y); g.stroke();
        }
        g.fillStyle = 'rgba(240,248,255,' + .85 * on * end + ')';
        for (let i = 0; i < 6; i++) { const u = (T * .9 + i / 6) % 1, pt = rocheAt(b.x, b.y, c.x, c.y, p.x, p.y, u); disc(pt.x, pt.y, bw * (.35 + .25 * u)); }
        // 강착 원반: 기울어진 타원 고리가 자라며 돌고, 끝이 가까울수록 빨갛게 달아오른다
        const f = clamp((h.t / ROCHE.dur - ROCHE.grow * .3) / (1 - ROCHE.grow * .3), 0, 1), r = aroundR(p, fk) * 1.15, hot = f * f;
        for (let j = 0; j < 4; j++) {
          const rr = p.R + (r - p.R) * (.3 + .7 * f) * (.55 + j * .15);
          g.strokeStyle = 'hsla(' + (200 - 170 * hot + j * 6) + ',100%,' + (70 + 10 * j) + '%,' + (.18 + .45 * f) * end + ')'; g.lineWidth = (5 - j) * fk;
          g.beginPath(); g.ellipse(p.x, p.y, rr, rr * .42, -.25 + q.sg * .1, T * (2 + j) % TAU, T * (2 + j) % TAU + TAU * .8); g.stroke();
        }
        g.strokeStyle = hexA('#ff8a6a', (.25 + .6 * hot * (.5 + .5 * Math.sin(T * 16))) * end); g.lineWidth = 2; dashed(5, 6, -T * 50); ring(p.x, p.y, r); solid();
      }
      g.restore(); break;
    }
    case 's_dance': {
      const q = h.q; drawPairBack(q, 1);
      q.a.forEach((p, i) => drawPairFront(q, p, i, 1));
      const f = clamp(q.t / q.tc, 0, 1);   // 합쳐질 자리: 폭발 범위가 점점 진해진다
      g.strokeStyle = hexA('#ff6a4a', .15 + .55 * f * f * (.5 + .5 * Math.sin(T * (6 + 20 * f)))); g.lineWidth = 2 + 2 * f; dashed(8, 8, -T * 60); ring(q.cx, q.cy, 125 * fk * .9); solid();
      break;
    }
  }
}

/* ---------- 예고 ---------- */
export function danceDrawTele(a, k, b, ui) {
  const { c, cnt, pul } = ui, fk = fs(), T = G.T;
  switch (k) {
    case 'capa': {
      const S = srcOf(b, 'capa');
      g.save(); g.lineCap = 'round';
      a.ps.forEach((p, i) => {
        if (p.dead) return;
        g.globalAlpha = .45 + .35 * pul; dashed(8, 9, -T * 40); promArc(S.x, S.y, p.x, p.y, i % 2 ? 1 : -1, 1, c, 1.2 * fk, T); solid(); g.globalAlpha = 1;
        g.fillStyle = hexA(c, .08 + .06 * pul); disc(p.x, p.y, aroundR(p, fk) * PROM.r);
        g.strokeStyle = hexA(c, .6 + .3 * pul); g.lineWidth = 3; dashed(10, 7, T * 30); ring(p.x, p.y, aroundR(p, fk) * PROM.r); solid();
      });
      g.restore(); cnt(a.ps[0].x, a.ps[0].y); break;
    }
    case 'capb': {
      const S = srcOf(b, 'capb'), s = G.ship, an = Math.atan2(s.y - S.y, s.x - S.x), L = 140 * fk;
      g.strokeStyle = hexA(c, .55 + .35 * pul); g.lineWidth = 2;
      for (const d of [-NEEDLE.spread, 0, NEEDLE.spread]) { dashed(4, 6, -T * 90); line(S.x, S.y, S.x + Math.cos(an + d) * L, S.y + Math.sin(an + d) * L); }
      solid(); g.strokeStyle = hexA('#ffffff', .4 + .4 * pul); ring(S.x, S.y, (S.r || 20) + 8 * fk + pul * 6 * fk);
      cnt(S.x, S.y + (S.r || 20) + 34 * fk); break;
    }
    case 'roche':
      a.ps.forEach((p, i) => {
        if (p.dead) return; const sg = i ? -a.sg : a.sg, ct = rocheCtl(b, p, sg, T);
        g.strokeStyle = hexA(c, .4 + .3 * pul); g.lineWidth = ROCHE.band * fk * 1.2; dashed(3, 14, -T * 60); g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(ct.x, ct.y, p.x, p.y); g.stroke(); solid();
        g.strokeStyle = hexA('#ff8a6a', .5 + .3 * pul); g.lineWidth = 3; dashed(7, 6, T * 30); ring(p.x, p.y, aroundR(p, fk) * 1.15); solid();
      });
      cnt(b.x, b.y + b.hr + 60 * fk); break;
    case 'dance': {
      if (a.p1 === a.p2 || a.p1.dead || a.p2.dead) break;
      const cx = (a.p1.x + a.p2.x) / 2, cy = (a.p1.y + a.p2.y) / 2, D = Math.hypot(a.p1.x - cx, a.p1.y - cy);
      g.strokeStyle = hexA(c, .45 + .35 * pul); g.lineWidth = 2.5; dashed(6, 8, -T * 50); ring(cx, cy, D); solid();
      g.strokeStyle = hexA('#ff6a4a', .35 + .3 * pul); g.lineWidth = 2; ring(cx, cy, 125 * fk * .9);
      for (const p of [a.p1, a.p2]) { g.strokeStyle = hexA(c, .7 + .3 * pul); g.lineWidth = 3; ring(p.x, p.y, p.R + 8 * fk); }
      cnt(cx, cy); break;
    }
  }
}
