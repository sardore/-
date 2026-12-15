/* 항성 보스 패턴 4부: 쌍성의 춤(6B) 보스 셋. star-skills.js 가 같은 흐름(예고·발동·매 프레임)으로 부르고, 그림은 draw-star-dance.js
 *   capa   홍염 낙하(카펠라 Aa) — 거성에서 불꽃 아치가 기체 행성과 이웃 행성으로 천천히 걸린다. 아치 끝 행성 둘레가 오래 차오르다
 *          크게 터지고, 그 자리에 불바다가 잠시 남는다: 느리지만 넓게 땅을 막는다. 분노(부푼 거성)하면 아치가 더 많다
 *   capb   플레어 연사(카펠라 Ab) — 작은 별이 기체를 겨눈 불꽃 바늘 세 갈래를 짧은 간격으로 연달아 쏜다: 빠르고 날카롭게 피해야 한다.
 *          분노(광란)하면 다섯 갈래로 더 빨리 쏜다
 *   roche  로슈 흐름(셸리악, 거문고자리 β) — 보스에서 목표 행성으로 굽은 플라스마 흐름이 이어져 몇 초 동안 남는다(날아서 건너면 다친다).
 *          흐름이 쌓이는 목표 행성 둘레에 강착 원반이 자라다 끝에 터진다: 흐름을 건너지 말고 원반 행성에서 빠져나와야 한다
 *   dance  붉은 신성(V1309 전갈자리) — 아레나 행성 둘이 쌍을 이뤄 마주 돌며 조여 들다 합쳐져 터진다(binary.js 의 장치).
 *          돌고 있는 행성에 있으면 같이 돌지만, 합쳐지기 전에 빠져나와야 한다
 * 분노(BOSSES 의 rage):
 *   redfire V1309: 두 별이 하나로 합쳐진 붉은 신성(그림도 바뀐다). 몇 초마다 새 쌍이 더 빠르게 춤추기 시작한다
 * 카펠라의 두 별(boss-twin.js)은 표적이 둘이라 capa 는 Aa, capb 는 Ab 에서 나간다. */
import { G } from './state.js';
import { TAU, rnd, clamp, dist } from './util.js';
import { fs, shipR } from './stats.js';
import { hurt } from './boss-attacks.js';
import { ringFx, burst, sparks, shakeAdd, flashScreen, punch } from './fx.js';
import { beep, thump, noise, sweep } from './audio.js';
import { byPh, aroundR, live, kill } from './star-skills.js';
import { twinOf } from './boss-twin.js';
import { mkPair, stepPair, pairBlast } from './binary.js';

export const DANCE_SET = new Set(['capa', 'capb', 'roche', 'dance']);

export const PROM = { n: [2, 2, 3], rise: 1.7, boom: 1.2, pool: 1.5, r: 1.3, poolR: .85, rage: 2 };   // 단계별 아치 수 · 아치가 걸리는 시간 · 걸린 뒤 터질 때까지 · 불바다 · 터지는 반지름(둘레 배) · 불바다 반지름 · 분노 때 더 거는 아치
export const NEEDLE = { n: [3, 4, 5], gap: .42, k: 3, spread: .17, v: 540, r: 6, rage: { gap: .27, k: 5, more: 3 } };   // 단계별 연사 수 · 간격 · 한 번에 갈래 · 벌어진 각 · 속도 · 굵기 · 분노
export const ROCHE = { dur: 4.6, band: 12, bend: .32, grow: .6 };   // 흐름이 남는 시간 · 두께 · 휨(거리 배) · 원반이 자라기 시작(비율)
export const RED = { tc: 4.2, w0: 1.15, per: 6.5, tcR: 3.6, cols: ['#ff7a4a', '#ffc0a0'], merge: 2, snap: .62 };   // 쌍이 합쳐질 때까지 · 처음 각속도 · 분노 때 새 쌍 간격 · 그 쌍의 시간 · 빛깔 · 분노 때 두 별이 합쳐지는 연출 시간 · 그중 맞닿아 터지는 순간(비율)

/** 공격이 나오는 자리: 카펠라는 그 패턴의 별, 아니면 보스 */
export const srcOf = (b, k) => { const t = b.tw && twinOf(b, k === 'capb' ? 'Ab' : 'Aa'); return t && !t.dead ? t : { x: b.x, y: b.y, r: b.hr }; };
const enraged = (b, k) => { const t = b.tw && twinOf(b, k); return !!(t && t.rage && !t.dead); };
const nearest = (pl, p, n, lo = 0, hi = 1e9) => pl.filter(q => q !== p && dist(q, p) > lo && dist(q, p) < hi).sort((u, v) => dist(u, p) - dist(v, p)).slice(0, n);
/** 흐름(2차 베지어)의 한 점 */
export const rocheAt = (x0, y0, cx, cy, x1, y1, u) => { const v = 1 - u; return { x: v * v * x0 + 2 * v * u * cx + u * u * x1, y: v * v * y0 + 2 * v * u * cy + u * u * y1 }; };
export const rocheCtl = (b, p, sg, T) => { const mx = (b.x + p.x) / 2, my = (b.y + p.y) / 2, dx = p.x - b.x, dy = p.y - b.y, k = ROCHE.bend * sg * (1 + .12 * Math.sin(T * 2.3)); return { x: mx - dy * k, y: my + dx * k }; };
/** 두 행성을 쌍으로 묶는다(옮긴 행성은 사라지면 제자리에서 다시 자란다) */
function pairOf(p1, p2, tc) {
  const cx = (p1.x + p2.x) / 2, cy = (p1.y + p2.y) / 2, D = dist(p1, p2) / 2;
  return { q: mkPair(p1, p2, cx, cy, D, { start: true, tc, w0: RED.w0, ph: Math.atan2(p1.y - cy, p1.x - cx), cols: RED.cols }), h1: { x: p1.x, y: p1.y }, h2: { x: p2.x, y: p2.y } };
}
/** 이미 다른 쌍으로 도는 행성인가: 그런 행성은 또 묶지 않는다(두 쌍이 한 행성을 서로 끌면 튄다) */
const dancing = p => G.haz.some(h => h.k === 's_dance' && !h.dead && h.q.a.includes(p));
function pickPair(pl, tg, fk) {
  for (const a of [tg, ...pl.slice().sort(() => Math.random() - .5)]) { const c = nearest(pl, a, 1, 120 * fk, 400 * fk)[0]; if (c) return [a, c]; }
  return null;
}

/* ---------- 예고 ---------- */
export function danceTele(k, b, ph, o, tg, pl) {
  const fk = fs();
  switch (k) {
    case 'capa': { const n = byPh(PROM.n, ph) + (enraged(b, 'Aa') ? PROM.rage : 0); return { ps: [tg, ...nearest(pl, tg, n - 1)] }; }
    case 'capb': { const R = enraged(b, 'Ab'); return { n: byPh(NEEDLE.n, ph) + (R ? NEEDLE.rage.more : 0) }; }
    case 'roche': return { ps: [tg, ...(ph ? nearest(pl, tg, 1, 140 * fk) : [])], sg: Math.random() < .5 ? 1 : -1 };
    case 'dance': { const pr = pickPair(pl, tg, fk); return pr ? { p1: pr[0], p2: pr[1] } : { p1: tg, p2: tg }; }
  }
  return {};
}

/* ---------- 발동 ---------- */
export function danceExec(a, k, b, c, pow) {
  const fk = fs();
  switch (k) {
    case 'capa': {
      const S = srcOf(b, 'capa'); G.haz.push({ k: 's_prom', arcs: a.ps.filter(p => !p.dead).map((p, i) => ({ p, at: i * .14, sg: i % 2 ? 1 : -1, boom: false })), sx: S.x, sy: S.y, col: c, pow, t: 0 });
      sweep(80, 260, 1.4, .1); thump(50, 20, 1.2, .35); break;
    }
    case 'capb': { const R = enraged(b, 'Ab'); G.haz.push({ k: 's_needles', n: a.n, made: 0, gap: R ? NEEDLE.rage.gap : NEEDLE.gap, ways: R ? NEEDLE.rage.k : NEEDLE.k, col: c, pow, t: 0 }); break; }
    case 'roche': G.haz.push({ k: 's_roche', st: a.ps.filter(p => !p.dead).map((p, i) => ({ p, sg: i ? -a.sg : a.sg, boom: false })), col: c, pow, t: 0 }); noise(ROCHE.dur, .08, 900, 200); break;
    case 'dance': if (a.p1 !== a.p2 && !a.p1.dead && !a.p2.dead && !dancing(a.p1) && !dancing(a.p2)) { G.haz.push(Object.assign({ k: 's_dance', col: c, pow, t: 0 }, pairOf(a.p1, a.p2, RED.tc))); thump(60, 24, .8, .35); } void fk; break;
  }
}

/* ---------- 매 프레임 ---------- */
export function danceUpdate(h, dt, b, s) {
  const fk = fs(), sr = shipR();
  switch (h.k) {
    case 's_prom': {
      const S = b ? srcOf(b, 'capa') : null; if (S) { h.sx = S.x; h.sy = S.y; }
      let all = true;
      for (const q of h.arcs) {
        const u = h.t - q.at, p = q.p;
        if (p.dead && !q.boom) { q.boom = true; q.gone = true; }
        if (!q.boom && u >= PROM.rise + PROM.boom) {
          q.boom = true; q.x = p.x; q.y = p.y; q.r = aroundR(p, fk) * PROM.r;
          ringFx(p.x, p.y, '#fff', p.R, q.r, .35, 7); ringFx(p.x, p.y, h.col, p.R, q.r * 1.2, .6, 5); burst(p.x, p.y, h.col, 36, 380); burst(p.x, p.y, '#ffe8a0', 20, 260);
          if (dist(s, p) < q.r + sr * .6) hurt(p.x, p.y, h.pow);
          thump(55, 20, .7, .5); noise(.8, .35, 2600, 120); shakeAdd(12); punch(.05);
        }
        if (q.boom && !q.gone && u < PROM.rise + PROM.boom + PROM.pool) {   // 불바다: 잠시 남아 다치게 한다
          all = false; const r = q.r * PROM.poolR;
          if (Math.hypot(s.x - q.x, s.y - q.y) < r + sr * .5) hurt(q.x, q.y, h.pow * .6);
          if (Math.random() < dt * 24) { const an = rnd(0, TAU), rr = rnd(0, r); G.parts.push({ x: q.x + Math.cos(an) * rr, y: q.y + Math.sin(an) * rr, vx: rnd(-20, 20), vy: -rnd(40, 110), t: 0, l: .6, c: Math.random() < .5 ? h.col : '#ffe08a', s: 3 }); }
        } else if (!q.boom) all = false;
      }
      if (all) h.dead = true;
      break;
    }
    case 's_needles': {
      while (h.made < h.n && h.t >= .3 + h.made * h.gap) {
        h.made++; const S = b ? srcOf(b, 'capb') : { x: G.w / 2, y: G.arenaTop }, a0 = Math.atan2(s.y - S.y, s.x - S.x), v = NEEDLE.v * fk;
        for (let i = 0; i < h.ways; i++) { const an = a0 + (i - (h.ways - 1) / 2) * NEEDLE.spread; G.haz.push({ k: 's_needle', x: S.x + Math.cos(an) * (S.r || 0), y: S.y + Math.sin(an) * (S.r || 0), vx: Math.cos(an) * v, vy: Math.sin(an) * v, ang: an, col: h.col, pow: h.pow, t: 0 }); }
        ringFx(S.x, S.y, '#fff', 4, 28 * fk, .2, 3); beep(1500 + h.made * 90, .05, 'square', .05); noise(.12, .18, 7000, 2000);
      }
      if (h.made >= h.n) h.dead = true;
      break;
    }
    case 's_needle': {
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (Math.hypot(s.x - h.x, s.y - h.y) < NEEDLE.r * fk + sr * .6) { hurt(h.x, h.y, h.pow); burst(h.x, h.y, h.col, 12, 200); h.dead = true; }
      for (const p of G.planets) if (!p.dead && !p.ghost && Math.hypot(p.x - h.x, p.y - h.y) < p.R) { sparks(h.x, h.y, h.col, 6, 160, h.ang + Math.PI, .9); h.dead = true; break; }   // 행성이 막아 준다
      if (h.x < -40 || h.x > G.w + 40 || h.y < G.arenaTop - 60 || h.y > G.arenaBot + 80) h.dead = true;
      break;
    }
    case 's_roche': {
      if (!b) { h.dead = true; break; }
      for (const q of h.st) {
        const p = q.p; if (p.dead || q.boom) continue;
        const c = rocheCtl(b, p, q.sg, G.T);
        if (s.mode !== 'orb' && s.inv <= 0 && h.t > .5) {   // 날아서 흐름을 건너면 다친다
          let prev = rocheAt(b.x, b.y, c.x, c.y, p.x, p.y, .08);
          for (let i = 2; i <= 14; i++) {
            const u = .08 + i / 14 * .84, cur = rocheAt(b.x, b.y, c.x, c.y, p.x, p.y, u);
            if (segD(s.x, s.y, prev.x, prev.y, cur.x, cur.y) < ROCHE.band * fk + sr * .5) { hurt(cur.x, cur.y, h.pow * .8); break; }
            prev = cur;
          }
        }
        if (Math.random() < dt * 40) { const u = rnd(.1, 1), pt = rocheAt(b.x, b.y, c.x, c.y, p.x, p.y, u); G.parts.push({ x: pt.x, y: pt.y, vx: (p.x - b.x) * .3, vy: (p.y - b.y) * .3, t: 0, l: .35, c: Math.random() < .5 ? h.col : '#e8f0ff', s: 2.5 }); }
        if (h.t >= ROCHE.dur) {
          q.boom = true; const r = aroundR(p, fk) * 1.15;
          ringFx(p.x, p.y, '#fff', p.R, r, .35, 6); ringFx(p.x, p.y, h.col, p.R, r * 1.25, .6, 4); burst(p.x, p.y, h.col, 30, 340);
          if (dist(s, p) < r + sr * .6) hurt(p.x, p.y, h.pow);
          thump(70, 24, .6, .45); noise(.6, .3, 3000, 200); shakeAdd(10); flashScreen(.15, h.col);
        }
      }
      if (h.t >= ROCHE.dur) h.dead = true;
      break;
    }
    case 's_dance': {
      const [p1, p2] = h.q.a;
      if (p1.dead || p2.dead) { if (!p1.dead) kill(p1, h.h1); if (!p2.dead) kill(p2, h.h2); h.dead = true; break; }
      if (stepPair(h.q, dt)) {
        const on = s.mode === 'orb' && (s.p === p1 || s.p === p2), X = pairBlast(h.q, .9);
        kill(p1, h.h1); kill(p2, h.h2);
        if (on || Math.hypot(s.x - X.x, s.y - X.y) < X.R + sr * .6) hurt(X.x, X.y, h.pow);
        h.dead = true;
      }
      break;
    }
    case 's_rage': if (h.rage === 'redfire' && b && b.state === 'fight') {
      const m0 = b.merged || 0; b.merged = Math.min(1, m0 + dt / RED.merge);   // 합쳐지는 연출(0 → 1): 두 별이 빨라지며 조여 들다 snap 에서 맞닿아 터지고, 한 덩이가 부풀어 오른다(boss-art-dance.js rednova)
      if (m0 < RED.snap && b.merged >= RED.snap) {
        flashScreen(.75, '#ffd8c0'); ringFx(b.x, b.y, '#fff', b.hr, b.hr + 150 * fk, .5, 8); ringFx(b.x, b.y, '#ff6a3a', b.hr, b.hr + 280 * fk, 1, 5);
        burst(b.x, b.y, '#ffb080', 44, 420); sparks(b.x, b.y, '#fff0e0', 26, 600, 0, Math.PI); shakeAdd(18); punch(.12); thump(38, 15, 1.6, .55); noise(1.2, .32, 3200, 110);
      }
      if (b.merged < 1) break;   // 다 합쳐진 뒤부터 새 쌍이 춤춘다
      if (h.t >= h.next && !G.haz.some(q => q.k === 's_dance')) {
        h.next = h.t + RED.per;
        const pl = live(G.planets).filter(p => p.y < G.arenaBot - 30 * fk), sp = s.mode === 'orb' && pl.includes(s.p) ? s.p : pl[Math.floor(rnd(0, pl.length))];
        const pr = sp && pickPair(pl, sp, fk);
        if (pr) { G.haz.push(Object.assign({ k: 's_dance', col: h.col, pow: .9, t: 0 }, pairOf(pr[0], pr[1], RED.tcR))); for (const p of pr) ringFx(p.x, p.y, '#ff8a5a', p.R, p.R + 50 * fk, .5, 3); thump(55, 22, .6, .35); }
      }
    } break;
  }
}
const segD = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)); };
