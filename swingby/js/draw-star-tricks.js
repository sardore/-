/* 항성 보스 패턴 2부(star-tricks.js)의 그리기: 발동 후(trickDraw)와 예고(trickDrawTele). draw-star-skills.js 가 부른다 */
import { G, g } from './state.js';
import { TAU, clamp, hexA, dist } from './util.js';
import { outK } from './boss-attacks.js';
import { fs } from './stats.js';
import { shipPlanet, aroundR } from './star-skills.js';
import { darkView } from './draw-star-skills.js';
import { disc, ring, line, dashed, solid } from './gfx.js';
import { goalMark } from './draw-goal.js';
import { FADE, GUIDE, STAR4, STRAIL, THROB, WARDEN, wardenHome, trailRs } from './star-tricks.js';

/* ---------- 그리기: 발동 후 ---------- */
export function trickDraw(h) {
  const fk = fs(), T = G.T, b = G.boss;
  switch (h.k) {
    case 's_fade': { const o = outK(h), w = 1 + 6 * o * o; darkView(FADE.a * h.dark, FADE.r0 * w, FADE.r1 * w, '8,6,3'); break; }   // 기체 바로 둘레만 보인다. 끝날 때는 보이는 둘레가 넓어지며 걷힌다
    case 's_throb': {
      if (!b) break;
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const q of h.rings) {
        const a0 = q.ang + q.open / 2, a1 = q.ang - q.open / 2 + TAU, bw = THROB.band * fk;
        for (const [w, c] of [[bw * 2.2, hexA(h.col, .12)], [bw, hexA(h.col, .45)], [bw * .32, 'rgba(255,235,240,.95)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(b.x, b.y, q.r, a0, a1); g.stroke(); }
        g.strokeStyle = hexA(h.col, .25); g.lineWidth = 1.5; g.beginPath(); g.arc(b.x, b.y, q.r - bw * 1.4, a0, a1); g.stroke();   // 안쪽 메아리
        g.fillStyle = '#fff'; for (const an of [a0, a1]) STAR4(b.x + Math.cos(an) * q.r, b.y + Math.sin(an) * q.r, bw * .7, T * 3);   // 틈 양끝
      }
      g.restore();
      const q = h.rings.find(r => r.p && !r.p.dead && r.r < dist(b, r.p)); // 다음에 지나갈 고리가 가리키는 행성
      if (q) {
        const p = q.p, gl = g.createLinearGradient(b.x, b.y, p.x, p.y); gl.addColorStop(0, hexA(h.col, 0)); gl.addColorStop(1, hexA(h.col, .28));
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = gl; g.lineWidth = 2 * aroundR(p, fk) * .6; line(b.x, b.y, p.x, p.y); g.restore();
        g.strokeStyle = hexA('#ffffff', .6 + .3 * Math.sin(T * 8)); g.lineWidth = 2.5; dashed(6, 5, -T * 40); ring(p.x, p.y, p.cap); solid();
      }
      break;
    }
    case 's_warden': {
      const p = h.p; if (p.dead) break;
      const live2 = h.mv <= 0 && h.arm <= 0, a = live2 ? 1 : .45;
      g.strokeStyle = hexA(h.col, .22 * a); g.lineWidth = 1.5; dashed(4, 7, T * 30 * h.dir); ring(p.x, p.y, h.rr); solid();
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      h.moons.forEach((m, i) => {
        if (h.mv <= 0) for (let j = 1; j <= 8; j++) { const an = m.an + h.dir * j * .07; g.fillStyle = hexA(h.col, .35 * a * (1 - j / 9)); disc(p.x + Math.cos(an) * h.rr, p.y + Math.sin(an) * h.rr, WARDEN.r * fk * (1 - j / 12)); }   // 뒤로 남는 꼬리
        const gl = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, WARDEN.r * fk * 2.6); gl.addColorStop(0, 'rgba(255,250,220,' + a + ')'); gl.addColorStop(.35, hexA(h.col, .85 * a)); gl.addColorStop(1, hexA(h.col, 0));
        g.fillStyle = gl; disc(m.x, m.y, WARDEN.r * fk * 2.6);
        g.fillStyle = 'rgba(255,255,255,' + a + ')'; STAR4(m.x, m.y, WARDEN.r * fk * 1.1, T * 4 + i);
      });
      g.restore(); break;
    }
    case 's_trail': {
      if (!b) break;
      const on = h.t > STRAIL.arm, fade = clamp((STRAIL.arm + STRAIL.dur + .5 - h.t) / .5, 0, 1), bw = STRAIL.band * fk;
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const q of h.rings) {
        const a0 = q.g + h.gap / 2, a1 = q.g - h.gap / 2 + TAU;
        if (!on) { g.strokeStyle = hexA(h.col, .25 + .4 * h.t / STRAIL.arm); g.lineWidth = 2; dashed(10, 8, -T * 40 * Math.sign(q.w)); g.beginPath(); g.arc(b.x, b.y, q.r, a0, a1); g.stroke(); solid(); continue; }
        for (let j = -3; j <= 3; j++) {   // 노출 사진의 별 궤적처럼 가는 줄 여러 개
          const rr = q.r + j * bw / 6, al = (.22 + .55 * (1 - Math.abs(j) / 3.5)) * fade;
          g.strokeStyle = j ? hexA(h.col, al) : 'rgba(255,255,245,' + .95 * fade + ')'; g.lineWidth = j ? 1.2 : 2.2;
          g.beginPath(); g.arc(b.x, b.y, rr, a0 + Math.abs(j) * .01, a1 - Math.abs(j) * .01); g.stroke();
        }
        g.strokeStyle = hexA(h.col, .1 * fade); g.lineWidth = bw * 2.6; g.beginPath(); g.arc(b.x, b.y, q.r, a0, a1); g.stroke();
        g.fillStyle = 'rgba(255,255,255,' + fade + ')'; for (const an of [a0, a1]) STAR4(b.x + Math.cos(an) * q.r, b.y + Math.sin(an) * q.r, bw * 1.1, T * 2);
      }
      g.restore(); break;
    }
    case 's_guide': {
      const p = h.p; if (p.dead) break;
      const f = clamp(h.t / h.fuse, 0, 1), safe = aroundR(p, fk) + GUIDE.safe * fk;
      if (h.boom < 0) {
        // 아레나가 점점 별빛으로 차오르고, 길잡이 행성 둘레만 비어 있다
        const top = G.arenaTop, bot = G.arenaBot, gr = g.createRadialGradient(p.x, p.y, safe * .9, p.x, p.y, safe + 260 * fk);
        gr.addColorStop(0, 'rgba(255,246,208,0)'); gr.addColorStop(1, 'rgba(255,246,208,' + (.04 + .2 * f * f) + ')');
        g.fillStyle = gr; g.fillRect(-G.w, top, G.w * 3, bot - top);
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const [w, al] of [[p.R * 1.3, .12], [p.R * .6, .22], [p.R * .18, .5]]) {   // 위에서 내리는 별빛 기둥: 가운데가 밝고 가장자리는 번진다
          const pg = g.createLinearGradient(p.x - w, 0, p.x + w, 0); pg.addColorStop(0, hexA(h.col, 0)); pg.addColorStop(.5, hexA(h.col, al * (.6 + .4 * f))); pg.addColorStop(1, hexA(h.col, 0));
          g.fillStyle = pg; g.fillRect(p.x - w, top, w * 2, p.y - top);
        }
        for (let i = 0; i < 6; i++) { const k = (T * .6 + i / 6) % 1; g.fillStyle = 'rgba(255,255,240,' + (1 - k) * .8 + ')'; disc(p.x + Math.sin(i * 2.3 + T) * p.R * .4, top + (p.y - top) * k, 2 * fk); }   // 내려오는 별가루
        g.restore();
        g.strokeStyle = hexA('#ffffff', .5 + .5 * f); g.lineWidth = 2 + 3 * f; ring(p.x, p.y, safe + (1 - f) * 160 * fk);   // 조여 드는 고리 = 남은 시간
        g.strokeStyle = hexA(h.col, .8); g.lineWidth = 2; dashed(6, 5, -T * 30); ring(p.x, p.y, safe); solid();
        goalMark(p, '#ffc83a', '#ffffff');   // 가야 할 행성: 베텔게우스 탈출의 목적지 표시와 같은 것(화살표는 별빛 기둥 위에서도 보이게 짙은 금빛)
      } else {
        const k = (h.t - h.boom) / .7, R = (1 - Math.pow(1 - k, 3)) * 1400 * fk;
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,248,220,' + (1 - k) + ')'; g.lineWidth = 30 * fk * (1 - k) + 2; ring(b ? b.x : p.x, b ? b.y : p.y, R); g.restore();
      }
      break;
    }
  }
}

/* ---------- 그리기: 예고 ---------- */
export function trickDrawTele(a, k, b, ui) {
  const { c, cnt, pul } = ui, fk = fs(), T = G.T;
  switch (k) {
    case 'fade': g.fillStyle = 'rgba(8,6,4,' + (.25 + .15 * pul) + ')'; disc(b.x, b.y, b.hr * 1.6); g.strokeStyle = hexA(c, .6 + .3 * pul); g.lineWidth = 2; dashed(4, 6, T * 20); ring(b.x, b.y, b.hr * 1.6); solid(); cnt(b.x, b.y + b.hr + 60 * fk); break;
    case 'throb': for (let i = 0; i < a.n; i++) { g.strokeStyle = hexA(c, (.55 - i * .14) * (.6 + .4 * pul)); g.lineWidth = 3 - i * .6; dashed(9, 7, -T * 30); ring(b.x, b.y, b.hr + (34 + i * 26) * fk + pul * 6 * fk); solid(); } cnt(b.x, b.y + b.hr + 120 * fk); break;
    case 'warden': {
      const p = wardenHome(), rr = p && (p === shipPlanet() ? G.ship.r : (p.R + p.cap) / 2);   // 발동 때 붙을 행성·반지름(star-tricks.js anchorWarden)
      if (p) { g.strokeStyle = hexA(c, .4 + .3 * pul); g.lineWidth = 2; dashed(5, 6, T * 30); ring(p.x, p.y, rr); solid(); for (let i = 0; i < a.n; i++) { const an = T * 2 + i * TAU / a.n; g.fillStyle = hexA(c, .6 + .3 * pul); disc(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr, 5 * fk); } }
      cnt(b.x, b.y + b.hr + 60 * fk); break;
    }
    case 'startrail': for (const r of trailRs(a, b)) { g.strokeStyle = hexA(c, .18 + .2 * pul); g.lineWidth = 1.5; dashed(4, 10, T * 20 * a.sg); ring(b.x, b.y, r); solid(); } cnt(b.x, b.y + b.hr + 60 * fk); break;
    case 'guide': g.fillStyle = hexA('#ffffff', .7 + .3 * pul); STAR4(b.x, b.y + b.hr + 34 * fk, 12 * fk, T * 2); cnt(b.x, b.y + b.hr + 66 * fk); break;
  }
}
