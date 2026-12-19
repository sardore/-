/* 항성 보스 패턴 3부: 12단계 성도의 뒤쪽 스테이지(4·6·8·9·10·11단계) 보스 장치와 분노. star-skills.js 가 같은 흐름(예고·발동·매 프레임·그리기)으로 부른다.
 *   roll   접촉 쌍성 굴리기(아로코스) — 두 덩이가 목으로 붙은 눈사람 얼음덩이가 빙글빙글 구르며 기체 높이로 아레나를 가로지른다.
 *          두 덩이와 목이 돌며 휩쓰는 원 안에 있으면 다치므로, 덩이가 비켜 도는 틈에 지나가거나 다른 높이로 옮긴다. 분노하면 둘이 엇갈려 구른다
 *   shell  껍질 방출(고리 성운 M57) — 두꺼운 가스 껍질이 보스에서 퍼져 아레나 끝까지 간다. 껍질이 지나가는 행성은 바깥으로 밀려나고(돌던 기체도 함께),
 *          그 순간 날고 있으면 다친다: 껍질이 올 때는 궤도에 붙어 있어야 한다(발구르기의 반대)
 *   gale   항성풍 폭풍(R136a1) — 보스에서 바깥으로 부는 바람 부채꼴이 차례로 분다. 부채꼴 안에는 파편이 쏟아지고 나는 기체는 바깥으로 밀린다
 *   gwave  중력파(GW170817) — 합쳐지며 도는 두 별이 물결을 연달아 내보낸다(점점 빨라지는 처프). 물결은 4엽 무늬라 네 방향(배)만 아프고 그 사이 네 방향(마디)은 안전하다.
 *          마디 네 방향은 예고 때 정해져 공격 내내 그대로다: 날든 돌든 물결이 지나갈 때 마디 안에 있어야 하므로 마디 쪽 행성으로 옮겨 버틴다
 *   beads  진주 목걸이(SN 1987A) — 기체가 있는 행성과 가까운 행성 둘레에 진주 고리가 걸리고, 진주가 하나씩 차례로 불붙어 터지며 궤도를 한 바퀴 돈다.
 *          기체가 있는 고리는 기체 반대편에서 기체 쪽으로 다가온다: 불이 닿기 전에 이미 다 탄 고리나 고리 없는 행성으로 옮긴다
 *   sstars S 별들(궁수자리 A*) — 블랙홀 둘레를 길쭉한 케플러 타원으로 도는 별들. 블랙홀 가까이(근점)에서는 아주 빠르고 멀리(원점)에서는 느리다
 * 분노(BOSSES 의 rage): 체력이 절반 아래로 떨어지는 첫 분노 때 startRage 가 보스가 죽을 때까지 남는 위험 요소를 하나 건다.
 *   spray  아로코스: 빨리 돌기 시작한 두 덩이에서 얼음 알갱이가 나선으로 뿌려진다
 *   ion    M57: 보스 둘레에 숨 쉬듯 커졌다 작아지는 이온화 고리가 남는다. 틈 둘이 천천히 돌고, 날아서 건널 때는 틈으로 건너야 한다
 *   shed   R136a1: 질량 방출. 몇 초마다 틈 하나 난 껍질 고리(미라 맥동 고리의 장치)를 내뿜는다
 *   kilonova GW170817: 두 별이 하나로 합쳐지고(그림도 바뀐다) 몇 초마다 금빛 r-과정 파편이 고리 모양으로 퍼진다
 *   echo   SN 1987A: 빛의 메아리. 몇 초마다 기체가 조금 전에 있던 자리가 빛나다 터진다: 한자리에 머물지 않는다
 *   orbit  궁수자리 A*: S 별 하나가 블랙홀 둘레에 남아 계속 돈다. 타원은 천천히 돌아간다(근점 이동)
 * 수치와 난이도 계산은 DESIGN.md '패턴 난이도 계산'. */
import { G } from './state.js';
import { PI, TAU, rnd, clamp, kepler, dist } from './util.js';
import { fs, shipR } from './stats.js';
import { hurt } from './boss-attacks.js';
import { ringFx, shakeAdd, flashScreen } from './fx.js';
import { beep, thump, noise } from './audio.js';
import { byPh } from './star-skills.js';

export const DEEP = new Set(['roll', 'shell', 'gale', 'gwave', 'beads', 'sstars']);

export const ROLL = { v: 185, w: 2.5, L: 64, r: [32, 23], neck: 10, n: [2, 2, 3], gap: .7, dy: 170 };   // 구르는 속도 · 회전 각속도 · 두 덩이 중심 사이 반 · 큰·작은 덩이 반지름 · 목 두께 · 단계별 수 · 둘째가 출발하는 간격 · 둘째의 높이 차
export const SHELL = { v: 215, band: 30, n: [1, 2, 2], gap: 1.25, push: 70, slide: .45 };   // 퍼지는 속도 · 껍질 두께 · 단계별 껍질 수 · 간격 · 행성이 밀리는 거리 · 밀리는 시간
export const GALE = { n: [2, 3, 3], at: .3, gap: 1.05, warn: .75, on: 1.15, half: .32, rocks: 13, v: 400, push: 560, turn: .95 };   // 단계별 부채꼴 수 · 첫 바람 · 간격 · 예고 · 부는 시간 · 반각 · 파편 수 · 파편 속도 · 바람 가속 · 다음 부채꼴로 도는 각
export const GW = { n: [3, 3, 4], at: .4, gap: [.9, .6], v: 230, band: 14, lobe: .85 };   // 단계별 물결 수 · 첫 물결 · 물결 간격(처음 → 끝) · 퍼지는 속도 · 두께 · 배 문턱(|cos2φ|, 넘으면 아프다)
export const BEADS = { n: 14, k: 3, step: .075, at: [.5, 1.1, 1.7], r: 22 };   // 고리마다 진주 수 · 고리 수 · 진주 사이 · 고리마다 불붙기 시작 · 터지는 반지름
export const SSTAR = { n: [2, 2, 3], e: [.78, .9], reach: [.55, .95], per: 2.3, dur: 5.6, r: 15 };   // 단계별 별 수 · 이심률 범위 · 원점이 닿는 깊이(보스~아레나 바닥 비율) · 공전 주기 · 지속 · 별 반지름
export const RAGE = {
  spray: { per: .34, v: 170, r: 7, spin: 1.9, pow: .4 },   // 알갱이 간격 · 속도 · 크기 · 뿌리는 방향이 도는 각속도 · 피해
  ion: { lo: 110, hi: 260, per: 10, band: 12, gap: 1.9, w: .2, pow: .5 },   // 고리 반지름 범위(보스 표면에서) · 숨 주기 · 두께 · 틈 각 · 틈이 도는 각속도 · 피해
  shed: { col: '#70b3ff', per: 5.2, v: 200, pow: .8, open: .75 },   // 껍질 간격 · 퍼지는 속도 · 피해 · 틈 최소 각
  kilonova: { per: 5.5, n: 16, v: 150, r: 8, pow: .7 },   // 파편 고리 간격 · 파편 수 · 속도 · 크기 · 피해
  echo: { per: 3.2, lag: 1.6, warn: 1, r: 58, pow: .8 },   // 간격 · 몇 초 전 자리 · 빛나다 터질 때까지 · 터지는 반지름 · 피해
  orbit: { per: 3.4, e: .85, reach: .8, prec: .12, pow: .9 }   // 공전 주기 · 이심률 · 원점 깊이 · 근점 이동(rad/s) · 피해
};
/** S 별 q 의 장반경(초점 = 보스, 원점이 아레나 깊이의 q.reach 까지) */
export const sA = (q, b) => q.reach * Math.max(120, G.arenaBot - b.y) / (1 + q.e);
/** S 별 q 의 t 초 뒤 자리: 초점(보스) 기준 타원, 근점 방향 q.w */
export function sPos(q, b, t) {
  const a = sA(q, b), E = kepler(TAU * t / q.per + q.m0, q.e), bb = a * Math.sqrt(1 - q.e * q.e), x = a * (Math.cos(E) - q.e), y = bb * Math.sin(E), c = Math.cos(q.w), s = Math.sin(q.w);
  return { x: b.x + x * c - y * s, y: b.y + x * s + y * c };
}
const newS = (e, reach, per) => ({ e, reach, per, w: -PI / 2 + rnd(-1.1, 1.1), m0: PI + rnd(-.4, .4) });   // 근점은 보스 위쪽, 원점은 아레나 안쪽. 원점 근처에서 출발한다
/** 진주 고리의 i 번째 진주 자리 */
export const beadAt = (q, i) => { const an = q.a0 + q.dir * i * TAU / BEADS.n; return { x: q.p.x + Math.cos(an) * q.rr, y: q.p.y + Math.sin(an) * q.rr }; };
const shotRing = (b, n, a0, v, r, col, pow) => { for (let i = 0; i < n; i++) { const an = a0 + i * TAU / n; G.haz.push({ k: 's_shot', kind: 'spit', x: b.x + Math.cos(an) * b.hr, y: b.y + Math.sin(an) * b.hr, vx: Math.cos(an) * v, vy: Math.sin(an) * v, go: 0, r, col, pow, t: 0 }); } };

const bearing = (b, p) => Math.atan2(p.y - b.y, p.x - b.x);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const segD = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)); };

/* ---------- 예고 ---------- */
export function deepTele(k, b, ph, o, tg) {
  const fk = fs();
  switch (k) {
    case 'roll': {
      const n = byPh(o.n || ROLL.n, ph), dir = Math.random() < .5 ? 1 : -1, mid = (b.y + b.hr + G.arenaBot) / 2;
      return { n, dir, ys: [tg.y, tg.y + (tg.y > mid ? -1 : 1) * ROLL.dy * fk, tg.y - (tg.y > mid ? -1 : 1) * ROLL.dy * fk].slice(0, n) };   // 기체 높이, 가운데 쪽, 반대쪽
    }
    case 'shell': return { n: byPh(o.n || SHELL.n, ph) };
    case 'gwave': return { n: byPh(o.n || GW.n, ph), psi: rnd(0, TAU) };
    case 'beads': { const near = G.planets.filter(p => !p.dead && !p.ghost && p !== tg && p.y < G.arenaBot).sort((u, v) => dist(u, tg) - dist(v, tg)); return { ps: [tg, ...near.slice(0, BEADS.k - 1)] }; }
    case 'sstars': { const n = byPh(o.n || SSTAR.n, ph); return { qs: Array.from({ length: n }, (_, i) => newS(rnd(SSTAR.e[0], SSTAR.e[1]), SSTAR.reach[0] + (SSTAR.reach[1] - SSTAR.reach[0]) * (n > 1 ? i / (n - 1) : .5), SSTAR.per * (1 + i * .18))) }; }   // 바깥 별일수록 조금 느리다
    case 'gale': { const n = byPh(o.n || GALE.n, ph), sg = Math.random() < .5 ? 1 : -1, a0 = bearing(b, tg); return { n, as: Array.from({ length: n }, (_, i) => a0 + sg * GALE.turn * (i % 2 ? Math.ceil(i / 2) : -i / 2)) }; }   // 기체 쪽부터 좌우로 번갈아
  }
  return {};
}

/* ---------- 발동 ---------- */
export function deepExec(a, k, b, c, pow) {
  const fk = fs();
  switch (k) {
    case 'roll':
      a.ys.forEach((y, i) => { const dir = i % 2 ? -a.dir : a.dir; G.haz.push({ k: 's_roll', dir, x: dir > 0 ? -90 * fk : G.w + 90 * fk, y0: y, y, rot: rnd(0, TAU), wait: i * ROLL.gap, col: c, pow, t: 0 }); });
      thump(55, 22, .8, .4); noise(1.4, .12, 700, 120); break;
    case 'shell': G.haz.push({ k: 's_shell', n: a.n, made: 0, rings: [], col: c, pow, t: 0 }); break;
    case 'gale': G.haz.push({ k: 's_gale', as: a.as, col: c, pow, t: 0 }); break;
    case 'gwave': {   // 물결이 나오는 시각: 간격이 점점 줄어든다(처프)
      const ts = []; let t = GW.at; for (let i = 0; i < a.n; i++) { ts.push(t); t += GW.gap[0] + (GW.gap[1] - GW.gap[0]) * i / Math.max(1, a.n - 2); }
      G.haz.push({ k: 's_gw', ts, made: 0, crests: [], psi: a.psi, col: c, pow, t: 0 }); break;
    }
    case 'beads': {
      const s = G.ship, rings = a.ps.filter(p => !p.dead).map((p, i) => {
        const on = s.mode === 'orb' && s.p === p, a0 = on ? s.a + PI : rnd(0, TAU), dir = on ? -s.dir : (Math.random() < .5 ? 1 : -1);   // 기체가 있는 고리는 기체 반대편에서 기체 쪽으로
        return { p, a0, dir, rr: (p.R + p.cap) / 2, hit: Math.max(BEADS.r * fk, (p.cap - p.R) / 2 + 4 * fk), at: BEADS.at[i] || BEADS.at[0], lit: 0 };
      });
      G.haz.push({ k: 's_beads', rings, col: c, pow, t: 0 }); beep(1800, .2, 'sine', .05); break;
    }
    case 'sstars': G.haz.push({ k: 's_sstars', qs: a.qs, col: c, pow, t: 0 }); noise(1.2, .1, 3000, 600); break;
  }
}

/** 첫 분노: 보스가 죽을 때까지 남는 위험 요소 하나(BOSSES 의 rage) */
export function startRage(b) {
  const k = b.d.rage; if (!k) return;
  G.haz.push({ k: 's_rage', rage: k, col: 'hsl(' + b.d.hue + ',100%,72%)', hue: b.d.hue, a: rnd(0, TAU), next: 1, t: 0 });
  flashScreen(.3, 'hsl(' + b.d.hue + ',100%,70%)'); thump(40, 18, 1.4, .5); shakeAdd(10);
}

/** 굴러오는 쌍성의 두 덩이 중심 */
export const lobes = (h, fk) => { const L = ROLL.L * fk, c = Math.cos(h.rot), s = Math.sin(h.rot); return [{ x: h.x + c * L * .78, y: h.y + s * L * .78, r: ROLL.r[0] * fk }, { x: h.x - c * L * 1.22, y: h.y - s * L * 1.22, r: ROLL.r[1] * fk }]; };

/* ---------- 매 프레임 ---------- */
export function deepUpdate(h, dt, b, s) {
  const fk = fs(), sr = shipR();
  switch (h.k) {
    case 's_roll': {
      if (h.t < h.wait) break;
      h.x += h.dir * ROLL.v * fk * dt; h.rot += h.dir * ROLL.w * dt; h.y = h.y0 + Math.sin(h.t * 2.4) * 14 * fk;
      const [A, B] = lobes(h, fk);
      if (Math.hypot(s.x - A.x, s.y - A.y) < A.r + sr * .6 || Math.hypot(s.x - B.x, s.y - B.y) < B.r + sr * .6 || segD(s.x, s.y, A.x, A.y, B.x, B.y) < ROLL.neck * fk + sr * .6) hurt(h.x, h.y, h.pow);
      if (Math.random() < dt * 30) { const q = Math.random() < .6 ? A : B, an = rnd(0, TAU); G.parts.push({ x: q.x + Math.cos(an) * q.r, y: q.y + Math.sin(an) * q.r, vx: -h.dir * rnd(30, 90), vy: rnd(-30, 30), t: 0, l: .6, c: 'rgba(220,240,255,.7)', s: 2 }); }   // 서리 가루
      if (h.dir > 0 ? h.x > G.w + 110 * fk : h.x < -110 * fk) h.dead = true;
      break;
    }
    case 's_shell': {
      while (h.made < h.n && h.t >= .35 + h.made * SHELL.gap) { h.made++; h.rings.push({ r: b.hr, hit: new Set() }); thump(50, 22, .5, .45); b.flash = 1; shakeAdd(5); }
      const far = Math.max(Math.hypot(b.x, G.arenaBot - b.y), Math.hypot(G.w - b.x, G.arenaBot - b.y)) + 60 * fk, bw = SHELL.band * fk;
      for (const q of h.rings) {
        q.r += SHELL.v * fk * dt;
        for (const p of G.planets) if (!p.dead && !q.hit.has(p) && dist(p, b) < q.r) {   // 껍질이 지나간 행성은 바깥으로 밀린다
          q.hit.add(p); const an = bearing(b, p); p.shove = { t: 0, x0: p.x, y0: p.y, dx: Math.cos(an) * SHELL.push * fk, dy: Math.sin(an) * SHELL.push * fk };
          ringFx(p.x, p.y, h.col, p.R, p.R + 26 * fk, .35, 2);
        }
        const ds = dist(s, b);
        if (s.mode === 'free' && Math.abs(ds - q.r) < bw / 2 + sr * .6) hurt(b.x + (s.x - b.x) * (q.r - bw) / ds, b.y + (s.y - b.y) * (q.r - bw) / ds, h.pow);
      }
      for (const p of G.planets) if (p.shove) {
        const w = p.shove; w.t += dt; const f = Math.min(1, w.t / SHELL.slide), e = 1 - Math.pow(1 - f, 3);
        p.x = clamp(w.x0 + w.dx * e, p.R + 12 * fk, G.w - p.R - 12 * fk); p.y = w.y0 + w.dy * e; if (f >= 1) p.shove = null;
      }
      h.rings = h.rings.filter(q => q.r < far);
      if (h.made >= h.n && !h.rings.length && !G.planets.some(p => p.shove)) h.dead = true;
      break;
    }
    case 's_gale': {
      const len = Math.hypot(G.w, G.arenaBot - G.arenaTop) + 100 * fk;
      h.cur = -1;
      h.as.forEach((an, i) => {
        const t0 = GALE.at + i * GALE.gap + GALE.warn, u = h.t - t0;
        if (u < 0 || u > GALE.on) return;
        h.cur = i;
        if (!h['f' + i]) { h['f' + i] = 1; noise(GALE.on, .22, 1800, 200); thump(60, 26, .4, .35); shakeAdd(6); }
        if (Math.random() < dt * GALE.rocks / GALE.on) {   // 부채꼴 안에 파편이 흩어져 바깥으로 쏟아진다
          const ra = an + rnd(-1, 1) * GALE.half * .9, v = GALE.v * fk * rnd(.85, 1.15);
          G.haz.push({ k: 's_shot', kind: 'spit', x: b.x + Math.cos(ra) * b.hr, y: b.y + Math.sin(ra) * b.hr, vx: Math.cos(ra) * v, vy: Math.sin(ra) * v, go: 0, r: 8 * fk, col: h.col, pow: h.pow, t: 0 });
        }
        if (Math.random() < dt * 70) { const ra = an + rnd(-1, 1) * GALE.half, d = rnd(b.hr, len * .6); G.parts.push({ x: b.x + Math.cos(ra) * d, y: b.y + Math.sin(ra) * d, vx: Math.cos(ra) * rnd(420, 680), vy: Math.sin(ra) * rnd(420, 680), t: 0, l: .5, c: 'rgba(200,225,255,.55)', s: 2, line: true }); }
        if (s.mode === 'free' && Math.abs(angDiff(bearing(b, s), an)) < GALE.half) { const ra = bearing(b, s); s.vx += Math.cos(ra) * GALE.push * fk * dt; s.vy += Math.sin(ra) * GALE.push * fk * dt; }
      });
      if (h.t > GALE.at + (h.as.length - 1) * GALE.gap + GALE.warn + GALE.on + .2) h.dead = true;
      break;
    }
    case 's_gw': {
      const last = h.ts[h.ts.length - 1] || 1; b.gwA = (b.gwA || 0) + (3 + 9 * clamp(h.t / last, 0, 1)) * dt;   // 그림의 두 별이 점점 빨리 돈다(처프)
      while (h.made < h.ts.length && h.t >= h.ts[h.made]) { h.made++; h.crests.push({ r: b.hr, psi: h.psi }); thump(70 + h.made * 12, 30, .25, .35); shakeAdd(3); }   // psi: 무늬 방향(배 넷의 가운데)
      const far = Math.max(Math.hypot(b.x, G.arenaBot - b.y), Math.hypot(G.w - b.x, G.arenaBot - b.y)) + 40 * fk, ds = dist(s, b), ba = bearing(b, s);
      for (const q of h.crests) {
        q.r += GW.v * fk * dt;
        if (Math.abs(ds - q.r) < GW.band * fk / 2 + sr * .6 && Math.abs(Math.cos(2 * (ba - q.psi))) > GW.lobe) hurt(b.x + Math.cos(ba) * q.r, b.y + Math.sin(ba) * q.r, h.pow);
      }
      h.crests = h.crests.filter(q => q.r < far);
      if (h.made >= h.ts.length && !h.crests.length) h.dead = true;
      break;
    }
    case 's_beads': {
      let left = 0;
      for (const q of h.rings) {
        if (q.p.dead) { q.lit = BEADS.n; continue; }
        while (q.lit < BEADS.n && h.t >= q.at + q.lit * BEADS.step) {
          const c = beadAt(q, q.lit++);
          G.parts.push({ x: c.x, y: c.y, vx: 0, vy: 0, t: 0, l: .35, c: '#fff4f8', s: 7 }); ringFx(c.x, c.y, h.col, 4, q.hit, .3, 3);
          if (Math.hypot(s.x - c.x, s.y - c.y) < q.hit + sr * .6) hurt(c.x, c.y, h.pow);
          if (q.lit % 3 === 1) beep(900 + q.lit * 60, .05, 'triangle', .04);
        }
        if (q.lit < BEADS.n) left++;
      }
      if (!left && h.t > Math.max(...h.rings.map(q => q.at)) + BEADS.n * BEADS.step + .4) h.dead = true;
      break;
    }
    case 's_sstars':
      for (const q of h.qs) { const c = sPos(q, b, h.t); q.x = c.x; q.y = c.y; if (h.t > .5 && Math.hypot(s.x - c.x, s.y - c.y) < SSTAR.r * fk + sr * .6) hurt(c.x, c.y, h.pow); }
      if (h.t > SSTAR.dur) h.dead = true;
      break;
    case 's_rage': rageUpdate(h, dt, b, s, fk, sr); break;
  }
}

function rageUpdate(h, dt, b, s, fk, sr) {
  if (!b || b.state === 'dying') return;
  switch (h.rage) {
    case 'spray': {
      const R = RAGE.spray; h.a += R.spin * dt; b.roll = (b.roll || 0) + R.spin * dt;   // 아로코스 그림도 같이 빙글빙글 돈다(boss-art.js snowman)
      if (h.t >= h.next) {
        h.next = h.t + R.per;
        for (const sg of [0, PI]) { const an = h.a + sg, v = R.v * fk; G.haz.push({ k: 's_shot', kind: 'spit', x: b.x + Math.cos(an) * b.hr, y: b.y + Math.sin(an) * b.hr, vx: Math.cos(an) * v, vy: Math.sin(an) * v, go: 0, r: R.r * fk, col: '#cfe8ff', pow: R.pow, t: 0 }); }
        beep(1500 + Math.random() * 300, .04, 'triangle', .025);
      }
      break;
    }
    case 'ion': {
      const R = RAGE.ion, f = .5 - .5 * Math.cos(h.t * TAU / R.per);
      h.r = b.hr + (R.lo + (R.hi - R.lo) * f) * fk; h.a += R.w * dt;
      const ds = dist(s, b);
      if (h.t > 1.2 && s.mode === 'free' && Math.abs(ds - h.r) < R.band * fk / 2 + sr * .6) {
        const ba = bearing(b, s);
        if (Math.abs(angDiff(ba, h.a)) > R.gap / 2 && Math.abs(angDiff(ba, h.a + PI)) > R.gap / 2) hurt(b.x + Math.cos(ba) * h.r, b.y + Math.sin(ba) * h.r, R.pow);
      }
      break;
    }
    case 'kilonova': {
      const R = RAGE.kilonova; b.merged = 1;   // 그림이 한 덩이로 바뀐다(boss-art.js merger)
      if (h.t >= h.next) { h.next = h.t + R.per; shotRing(b, R.n, rnd(0, TAU), R.v * fk, R.r * fk, '#ffd24a', R.pow); flashScreen(.15, '#ffd890'); thump(50, 24, .5, .4); }
      break;
    }
    case 'echo': {
      const R = RAGE.echo;
      (h.hist = h.hist || []).push({ t: h.t, x: s.x, y: s.y }); while (h.hist.length && h.hist[0].t < h.t - R.lag - .3) h.hist.shift();
      h.marks = h.marks || [];
      if (h.t >= h.next + R.lag) { h.next = h.t + R.per - R.lag; const q = h.hist.find(e => e.t >= h.t - R.lag) || h.hist[0]; if (q) h.marks.push({ x: q.x, y: q.y, t: 0 }); }
      for (const m of h.marks) {
        m.t += dt;
        if (!m.boom && m.t >= R.warn) { m.boom = 1; ringFx(m.x, m.y, '#ffe8f4', 6, R.r * fk, .4, 5); noise(.4, .18, 3000, 300); if (Math.hypot(s.x - m.x, s.y - m.y) < R.r * fk + sr * .6) hurt(m.x, m.y, R.pow); }
      }
      h.marks = h.marks.filter(m => m.t < R.warn + .4);
      break;
    }
    case 'orbit': {
      const R = RAGE.orbit; if (!h.q) h.q = newS(R.e, R.reach, R.per);
      h.q.w += R.prec * dt; const c = sPos(h.q, b, h.t); h.q.x = c.x; h.q.y = c.y;
      if (h.t > 1 && Math.hypot(s.x - c.x, s.y - c.y) < SSTAR.r * fk + sr * .6) hurt(c.x, c.y, R.pow);
      break;
    }
    case 'shed':
      if (h.t >= h.next) { h.next = h.t + RAGE.shed.per; G.haz.push({ k: 's_throb', n: 1, gap: 1, v: RAGE.shed.v, open: RAGE.shed.open, rings: [], made: 0, prev: null, col: RAGE.shed.col, pow: RAGE.shed.pow, t: 0 }); }   // 미라 맥동 고리의 장치(star-tricks.js)
      break;
  }
}
