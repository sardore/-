/* 항성 보스 패턴 3부(star-deep.js)의 그리기: 발동 후(deepDraw)와 예고(deepDrawTele). draw-star-skills.js 가 부른다 */
import { G, g } from './state.js';
import { PI, TAU, clamp, hexA } from './util.js';
import { fs } from './stats.js';
import { disc, ring, line, dashed, solid } from './gfx.js';
import { BEADS, GALE, GW, RAGE, ROLL, SHELL, SSTAR, beadAt, lobes, sA, sPos } from './star-deep.js';
import { glintPath } from './draw-fx2.js';

/* ---------- 그리기: 발동 후 ---------- */
export function deepDraw(h) {
  const fk = fs(), T = G.T, b = G.boss;
  switch (h.k) {
    case 's_roll': if (h.t >= h.wait) drawRoller(h, fk, T); break;
    case 's_shell': {
      if (!b) break;
      const bw = SHELL.band * fk;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const q of h.rings) {
        const gr = g.createRadialGradient(b.x, b.y, Math.max(0, q.r - bw * 1.4), b.x, b.y, q.r + bw * .9);   // 안쪽 청록 → 바깥 붉은 테(고리 성운의 빛깔)
        gr.addColorStop(0, 'rgba(80,255,220,0)'); gr.addColorStop(.45, 'rgba(90,255,220,.3)'); gr.addColorStop(.75, hexA(h.col, .55)); gr.addColorStop(.9, 'rgba(255,110,90,.45)'); gr.addColorStop(1, 'rgba(255,90,80,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, q.r + bw * .9, 0, TAU); g.arc(b.x, b.y, Math.max(0, q.r - bw * 1.4), 0, TAU, true); g.fill();
        g.strokeStyle = 'rgba(255,240,235,.8)'; g.lineWidth = 2; ring(b.x, b.y, q.r);
        g.strokeStyle = 'rgba(255,160,140,.35)'; g.lineWidth = 1;   // 가는 필라멘트 결
        for (let i = 0; i < 28; i++) { const an = i / 28 * TAU + q.r * .002, r0 = q.r - bw * .6, r1 = q.r + bw * .5; line(b.x + Math.cos(an) * r0, b.y + Math.sin(an) * r0, b.x + Math.cos(an + .03) * r1, b.y + Math.sin(an + .03) * r1); }
      }
      g.restore(); break;
    }
    case 's_gale': {
      if (!b) break;
      const len = Math.hypot(G.w, G.arenaBot - G.arenaTop) + 100 * fk;
      h.as.forEach((an, i) => {
        const t0 = GALE.at + i * GALE.gap, u = h.t - t0; if (u < 0 || u > GALE.warn + GALE.on + .2) return;
        const live2 = u > GALE.warn, k = live2 ? 1 - clamp((u - GALE.warn - GALE.on) / .2, 0, 1) : u / GALE.warn;
        g.save(); g.translate(b.x, b.y); g.rotate(an);
        if (!live2) {   // 예고: 부채꼴 테두리와 바깥으로 흐르는 점선
          g.strokeStyle = hexA(h.col, .25 + .5 * k); g.lineWidth = 2; dashed(10, 8, -T * 80);
          for (const sg of [-1, 1]) line(b.hr, 0, Math.cos(sg * GALE.half) * len, Math.sin(sg * GALE.half) * len);
          solid(); g.fillStyle = hexA(h.col, .05 + .07 * k); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, len, -GALE.half, GALE.half); g.closePath(); g.fill();
        } else {
          g.globalCompositeOperation = 'lighter';
          const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, hexA('#ffffff', .35 * k)); gr.addColorStop(.3, hexA(h.col, .22 * k)); gr.addColorStop(1, hexA(h.col, 0));
          g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, len, -GALE.half, GALE.half); g.closePath(); g.fill();
          g.strokeStyle = hexA('#e8f2ff', .35 * k); g.lineWidth = 1.5; g.lineCap = 'round';
          for (let j = 0; j < 14; j++) { const ra = (j / 13 - .5) * 2 * GALE.half * .9, d = ((T * 900 + j * 137) % len); line(Math.cos(ra) * d, Math.sin(ra) * d, Math.cos(ra) * (d + 60 * fk), Math.sin(ra) * (d + 60 * fk)); }   // 바람 결
        }
        g.restore();
      });
      break;
    }
    case 's_gw': {
      if (!b) break;
      const half = Math.acos(GW.lobe) / 2, bw = GW.band * fk;
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const q of h.crests) for (let k = 0; k < 4; k++) {
        const c = q.psi + k * PI / 2;
        for (const [w, col] of [[bw * 2, hexA(h.col, .14)], [bw, hexA(h.col, .5)], [bw * .3, 'rgba(250,240,255,.95)']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(b.x, b.y, q.r, c - half, c + half); g.stroke(); }
        g.strokeStyle = hexA(h.col, .25); g.lineWidth = 1.5; dashed(3, 7, 0); g.beginPath(); g.arc(b.x, b.y, q.r, c + half, c + PI / 2 - half); g.stroke(); solid();   // 마디: 옅은 점선
      }
      g.restore(); break;
    }
    case 's_beads':
      for (const q of h.rings) {
        if (q.p.dead) continue;
        g.strokeStyle = hexA(h.col, .25); g.lineWidth = 1.5; ring(q.p.x, q.p.y, q.rr);
        for (let i = 0; i < BEADS.n; i++) {
          const c = beadAt(q, i), burnt = i < q.lit, next = i === q.lit && h.t > q.at - .5;
          if (burnt) { g.fillStyle = 'rgba(120,40,70,.55)'; disc(c.x, c.y, 3 * fk); continue; }
          const pul = next ? .5 + .5 * Math.sin(T * 30) : 0, r = (5 + 3 * pul) * fk;
          const gl = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 2.4); gl.addColorStop(0, '#fff'); gl.addColorStop(.4, hexA(h.col, .8)); gl.addColorStop(1, hexA(h.col, 0));
          g.fillStyle = gl; disc(c.x, c.y, r * 2.4);
        }
      }
      break;
    case 's_sstars': if (b) for (const q of h.qs) drawS(q, b, h.col, fk, T, clamp(h.t / .5, 0, 1) * clamp((SSTAR.dur - h.t) / .4, 0, 1), h.t); break;
    case 's_rage':
      if (h.rage === 'ion' && b && h.r) drawIon(h, b, fk, T);
      if (h.rage === 'orbit' && b && h.q) drawS(h.q, b, h.col, fk, T, clamp(h.t, 0, 1), h.t);
      if (h.rage === 'echo' && h.marks) for (const m of h.marks) {   // 조금 전 자리에 남은 빛의 메아리
        const R = RAGE.echo, f = clamp(m.t / R.warn, 0, 1);
        if (!m.boom) { g.strokeStyle = 'rgba(255,220,240,' + (.3 + .6 * f) + ')'; g.lineWidth = 2; dashed(5, 5, -T * 30); ring(m.x, m.y, R.r * fk); solid(); g.fillStyle = 'rgba(255,180,220,' + .18 * f + ')'; disc(m.x, m.y, R.r * fk * f); }
        else { const k = (m.t - R.warn) / .4; g.fillStyle = 'rgba(255,240,250,' + .6 * (1 - k) + ')'; disc(m.x, m.y, R.r * fk); }
      }
      break;
  }
}

/** 굴러오는 접촉 쌍성: 붉은 얼음 두 덩이, 크레이터, 서리 테두리 */
function drawRoller(h, fk, T) {
  const [A, B] = lobes(h, fk);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let j = 1; j <= 5; j++) { const back = { x: h.x - h.dir * j * 16 * fk, y: h.y }; g.fillStyle = hexA(h.col, .07 * (1 - j / 6)); disc(back.x, back.y, (ROLL.L + ROLL.r[0]) * fk * (1 - j * .08)); }   // 구르며 남기는 서리 자국
  g.restore();
  g.strokeStyle = 'rgba(160,110,90,1)'; g.lineWidth = ROLL.neck * fk * 2; g.lineCap = 'round'; line(A.x, A.y, B.x, B.y);
  for (const q of [A, B]) {
    const gr = g.createRadialGradient(q.x - q.r * .35, q.y - q.r * .4, q.r * .1, q.x, q.y, q.r);
    gr.addColorStop(0, '#f2c8b0'); gr.addColorStop(.55, '#b0624a'); gr.addColorStop(1, '#4a1e18');
    g.fillStyle = gr; disc(q.x, q.y, q.r);
    g.fillStyle = 'rgba(60,20,16,.45)'; for (let i = 0; i < 3; i++) { const an = h.rot + i * 2.1 + q.r, d = q.r * .5; disc(q.x + Math.cos(an) * d, q.y + Math.sin(an) * d, q.r * .17); }
    g.strokeStyle = 'rgba(220,240,255,' + (.55 + .3 * Math.sin(T * 6 + q.r)) + ')'; g.lineWidth = 2; ring(q.x, q.y, q.r);
  }
}

/* S 별: 궤도(보스가 초점인 타원) 위에서 별이 곧 지나갈 길을 밝게, 지나온 길은 꼬리로 그린다.
   케플러 운동이라 같은 시간 동안 근점(보스 가까이)에서는 길게·원점에서는 짧게 그려져 빠르기가 그대로 보인다 */
const S_LEAD = .45, S_TAIL = .3, S_N = 24;   // 앞길 · 꼬리 길이(초) · 나눔 수
/** 궤도 위 t0 → t1(초) 구간을 폭 w0 → w1, 투명도 a0 → a1 로 이어 그린다(양끝이 가늘게 모여 뚝 끊기지 않는다) */
function sArc(q, b, t0, t1, w0, w1, a0, a1, col) {
  let p = sPos(q, b, t0);
  for (let i = 1; i <= S_N; i++) {
    const k = i / S_N, c = sPos(q, b, t0 + (t1 - t0) * k);
    g.strokeStyle = hexA(col, a0 + (a1 - a0) * k); g.lineWidth = Math.max(.5, w0 + (w1 - w0) * k);
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(c.x, c.y); g.stroke(); p = c;
  }
}
/** S 별 하나. t 는 발동 뒤 시간(예고 중이면 null: 실제 빠르기로 도는 흐린 유령 별) · al 투명도 */
function drawS(q, b, col, fk, T, al, t) {
  const a = sA(q, b), bb = a * Math.sqrt(1 - q.e * q.e), r = SSTAR.r * fk, ghost = t == null, tt = ghost ? T % q.per : t;
  g.save(); g.translate(b.x, b.y); g.rotate(q.w);   // 궤도 띠: 넓고 옅은 띠 + 가는 선
  g.strokeStyle = hexA(col, .07 * al); g.lineWidth = r * 1.6; g.beginPath(); g.ellipse(-a * q.e, 0, a, bb, 0, 0, TAU); g.stroke();
  g.strokeStyle = hexA(col, .45 * al); g.lineWidth = 1.2 * fk; g.beginPath(); g.ellipse(-a * q.e, 0, a, bb, 0, 0, TAU); g.stroke();
  g.restore();
  const c = sPos(q, b, tt), ga = ghost ? .5 : 1;
  g.save(); g.lineCap = 'butt';   // 둥근 끝은 이음매마다 겹쳐 구슬처럼 보인다
  sArc(q, b, tt, tt + S_LEAD, r * .9, 0, .55 * al * ga, 0, col);   // 곧 지나갈 길: 별에서 멀어질수록 가늘고 옅게
  g.globalCompositeOperation = 'lighter';
  sArc(q, b, tt - S_TAIL, tt, 0, r * 1.5, 0, .7 * al * ga, '#ffffff');   // 지나온 꼬리: 별 쪽으로 굵어진다
  sArc(q, b, tt - S_TAIL * .6, tt, 0, r * 2.4, 0, .3 * al * ga, col);
  const gl = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 2.6); gl.addColorStop(0, 'rgba(255,255,255,' + al * ga + ')'); gl.addColorStop(.35, hexA(col, .85 * al * ga)); gl.addColorStop(1, hexA(col, 0));
  g.fillStyle = gl; disc(c.x, c.y, r * 2.6);
  if (!ghost) { g.fillStyle = 'rgba(255,255,255,' + .9 * al + ')'; g.beginPath(); glintPath(c.x, c.y, r * 2.4, r * .2, T * 1.5 + q.m0); g.fill(); disc(c.x, c.y, r * .55); }
  g.restore();
}
/** 예고: 별이 나타날 자리(발동 순간의 자리)에 차오르는 고리 */
function drawSStart(q, b, col, fk, pul) {
  const c = sPos(q, b, 0), r = SSTAR.r * fk;
  g.strokeStyle = hexA(col, .5 + .4 * pul); g.lineWidth = 2 * fk; ring(c.x, c.y, r * (1.3 + .5 * pul));
  g.fillStyle = hexA(col, .25 + .25 * pul); disc(c.x, c.y, r * .6);
}

/** 이온화 고리: 청록 안쪽·붉은 바깥 테의 가스 띠, 두 틈 양끝은 밝은 매듭 */
function drawIon(h, b, fk, T) {
  const R = RAGE.ion, bw = R.band * fk, on = clamp(h.t / 1.2, 0, 1);
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const base of [h.a, h.a + PI]) {
    const a0 = base + R.gap / 2, a1 = base + PI - R.gap / 2;
    for (const [w, c] of [[bw * 2.6, 'rgba(255,90,80,' + .12 * on + ')'], [bw * 1.3, 'rgba(80,255,220,' + .3 * on + ')'], [bw * .35, 'rgba(240,255,250,' + .85 * on + ')']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(b.x, b.y, h.r, a0, a1); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,' + on + ')'; for (const an of [a0, a1]) disc(b.x + Math.cos(an) * h.r, b.y + Math.sin(an) * h.r, 3.5 * fk);
  }
  g.strokeStyle = 'rgba(120,255,230,' + .18 * on + ')'; g.lineWidth = 1; dashed(3, 9, -T * 20); ring(b.x, b.y, b.hr + R.lo * fk); ring(b.x, b.y, b.hr + R.hi * fk); solid();   // 숨 쉬는 범위
  g.restore();
}

/* ---------- 그리기: 예고 ---------- */
export function deepDrawTele(a, k, b, ui) {
  const { c, cnt, warn, pul } = ui, fk = fs(), T = G.T;
  switch (k) {
    case 'roll':
      a.ys.forEach((y, i) => {
        const dir = i % 2 ? -a.dir : a.dir, r = (ROLL.L + ROLL.r[0]) * fk;
        g.fillStyle = hexA(c, .06 + .05 * pul); g.fillRect(0, y - r, G.w, r * 2);
        g.strokeStyle = hexA(c, (.45 + .3 * pul) * (i ? .6 : 1)); g.lineWidth = 2; dashed(12, 10, -T * 50 * dir);
        line(0, y - r, G.w, y - r); line(0, y + r, G.w, y + r); solid();
        warn(dir > 0 ? 24 * fk : G.w - 24 * fk, y - 30 * fk, 22); if (!i) cnt(dir > 0 ? 24 * fk : G.w - 24 * fk, y);
      });
      break;
    case 'shell': for (let i = 0; i < a.n; i++) { g.strokeStyle = (i ? 'rgba(255,110,90,' : 'rgba(90,255,220,') + (.4 + .3 * pul) + ')'; g.lineWidth = 6 - i * 2; dashed(14, 8, T * 30); ring(b.x, b.y, b.hr + (40 + i * 30) * fk + pul * 8 * fk); solid(); } cnt(b.x, b.y + b.hr + 130 * fk); break;
    case 'gwave': { const half = Math.acos(GW.lobe) / 2; for (let k = 0; k < 4; k++) { const c0 = a.psi + k * PI / 2; g.strokeStyle = hexA(c, .45 + .35 * pul); g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, b.hr + 40 * fk, c0 - half, c0 + half); g.stroke(); } cnt(b.x, b.y + b.hr + 70 * fk); break; }
    case 'beads': for (const p of a.ps) { if (p.dead) continue; const rr = (p.R + p.cap) / 2; for (let i = 0; i < BEADS.n; i++) { const an = i * TAU / BEADS.n + T * .5; g.fillStyle = hexA(c, .35 + .3 * pul); disc(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr, 3.5 * fk); } } cnt(b.x, b.y + b.hr + 60 * fk); break;
    case 'sstars': for (const q of a.qs) { drawS(q, b, c, fk, T, .6 + .3 * pul, null); drawSStart(q, b, c, fk, pul); } cnt(b.x, b.y + b.hr + 60 * fk); break;
    case 'gale': a.as.forEach((an, i) => { const L = (220 - i * 30) * fk; g.strokeStyle = hexA(c, (.55 - i * .12) * (.6 + .4 * pul)); g.lineWidth = 2; dashed(6, 6, -T * 50); for (const sg of [-1, 1]) line(b.x, b.y, b.x + Math.cos(an + sg * GALE.half) * L, b.y + Math.sin(an + sg * GALE.half) * L); solid(); }); cnt(b.x, b.y + b.hr + 60 * fk); break;
  }
}
