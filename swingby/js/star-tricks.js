/* 항성 보스 패턴 2부: 기체의 궤도·위치·박자를 정밀하게 요구하는 장치. star-skills.js 가 같은 흐름(예고·발동·매 프레임·그리기)으로 부른다.
 *   throb     맥동 고리(미라) — 보스에서 고리가 차례로 퍼져 아레나 끝까지 휩쓴다. 고리마다 틈이 하나 있고 그 틈은 행성 하나를 가리킨다.
 *             고리가 지나가는 순간 기체가 틈 안(그 행성 궤도)에 있어야 한다. 고리는 공중도 휩쓴다
 *   warden    수호 위성(아크투루스) — 기체가 도는 궤도에 위성이 붙어 같은 방향으로 조금 더 빨리 돌며 뒤에서 따라잡는다.
 *             다른 행성으로 옮기면 따라와 다시 뒤에 붙는다(keep 턴 동안). 따라잡히기 전에 떠나야 한다
 *   startrail 일주 운동(폴라리스) — 보스를 중심으로 한 별 궤적 동심원 둘이 서로 다른 방향으로 돌며 안쪽으로 조여 든다.
 *             원마다 틈이 하나, 원을 건너거나 원이 궤도를 지나갈 때는 그 틈이어야 한다
 *   guide     길잡이(폴라리스) — 별빛이 행성 하나를 가리키고, 시간이 다 되면 그 행성 둘레를 뺀 아레나 전체가 별빛에 휩쓸린다
 *   fade      급감광(북쪽왕관자리 R) — 별빛이 꺼져 네 턴 동안 기체 바로 둘레 말고는 보이지 않는다(draw-star-skills.js darkView)
 * 변형(data.js ATK 의 of·opt): throb n·gap·v·open · warden n·rel · startrail k·w·gap · guide fuse 를 바꿔 쓴다.
 * 수치와 난이도 계산은 DESIGN.md '패턴 난이도 계산'. */
import { G, g } from './state.js';
import { PI, TAU, rnd, pickOf, dist } from './util.js';
import { fs, shipR, orbSpd } from './stats.js';
import { hurt } from './boss-attacks.js';
import { burst, ringFx, shakeAdd, flashScreen } from './fx.js';
import { beep, thump, noise } from './audio.js';
import { live, shipPlanet, aroundR, byPh } from './star-skills.js';

export const TRICKS = new Set(['throb', 'warden', 'startrail', 'guide', 'fade']);

export const THROB = { n: [1, 2, 3], at: .5, gap: 1.05, v: 240, band: 20, open: .6, reach: 340 };   // 단계별 고리 수 · 첫 고리 · 고리 간격 · 퍼지는 속도 · 고리 두께 · 틈 최소 각 · 틈이 가리킬 행성을 찾는 거리
export const WARDEN = { n: [2, 2, 3], rel: 3.4, arm: .8, r: 13, move: .6 };   // 단계별 위성 수 · 기체보다 빠른 각속도(rad/s) · 첫 무해 시간 · 반지름 · 옮겨 가는 시간
export const STRAIL = { arm: 1, dur: 3.6, band: 10, gap: 1.8, w: [.5, -.65, .8], k: [.35, .75], drift: 6 };   // 예고선 · 지속 · 두께 · 틈 각 · 원마다 각속도 · 원 반지름(보스~아레나 바닥 비율) · 안쪽으로 조여 드는 속도
export const GUIDE = { fuse: [4.2, 3.8, 3.4], safe: 24, near: [120, 320] };   // 단계별 남은 시간 · 안전 원 여유 · 가리킬 행성까지 거리
export const FADE = { a: .95, r0: 55, r1: 140, rate: 1.4 };   // 어둠의 짙기 · 다 보이는 반지름 · 다 어두워지는 반지름 · 어두워지는 빠르기

const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const bearing = (b, p) => Math.atan2(p.y - b.y, p.x - b.x);
const inArena = p => !p.dead && !p.ghost && p.y < G.arenaBot && G.planets.includes(p);
export const STAR4 = (x, y, r, rot) => { g.beginPath(); for (let i = 0; i < 8; i++) { const an = rot + i * PI / 4, rr = i % 2 ? r * .32 : r; i ? g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : g.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); g.fill(); };

/* ---------- 예고 ---------- */
export function trickTele(k, b, ph, o) {
  switch (k) {
    case 'throb': return { n: byPh(o.n || THROB.n, ph), gap: o.gap || THROB.gap, v: o.v || THROB.v, open: o.open || THROB.open };
    case 'warden': return { n: byPh(o.n || WARDEN.n, ph), rel: o.rel || WARDEN.rel };
    case 'startrail': return { sg: Math.random() < .5 ? 1 : -1, ks: o.k || STRAIL.k, ws: o.w || STRAIL.w, gap: o.gap || STRAIL.gap };
    case 'guide': return { fuse: byPh(o.fuse || GUIDE.fuse, ph) };
    case 'fade': return {};
  }
  return {};
}

/* ---------- 예고와 발동이 같이 쓰는 자리 (그린 자리가 곧 터지는 자리) ---------- */
/** 수호 위성이 붙을 행성: 기체가 도는 행성, 날고 있으면 아레나 안의 가장 가까운 행성 */
export function wardenHome() { const s = G.ship; return shipPlanet() || live(G.planets).filter(inArena).sort((u, v) => dist(u, s) - dist(v, s))[0]; }
/** 별 궤적 고리의 반지름들: 처음부터 기체 궤도에 걸치지 않게 비켜 둔다(조여 들며 다가온다) */
export function trailRs(a, b) {
  const fk = fs(), s = G.ship, D0 = b.hr + 50 * fk, D1 = G.arenaBot - 30 * fk - b.y, sp = shipPlanet(), ds = sp ? dist(sp, b) : dist(s, b), clear = (sp ? sp.cap : 60 * fk) + STRAIL.band * fk;
  return a.ks.map(k => { const r = D0 + (D1 - D0) * k; return Math.abs(r - ds) < clear ? ds + Math.sign(r - ds || 1) * clear : r; });
}

/* ---------- 발동(착지한 순간) ---------- */
export function trickExec(a, k, b, c, pow, keep) {
  const fk = fs(), s = G.ship;
  switch (k) {
    case 'throb': G.haz.push({ k: 's_throb', n: a.n, gap: a.gap, v: a.v, open: a.open, rings: [], made: 0, prev: null, col: c, pow, t: 0 }); break;
    case 'fade': G.haz.push({ k: 's_fade', turns: keep, dark: 0, col: c, t: 0 }); thump(40, 18, 1.2, .4); noise(1, .12, 500, 80); break;
    case 'warden': {
      const p = wardenHome(); if (!p) break;
      const h = { k: 's_warden', n: a.n, rel: a.rel, turns: keep, moons: [], col: c, pow, t: 0 };
      anchorWarden(h, p); G.haz.push(h); ringFx(p.x, p.y, c, p.R, h.rr + 20 * fk, .5, 3); beep(700, .2, 'triangle', .07); break;
    }
    case 'startrail': {
      const rings = trailRs(a, b).map((r, i) => ({ r, w: a.ws[i % a.ws.length] * a.sg, g: 0 }));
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
        h.rings.push({ r: b.hr, p, ang: p ? bearing(b, p) : bearing(b, s) + PI / 2, open: h.open });
        thump(46, 20, .45, .5); b.flash = 1; shakeAdd(4);
      }
      const far = Math.max(Math.hypot(b.x, G.arenaBot - b.y), Math.hypot(G.w - b.x, G.arenaBot - b.y)) + 60 * fk;
      for (const q of h.rings) {
        q.r += h.v * fk * dt;
        if (q.p && !q.p.dead) { const d = dist(b, q.p); q.ang = bearing(b, q.p); q.open = Math.max(h.open, 2 * Math.atan((q.p.cap + sr) / d) + .1); }   // 틈은 그 행성 궤도가 다 들어갈 만큼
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
    case 's_fade': h.dark = Math.min(1, h.dark + dt * FADE.rate); break;   // 턴이 끝나면 퇴장(boss-attacks.js OUT)하며 걷힌다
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
