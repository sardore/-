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
import { G, g } from './state.js';
import { PI, TAU, rnd, clamp, hexA, kepler } from './util.js';
import { fs, shipR } from './stats.js';
import { hurt } from './boss-attacks.js';
import { ringFx, shakeAdd, flashScreen } from './fx.js';
import { beep, thump, noise } from './audio.js';
import { dist, disc, ring, line, dashed, solid, byPh } from './star-skills.js';

export const DEEP = new Set(['roll', 'shell', 'gale', 'gwave', 'beads', 'sstars']);

const ROLL = { v: 185, w: 2.5, L: 64, r: [32, 23], neck: 10, n: [2, 2, 3], gap: .7, dy: 170 };   // 구르는 속도 · 회전 각속도 · 두 덩이 중심 사이 반 · 큰·작은 덩이 반지름 · 목 두께 · 단계별 수 · 둘째가 출발하는 간격 · 둘째의 높이 차
const SHELL = { v: 215, band: 30, n: [1, 2, 2], gap: 1.25, push: 70, slide: .45 };   // 퍼지는 속도 · 껍질 두께 · 단계별 껍질 수 · 간격 · 행성이 밀리는 거리 · 밀리는 시간
const GALE = { n: [2, 3, 3], at: .3, gap: 1.05, warn: .75, on: 1.15, half: .32, rocks: 13, v: 400, push: 560, turn: .95 };   // 단계별 부채꼴 수 · 첫 바람 · 간격 · 예고 · 부는 시간 · 반각 · 파편 수 · 파편 속도 · 바람 가속 · 다음 부채꼴로 도는 각
const GW = { n: [3, 3, 4], at: .4, gap: [.9, .6], v: 230, band: 14, lobe: .85 };   // 단계별 물결 수 · 첫 물결 · 물결 간격(처음 → 끝) · 퍼지는 속도 · 두께 · 배 문턱(|cos2φ|, 넘으면 아프다)
const BEADS = { n: 14, k: 3, step: .075, at: [.5, 1.1, 1.7], r: 22 };   // 고리마다 진주 수 · 고리 수 · 진주 사이 · 고리마다 불붙기 시작 · 터지는 반지름
const SSTAR = { n: [3, 3, 4], e: [.78, .9], reach: [.55, .95], per: 2.3, dur: 5.6, r: 15 };   // 단계별 별 수 · 이심률 범위 · 원점이 닿는 깊이(보스~아레나 바닥 비율) · 공전 주기 · 지속 · 별 반지름
const RAGE = {
  spray: { per: .34, v: 170, r: 7, spin: 1.9, pow: .6 },   // 알갱이 간격 · 속도 · 크기 · 뿌리는 방향이 도는 각속도 · 피해
  ion: { lo: 110, hi: 330, per: 7, band: 16, gap: 1.05, w: .32, pow: .8 },   // 고리 반지름 범위(보스 표면에서) · 숨 주기 · 두께 · 틈 각 · 틈이 도는 각속도 · 피해
  shed: { per: 5.2, v: 200, pow: .8 },   // 껍질 간격 · 퍼지는 속도 · 피해
  kilonova: { per: 5.5, n: 16, v: 150, r: 8, pow: .7 },   // 파편 고리 간격 · 파편 수 · 속도 · 크기 · 피해
  echo: { per: 3.2, lag: 1.6, warn: 1, r: 58, pow: .8 },   // 간격 · 몇 초 전 자리 · 빛나다 터질 때까지 · 터지는 반지름 · 피해
  orbit: { per: 3.4, e: .85, reach: .8, prec: .12, pow: .9 }   // 공전 주기 · 이심률 · 원점 깊이 · 근점 이동(rad/s) · 피해
};
/** S 별 q 의 장반경(초점 = 보스, 원점이 아레나 깊이의 q.reach 까지) */
const sA = (q, b) => q.reach * Math.max(120, G.arenaBot - b.y) / (1 + q.e);
/** S 별 q 의 t 초 뒤 자리: 초점(보스) 기준 타원, 근점 방향 q.w */
function sPos(q, b, t) {
  const a = sA(q, b), E = kepler(TAU * t / q.per + q.m0, q.e), bb = a * Math.sqrt(1 - q.e * q.e), x = a * (Math.cos(E) - q.e), y = bb * Math.sin(E), c = Math.cos(q.w), s = Math.sin(q.w);
  return { x: b.x + x * c - y * s, y: b.y + x * s + y * c };
}
const newS = (e, reach, per) => ({ e, reach, per, w: -PI / 2 + rnd(-1.1, 1.1), m0: PI + rnd(-.4, .4) });   // 근점은 보스 위쪽, 원점은 아레나 안쪽. 원점 근처에서 출발한다
/** 진주 고리의 i 번째 진주 자리 */
const beadAt = (q, i) => { const an = q.a0 + q.dir * i * TAU / BEADS.n; return { x: q.p.x + Math.cos(an) * q.rr, y: q.p.y + Math.sin(an) * q.rr }; };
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
const lobes = (h, fk) => { const L = ROLL.L * fk, c = Math.cos(h.rot), s = Math.sin(h.rot); return [{ x: h.x + c * L * .78, y: h.y + s * L * .78, r: ROLL.r[0] * fk }, { x: h.x - c * L * 1.22, y: h.y - s * L * 1.22, r: ROLL.r[1] * fk }]; };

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
      if (h.t >= h.next) { h.next = h.t + RAGE.shed.per; G.haz.push({ k: 's_throb', n: 1, gap: 1, v: RAGE.shed.v, rings: [], made: 0, prev: null, col: h.col, pow: RAGE.shed.pow, t: 0 }); }   // 미라 맥동 고리의 장치(star-tricks.js)
      break;
  }
}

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
    case 's_sstars': if (b) for (const q of h.qs) drawS(q, b, h.col, fk, T, clamp(h.t / .5, 0, 1) * clamp((SSTAR.dur - h.t) / .4, 0, 1)); break;
    case 's_rage':
      if (h.rage === 'ion' && b && h.r) drawIon(h, b, fk, T);
      if (h.rage === 'orbit' && b && h.q && h.q.x != null) drawS(h.q, b, h.col, fk, T, clamp(h.t, 0, 1));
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

/** S 별: 궤도 타원(점선)과 근점에서 늘어나는 꼬리 */
function drawS(q, b, col, fk, T, al) {
  const a = sA(q, b), bb = a * Math.sqrt(1 - q.e * q.e);
  g.save(); g.translate(b.x, b.y); g.rotate(q.w); g.strokeStyle = hexA(col, .3 * al); g.lineWidth = 1.5; dashed(5, 8, -T * 20); g.beginPath(); g.ellipse(-a * q.e, 0, a, bb, 0, 0, TAU); g.stroke(); solid(); g.restore();
  if (q.x == null) return;
  const r = SSTAR.r * fk, gl = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 2.6); gl.addColorStop(0, 'rgba(255,255,255,' + al + ')'); gl.addColorStop(.35, hexA(col, .85 * al)); gl.addColorStop(1, hexA(col, 0));
  g.fillStyle = gl; disc(q.x, q.y, r * 2.6);
  g.strokeStyle = 'rgba(255,255,255,' + .8 * al + ')'; g.lineWidth = 1.3; line(q.x - r * 1.8, q.y, q.x + r * 1.8, q.y); line(q.x, q.y - r * 1.8, q.x, q.y + r * 1.8);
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
    case 'sstars': for (const q of a.qs) drawS(q, b, c, fk, T, .4 + .4 * pul); cnt(b.x, b.y + b.hr + 60 * fk); break;
    case 'gale': a.as.forEach((an, i) => { const L = (220 - i * 30) * fk; g.strokeStyle = hexA(c, (.55 - i * .12) * (.6 + .4 * pul)); g.lineWidth = 2; dashed(6, 6, -T * 50); for (const sg of [-1, 1]) line(b.x, b.y, b.x + Math.cos(an + sg * GALE.half) * L, b.y + Math.sin(an + sg * GALE.half) * L); solid(); }); cnt(b.x, b.y + b.hr + 60 * fk); break;
  }
}
