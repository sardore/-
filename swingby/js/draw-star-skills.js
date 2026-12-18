/* 항성 보스 장치형 패턴의 그리기: 발동 후(starDraw)와 예고(starDrawTele). 장치는 star-skills.js, draw-boss.js 가 부른다 */
import { G, g } from './state.js';
import { PI, TAU, clamp, hexA } from './util.js';
import { outK } from './boss-attacks.js';
import { disc, ring, line, dashed, solid } from './gfx.js';
import { fs, arenaK } from './stats.js';
import { viewTop, viewBot } from './camera.js';
import { trickDraw, trickDrawTele } from './draw-star-tricks.js';
import { DEEP } from './star-deep.js';
import { deepDraw, deepDrawTele } from './draw-star-deep.js';
import { DANCE_SET } from './star-dance.js';
import { danceDraw, danceDrawTele } from './draw-star-dance.js';
import { glintPath } from './draw-fx2.js';
import { BLUE, CAGE, DUET, ECLIPSE_END, EJECTA, FENCE, GOLD, LIGHT, STOMP, TAIL, TIDE, WHEEL, aroundR, base, cageR, cageV, duetSplit, heartBurns, heartR, live, tailW } from './star-skills.js';

/* ---------- 그리기: 발동 후 ---------- */
export function starDraw(h) {
  const fk = fs(), T = G.T, b = G.boss;
  switch (h.k) {
    case 's_duet': { // 빛깔마다 은은한 테두리, 다음 박자에 터질 무리에는 조여 드는 고리(발구르기와 같은 읽기)
      if (h.done >= h.n) break;
      const nx = h.done % 2, u = (DUET.first + h.done * h.gap - h.t) / DUET.appr, s = G.ship;
      h.ps.forEach((p, i) => {
        if (p.dead) return;
        const gi = h.grp[i], col = gi ? BLUE : GOLD, r = aroundR(p, fk), next = gi === nx;
        g.fillStyle = hexA(col, next ? .06 + .16 * clamp(1 - u, 0, 1) : .05); disc(p.x, p.y, r);
        g.strokeStyle = hexA(col, next ? .55 : .3); g.lineWidth = next ? 2.5 : 1.5; dashed(5, 6, T * 20 * (gi ? 1 : -1)); ring(p.x, p.y, r); solid();
        if (next && u > 0 && u <= 1) { const on = s.mode === 'orb' && s.p === p; g.strokeStyle = hexA(on ? '#ff5040' : col, .25 + .7 * (1 - u)); g.lineWidth = 2 + 3 * (1 - u); ring(p.x, p.y, r + u * 90 * fk); }
      });
      if (b) beatDots(b, h.n, h.done);
      break;
    }
    case 's_comet': {
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const lit = h.lit ? 1 : .22;   // 꼬리는 맥동한다: 밝을 때만 다치게 한다
      for (let i = 1; i < h.trail.length; i++) {
        const q0 = h.trail[i - 1], q = h.trail[i], k = 1 - q.t / TAIL.life; if (Math.hypot(q.x - q0.x, q.y - q0.y) > 60 * fk) continue;   // 두 번째 길의 첫 점과는 잇지 않는다
        g.strokeStyle = hexA(h.col, .4 * k * lit); g.lineWidth = tailW(q, fk) * (h.lit ? 1.25 : .8); line(q0.x, q0.y, q.x, q.y);
        g.strokeStyle = 'rgba(255,240,245,' + (.75 * k * lit) + ')'; g.lineWidth = tailW(q, fk) * .3; line(q0.x, q0.y, q.x, q.y);
      }
      const gl = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, 34 * fk); gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(.4, hexA(h.col, .8)); gl.addColorStop(1, hexA(h.col, 0));
      g.fillStyle = gl; disc(h.x, h.y, 34 * fk); g.restore(); break;
    }
    case 's_wings': for (const q of h.fs) { // 깃털
      g.save(); g.translate(q.x, q.y); g.rotate(Math.sin(q.t * 3 + q.ph) * .6 + PI / 2);
      g.fillStyle = 'rgba(235,250,255,.9)'; g.beginPath(); g.ellipse(0, 0, 13 * fk, 4.5 * fk, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(120,190,230,.9)'; g.lineWidth = 1.2; line(-13 * fk, 0, 13 * fk, 0); g.restore();
    } break;
    case 's_eclipse': {
      darkView(.84 * h.dark * (h.turns > 0 ? 1 : 0), 80, 200, '3,3,14');
      const og = g.createRadialGradient(h.x - 8 * fk, h.y - 8 * fk, 2, h.x, h.y, 28 * fk); og.addColorStop(0, '#3a3450'); og.addColorStop(1, '#07060f');
      g.fillStyle = og; disc(h.x, h.y, 28 * fk); g.strokeStyle = hexA(h.col, .55 + .3 * Math.sin(T * 5)); g.lineWidth = 2; ring(h.x, h.y, 29 * fk); break;
    }
    case 's_eclipse_end': {   // 식이 걷힌다: 어둠이 기체에서 바깥으로 밀려나고, 짝별 가장자리에 다이아몬드 반지 빛이 터진 뒤 짝별이 줄어들며 사라진다
      const E = ECLIPSE_END, e = clamp(h.t / E.dur, 0, 1), pe = clamp(h.t / E.pop, 0, 1), sh = clamp((h.t - E.pop) / .35, 0, 1);
      darkView(.84 * h.dark * (1 - e) * (1 - e), 80 + 700 * e * e, 200 + 1100 * e * e, '3,3,14');
      const r = 28 * fk * (1 - sh), bx = h.x - 20 * fk, by = h.y - 20 * fk, bead = pe * (1 - clamp((h.t - E.pop) / .6, 0, 1));
      g.save(); g.globalCompositeOperation = 'lighter';
      const halo = g.createRadialGradient(h.x, h.y, r, h.x, h.y, r + (30 + 60 * e) * fk); halo.addColorStop(0, 'rgba(230,235,255,' + .6 * (1 - e) + ')'); halo.addColorStop(1, hexA(h.col, 0));   // 가려졌던 빛이 짝별 둘레로 새어 나온다
      g.fillStyle = halo; disc(h.x, h.y, r + (30 + 60 * e) * fk);
      if (bead > 0) {   // 반지의 보석: 가장자리 한 점이 눈부시게 빛나고 네 갈래 빛살이 뻗는다
        const bg = g.createRadialGradient(bx, by, 0, bx, by, 26 * fk * bead); bg.addColorStop(0, 'rgba(255,255,255,' + bead + ')'); bg.addColorStop(1, 'rgba(220,230,255,0)');
        g.fillStyle = bg; disc(bx, by, 26 * fk * bead);
        g.fillStyle = 'rgba(255,255,255,' + bead + ')'; g.beginPath(); glintPath(bx, by, 46 * fk * bead, 3 * fk * bead, .3); g.fill();
      }
      g.restore();
      if (r > .5) { g.globalAlpha = 1 - sh; const og = g.createRadialGradient(h.x - 8 * fk, h.y - 8 * fk, 2, h.x, h.y, r); og.addColorStop(0, '#3a3450'); og.addColorStop(1, '#07060f'); g.fillStyle = og; disc(h.x, h.y, r); g.globalAlpha = 1; }
      g.strokeStyle = 'rgba(240,244,255,' + .9 * (1 - e) + ')'; g.lineWidth = 2 + 2 * pe; ring(h.x, h.y, r + 1 + 50 * fk * sh);   // 밝아지는 테두리가 퍼지며 옅어진다
      break;
    }
    case 's_soot': for (const c of h.cl) if (!c.landed && h.t >= c.at) sootPuff(c.x, c.y, 16 * fk, .85); break;
    case 's_sooted': { const p = h.p; if (p.dead) break; for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + T * .4; const o = 1 + outK(h) * .8; sootPuff(p.x + Math.cos(an) * p.R * .7 * o, p.y + Math.sin(an) * p.R * .7 * o, p.R * .42 * o, .75); } break; }   // 끝날 때는 부풀며 흩어진다
    case 's_wheel': { // 나선 먼지 팔: 넓게 번진 먼지 · 짙은 띠 · 가는 빛줄기 · 먼지 알갱이. 행성 둘레(틈)에서는 끊긴다
      const on = h.t > WHEEL.from - .1 && h.t < WHEEL.from + WHEEL.dur, fade = clamp((WHEEL.from + WHEEL.dur + .5 - h.t) / .5, 0, 1), c = Math.cos(h.rot), sn = Math.sin(h.rot);
      const W = q => ({ x: h.cx + q.x * c - q.y * sn, y: h.cy + q.x * sn + q.y * c });
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const arm of h.arms) {
        const runs = []; let cur = [];
        for (const q of arm) { if (q.gap) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(W(q)); }
        if (cur.length > 1) runs.push(cur);
        const layers = on ? [[WHEEL.band * 3.2, hexA(h.col, .1 * fade)], [WHEEL.band * 1.4, hexA(h.col, .3 * fade)], [WHEEL.band * .3, 'rgba(255,240,215,' + .85 * fade + ')']] : [[2, hexA(h.col, .25 + .35 * h.t / WHEEL.from)]];
        if (on) {   // 틈 구간도 옅은 점선으로 이어 나선 한 줄로 읽히게 한다(닿아도 다치지 않는 곳)
          g.strokeStyle = hexA(h.col, .22 * fade); g.lineWidth = 2 * fk; dashed(2 * fk, 7 * fk, 0);
          g.beginPath(); arm.forEach((q, i) => { const p = W(q); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }); g.stroke(); solid();
        } else dashed(8, 8, -T * 30);
        for (const [w, col] of layers) { g.strokeStyle = col; g.lineWidth = w * (on ? fk : 1); for (const run of runs) { g.beginPath(); run.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); } }
        solid();
        if (on) arm.forEach((q, i) => { if (q.gap || i % 2) return; const p = W(q), j = Math.sin(i * 12.9898) * 43758.5; g.fillStyle = 'rgba(255,' + (190 + (j % 40 | 0)) + ',140,' + .5 * fade + ')'; disc(p.x + Math.sin(i + T * 2) * 5 * fk, p.y + Math.cos(i * 1.7 + T * 2) * 5 * fk, 1.6 * fk); });
      }
      const gl = g.createRadialGradient(h.cx, h.cy, 0, h.cx, h.cy, 34 * fk); gl.addColorStop(0, 'rgba(255,255,255,' + .9 * fade + ')'); gl.addColorStop(.4, hexA(h.col, .5 * fade)); gl.addColorStop(1, hexA(h.col, 0));
      g.fillStyle = gl; disc(h.cx, h.cy, 34 * fk); g.restore();
      break;
    }
    case 's_crystal': { const p = h.p; if (p.dead) break; crystal(p, h.born, h.turns); break; }
    case 's_shot': {
      if (h.kind === 'sister') {
        const s = G.ship;
        if (h.go < 0 && h.t > h.wait - .45) { g.strokeStyle = hexA(h.col, .6); g.lineWidth = 2; dashed(6, 6, -T * 40); line(h.x, h.y, s.x, s.y); solid(); }
        const gl = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r * 2.6); gl.addColorStop(0, '#fff'); gl.addColorStop(.35, hexA(h.col, .8)); gl.addColorStop(1, hexA(h.col, 0));
        g.fillStyle = gl; disc(h.x, h.y, h.r * 2.6);
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; line(h.x - h.r * 1.8, h.y, h.x + h.r * 1.8, h.y); line(h.x, h.y - h.r * 1.8, h.x, h.y + h.r * 1.8);
      } else if (h.kind === 'spit') { // 뱉은 덩어리
        const gl = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r * 2.2); gl.addColorStop(0, 'rgba(255,255,240,.95)'); gl.addColorStop(.3, hexA(h.col, .9)); gl.addColorStop(1, hexA(h.col, 0));
        g.fillStyle = gl; disc(h.x, h.y, h.r * 2.2);
        g.strokeStyle = hexA(h.col, .5); g.lineWidth = h.r; g.lineCap = 'round'; line(h.x, h.y, h.x - h.vx * .06, h.y - h.vy * .06);
      } else { // 석류석 파편
        g.save(); g.translate(h.x, h.y); g.rotate(h.ang + h.t * 9); g.fillStyle = '#ff6a88'; g.beginPath(); g.moveTo(h.r * 1.4, 0); g.lineTo(0, h.r * .6); g.lineTo(-h.r * 1.1, 0); g.lineTo(0, -h.r * .6); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,230,240,.9)'; g.lineWidth = 1.2; g.stroke(); g.restore();
      }
      break;
    }
    case 's_tide': {
      if (h.boom) break;
      const p1 = h.p1, p2 = h.p2, f = Math.min(1, h.t / TIDE.dur);
      g.strokeStyle = hexA(h.col, .4 + .5 * f); g.lineWidth = 2 + 4 * f; dashed(10, 8, -T * 60); line(p1.x, p1.y, p2.x, p2.y); solid();
      g.fillStyle = hexA(h.col, .08 + .22 * f); disc(h.mx, h.my, TIDE.r * fk); g.strokeStyle = hexA('#ffffff', .4 + .5 * f); g.lineWidth = 2; ring(h.mx, h.my, TIDE.r * fk);
      break;
    }
    case 's_light': {
      if (!b) break;
      const k = h.t - LIGHT.from, L = 1100 * arenaK();
      if (k < 0) break;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const sg of [0, PI]) {
        const an = h.ang + sg, hf = LIGHT.half, gg = g.createLinearGradient(b.x, b.y, b.x + Math.cos(an) * L, b.y + Math.sin(an) * L);
        gg.addColorStop(0, h.on ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.25)'); gg.addColorStop(1, hexA(h.col, h.on ? .25 : .04));
        g.fillStyle = gg; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, L, an - hf, an + hf); g.closePath(); g.fill();
        if (!h.on) { g.strokeStyle = hexA(h.col, .45); g.lineWidth = 1.2; dashed(6, 8, -T * 40); line(b.x, b.y, b.x + Math.cos(an) * L, b.y + Math.sin(an) * L); solid(); }
      }
      g.restore(); break;
    }
    case 's_suck': {
      if (!b) break;
      for (const q of h.ps) {
        if (q.eaten) continue;
        const p = q.p; g.save(); g.globalCompositeOperation = 'lighter';
        const gg = g.createLinearGradient(p.x, p.y, b.x, b.y); gg.addColorStop(0, hexA(h.col, .5)); gg.addColorStop(1, hexA('#ffffff', .1));
        g.strokeStyle = gg; g.lineWidth = p.R * 1.4; g.lineCap = 'round'; line(p.x, p.y, b.x, b.y); g.restore();
        g.strokeStyle = hexA(h.col, .8); g.lineWidth = 2.5; ring(p.x, p.y, p.R + 8 * fk);
      }
      break;
    }
    case 's_fence': {
      const armed = h.t >= FENCE.arm;
      for (const [p, q] of h.pairs) {
        if (p.dead || q.dead) continue;
        if (!armed) { g.strokeStyle = hexA(h.col, .5 + .5 * h.t / FENCE.arm); g.lineWidth = 3; dashed(6, 6, -T * 40); line(p.x, p.y, q.x, q.y); solid(); continue; }
        bolt(p.x, p.y, q.x, q.y, h.col, p.i * 7 + q.i);
      }
      break;
    }
    case 's_stomp': { // 다음 쿵까지 행성마다 고리가 조여 든다(리듬 게임의 다가오는 고리). 기체가 도는 행성은 붉게
      if (h.done >= h.n) break;
      const u = (STOMP.at + h.done * STOMP.gap - h.t) / STOMP.appr, s = G.ship, last = h.done === h.n - 1;   // 앞 박자는 예고: 고리를 옅게, 마지막 쾅만 진하고 붉게
      if (u <= 1 && u > 0) for (const p of live(G.planets)) {
        if (!last) { g.strokeStyle = hexA(h.col, .12 + .25 * (1 - u)); g.lineWidth = 1.5; ring(p.x, p.y, aroundR(p, fk) + u * 60 * fk); continue; }
        const on = s.mode === 'orb' && s.p === p, col = on ? '#ff5040' : h.col, r = aroundR(p, fk);
        g.strokeStyle = hexA(col, .2 + .7 * (1 - u)); g.lineWidth = 2 + 3 * (1 - u); ring(p.x, p.y, r + u * 90 * fk);
        g.strokeStyle = hexA(col, .35); g.lineWidth = 1.5; dashed(5, 6); ring(p.x, p.y, r); solid();
      }
      if (b) hoofBeats(b, h.n, h.done, h.col);
      break;
    }
    case 's_heart': {
      if (!b) break;
      const k = h.sq || 0, R = heartR(b);
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const q of h.ps) { // 핏줄: 심장에서 행성까지 굽이치는 선이 박동에 맞춰 굵어진다
        const p = q.p; if (p.dead) continue;
        const dx = p.x - b.x, dy = p.y - b.y, L = Math.hypot(dx, dy) || 1, w = Math.sin(T * 2 + p.i) * .22 * L;
        g.strokeStyle = hexA(h.col, .18 + .5 * k); g.lineWidth = (2 + 4 * k) * fk;
        g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(b.x + dx / 2 - dy / L * w, b.y + dy / 2 + dx / L * w, p.x, p.y); g.stroke();
      }
      const rr = b.hr + (R - b.hr) * k, gl = g.createRadialGradient(b.x, b.y, b.hr * .8, b.x, b.y, rr + 30 * fk);
      gl.addColorStop(0, hexA(h.col, .55 * k)); gl.addColorStop(.8, hexA(h.col, .3 * k)); gl.addColorStop(1, hexA(h.col, 0));
      g.fillStyle = gl; disc(b.x, b.y, rr + 30 * fk); g.restore();
      g.strokeStyle = hexA(h.col, .35); g.lineWidth = 1.5; dashed(6, 8, T * 20); ring(b.x, b.y, R); solid();
      for (const q of h.ps) if (!q.p.dead && heartBurns(q.p, q.home, b, fk)) { const p = q.p; g.strokeStyle = hexA('#ff3a3a', .5 + .4 * Math.sin(T * 10)); g.lineWidth = 3; dashed(4, 5, -T * 40); ring(p.x, p.y, p.R + 9 * fk); solid(); }
      break;
    }
    case 's_cage': {
      const p = h.p; if (p.dead) break;
      const r = cageR(h, fk), armed = h.t > CAGE.arm, vs = [0, 1, 2, 3, 4, 5, 6].map(i => cageV(h, r, i)), close = clamp((h.t - CAGE.arm) / CAGE.dur, 0, 1);
      g.fillStyle = hexA(h.col, .05 + .1 * close); g.beginPath(); vs.slice(0, 6).forEach((v, i) => i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y)); g.closePath(); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        if (i === h.gap) continue;
        const a1 = vs[i], a2 = vs[i + 1];
        if (!armed) { g.strokeStyle = hexA(h.col, .4 + .5 * h.t / CAGE.arm); g.lineWidth = 2; dashed(7, 6, -T * 40); line(a1.x, a1.y, a2.x, a2.y); solid(); continue; }
        for (const [w, c] of [[14, hexA(h.col, .18)], [6, hexA(h.col, .75)], [2, 'rgba(255,255,255,.95)']]) { g.strokeStyle = c; g.lineWidth = w * fk; line(a1.x, a1.y, a2.x, a2.y); }
      }
      for (let i = 0; i < 6; i++) { // 꼭짓점의 결정, 틈 양끝은 깜빡여서 출구를 알린다
        const v = vs[i], edge = i === h.gap || i === (h.gap + 1) % 6, rr = (edge ? 6 + 2 * Math.sin(T * 12) : 4) * fk;
        g.fillStyle = edge ? 'rgba(255,255,255,.95)' : hexA(h.col, .9);
        g.beginPath(); for (let j = 0; j < 4; j++) { const an = j * PI / 2 + h.rot; const x = v.x + Math.cos(an) * rr * (j % 2 ? .55 : 1.2), y = v.y + Math.sin(an) * rr * (j % 2 ? .55 : 1.2); j ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill();
      }
      g.restore();
      break;
    }
    case 's_rock': {
      const a = h.t > EJECTA.life - EJECTA.fade ? clamp((EJECTA.life - h.t) / EJECTA.fade, 0, 1) : 1;
      g.save(); g.globalAlpha = a;
      g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r * 2.4); gl.addColorStop(0, hexA(h.col, .5)); gl.addColorStop(1, hexA(h.col, 0)); g.fillStyle = gl; disc(h.x, h.y, h.r * 2.4);
      g.globalCompositeOperation = 'source-over'; g.translate(h.x, h.y); g.rotate(h.ang);
      const pts = []; for (let i = 0; i < 7; i++) { const hs = Math.sin(h.seed * 12.9 + i * 78.2) * 43758.5; pts.push([Math.cos(i * TAU / 7) * h.r * (.78 + .32 * (hs - Math.floor(hs))), Math.sin(i * TAU / 7) * h.r * (.78 + .32 * (hs - Math.floor(hs)))]); }
      const rg = g.createRadialGradient(-h.r * .25, -h.r * .25, 1, 0, 0, h.r * 1.1); rg.addColorStop(0, '#fff2c0'); rg.addColorStop(.35, '#ffb050'); rg.addColorStop(.75, h.col); rg.addColorStop(1, '#5a1608');
      g.fillStyle = rg; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,220,140,.85)'; g.lineWidth = 1.4; g.stroke();
      g.strokeStyle = 'rgba(90,20,6,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(pts[1][0] * .5, pts[1][1] * .5); g.lineTo(0, 0); g.lineTo(pts[4][0] * .55, pts[4][1] * .55); g.stroke();
      g.restore(); break;
    }
    default: trickDraw(h); deepDraw(h); danceDraw(h);
  }
}
/** 두 빛깔: 보스 아래에 남은 박자를 금빛·푸른빛 점으로 */
function beatDots(b, n, done) {
  const fk = fs(), y = b.y + b.hr + 30 * fk;
  for (let j = 0; j < n; j++) { const x = b.x + (j - (n - 1) / 2) * 18 * fk; g.fillStyle = j < done ? 'rgba(255,255,255,.2)' : hexA(j % 2 ? BLUE : GOLD, .95); disc(x, y, (j === done ? 6 : 4.5) * fk); }
}
/** 발구르기: 보스 아래에 남은 쿵 수를 발굽 모양으로 */
function hoofBeats(b, n, done, col) {
  const fk = fs(), y = b.y + b.hr + 30 * fk;
  for (let j = 0; j < n; j++) {
    const x = b.x + (j - (n - 1) / 2) * 22 * fk, used = j < done, big = j === n - 1;   // 마지막 발굽(쾅)만 크고 붉다
    g.strokeStyle = used ? 'rgba(255,255,255,.25)' : big ? '#ff5a3a' : hexA(col, .6); g.lineWidth = (big ? 4.5 : 3) * fk; g.lineCap = 'round';
    g.beginPath(); g.arc(x, y, (big ? 9 : 6) * fk, PI * .15, PI * .85, true); g.stroke();
  }
}
/** 기체 둘레(r0 까지 다 보이고 r1 부터 a 만큼 어둡다)만 보이게 화면을 덮는다(식·급감광) */
export function darkView(a, r0, r1, rgb) {
  if (a < .01) return;
  const s = G.ship, fk = fs(), top = viewTop() - 60, bot = viewBot() + 60;
  const gr = g.createRadialGradient(s.x, s.y, r0 * fk, s.x, s.y, r1 * fk); gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(1, 'rgba(' + rgb + ',' + a + ')');
  g.fillStyle = gr; g.fillRect(-G.w, top, G.w * 3, bot - top);
}
function sootPuff(x, y, r, a) {
  g.fillStyle = 'rgba(64,58,48,' + a + ')';
  for (const [dx, dy, k] of [[0, 0, 1], [-.7, .2, .7], [.7, .25, .75], [.1, -.55, .65]]) disc(x + dx * r, y + dy * r, r * k);
}
function crystal(p, born, turns) {
  const r = p.R * (1.05 + .25 * born), n = 6, rot = G.T * .3;
  g.save(); g.translate(p.x, p.y);
  g.fillStyle = 'rgba(255,90,130,' + (.25 + .15 * born) + ')'; g.strokeStyle = 'rgba(255,220,230,.9)'; g.lineWidth = 2;
  g.beginPath(); for (let i = 0; i < n; i++) { const an = rot + i * TAU / n, rr = i % 2 ? r * .86 : r; i ? g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : g.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(255,240,245,.5)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < n; i++) { const an = rot + i * TAU / n; g.moveTo(0, 0); g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.stroke();
  if (turns <= 1) { g.strokeStyle = 'rgba(255,255,255,' + (.5 + .5 * Math.sin(G.T * 14)) + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * .5, -r * .7); g.lineTo(r * .1, -r * .1); g.lineTo(-r * .2, r * .5); g.moveTo(r * .1, -r * .1); g.lineTo(r * .6, r * .2); g.stroke(); }
  g.restore();
}
function bolt(x1, y1, x2, y2, col, seed) {
  const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(4, Math.round(L / 18)), nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1), f = Math.floor(G.T * 24);
  const pts = [[x1, y1]];
  for (let i = 1; i < n; i++) { const r = Math.sin(i * 127.1 + f * 311.7 + seed * 74.7) * 43758.5453, o = ((r - Math.floor(r)) - .5) * 14; pts.push([x1 + (x2 - x1) * i / n + nx * o, y1 + (y2 - y1) * i / n + ny * o]); }
  pts.push([x2, y2]);
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
  for (const [w, c] of [[7, hexA(col, .35)], [2.5, 'rgba(255,240,255,.95)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }
  g.restore();
}

/* ---------- 그리기: 예고(drawTele 안에서 부른다) ---------- */
/** ui: drawTele 의 도우미 { c, shape(path), cnt(x,y,sz), warn(x,y,sz), gr, pul } */
export function starDrawTele(a, b, ui) {
  const { c, shape, cnt, warn, pul } = ui, fk = fs(), T = G.T, below = () => cnt(clamp(b.x, 24, G.w - 24), b.y + b.hr + 60 * fk);
  const mark = (p, r, col) => { g.strokeStyle = hexA(col, .7 + .3 * pul); g.lineWidth = 3.5; dashed(7, 6, -T * 30); ring(p.x, p.y, r); solid(); };
  switch (base(a.k)) {
    case 'duet': { const dv = duetSplit(a.o, G.planets); dv.ps.forEach((p, i) => { const col = dv.grp[i] ? BLUE : GOLD; g.fillStyle = hexA(col, .12); disc(p.x, p.y, aroundR(p, fk)); mark(p, aroundR(p, fk), col); }); beatDots(b, a.n, 0); below(); break; }
    case 'tail': {
      g.strokeStyle = hexA(c, .5 + .3 * pul); g.lineWidth = 3; dashed(10, 8, -T * 40 * a.dir); g.beginPath();
      for (const [y0, d, al] of [[a.y, a.dir, 1], [a.y2, -a.dir, .5]]) {   // 가는 길, 되돌아오는 길
        g.strokeStyle = hexA(c, (.5 + .3 * pul) * al); g.beginPath();
        for (let x = 0; x <= G.w; x += 8) { const t = (d > 0 ? x : G.w - x) / (TAIL.v * fk), y = y0 + Math.sin(t * 3) * TAIL.amp * fk; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      solid(); warn(a.dir > 0 ? 24 * fk : G.w - 24 * fk, a.y - 30 * fk, 22); cnt(a.dir > 0 ? 24 * fk : G.w - 24 * fk, a.y); break;
    }
    case 'wings': {
      const y = b.y + b.hr + 40 * fk;
      arrow(G.w / 2 + a.dir * 70 * fk, y, a.dir, c, pul); arrow(G.w / 2 - a.dir * 70 * fk, y + 34 * fk, -a.dir, '#ffffff', pul);   // 첫 날갯짓, 이어서 반대쪽
      below(); break;
    }
    case 'eclipse': g.fillStyle = 'rgba(4,4,16,' + (.12 + .1 * pul) + ')'; disc(b.x, b.y, b.hr * 2.2); below(); break;
    case 'soot': for (const p of a.ps) { if (p.dead) continue; mark(p, p.R + 10 * fk, '#c8c070'); sootPuff(p.x, p.y - p.R - 16 * fk, 7 * fk, .7); } below(); break;
    case 'pinwheel': {
      const r = 46 * fk, cy = a.cy; g.strokeStyle = hexA(c, .6 + .3 * pul); g.lineWidth = 3;
      g.beginPath(); g.arc(G.w / 2, cy, r, 0, a.dir > 0 ? PI * 1.5 : -PI * 1.5, a.dir < 0); g.stroke();
      const ea = a.dir > 0 ? PI * 1.5 : -PI * 1.5; g.fillStyle = hexA(c, .9); disc(G.w / 2 + Math.cos(ea) * r, cy + Math.sin(ea) * r, 5 * fk);
      cnt(G.w / 2, cy); break;
    }
    case 'facet': for (const p of a.ps) { if (p.dead) continue; shape(() => { g.beginPath(); for (let i = 0; i < 6; i++) { const an = i * TAU / 6, rr = (p.R + 14 * fk) * (i % 2 ? .9 : 1.05); i ? g.lineTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr) : g.moveTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); } g.closePath(); }); warn(p.x, p.y - p.R - 18 * fk, 18); } if (a.ps[0]) cnt(a.ps[0].x, a.ps[0].y + a.ps[0].R + 22 * fk); break;
    case 'seven': for (let i = 0; i < a.n; i++) { const an = PI * (.12 + .76 * i / (a.n - 1)), r = b.hr + 62 * fk; g.fillStyle = hexA(c, .35 + .3 * pul); disc(b.x + Math.cos(an) * r, b.y + Math.sin(an) * r * .8, 6 * fk); } below(); break;
    case 'tide': {
      const p1 = a.p1, p2 = a.p2; if (p1 === p2) break;
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      g.strokeStyle = hexA(c, .75 + .25 * pul); g.lineWidth = 4; dashed(10, 7, -T * 30); line(p1.x, p1.y, p2.x, p2.y); solid();
      mark(p1, p1.R + 10 * fk, c); mark(p2, p2.R + 10 * fk, c);
      shape(() => { g.beginPath(); g.arc(mx, my, TIDE.r * fk, 0, TAU); }); cnt(mx, my); break;
    }
    case 'lighthouse': {
      const an = PI / 2 - a.dir * 1.35, L = 260 * fk; g.strokeStyle = hexA(c, .55 + .3 * pul); g.lineWidth = 2; dashed(8, 7, -T * 30); line(b.x, b.y, b.x + Math.cos(an) * L, b.y + Math.sin(an) * L); solid();
      g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, b.hr + 40 * fk, an, an + a.dir * 1.2, a.dir < 0); g.stroke(); below(); break;
    }
    case 'stream': for (const p of a.ps) { if (p.dead) continue; g.strokeStyle = hexA(c, .45 + .3 * pul); g.lineWidth = 3; dashed(10, 8, T * 50); line(p.x, p.y, b.x, b.y); solid(); mark(p, p.R + 12 * fk, c); warn(p.x, p.y - p.R - 20 * fk, 20); cnt(p.x, p.y + p.R + 22 * fk); } break;
    case 'storm': for (const [p, q] of a.pairs) { g.strokeStyle = hexA(c, .65 + .3 * pul); g.lineWidth = 3; dashed(6, 6, -T * 40); line(p.x, p.y, q.x, q.y); solid(); } if (a.pairs[0]) cnt((a.pairs[0][0].x + a.pairs[0][1].x) / 2, (a.pairs[0][0].y + a.pairs[0][1].y) / 2); break;
    case 'stomp': for (const p of live(G.planets)) { g.strokeStyle = hexA(c, .3 + .3 * pul); g.lineWidth = 2; dashed(5, 6, -T * 20); ring(p.x, p.y, aroundR(p, fk)); solid(); } hoofBeats(b, a.n, 0, c); cnt(b.x, b.y + b.hr + 62 * fk); break;
    case 'heart': {
      const R = heartR(b); g.fillStyle = hexA(c, .06 + .06 * pul); disc(b.x, b.y, R); g.strokeStyle = hexA(c, .6 + .3 * pul); g.lineWidth = 2.5; dashed(8, 7, -T * 30); ring(b.x, b.y, R); solid();
      for (const p of live(G.planets)) {
        g.strokeStyle = hexA(c, .25 + .2 * pul); g.lineWidth = 1.5; dashed(4, 7, T * 40); line(b.x, b.y, p.x, p.y); solid();
        if (heartBurns(p, p, b, fk)) { mark(p, p.R + 10 * fk, '#ff3a3a'); warn(p.x, p.y - p.R - 20 * fk, 18); }
      }
      below(); break;
    }
    case 'cage': {
      const p = a.ps[0]; if (p.dead) break;
      const r = p.cap + CAGE.pad * fk; g.strokeStyle = hexA(c, .55 + .35 * pul); g.lineWidth = 3; dashed(8, 6, -T * 30);
      for (let i = 0; i < 6; i++) { if (i === a.gap) continue; const a1 = i * TAU / 6 + T * .3 * a.dir, a2 = a1 + TAU / 6; line(p.x + Math.cos(a1) * r, p.y + Math.sin(a1) * r, p.x + Math.cos(a2) * r, p.y + Math.sin(a2) * r); }
      solid(); warn(p.x, p.y - r - 16 * fk, 20); cnt(p.x, p.y + r + 22 * fk); break;
    }
    case 'ejecta': for (const sd of [-1, 1]) {
      g.strokeStyle = hexA(c, .55 + .35 * pul); g.lineWidth = 3; dashed(9, 7, -T * 40);
      g.beginPath(); g.arc(b.x, b.y, b.hr + 50 * fk, PI / 2 + sd * .45, PI / 2 + sd * 1.25, sd < 0); g.stroke(); solid();
      const an = PI / 2 + sd * 1.25, r = b.hr + 50 * fk; g.fillStyle = hexA(c, .9); disc(b.x + Math.cos(an) * r, b.y + Math.sin(an) * r, 5 * fk);
    } below(); break;
    default: if (DANCE_SET.has(base(a.k))) danceDrawTele(a, base(a.k), b, ui); else if (DEEP.has(base(a.k))) deepDrawTele(a, base(a.k), b, ui); else trickDrawTele(a, base(a.k), b, ui);
  }
}
/** 날갯짓 방향 화살표 */
function arrow(x, y, dir, col, pul) {
  const fk = fs(), w = 46 * fk;
  g.fillStyle = hexA(col, .55 + .35 * pul);
  g.beginPath(); g.moveTo(x + dir * w * .5, y); g.lineTo(x - dir * w * .1, y - 14 * fk); g.lineTo(x - dir * w * .1, y - 6 * fk); g.lineTo(x - dir * w * .5, y - 6 * fk); g.lineTo(x - dir * w * .5, y + 6 * fk); g.lineTo(x - dir * w * .1, y + 6 * fk); g.lineTo(x - dir * w * .1, y + 14 * fk); g.closePath(); g.fill();
}
