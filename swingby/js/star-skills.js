/* 항성 보스의 장치형 패턴 12종. 범위만 다른 존이 아니라 행성을 옮기거나 삼키고, 움직이는 탄·시야·포획 규칙을 바꾸는 기믹이다.
 *   duet       두 빛깔(알비레오) — 행성을 금빛·푸른빛으로 번갈아 나누고, 두 무리가 박자에 맞춰 번갈아 터진다(4~6박, 박자가 빨라진다). 박자마다 다른 빛깔 행성이나 공중에 있어야 한다
 *   tail       혜성 꼬리(미라) — 혜성이 기체 높이로 가로질렀다가 다른 높이로 되돌아오고, 꼬리는 벽처럼 오래 남아 맥동한다. 꼬리는 밝을 때만 다치게 하므로 어두워진 틈에 건넌다
 *   wings      날갯짓(데네브) — 두 번의 날갯짓이 아레나 행성을 모두 옆으로 밀고(돌던 기체도 함께 밀린다), 깃털이 흩날려 떨어진다
 *   eclipse    식(알골) — 세 턴 동안 기체 둘레만 보이도록 어두워지고, 어두운 짝별이 천천히 기체를 쫓는다
 *   soot       그을음(북쪽왕관자리 R) — 그을음 구름이 행성에 내려앉아 세 턴 동안 붙잡을 수 없게 한다. 첫 구름은 날아가는 동안 기체가 붙은 행성으로 방향을 바꾸고,
 *              내려앉을 때 그 행성을 돌던 기체는 다치며(pow > 0) 튕겨 난다
 *   pinwheel   바람개비(WR 104) — 아레나 행성 전체가 가운데를 축으로 돌고, 축에서 아레나 끝까지 감긴 나선 먼지 팔 둘이 행성과 함께 돈다.
 *              팔은 행성을 비켜 감기므로(행성 둘레가 틈) 도는 동안 팔을 가로지르는 비행은 다친다: 돌아가는 미로 안에서 같은 골을 따라 옮겨 다닌다
 *   facet      결정화(가넷 별) — 행성이 석류석으로 굳어 두 턴 뒤 깨지며 파편을 사방으로 쏜다. 파편 하나는 기체가 지금처럼 움직이면 닿을 자리를 앞질러 겨눈다
 *   seven      일곱 자매(플레이아데스) — 보스 둘레에 선 작은 별들이 차례로 돌진한다. 첫 별은 기체가 그대로 움직이면 닿을 자리(궤도를 돌던 그대로·날던 그대로)를 앞질러,
 *              나머지는 그 순간 기체가 있는 자리를 겨눈다. 앞지른 별이 올 때는 궤도를 벗어나 있어야 한다
 *   tide       조석(스피카) — 두 행성이 서로 끌려가 한가운데서 부딪혀 터지고, 파편이 사방으로 튄다(한 조각은 기체를 앞질러 겨눈다)
 *   lighthouse 등대(게 펄서) — 보스의 쌍둥이 빛줄기가 돌며 일정한 박자로 깜빡인다. 꺼진 틈에 지나간다
 *   stream     흡입(시그너스 X-1) — 행성을 끌어당겨 삼킨다. 삼켜지는 행성에 남아 있으면 크게 다친다. 삼킬 때마다 기체 쪽으로 부채꼴 탄을 뱉는다(opt.spit).
 *              끄는 동안 나는 기체도 보스 쪽으로 휘어 끌려온다
 *   storm      자기 울타리(마그네타) — 가까운 행성끼리 번개 울타리로 이어져 두 턴 동안 그 선을 지나면 다친다
 *   stomp      발구르기(알데바란) — 쿵 쿵 쿵 박자에 맞춰 땅이 울린다. 쿵 하는 순간 행성을 돌고 있으면 다친다(그때 공중에 있어야 한다)
 *   heart      심장 박동(안타레스) — 박동마다 행성이 심장 쪽으로 끌려갔다 돌아온다. 부푼 심장에 닿은 행성은 타 버린다
 *   cage       육각 감옥(리겔) — 기체가 있는 행성을 푸른 육각 벽이 가두고 돌며 조여 든다. 한쪽 틈으로 빠져나가야 한다
 *   ejecta     대분출(에타 카리나) — 용암 덩어리가 양옆으로 쏟아져 아레나 벽과 행성에 튕기며 한동안 돌아다닌다
 * 변형: data.js ATK 에 of 가 있는 패턴은 그 원래 패턴의 장치를 다른 보스가 자기 이름·색·피해와 일부 수치(opt)로 쓴다(히아데스·동반성·쌍성 공전·대감광·강착·포식).
 *   opt: n 단계별 돌진 별 수 · r 별 크기 · more 더 고르는 행성 수 · w 소용돌이 각속도 · arms 바람개비 팔 수 · spit 삼킨 뒤 뱉는 탄 { n, spread, v } · cols 두 빛깔 색
 * 흐름은 ops-skills.js 와 같다: boss-attacks.js 가 starTele/starExec/starUpdate/starTurn/starPing 을, draw-boss.js 가 starDrawTele/starDraw 를 부른다.
 * 오래 남는 것(식·그을음·결정·울타리)의 턴 수는 data.js ATK 의 keep(발동한 턴도 한 턴으로 센다). 위험 요소는 G.haz 에 k 가 's_' 로 시작하는 항목이다. 옮긴 행성은 사라질 때 제자리로 돌려놓아 다시 자랄 때 원래 자리에 난다. */
import { G, g } from './state.js';
import { PI, TAU, rnd, clamp, pickOf, hexA } from './util.js';
import { fs, arenaK, shipR, capOf, orbSpd } from './stats.js';
import { viewTop, viewBot } from './camera.js';
import { hurt, ejectFrom } from './boss-attacks.js';
import { ATK } from './data.js';
import { burst, sparks, ringFx, shakeAdd, flashScreen, punch } from './fx.js';
import { beep, thump, noise, vibe } from './audio.js';
import { TRICKS, trickTele, trickExec, trickUpdate, trickDraw, trickDrawTele } from './star-tricks.js';
import { DEEP, deepTele, deepExec, deepUpdate, deepDraw, deepDrawTele } from './star-deep.js';

export const STAR_SKILLS = new Set(['duet', 'tail', 'wings', 'eclipse', 'soot', 'pinwheel', 'facet', 'seven', 'tide', 'lighthouse', 'stream', 'storm', 'stomp', 'heart', 'cage', 'ejecta', ...TRICKS, ...DEEP]);   // TRICKS: star-tricks.js 의 2부 패턴 · DEEP: star-deep.js 의 3부 패턴
/** 장치를 고르는 원래 패턴 키와 변형 수치 */
const base = k => (ATK[k] && ATK[k].of) || k;
const opt = k => (ATK[k] && ATK[k].opt) || {};
export const isStar = k => STAR_SKILLS.has(base(k));

const GOLD = '#ffd24a', BLUE = '#7ab8ff';
const DUET = { first: 1, gap: [2.15, 1.9, 1.7], n: [3, 4, 5], appr: .8 };   // 첫 박자 · 단계별 박자 간격 · 단계별 박자 수 · 다가오는 고리가 보이는 시간
const TAIL = { life: 2.2, v: 380, amp: 46, dy: 150, per: .9, on: .45 };   // 꼬리 한 점이 남는 시간 · 혜성 속도 · 물결 높이 · 되돌아오는 길의 높이 차 · 꼬리 맥동 주기 · 그중 밝은(다치는) 비율
const WING = { at: [.35, 1.35], dx: 80, slide: .55 }; // 날갯짓 시각 · 행성이 밀리는 거리 · 미끄러지는 시간
const WHEEL = { from: .9, dur: 4.4, w: .36, r0: 30, b: 64, band: 12, clear: 22, step: 11 }; // 돌기 시작 · 도는 시간 · 각속도 · 나선 시작 반지름 · 나선 간격(한 바퀴에 2πb) · 팔 두께 · 행성 둘레 틈 여유 · 점 간격
const LIGHT = { from: .6, dur: 4, w: .8, on: .42, off: .62, half: .07 };
const FACET = { n: 12, v: 300, clear: 56, at: 90 };   // 깨질 때 파편 수(최대) · 속도 · 이웃 파편 판정 사이 최소 빈자리 · 그 빈자리를 재는 거리(깨진 자리 밖)
const SOOT = { fly: .9, home: .7 };   // 구름이 날아가는 시간 · 첫 구름이 기체를 따라 행성을 바꾸는 구간(비행 비율)
const SUCK = { dur: 2.4, more: 1, pull: 400, acc: 330, spit: { n: 7, spread: 1, v: 320 } };   // 끌려오는 시간 · 노린 행성 말고 더 끄는 행성 수 · 나는 기체를 끄는 거리·가속 · 삼킬 때 뱉는 부채꼴 탄(수 · 벌어진 각 · 속도)
const TIDE = { dur: 1.5, r: 82, shards: 10 };   // 끌려가는 시간 · 충돌 폭발 반지름 · 튀는 파편 수
const FENCE = { arm: .9 };
const STOMP = { at: 1, gap: .82, appr: .7, n: [3, 4, 5] };   // 첫 쿵 · 박자 간격 · 다가오는 고리가 보이는 시간 · 단계별 횟수
const HEART = { at: .7, gap: 1.1, in: .34, out: .55, pull: .9, max: 360, swell: 2.5, n: [3, 3, 4] };   // 수축 · 이완 · 끌려가는 비율·최대 거리 · 부푼 심장 반지름(보스의 배수)
const CAGE = { arm: .55, dur: 2.7, pad: 74, w: [.7, .9, 1.05], wall: 6 };   // 조이기 시작 · 조이는 시간 · 처음 벽과 궤도 사이 · 단계별 회전 속도
const EJECTA = { v: 250, r: 18, life: 5.2, fade: .6, n: [3, 4, 5] };

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const live = list => list.filter(p => !p.dead && !p.ghost);
const nearest = (list, p, n, lo = 0, hi = Infinity) => list.filter(q => q !== p && dist(q, p) > lo && dist(q, p) < hi).sort((u, v) => dist(u, p) - dist(v, p)).slice(0, n);
export const shipPlanet = () => G.ship.mode === 'orb' && G.ship.p && !G.ship.p.dead ? G.ship.p : null;
export const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
export const ring = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
export const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
export const dashed = (on, off, o) => { g.setLineDash([on, off]); g.lineDashOffset = o || 0; };
export const solid = () => g.setLineDash([]);
const segD = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)); };
const inWedge = (s, x, y, a, half, len) => {
  const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy); if (d > len || d < 10) return false;
  let df = Math.atan2(dy, dx) - a; df = Math.atan2(Math.sin(df), Math.cos(df));
  return Math.abs(df) < half + Math.atan2(shipR() * .6, Math.max(d, 30));
};
const keepIn = (p, fk) => { p.x = clamp(p.x, p.R + 12 * fk, G.w - p.R - 12 * fk); };
/** 행성을 없앤다: 돌던 기체는 튕겨 나고, 옮겨졌던 행성은 다시 자랄 자리(제자리)로 돌려놓는다 */
function kill(p, home) {
  if (p.dead) return;
  ejectFrom(p); burst(p.x, p.y, 'hsl(' + p.hue + ',90%,70%)', 26, 280);
  if (home) { p.x = home.x; p.y = home.y; }
  p.dead = true; p.re = 4;
}
/** 둘레가 터지는 반지름: 그 행성을 도는 궤도는 모두 든다 */
export const aroundR = (p, fk) => p.cap + 6 * fk;
export const byPh = (arr, ph) => arr[Math.min(ph, arr.length - 1)];
/** 심장 박동: 제자리에서 심장 쪽으로 끌려가는 거리, 부푼 심장 반지름, 끌려가면 타는 행성인가 */
const heartPull = (d, fk) => Math.min(d * HEART.pull, HEART.max * fk);
const heartR = b => b.hr * HEART.swell;
const heartBurns = (p, home, b, fk) => { const d = dist(home, b); return d - heartPull(d, fk) < heartR(b) + p.R; };
/** 육각 감옥: 지금 꼭짓점 반지름 */
function cageR(h, fk) { const f = clamp((h.t - CAGE.arm) / CAGE.dur, 0, 1); return h.r0 + (h.p.R + 4 * fk - h.r0) * f * f; }
const cageV = (h, r, i) => { const an = h.rot + i * TAU / 6; return { x: h.p.x + Math.cos(an) * r, y: h.p.y + Math.sin(an) * r }; };
/** 그을음이 내려앉아 붙잡을 수 없는 행성인가 (player.js 포획 판정) */
export const sooted = p => G.haz.some(h => h.k === 's_sooted' && h.p === p);

/* ---------- 예고: 정해 둘 것을 고른다 ---------- */
export function starTele(k, b, al) {
  const fk = fs(), K = arenaK(), pl = live(al.length ? al : G.planets), ph = b.phase, sp = shipPlanet(), tg = sp && pl.includes(sp) ? sp : pickOf(pl), o = opt(k), more = o.more || 0;
  switch (base(k)) {
    case 'duet': { const ps = pl.slice().sort((u, v) => u.x - v.x), o = Math.random() < .5 ? 0 : 1; return { ps, grp: ps.map((p, i) => (i + o) % 2), o, n: byPh(DUET.n, ph), gap: byPh(DUET.gap, ph) }; }
    case 'tail': { const mid = (b.y + b.hr + G.arenaBot) / 2; return { dir: Math.random() < .5 ? 1 : -1, y: tg.y, y2: tg.y + (tg.y > mid ? -1 : 1) * TAIL.dy * fk }; }
    case 'wings': return { dir: Math.random() < .5 ? 1 : -1 };
    case 'eclipse': return {};
    case 'soot': return { ps: [tg, ...nearest(pl, tg, 1 + ph + more)] };
    case 'pinwheel': return { dir: Math.random() < .5 ? 1 : -1, cy: (b.y + b.hr + G.arenaBot) / 2, w: o.w || WHEEL.w, arms: o.arms != null ? o.arms : 2 };
    case 'facet': return { ps: [tg, ...nearest(pl, tg, ph)] };
    case 'seven': return { n: o.n ? byPh(o.n, ph) : ph ? 7 : 5, r: (o.r || 12) * fk, v: o.v || 420 };   // 돌진 속도
    case 'tide': {
      for (const a of [tg, ...pl.slice().sort(() => Math.random() - .5)]) { const c = nearest(pl, a, 1, 140 * fk, 460 * fk)[0]; if (c) return { p1: a, p2: c }; }
      return { p1: tg, p2: tg };
    }
    case 'lighthouse': return { dir: Math.random() < .5 ? 1 : -1 };
    case 'stream': return { ps: [tg, ...nearest(pl, tg, (ph ? 1 : 0) + (o.more ?? SUCK.more))] };
    case 'storm': {
      const pairs = [], used = new Set();
      for (const p of [tg, ...pl.slice().sort(() => Math.random() - .5)]) {
        if (pairs.length >= 2 + ph) break;
        const q = nearest(pl, p, 3, 0, 380 * fk).find(c => !used.has(p.i + ':' + c.i) && !used.has(c.i + ':' + p.i));
        if (q) { pairs.push([p, q]); used.add(p.i + ':' + q.i); }
      }
      void K; return { pairs };
    }
    case 'stomp': return { n: byPh(STOMP.n, ph) };
    case 'heart': return { n: byPh(HEART.n, ph) };
    case 'cage': return { ps: [tg], gap: Math.floor(rnd(0, 6)), dir: Math.random() < .5 ? 1 : -1 };
    case 'ejecta': return { n: byPh(o.n || EJECTA.n, ph) };
    default: return DEEP.has(base(k)) ? deepTele(base(k), b, ph, o, tg) : trickTele(base(k), b, ph, o);
  }
  return {};
}

/* ---------- 발동 ---------- */
export function starExec(a, b, c, pow) {
  const fk = fs(), keep = ATK[a.k].keep;
  switch (base(a.k)) {
    case 'duet': {   // 예고 뒤 밀려난 행성은 빠지고 새 행성도 빛깔을 받도록, 발동할 때 지금 행성을 다시 x 순서로 나눈다
      const ps = live(G.planets).filter(p => p.y < G.arenaBot).sort((u, v) => u.x - v.x);
      G.haz.push({ k: 's_duet', ps, grp: ps.map((p, i) => (i + a.o) % 2), n: a.n, gap: a.gap, done: 0, col: c, pow, t: 0 }); break;
    }
    case 'tail': G.haz.push({ k: 's_comet', dir: a.dir, x: a.dir > 0 ? -40 * fk : G.w + 40 * fk, y0: a.y, y2: a.y2, y: a.y, pass: 0, tp: 0, trail: [], ts: 0, col: c, pow, t: 0 }); noise(1.6, .14, 2400, 400); break;
    case 'wings': G.haz.push({ k: 's_wings', dir: a.dir, flaps: 0, fs: [], col: c, pow, t: 0 }); break;
    case 'eclipse': G.haz.push({ k: 's_eclipse', turns: keep, x: b.x, y: b.y + b.hr, dark: 0, col: c, pow, t: 0 }); thump(50, 20, 1.4, .4); break;
    case 'soot': G.haz.push({ k: 's_soot', keep, cl: a.ps.filter(p => !p.dead).map((p, i) => ({ p, x0: b.x, y0: b.y + b.hr * .5, x: b.x, y: b.y, at: i * .18, landed: false })), col: c, pow, t: 0 }); noise(.9, .16, 600, 120); break;
    case 'pinwheel': G.haz.push({ k: 's_wheel', dir: a.dir, w: a.w, cx: G.w / 2, cy: a.cy, rot: 0, arms: wheelArms(G.w / 2, a.cy, a.dir, a.arms), col: c, pow, t: 0 }); break;
    case 'facet': a.ps.forEach((p, i) => { if (p.dead) return; G.haz.push({ k: 's_crystal', p, aim: i === 0, turns: keep, born: 0, col: c, pow, t: 0 }); ringFx(p.x, p.y, c, p.R, p.R + 40 * fk, .5, 3); }); beep(880, .2, 'triangle', .08); break;
    case 'seven': for (let i = 0; i < a.n; i++) {
      const an = PI * (.12 + .76 * i / (a.n - 1)), r = b.hr + 62 * fk;
      G.haz.push({ k: 's_shot', kind: 'sister', x: b.x + Math.cos(an) * r, y: b.y + Math.sin(an) * r * .8, vx: 0, vy: 0, wait: .7 + i * .3, lead: i === 0, v: a.v, go: -1, r: a.r, col: c, pow, t: 0 });
    } break;
    case 'tide': if (a.p1 !== a.p2 && !a.p1.dead && !a.p2.dead) G.haz.push({ k: 's_tide', p1: a.p1, p2: a.p2, h1: { x: a.p1.x, y: a.p1.y }, h2: { x: a.p2.x, y: a.p2.y }, mx: (a.p1.x + a.p2.x) / 2, my: (a.p1.y + a.p2.y) / 2, boom: false, col: c, pow, t: 0 }); break;
    case 'lighthouse': G.haz.push({ k: 's_light', dir: a.dir, ang: PI / 2 - a.dir * 1.35, col: c, pow, t: 0 }); break;
    case 'stream': {   // 예고한 뒤 두 턴 사이 화면 아래로 밀려나 사라진 행성은 아직 화면에 있는 가장 가까운 행성으로 바꾼다
      const ok = p => !p.dead && G.planets.includes(p) && p.y < G.arenaBot, ps = a.ps.filter(ok), sp = shipPlanet() || G.ship;
      ps.push(...nearest(live(G.planets).filter(p => ok(p) && !ps.includes(p)), sp, a.ps.length - ps.length));
      G.haz.push({ k: 's_suck', ps: ps.map(p => ({ p, home: { x: p.x, y: p.y }, eaten: false })), spit: opt(a.k).spit || SUCK.spit, col: c, pow, t: 0 }); thump(55, 22, 2.2, .35); break;
    }
    case 'storm': G.haz.push({ k: 's_fence', pairs: a.pairs.filter(([p, q]) => !p.dead && !q.dead), turns: keep, col: c, pow, t: 0 }); break;
    case 'stomp': G.haz.push({ k: 's_stomp', n: a.n, done: 0, col: c, pow, t: 0 }); thump(55, 22, .5, .3); break;
    case 'heart': G.haz.push({ k: 's_heart', n: a.n, beat: -1, ps: live(G.planets).map(p => ({ p, home: { x: p.x, y: p.y } })), col: c, pow, t: 0 }); break;
    case 'cage': { const p = a.ps[0]; if (p.dead) break; G.haz.push({ k: 's_cage', p, gap: a.gap, dir: a.dir, rot: rnd(0, TAU), w: byPh(CAGE.w, b.phase), r0: p.cap + CAGE.pad * fk, col: c, pow, t: 0 }); ringFx(p.x, p.y, '#fff', p.R, p.cap + CAGE.pad * fk, .4, 4); beep(980, .25, 'triangle', .08); break; }
    case 'ejecta': for (let i = 0; i < a.n; i++) {
      const sd = i % 2 ? 1 : -1, an = PI / 2 + sd * rnd(.45, 1.25), v = EJECTA.v * rnd(.85, 1.15) * fk;
      G.haz.push({ k: 's_rock', x: b.x + Math.cos(an) * b.hr, y: b.y + Math.sin(an) * b.hr, vx: Math.cos(an) * v, vy: Math.sin(an) * v, r: EJECTA.r * rnd(.85, 1.2) * fk, ang: rnd(0, TAU), spin: rnd(-3, 3), seed: rnd(0, 99), col: c, pow, t: 0 });
    } burst(b.x, b.y + b.hr * .5, c, 40, 360); thump(60, 24, .7, .45); noise(.9, .3, 2200, 150); shakeAdd(11); flashScreen(.15, c); break;
    default: if (DEEP.has(base(a.k))) deepExec(a, base(a.k), b, c, pow); else trickExec(a, base(a.k), b, c, pow, keep);
  }
}

/* ---------- 매 프레임 ---------- */
export function starUpdate(h, dt, b, s) {
  const fk = fs(), sr = shipR();
  switch (h.k) {
    case 's_duet':
      while (h.done < h.n && h.t >= DUET.first + h.done * h.gap) {
        const gi = h.done++ % 2, col = gi ? BLUE : GOLD;
        h.ps.forEach((p, i) => {
          if (h.grp[i] !== gi || p.dead) return;
          const r = aroundR(p, fk); ringFx(p.x, p.y, col, p.R, r * 1.25, .45, 5); burst(p.x, p.y, col, 14, 220);
          if (dist(s, p) < r + sr * .6) hurt(p.x, p.y, h.pow);
        });
        thump(110, 40, .35, .3); shakeAdd(7); flashScreen(.1, col);
      }
      if (h.done >= h.n && h.t > DUET.first + (h.n - 1) * h.gap + .6) h.dead = true;
      break;
    case 's_comet': {
      let out = h.dir > 0 ? h.x > G.w + 60 * fk : h.x < -60 * fk;
      if (out && !h.pass) { h.pass = 1; h.tp = 0; h.dir = -h.dir; h.y0 = h.y2; out = false; noise(1.2, .12, 2400, 400); }   // 되돌아온다
      h.tp += dt; h.lit = (h.t / TAIL.per) % 1 < TAIL.on;
      if (!out) {
        h.x += h.dir * TAIL.v * fk * dt; h.y = h.y0 + Math.sin(h.tp * 3) * TAIL.amp * fk;
        if ((h.ts += dt) > .035) { h.ts = 0; h.trail.push({ x: h.x, y: h.y, t: 0 }); }
        if (Math.random() < dt * 60) G.parts.push({ x: h.x, y: h.y, vx: -h.dir * rnd(40, 120), vy: rnd(-40, 40), t: 0, l: .5, c: h.col, s: 3 });
      }
      for (const q of h.trail) q.t += dt;
      h.trail = h.trail.filter(q => q.t < TAIL.life);
      if (!out && Math.hypot(s.x - h.x, s.y - h.y) < 22 * fk + sr) hurt(h.x, h.y, h.pow);
      else if (h.lit) for (const q of h.trail) if (q.t < TAIL.life * .9 && Math.hypot(s.x - q.x, s.y - q.y) < tailW(q, fk) / 2 + sr * .6) { hurt(q.x, q.y, h.pow * .6); break; }
      if (out && !h.trail.length) h.dead = true;
      break;
    }
    case 's_wings': {
      while (h.flaps < 2 && h.t >= WING.at[h.flaps]) {
        const d = h.flaps ? -h.dir : h.dir; h.flaps++;
        for (const p of G.planets) if (!p.dead) p.wing = { t: 0, x0: p.x, dx: d * WING.dx * fk };
        if (s.mode === 'free') s.vx += d * 260 * fk;
        for (let i = 0; i < 4; i++) h.fs.push({ x: b.x + rnd(-1, 1) * b.hr * 1.6, y: b.y + b.hr * .4, vx: d * rnd(40, 140) * fk, vy: rnd(110, 160) * fk, t: 0, ph: rnd(0, TAU) });
        noise(.6, .22, 900, 150); shakeAdd(5);
        for (let i = 0; i < 30; i++) G.parts.push({ x: d > 0 ? rnd(-10, G.w * .3) : rnd(G.w * .7, G.w + 10), y: rnd(G.arenaTop, G.arenaBot), vx: d * rnd(380, 600), vy: rnd(-20, 20), t: 0, l: .6, c: 'rgba(220,245,255,.6)', s: 2, line: true });
      }
      for (const p of G.planets) if (p.wing) {
        const w = p.wing; w.t += dt; const f = Math.min(1, w.t / WING.slide), e = 1 - Math.pow(1 - f, 3);
        p.x = w.x0 + w.dx * e; keepIn(p, fk); if (f >= 1) p.wing = null;
      }
      for (const q of h.fs) {
        q.t += dt; q.x += (q.vx + Math.sin(q.t * 3 + q.ph) * 70 * fk) * dt; q.y += q.vy * dt; q.vx *= .985;
        if (Math.hypot(s.x - q.x, s.y - q.y) < 11 * fk + sr * .6) { q.hit = true; hurt(q.x, q.y, h.pow); }
      }
      h.fs = h.fs.filter(q => !q.hit && q.y < G.arenaBot + 80 * fk);
      if (h.flaps >= 2 && h.t > 2 && !h.fs.length && !G.planets.some(p => p.wing)) h.dead = true;
      break;
    }
    case 's_eclipse': {
      h.dark = Math.min(1, h.dark + dt * 1.2);
      if (h.t > 1) {
        const dx = s.x - h.x, dy = s.y - h.y, d = Math.hypot(dx, dy) || 1, v = 64 * fk;
        h.x += dx / d * v * dt; h.y += dy / d * v * dt;
        if (d < 28 * fk + sr) hurt(h.x, h.y, h.pow);
      }
      break;
    }
    case 's_soot': {
      for (const c of h.cl) {
        if (c.landed) continue;
        const f = clamp((h.t - c.at) / SOOT.fly, 0, 1), e = f * f, sp = shipPlanet();
        if (c === h.cl[0] && f < SOOT.home && sp && sp !== c.p && !sooted(sp) && !h.cl.some(q => q.p === sp)) c.p = sp;   // 첫 구름은 기체가 옮겨 간 행성으로 꺾는다
        c.x = c.x0 + (c.p.x - c.x0) * e; c.y = c.y0 + (c.p.y - c.y0) * e - Math.sin(f * PI) * 60 * fk;
        if (f >= 1) {
          c.landed = true;
          if (!c.p.dead) { G.haz.push({ k: 's_sooted', p: c.p, turns: h.keep, t: 0 }); if (h.pow > 0 && shipPlanet() === c.p) hurt(c.p.x, c.p.y, h.pow); ejectFrom(c.p); burst(c.p.x, c.p.y, '#5a5448', 22, 160); thump(90, 30, .3, .25); }
        }
      }
      if (h.cl.every(c => c.landed)) h.dead = true;
      break;
    }
    case 's_wheel': {
      const on = h.t > WHEEL.from && h.t < WHEEL.from + WHEEL.dur, w = on ? h.dir * h.w : 0;
      if (w) {
        const da = w * dt, c = Math.cos(da), sn = Math.sin(da), top = b.y + b.hr + 30 * fk;
        for (const p of G.planets) {
          if (p.dead || p.ghost) continue;
          const dx = p.x - h.cx, dy = p.y - h.cy;
          p.x = h.cx + dx * c - dy * sn; p.y = Math.max(top + p.R, h.cy + dx * sn + dy * c); keepIn(p, fk);
        }
        h.rot += da;
      }
      if (h.t > WHEEL.from - .1 && h.t < WHEEL.from + WHEEL.dur) {   // 팔은 행성과 함께 돈다: 기체를 팔 좌표로 돌려 가장 가까운 점과 잰다
        const c = Math.cos(-h.rot), sn = Math.sin(-h.rot), dx = s.x - h.cx, dy = s.y - h.cy, x = dx * c - dy * sn, y = dx * sn + dy * c, lim = WHEEL.band * fk / 2 + sr * .6 + WHEEL.step * fk * .5;
        for (const arm of h.arms) for (const q of arm) if (!q.gap && Math.abs(q.x - x) < lim && Math.abs(q.y - y) < lim && Math.hypot(q.x - x, q.y - y) < lim) { hurt(s.x, s.y, h.pow); break; }
      }
      if (h.t > WHEEL.from + WHEEL.dur + .4) h.dead = true;
      break;
    }
    case 's_crystal': h.born = Math.min(1, h.born + dt * 2); if (h.p.dead) h.dead = true; break;
    case 's_shot': {
      if (h.kind === 'sister' && h.go < 0) {
        h.x += Math.sin(h.t * 4 + h.wait * 7) * 10 * fk * dt;
        if (h.t >= h.wait) {   // 첫 별은 앞질러(닿는 데 걸릴 시간만큼 기체가 지금처럼 움직인 자리), 나머지는 지금 자리를 겨눈다
          const v = h.v * fk, at = h.lead ? leadAt(s, Math.hypot(s.x - h.x, s.y - h.y) / v) : s, dx = at.x - h.x, dy = at.y - h.y, d = Math.hypot(dx, dy) || 1;
          h.vx = dx / d * v; h.vy = dy / d * v; h.go = 0; beep(1200, .06, 'triangle', .05);
        }
        break;
      }
      if (h.go >= 0) h.go += dt;
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (Math.random() < dt * 40) G.parts.push({ x: h.x, y: h.y, vx: -h.vx * .1, vy: -h.vy * .1, t: 0, l: .35, c: h.col, s: 2.5 });
      if (Math.hypot(s.x - h.x, s.y - h.y) < h.r + sr * .6) { hurt(h.x, h.y, h.pow); h.dead = true; }
      if (h.x < -60 || h.x > G.w + 60 || h.y > G.arenaBot + 140 * fk || h.y < G.arenaTop - 300 * fk || h.go > 3) h.dead = true;
      break;
    }
    case 's_tide': {
      const p1 = h.p1, p2 = h.p2;
      if (!h.boom) {
        if (p1.dead || p2.dead) { h.dead = true; break; }
        const f = Math.min(1, h.t / TIDE.dur), e = f * f * f, L = dist(h.h1, h.h2) || 1, ux = (h.h2.x - h.h1.x) / L, uy = (h.h2.y - h.h1.y) / L;
        p1.x = h.h1.x + (h.mx - ux * p1.R - h.h1.x) * e; p1.y = h.h1.y + (h.my - uy * p1.R - h.h1.y) * e;
        p2.x = h.h2.x + (h.mx + ux * p2.R - h.h2.x) * e; p2.y = h.h2.y + (h.my + uy * p2.R - h.h2.y) * e;
        if (f >= 1) {
          h.boom = true; h.bt = h.t;
          kill(p1, h.h1); kill(p2, h.h2);
          const r = TIDE.r * fk; ringFx(h.mx, h.my, '#fff', 8, r * 1.2, .45, 6); burst(h.mx, h.my, h.col, 40, 380);
          thump(70, 30, .6, .45); noise(.7, .3, 3000, 200); shakeAdd(13); flashScreen(.2, h.col);
          if (Math.hypot(s.x - h.mx, s.y - h.my) < r + sr * .6) hurt(h.mx, h.my, h.pow);
          shards(h.mx, h.my, r * .5, TIDE.shards, h.col, h.pow * .8);   // 부딪힌 자리에서 파편이 사방으로 튄다
        }
      } else if (h.t > h.bt + .5) h.dead = true;
      break;
    }
    case 's_light': {
      const k = h.t - LIGHT.from;
      if (k > 0 && k < LIGHT.dur) {
        h.ang += h.dir * LIGHT.w * dt;
        h.on = k % (LIGHT.on + LIGHT.off) < LIGHT.on;
        if (h.on) for (const sg of [0, PI]) if (inWedge(s, b.x, b.y, h.ang + sg, LIGHT.half, 1100 * arenaK())) hurt(s.x - Math.cos(h.ang + sg) * 10, s.y, h.pow);
      } else h.on = false;
      if (k > LIGHT.dur) h.dead = true;
      break;
    }
    case 's_suck': {
      const f = Math.min(1, h.t / SUCK.dur), e = f * f;
      for (const q of h.ps) {
        if (q.eaten) continue;
        const p = q.p; if (p.dead) { q.eaten = true; continue; }
        p.x = q.home.x + (b.x - q.home.x) * e; p.y = q.home.y + (b.y - q.home.y) * e;
        if (Math.random() < dt * 40) { const an = rnd(0, TAU); G.parts.push({ x: p.x + Math.cos(an) * p.R, y: p.y + Math.sin(an) * p.R, vx: (b.x - p.x) * .8, vy: (b.y - p.y) * .8, t: 0, l: .6, c: h.col, s: 2.5 }); }
        if (f >= 1 || dist(p, b) < b.hr * .8) {
          q.eaten = true;
          const on = s.mode === 'orb' && s.p === p;
          kill(p, q.home); if (on) hurt(b.x, b.y, h.pow * 1.5);
          burst(b.x, b.y, h.col, 30, 260); thump(60, 25, .5, .4); shakeAdd(10); b.flash = 1;
          const sp = h.spit, a0 = Math.atan2(s.y - b.y, s.x - b.x);   // 삼킨 것을 기체 쪽으로 부채꼴로 뱉는다: 가운데 탄은 기체를 곧장 겨눈다
          for (let i = 0; i < sp.n; i++) { const an = a0 + (i - (sp.n - 1) / 2) * sp.spread / Math.max(1, sp.n - 1), v = sp.v * fk; G.haz.push({ k: 's_shot', kind: 'spit', x: b.x + Math.cos(an) * b.hr, y: b.y + Math.sin(an) * b.hr, vx: Math.cos(an) * v, vy: Math.sin(an) * v, go: 0, r: 8 * fk, col: h.col, pow: h.pow * .7, t: 0 }); }
        }
      }
      if (s.mode === 'free' && f < 1) { const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy) || 1; if (d < SUCK.pull * fk) { s.vx += dx / d * SUCK.acc * fk * dt; s.vy += dy / d * SUCK.acc * fk * dt; } }   // 나는 기체도 휘어 끌려온다
      if (h.ps.every(q => q.eaten)) h.dead = true;
      break;
    }
    case 's_fence': {
      if (h.t < FENCE.arm) break;
      if (!h.armed) { h.armed = true; thump(160, 60, .2, .25, 'square'); }
      for (const [p, q] of h.pairs) {
        if (p.dead || q.dead) continue;
        const L = dist(p, q) || 1, ux = (q.x - p.x) / L, uy = (q.y - p.y) / L;
        if (segD(s.x, s.y, p.x + ux * p.R, p.y + uy * p.R, q.x - ux * q.R, q.y - uy * q.R) < 7 * fk + sr * .5) { hurt(s.x - uy * 20, s.y + ux * 20, h.pow); break; }
      }
      if (Math.random() < dt * 20) { const pr = pickOf(h.pairs); if (pr && !pr[0].dead && !pr[1].dead) { const f = Math.random(); sparks(pr[0].x + (pr[1].x - pr[0].x) * f, pr[0].y + (pr[1].y - pr[0].y) * f, '#fff', 2, 120, rnd(0, TAU), 1); } }
      break;
    }
    case 's_stomp': {
      while (h.done < h.n && h.t >= STOMP.at + h.done * STOMP.gap) {
        h.done++;
        for (const p of live(G.planets)) {
          ringFx(p.x, p.y, h.col, p.R, aroundR(p, fk) + 10 * fk, .35, 4);
          for (let i = 0; i < 5; i++) sparks(p.x + rnd(-1, 1) * p.R, p.y + p.R * .9, 'rgba(255,190,120,.8)', 1, 140, -PI / 2 + rnd(-.6, .6), 1);
        }
        if (s.mode === 'orb' && s.p && !s.p.dead) hurt(s.x, s.y + 40 * fk, h.pow);   // 아래에서 차 올린다
        thump(52, 22, .4, .5); noise(.35, .3, 900, 80); shakeAdd(12); flashScreen(.07, h.col); punch(.03); vibe(30);
      }
      if (h.done >= h.n && h.t > STOMP.at + (h.n - 1) * STOMP.gap + .5) h.dead = true;
      break;
    }
    case 's_heart': {
      const k0 = h.t - HEART.at, i = Math.floor(k0 / HEART.gap), lt = k0 - i * HEART.gap;
      let k = 0;
      if (k0 >= 0 && i < h.n) {
        k = lt < HEART.in ? 1 - Math.pow(1 - lt / HEART.in, 3) : lt < HEART.in + HEART.out ? 1 - (lt - HEART.in) / HEART.out : 0;
        if (lt < HEART.in && h.beat !== i) { h.beat = i; thump(48, 20, .5, .5); }
        if (lt >= HEART.in && h.burnt !== i) { // 수축이 끝난 순간: 부푼 심장에 닿은 행성이 탄다
          h.burnt = i; const R = heartR(b);
          ringFx(b.x, b.y, h.col, b.hr, R + 60 * fk, .45, 6); ringFx(b.x, b.y, '#fff', b.hr, R, .3, 3); shakeAdd(9); flashScreen(.1, h.col); thump(70, 28, .3, .4);
          for (const q of h.ps) if (!q.p.dead && dist(q.p, b) < R + q.p.R + 2) { const on = s.mode === 'orb' && s.p === q.p; kill(q.p, q.home); if (on) hurt(b.x, b.y, h.pow); }
        }
      }
      h.sq = k;   // 지금 수축 정도(0~1): 그리기에 쓴다
      for (const q of h.ps) {
        const p = q.p; if (p.dead) continue;
        const d = dist(q.home, b) || 1, m = heartPull(d, fk) * k;
        p.x = q.home.x + (b.x - q.home.x) / d * m; p.y = q.home.y + (b.y - q.home.y) / d * m;
      }
      if (k0 > (h.n - 1) * HEART.gap + HEART.in + HEART.out + .1) { for (const q of h.ps) if (!q.p.dead) { q.p.x = q.home.x; q.p.y = q.home.y; } h.dead = true; }
      break;
    }
    case 's_cage': {
      const p = h.p; if (p.dead) { h.dead = true; break; }
      h.rot += h.dir * h.w * dt;
      const r = cageR(h, fk);
      if (h.t > CAGE.arm) for (let i = 0; i < 6; i++) {
        if (i === h.gap) continue;
        const v1 = cageV(h, r, i), v2 = cageV(h, r, i + 1);
        if (segD(s.x, s.y, v1.x, v1.y, v2.x, v2.y) < CAGE.wall * fk + sr * .5) { hurt(p.x, p.y, h.pow); break; }
      }
      if (h.t >= CAGE.arm + CAGE.dur) { // 다 조였다: 행성이 깨진다
        const on = dist(s, p) < r + sr; kill(p, null); if (on) hurt(p.x, p.y, h.pow);
        ringFx(p.x, p.y, '#fff', 4, p.R + 70 * fk, .4, 5); ringFx(p.x, p.y, h.col, 4, p.R + 110 * fk, .6, 3);
        for (let i = 0; i < 6; i++) sparks(p.x, p.y, i % 2 ? '#fff' : h.col, 3, 300, i * TAU / 6 + h.rot, .4);
        beep(1500, .18, 'triangle', .1); noise(.5, .28, 5000, 900); shakeAdd(10);
        h.dead = true;
      }
      break;
    }
    case 's_rock': {
      h.x += h.vx * dt; h.y += h.vy * dt; h.ang += h.spin * dt;
      const fading = h.t > EJECTA.life - EJECTA.fade;
      if (h.x < h.r && h.vx < 0 || h.x > G.w - h.r && h.vx > 0) { h.vx *= -1; sparks(h.x, h.y, h.col, 5, 160, h.vx > 0 ? 0 : PI, .9); thump(150, 60, .08, .12); }
      if (h.y < G.arenaTop + h.r && h.vy < 0 || h.y > G.arenaBot - h.r && h.vy > 0) { h.vy *= -1; sparks(h.x, h.y, h.col, 5, 160, h.vy > 0 ? PI / 2 : -PI / 2, .9); thump(150, 60, .08, .12); }
      for (const p of G.planets) {
        if (p.dead || p.ghost) continue;
        const dx = h.x - p.x, dy = h.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d < p.R + h.r) { const nx = dx / d, ny = dy / d, vn = h.vx * nx + h.vy * ny; if (vn < 0) { h.vx -= 2 * vn * nx; h.vy -= 2 * vn * ny; sparks(h.x, h.y, h.col, 6, 180, Math.atan2(ny, nx), .8); thump(130, 50, .08, .14); } h.x = p.x + nx * (p.R + h.r); h.y = p.y + ny * (p.R + h.r); }
      }
      if (Math.random() < dt * 30) G.parts.push({ x: h.x, y: h.y, vx: -h.vx * .15 + rnd(-20, 20), vy: -h.vy * .15 + rnd(-20, 20), t: 0, l: .45, c: Math.random() < .5 ? h.col : '#ffd27a', s: 2.5 });
      if (!fading && Math.hypot(s.x - h.x, s.y - h.y) < h.r + sr * .6) { hurt(h.x, h.y, h.pow); burst(h.x, h.y, h.col, 18, 220); h.dead = true; }
      if (h.t > EJECTA.life) h.dead = true;
      break;
    }
    default: trickUpdate(h, dt, b, s); deepUpdate(h, dt, b, s);   // 두 모듈은 저마다 자기 h.k 만 다룬다
  }
}

/** 턴이 지날 때(h.turns 가 하나 줄어든 뒤): 결정은 다 굳으면 깨진다 */
export function starTurn(h) {
  if (h.k !== 's_crystal' || h.turns > 0) return;
  const p = h.p, fk = fs(); if (p.dead) return;
  const s = G.ship, on = dist(s, p) < aroundR(p, fk);
  kill(p, null); if (on) hurt(p.x, p.y, h.pow);
  shards(p.x, p.y, p.R, FACET.n, h.col, h.pow * .8, h.aim);
  ringFx(p.x, p.y, '#fff', p.R, p.R + 60 * fk, .4, 5); beep(1400, .15, 'triangle', .1); noise(.5, .25, 5000, 800); shakeAdd(9);
}

/** (x, y) 에서 반지름 r0 밖으로 n 조각까지 고르게 쏜다(결정화·조석). 깨진 자리에서 FACET.at 떨어진 곳에서 이웃 파편 판정 사이에 FACET.clear 만큼은 비도록 조각 수를 줄인다.
 *  aim 이면 한 조각이 기체가 지금처럼 움직이면 닿을 자리를 앞질러 겨누고, 아니면 그 자리가 두 조각 사이 한가운데에 온다(여러 결정이 함께 깨질 때 겨누는 것은 하나뿐) */
function shards(x, y, r0, n, col, pow, aim = true) {
  const fk = fs(), s = G.ship, v = FACET.v * fk, at = leadAt(s, Math.hypot(s.x - x, s.y - y) / v);
  const hit = 9 * fk + shipR() * .6, fit = Math.floor(TAU * (r0 + FACET.at * fk) / (2 * hit + FACET.clear * fk));
  n = Math.max(4, Math.min(n, fit));
  const a0 = Math.atan2(at.y - y, at.x - x) + (aim ? 0 : PI / n);
  for (let i = 0; i < n; i++) { const an = a0 + i * TAU / n; G.haz.push({ k: 's_shot', kind: 'shard', x: x + Math.cos(an) * r0, y: y + Math.sin(an) * r0, vx: Math.cos(an) * v, vy: Math.sin(an) * v, ang: an, go: 0, r: 9 * fk, col, pow, t: 0 }); }
}
/** 직전 턴에 한 번 더 알리는 링 */
export function starPing(a, b) {
  const ps = a.ps || (a.p1 ? [a.p1, a.p2] : a.pairs ? a.pairs.flat() : null);
  if (ps) for (const p of ps) ringFx(p.x, p.y, '#fff', p.R, p.R + 60, .5, 3);
  else ringFx(b.x, b.y, '#fff', b.hr, b.hr + 80 * fs(), .5, 3);
}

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
      const s = G.ship, top = viewTop() - 60, bot = viewBot() + 60, a = .84 * h.dark * Math.min(1, h.turns > 0 ? 1 : 0);
      const gr = g.createRadialGradient(s.x, s.y, 80 * fk, s.x, s.y, 200 * fk); gr.addColorStop(0, 'rgba(3,3,14,0)'); gr.addColorStop(1, 'rgba(3,3,14,' + a + ')');
      g.fillStyle = gr; g.fillRect(-G.w, top, G.w * 3, bot - top);
      const og = g.createRadialGradient(h.x - 8 * fk, h.y - 8 * fk, 2, h.x, h.y, 28 * fk); og.addColorStop(0, '#3a3450'); og.addColorStop(1, '#07060f');
      g.fillStyle = og; disc(h.x, h.y, 28 * fk); g.strokeStyle = hexA(h.col, .55 + .3 * Math.sin(T * 5)); g.lineWidth = 2; ring(h.x, h.y, 29 * fk); break;
    }
    case 's_soot': for (const c of h.cl) if (!c.landed && h.t >= c.at) sootPuff(c.x, c.y, 16 * fk, .85); break;
    case 's_sooted': { const p = h.p; if (p.dead) break; for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + T * .4; sootPuff(p.x + Math.cos(an) * p.R * .7, p.y + Math.sin(an) * p.R * .7, p.R * .42, .75); } break; }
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
      const u = (STOMP.at + h.done * STOMP.gap - h.t) / STOMP.appr, s = G.ship;
      if (u <= 1 && u > 0) for (const p of live(G.planets)) {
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
    default: trickDraw(h); deepDraw(h);
  }
}
/** 바람개비의 나선 팔(팔 좌표, 행성과 함께 돈다). 팔 하나는 r = r0 + b·θ 로 아레나 끝까지 감기고, 행성 포획 범위 근처는 틈이다.
 *  팔 방향은 행성 사이를 가장 넓게 비켜 가는 각을 12가지 중에서 고른다 */
function wheelArms(cx, cy, dir, n) {
  if (!n) return [];
  const fk = fs(), far = Math.max(Math.hypot(cx, G.arenaTop - cy), Math.hypot(cx, G.arenaBot - cy)) + 40 * fk, b = WHEEL.b * fk, r0 = WHEEL.r0 * fk;
  const pl = live(G.planets).map(p => ({ x: p.x - cx, y: p.y - cy, r: capOf(p) + WHEEL.clear * fk }));
  const build = ph => {
    const arms = [];
    for (let k = 0; k < n; k++) {
      const arm = [];
      for (let r = r0; r < far;) {
        const th = (r - r0) / b, an = ph + k * TAU / n - dir * th, q = { x: Math.cos(an) * r, y: Math.sin(an) * r };
        q.gap = pl.some(p => Math.hypot(p.x - q.x, p.y - q.y) < p.r); arm.push(q);
        r += WHEEL.step * fk * b / Math.hypot(b, r);   // 나선을 따라 같은 간격: dr = 간격·b/√(b²+r²)
      }
      arms.push(arm);
    }
    return arms;
  };
  let best = null, bs = -1;
  for (let i = 0; i < 12; i++) { const arms = build(i * TAU / 12), cut = arms.flat().filter(q => q.gap).length; if (bs < 0 || cut < bs) { bs = cut; best = arms; } }
  return best;
}
/** 기체가 지금처럼 움직이면 dt 초 뒤에 있을 자리: 궤도면 같은 각속도로 돈 자리, 비행이면 같은 속도로 날아간 자리 */
function leadAt(s, dt) {   // 궤도 각속도는 보스전 값(player.js의 ×.58)
  if (s.mode === 'orb' && s.p) { const an = s.a + s.dir * orbSpd() * .58 / Math.max(s.r, 8) * dt; return { x: s.p.x + Math.cos(an) * s.r, y: s.p.y + Math.sin(an) * s.r }; }
  return { x: s.x + s.vx * dt, y: s.y + s.vy * dt };
}
/** 혜성 꼬리 한 점의 굵기: 오래될수록 가늘어진다 */
const tailW = (q, fk) => 28 * fk * (1 - .5 * q.t / TAIL.life);
/** 두 빛깔: 보스 아래에 남은 박자를 금빛·푸른빛 점으로 */
function beatDots(b, n, done) {
  const fk = fs(), y = b.y + b.hr + 30 * fk;
  for (let j = 0; j < n; j++) { const x = b.x + (j - (n - 1) / 2) * 18 * fk; g.fillStyle = j < done ? 'rgba(255,255,255,.2)' : hexA(j % 2 ? BLUE : GOLD, .95); disc(x, y, (j === done ? 6 : 4.5) * fk); }
}
/** 발구르기: 보스 아래에 남은 쿵 수를 발굽 모양으로 */
function hoofBeats(b, n, done, col) {
  const fk = fs(), y = b.y + b.hr + 30 * fk;
  for (let j = 0; j < n; j++) {
    const x = b.x + (j - (n - 1) / 2) * 22 * fk, used = j < done;
    g.strokeStyle = used ? 'rgba(255,255,255,.25)' : hexA(col, .95); g.lineWidth = 3.5 * fk; g.lineCap = 'round';
    g.beginPath(); g.arc(x, y, 7 * fk, PI * .15, PI * .85, true); g.stroke();
  }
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
    case 'duet': a.ps.forEach((p, i) => { if (p.dead) return; const col = a.grp[i] ? BLUE : GOLD; g.fillStyle = hexA(col, .12); disc(p.x, p.y, aroundR(p, fk)); mark(p, aroundR(p, fk), col); }); beatDots(b, a.n, 0); below(); break;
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
    default: if (DEEP.has(base(a.k))) deepDrawTele(a, base(a.k), b, ui); else trickDrawTele(a, base(a.k), b, ui);
  }
}
/** 날갯짓 방향 화살표 */
function arrow(x, y, dir, col, pul) {
  const fk = fs(), w = 46 * fk;
  g.fillStyle = hexA(col, .55 + .35 * pul);
  g.beginPath(); g.moveTo(x + dir * w * .5, y); g.lineTo(x - dir * w * .1, y - 14 * fk); g.lineTo(x - dir * w * .1, y - 6 * fk); g.lineTo(x - dir * w * .5, y - 6 * fk); g.lineTo(x - dir * w * .5, y + 6 * fk); g.lineTo(x - dir * w * .1, y + 6 * fk); g.lineTo(x - dir * w * .1, y + 14 * fk); g.closePath(); g.fill();
}
