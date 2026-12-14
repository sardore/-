/* 항성 보스 패턴 2부: 기체의 궤도·위치·박자를 정밀하게 요구하는 장치. star-skills.js 가 같은 흐름(예고·발동·매 프레임·그리기)으로 부른다.
 *   throb     맥동 고리(미라) — 보스에서 고리가 차례로 퍼져 아레나 끝까지 휩쓴다. 고리마다 틈이 하나 있고 그 틈은 행성 하나를 가리킨다.
 *             고리가 지나가는 순간 기체가 틈 안(그 행성 궤도)에 있어야 한다. 고리는 공중도 휩쓴다
 *   warden    수호 위성(아크투루스) — 기체가 도는 궤도에 위성이 붙어 같은 방향으로 조금 더 빨리 돌며 뒤에서 따라잡는다.
 *             다른 행성으로 옮기면 따라와 다시 뒤에 붙는다(keep 턴 동안). 따라잡히기 전에 떠나야 한다
 *   startrail 일주 운동(폴라리스) — 보스를 중심으로 한 별 궤적 동심원 셋이 서로 다른 방향으로 돌며 안쪽으로 조여 든다.
 *             원마다 틈이 하나, 원을 건너거나 원이 궤도를 지나갈 때는 그 틈이어야 한다
 *   guide     길잡이(폴라리스) — 별빛이 행성 하나를 가리키고, 시간이 다 되면 그 행성 둘레를 뺀 아레나 전체가 별빛에 휩쓸린다
 *   fade      급감광(북쪽왕관자리 R) — 별이 갑자기 어두워져 몇 턴 동안 모든 행성의 포획 범위가 표면 가까이로 줄어든다(s_fade 의 f 를 stats.js capOf 가 곱한다)
 * 변형(data.js ATK 의 of·opt): throb n·gap·v · warden n·rel · startrail k·w·gap · guide fuse 를 바꿔 쓴다.
 * 수치와 난이도 계산은 DESIGN.md '패턴 난이도 계산'. */
import { G, g } from './state.js';
import { PI, TAU, rnd, clamp, hexA, pickOf } from './util.js';
import { fs, shipR, orbSpd, capOf } from './stats.js';
import { hurt } from './boss-attacks.js';
import { burst, ringFx, shakeAdd, flashScreen } from './fx.js';
import { beep, thump, noise } from './audio.js';
import { dist, live, shipPlanet, disc, ring, line, dashed, solid, aroundR, byPh } from './star-skills.js';

export const TRICKS = new Set(['throb', 'warden', 'startrail', 'guide', 'fade']);

const THROB = { n: [2, 2, 3], at: .5, gap: 1.05, v: 240, band: 20, open: .75, reach: 340 };   // 단계별 고리 수 · 첫 고리 · 고리 간격 · 퍼지는 속도 · 고리 두께 · 틈 최소 각 · 틈이 가리킬 행성을 찾는 거리
const WARDEN = { n: [2, 2, 3], rel: 3.4, arm: .8, r: 13, move: .6 };   // 단계별 위성 수 · 기체보다 빠른 각속도(rad/s) · 첫 무해 시간 · 반지름 · 옮겨 가는 시간
const STRAIL = { arm: 1, dur: 3.6, band: 10, gap: 1.6, w: [.5, -.65, .8], k: [.35, .75], drift: 6 };   // 예고선 · 지속 · 두께 · 틈 각 · 원마다 각속도 · 원 반지름(보스~아레나 바닥 비율) · 안쪽으로 조여 드는 속도
const GUIDE = { fuse: [4.2, 3.8, 3.4], safe: 24, near: [120, 320] };   // 단계별 남은 시간 · 안전 원 여유 · 가리킬 행성까지 거리
const FADE = { k: .3, rate: 2.2 };   // 줄어든 포획 폭(원래의 배율, 최소 궤도 폭은 남는다) · 어두워지는 빠르기

const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const bearing = (b, p) => Math.atan2(p.y - b.y, p.x - b.x);
const inArena = p => !p.dead && !p.ghost && p.y < G.arenaBot && G.planets.includes(p);
const STAR4 = (x, y, r, rot) => { g.beginPath(); for (let i = 0; i < 8; i++) { const an = rot + i * PI / 4, rr = i % 2 ? r * .32 : r; i ? g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : g.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); g.fill(); };

/* ---------- 예고 ---------- */
export function trickTele(k, b, ph, o) {
  switch (k) {
    case 'throb': return { n: byPh(o.n || THROB.n, ph), gap: o.gap || THROB.gap, v: o.v || THROB.v };
    case 'warden': return { n: byPh(o.n || WARDEN.n, ph), rel: o.rel || WARDEN.rel };
    case 'startrail': return { sg: Math.random() < .5 ? 1 : -1, ks: o.k || STRAIL.k, ws: o.w || STRAIL.w, gap: o.gap || STRAIL.gap };
    case 'guide': return { fuse: byPh(o.fuse || GUIDE.fuse, ph) };
    case 'fade': return {};
  }
  return {};
}

/* ---------- 발동(착지한 순간) ---------- */
export function trickExec(a, k, b, c, pow, keep) {
  const fk = fs(), s = G.ship;
  switch (k) {
    case 'throb': G.haz.push({ k: 's_throb', n: a.n, gap: a.gap, v: a.v, rings: [], made: 0, prev: null, col: c, pow, t: 0 }); break;
    case 'fade': G.haz.push({ k: 's_fade', turns: keep, f: 1, col: c, t: 0 }); thump(40, 18, 1.2, .4); noise(1, .12, 500, 80); break;
    case 'warden': {
      const p = shipPlanet() || live(G.planets).filter(inArena).sort((u, v) => dist(u, s) - dist(v, s))[0]; if (!p) break;
      const h = { k: 's_warden', n: a.n, rel: a.rel, turns: keep, moons: [], col: c, pow, t: 0 };
      anchorWarden(h, p); G.haz.push(h); ringFx(p.x, p.y, c, p.R, h.rr + 20 * fk, .5, 3); beep(700, .2, 'triangle', .07); break;
    }
    case 'startrail': {
      const D0 = b.hr + 50 * fk, D1 = G.arenaBot - 30 * fk - b.y, sp = shipPlanet(), ds = sp ? dist(sp, b) : dist(s, b), clear = (sp ? sp.cap : 60 * fk) + STRAIL.band * fk;
      const rings = a.ks.map((k, i) => {
        let r = D0 + (D1 - D0) * k;
        if (Math.abs(r - ds) < clear) r = ds + Math.sign(r - ds || 1) * clear;   // 처음부터 기체 궤도에 걸치지 않는다(조여 들며 다가온다)
        return { r, w: a.ws[i % a.ws.length] * a.sg, g: rnd(0, TAU) };
      });
      G.haz.push({ k: 's_trail', rings, gap: a.gap, col: c, pow, t: 0 }); noise(1, .1, 1600, 300); break;
    }
    case 'guide': {
      const from = shipPlanet() || s, pl = live(G.planets).filter(p => inArena(p) && p !== shipPlanet());
      const ok = pl.filter(p => { const d = dist(p, from); return d > GUIDE.near[0] * fk && d < GUIDE.near[1] * fk; }).sort((u, v) => u.y - v.y);
      const p = ok[0] || pl.sort((u, v) => dist(u, from) - dist(v, from))[0]; if (!p) break;
      G.haz.push({ k: 's_guide', p, fuse: a.fuse, boom: -1, col: c, pow, t: 0 }); beep(1320, .3, 'sine', .08); break;
    }
  }
}
/** 수호 위성을 행성 p 에 붙인다: 기체 궤도 반지름에서 기체 뒤쪽(진행 반대 방향)에 선다 */
function anchorWarden(h, p) {
  const s = G.ship, on = s.mode === 'orb' && s.p === p, fk = fs();
  h.p = p; h.rr = on ? s.r : (p.R + p.cap) / 2; h.dir = on ? s.dir : 1;
  const a0 = on ? s.a : bearing(p, s), back = h.n === 1 ? PI * .65 : TAU / 3.5;
  h.ang = a0 - h.dir * back; h.arm = WARDEN.arm; void fk;
}
const wardenAt = (h, i) => { const an = h.ang - h.dir * i * TAU / h.n; return { x: h.p.x + Math.cos(an) * h.rr, y: h.p.y + Math.sin(an) * h.rr, an }; };

/* ---------- 매 프레임 ---------- */
export function trickUpdate(h, dt, b, s) {
  const fk = fs(), sr = shipR();
  switch (h.k) {
    case 's_throb': {
      while (h.made < h.n && h.t >= THROB.at + h.made * h.gap) {   // 새 고리: 틈은 기체가 닿을 만한 다른 행성을 가리킨다
        h.made++;
        const from = h.prev || shipPlanet() || s, pl = live(G.planets).filter(p => inArena(p) && p !== shipPlanet() && p !== h.prev);
        const near = pl.filter(p => dist(p, from) < THROB.reach * fk).sort((u, v) => dist(u, from) - dist(v, from)).slice(0, 2);
        const p = pickOf(near.length ? near : pl) || null; h.prev = p;
        h.rings.push({ r: b.hr, p, ang: p ? bearing(b, p) : bearing(b, s) + PI / 2, open: THROB.open });
        thump(46, 20, .45, .5); b.flash = 1; shakeAdd(4);
      }
      const far = Math.max(Math.hypot(b.x, G.arenaBot - b.y), Math.hypot(G.w - b.x, G.arenaBot - b.y)) + 60 * fk;
      for (const q of h.rings) {
        q.r += h.v * fk * dt;
        if (q.p && !q.p.dead) { const d = dist(b, q.p); q.ang = bearing(b, q.p); q.open = Math.max(THROB.open, 2 * Math.atan((q.p.cap + sr) / d) + .1); }   // 틈은 그 행성 궤도가 다 들어갈 만큼
        const ds = dist(s, b);
        if (Math.abs(ds - q.r) < THROB.band * fk / 2 + sr * .6 && Math.abs(angDiff(bearing(b, s), q.ang)) > q.open / 2) hurt(s.x + (s.x - b.x) / ds * 20, s.y + (s.y - b.y) / ds * 20, h.pow);
      }
      h.rings = h.rings.filter(q => q.r < far);
      if (h.made >= h.n && !h.rings.length) h.dead = true;
      break;
    }
    case 's_warden': {
      const p = h.p;
      if (s.mode === 'orb' && s.p !== p && inArena(s.p)) {   // 기체가 옮겨 가면 따라간다
        h.from = h.moons.length ? h.moons.map(m => ({ x: m.x, y: m.y })) : null; anchorWarden(h, s.p); h.mv = WARDEN.move;
      }
      if (p.dead && !(s.mode === 'orb' && s.p !== p)) { h.dead = true; break; }
      const w = (s.mode === 'orb' && s.p === h.p ? orbSpd() / Math.max(h.rr, 1) : 4) + h.rel;
      h.ang += h.dir * w * dt;
      if (h.mv > 0) h.mv -= dt; else if (h.arm > 0) h.arm -= dt;
      h.moons = [];
      for (let i = 0; i < h.n; i++) {
        const m = wardenAt(h, i);
        if (h.mv > 0 && h.from && h.from[i]) { const f = 1 - h.mv / WARDEN.move, e = f * f * (3 - 2 * f); m.x = h.from[i].x + (m.x - h.from[i].x) * e; m.y = h.from[i].y + (m.y - h.from[i].y) * e; }
        h.moons.push(m);
        if (h.mv <= 0 && h.arm <= 0 && Math.hypot(s.x - m.x, s.y - m.y) < WARDEN.r * fk + sr * .6) { hurt(m.x, m.y, h.pow); burst(m.x, m.y, h.col, 14, 200); }
      }
      break;
    }
    case 's_trail': {
      const on = h.t > STRAIL.arm && h.t < STRAIL.arm + STRAIL.dur;
      for (const q of h.rings) {
        q.g += q.w * dt;
        if (h.t > STRAIL.arm) q.r = Math.max(b.hr + 30 * fk, q.r - STRAIL.drift * fk * dt);
        if (!on) continue;
        const ds = dist(s, b);
        if (Math.abs(ds - q.r) < STRAIL.band * fk / 2 + sr * .6 && Math.abs(angDiff(bearing(b, s), q.g)) > h.gap / 2) { hurt(s.x + (s.x - b.x) / ds * 20, s.y + (s.y - b.y) / ds * 20, h.pow); break; }
      }
      if (h.t > STRAIL.arm + STRAIL.dur + .5) h.dead = true;
      break;
    }
    case 's_fade': h.f += (FADE.k - h.f) * Math.min(1, dt * FADE.rate); break;   // 턴이 끝나면 지워져 곧바로 평소 폭으로 돌아온다
    case 's_guide': {
      if (h.boom < 0) {
        if (h.p.dead) { const alt = live(G.planets).filter(inArena).sort((u, v) => dist(u, h.p) - dist(v, h.p))[0]; if (!alt) { h.dead = true; break; } h.p = alt; }
        if (h.t >= h.fuse) {
          h.boom = h.t; const p = h.p;
          if (dist(s, p) > aroundR(p, fk) + GUIDE.safe * fk) hurt(b.x, b.y, h.pow);
          flashScreen(.45, '#fff6d0'); shakeAdd(12); thump(60, 24, .6, .5); noise(.8, .3, 6000, 400); ringFx(p.x, p.y, '#fff', p.R, aroundR(p, fk) + GUIDE.safe * fk, .5, 5);
        }
      } else if (h.t > h.boom + .7) h.dead = true;
      break;
    }
  }
}

/* ---------- 그리기: 발동 후 ---------- */
export function trickDraw(h) {
  const fk = fs(), T = G.T, b = G.boss;
  switch (h.k) {
    case 's_fade': { // 아레나가 어두워지고, 행성마다 줄어든 포획 범위를 점선으로
      const a = clamp((1 - h.f) / (1 - FADE.k), 0, 1); if (a < .01) break;
      g.fillStyle = 'rgba(10,8,4,' + .45 * a + ')'; g.fillRect(-G.w, G.arenaTop, G.w * 3, G.arenaBot - G.arenaTop);
      for (const p of live(G.planets)) { g.strokeStyle = hexA(h.col, .6 * a); g.lineWidth = 2; dashed(3, 5, T * 20); ring(p.x, p.y, capOf(p)); solid(); }
      break;
    }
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
        g.fillStyle = '#fff'; STAR4(p.x, p.y - p.R - 26 * fk, 11 * fk, T * 2);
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
      const p = shipPlanet(); if (p) { g.strokeStyle = hexA(c, .4 + .3 * pul); g.lineWidth = 2; dashed(5, 6, T * 30); ring(p.x, p.y, G.ship.r); solid(); for (let i = 0; i < a.n; i++) { const an = T * 2 + i * TAU / a.n; g.fillStyle = hexA(c, .6 + .3 * pul); disc(p.x + Math.cos(an) * G.ship.r, p.y + Math.sin(an) * G.ship.r, 5 * fk); } }
      cnt(b.x, b.y + b.hr + 60 * fk); break;
    }
    case 'startrail': for (const k of a.ks) { const r = b.hr + 50 * fk + (G.arenaBot - 30 * fk - b.y - b.hr - 50 * fk) * k; g.strokeStyle = hexA(c, .18 + .2 * pul); g.lineWidth = 1.5; dashed(4, 10, T * 20 * a.sg); ring(b.x, b.y, r); solid(); } cnt(b.x, b.y + b.hr + 60 * fk); break;
    case 'guide': g.fillStyle = hexA('#ffffff', .7 + .3 * pul); STAR4(b.x, b.y + b.hr + 34 * fk, 12 * fk, T * 2); cnt(b.x, b.y + b.hr + 66 * fk); break;
  }
}
