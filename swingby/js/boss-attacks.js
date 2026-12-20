import { checkVolley } from './trajectory.js';
/* 보스의 공격: 예고(텔레그래프) 만들기·턴 진행, 발동, 존·블랙홀·항성풍 판정, 기체 피격 */
import { G, foe } from './state.js';
import { PI, TAU, rnd, clamp, pickOf } from './util.js';
import { ATK } from './data.js';
import { spd, shipR, fs, arenaK, guardMul } from './stats.js';
import { beep, thump, sweep, noise, vibe } from './audio.js';
import { burst, sparks, ringFx, hitstop, punch, shakeAdd, flashScreen, popText, toast, castMsg } from './fx.js';
import { die } from './death.js';
import { heatReset } from './heat.js';
import { regrow, aliveP } from './boss-arena.js';
import { place, randIn, uniqueZones, REFIT } from './boss-zones.js';
import { dumpLanes } from './ops-zones.js';
import { spawnJunk } from './ops-walls.js';
import { isSkill, skillTele, skillExec, skillUpdate, skillTurn, skillPing } from './ops-skills.js';
import { isStar, starTele, starExec, starUpdate, starTurn, starPing } from './star-skills.js';
import { planTrails } from './trail-plan.js';
import { escaping } from './escape.js';
import { satBlock } from './sat.js';
import { shipViews, toPrime } from './twin.js';
import { preZones, preOwns, preCan } from './pre-zones.js';
import { shieldTurn } from './shield.js';

/* ---------- 공격 예고 ---------- */
/** 공격 자리를 고를 때 쓰는 값: 크기 배율 · 아레나 배율 · 고를 높이 범위 · 살아 있는 행성 */
function zoneArgs(b) { const fk = fs(), K = arenaK(); return { fk, K, ymin: b.y + b.hr + 40 * fk, ymax: G.arenaBot - 125 * K, al: aliveP() }; }
/** REFIT 패턴의 자리를 지금 아레나·행성 기준으로 다시 정한다(고른 과녁·방향은 a.mem 그대로) */
export function refitZones(a, b) { const z = zoneArgs(b); a.zones = uniqueZones(a.k, b, z.al, z.fk, z.K, z.ymin, z.ymax, a.mem); }
/** 가는 길의 공격 자리: 기체가 계속 나아가므로 착지할 때마다 그때 선 행성 기준으로 다시 정해 예고에 그린다(bossTurn).
 *  터질 때는 다시 정하지 않고 마지막으로 그린 자리 그대로 터진다 — 예고가 곧 공격이다 */
function prePlace(a, b) { const z = zoneArgs(b); a.zones = preZones(a.k, b, z.al, z.fk, z.K, z.ymin, z.ymax); a.late = true; a.wait = a.wait || 0; }
function mkTele(k) {
  const b = foe(), o = { k, t: 2, age: 0 }, { fk, K, ymin, ymax, al } = zoneArgs(b);
  if (b.pre && preOwns(k)) prePlace(o, b);   // 가는 길(미리 나온 보스): 착지할 때마다 그 자리 기준으로 다시 정해 보여 준다(pre-zones.js)
  else if (k === 'meteor') {
    const n = 2 + (b.phase > 0 ? 1 : 0) + (Math.random() < .4 ? 1 : 0), r = (58 + (b.phase > 0 ? 6 : 0)) * fk; o.zs = [];
    for (let tr = 0; o.zs.length < n && tr < 80; tr++) {
      let x, y;
      if (Math.random() < .65 && al.length) { const p = pickOf(al); x = p.x + rnd(-24, 24) * fk; y = p.y + rnd(-24, 24) * fk; } else { x = rnd(50 * fk, G.w - 50 * fk); y = rnd(ymin, ymax); }
      x = clamp(x, r * .6, G.w - r * .6); y = clamp(y, ymin, ymax);
      if (o.zs.every(z => Math.hypot(z.x - x, z.y - y) > r * 1.5)) o.zs.push({ x, y, r });
    }
  } else if (k === 'comet') {
    const n = 5 + (b.phase > 0 ? 2 : 0), r = 34 * fk; o.zs = [];
    for (let tr = 0; o.zs.length < n && tr < 120; tr++) { const x = rnd(36 * fk, G.w - 36 * fk), y = rnd(ymin, ymax); if (o.zs.every(z => Math.hypot(z.x - x, z.y - y) > r * 2.1)) o.zs.push({ x, y, r }); }
    o.zs.sort((u, v) => u.x - v.x);
  } else if (k === 'beam') {
    const tg = G.ship.mode === 'orb' && Math.random() < .5 ? G.ship.p : pickOf(al.length ? al : G.planets);
    o.tx = tg.x; o.ty = tg.y; o.jit = rnd(-.08, .08); o.half = .3; o.len = 950 * K; o.a = beamAngle(o, b);
  } else if (k === 'jet') { o.as = [PI / 2 - .82, PI / 2 + .82]; o.half = .24; o.len = 950 * K; }
  else if (k === 'flare') o.r = b.hr + (150 + (b.phase > 0 ? 28 : 0)) * fk;
  else if (k === 'hole') { for (let n = 0; n < 40; n++) { o.x = rnd(60 * fk, G.w - 60 * fk); o.y = rnd(ymin + 20 * fk, ymax); if (G.planets.every(p => Math.hypot(p.x - o.x, p.y - o.y) > p.R + 60 * fk)) break; } }
  else if (k === 'collapse') { o.p = pickHigh(al); o.t = 3; o.r = o.p.R + 78 * fk; }
  else if (k === 'wind') { o.dir = Math.random() < .5 ? -1 : 1; o.t = 1; }
  else if (k === 'sing') { // 특이점: 필드 한가운데 가까이 생기는 거대한 블랙홀
    o.pull = 330 * fk; o.hr = 32 * fk;
    for (let n = 0; n < 40; n++) { o.x = rnd(G.w * .3, G.w * .7); o.y = rnd(ymin + 40 * fk, ymax - 60 * K); if (G.planets.every(p => Math.hypot(p.x - o.x, p.y - o.y) > p.R + 60 * fk)) break; }
  } else if (k === 'dump') Object.assign(o, dumpLanes(al.length ? al : G.planets, fk));   // 블랙쉽: 쓰레기가 쏟아지고 비워 둔 길(gaps)만 안전하다(화면에는 쏟아질 길만 표시)
  else if (isSkill(k)) Object.assign(o, skillTele(k, b, al, fk, K, ymin, ymax));   // 블랙쉽 보스 전용 스킬(ops-skills.js)
  else if (isStar(k)) { const up = al.filter(p => p.y < ymax); Object.assign(o, starTele(k, b, up.length ? up : al)); }   // 항성 보스의 장치형 패턴(star-skills.js). 곧 화면 아래로 밀려나 사라질 행성은 고르지 않는다
  else if (b.pre) prePlace(o, b);
  else if (REFIT.has(k)) { o.refit = true; o.mem = {}; refitZones(o, b); }   // REFIT: 예고하는 동안 흐르는 아레나에 맞춰 계속 다시 정한다(boss.js) — 그린 자리가 곧 터지는 자리
  else { o.zones = uniqueZones(k, b, al, fk, K, ymin, ymax); if (k === 'nova') o.t = 3; }
  return o;
}

/** 위쪽 행성일수록 훨씬 잘 뽑힌다 (가장 높은 행성 대비 높이 비율의 세제곱으로 가중). 행성 붕괴가 아래쪽 안전한 행성이 아니라 위쪽을 노리게 한다 */
function pickHigh(list) {
  const hs = list.map(p => Math.max(0, G.arenaBot - p.y)), top = Math.max(1, ...hs), w = hs.map(h => .05 + Math.pow(h / top, 3));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i];
  return list[list.length - 1];
}
/** 빔은 보스가 움직여도 목표를 계속 겨눈다 */
export const beamAngle = (o, b) => clamp(Math.atan2(o.ty - b.y, o.tx - b.x) + o.jit, .55, PI - .55);

/** 직전 턴에 한 번 더 강하게 알리는 링 */
function telePing(a) {
  const c = ATK[a.k].c, b = foe();
  const fk = fs();
  if (a.zs) for (const z of a.zs) ringFx(z.x, z.y, c, z.r * .3, z.r * 1.1, .5, 3);
  else if (a.late && !a.zones.length) ringFx(b.x, b.y, c, b.hr, b.hr + 75 * fk, .5, 3);
  else if (a.zones) { let any = false; for (const z of a.zones) { const p = place(z, b); if (p.shape === 'c' && p.r < 200) ringFx(p.x, p.y, c, p.r * .3, p.r * 1.1, .5, 3); else if (!any) { any = true; ringFx(b.x, b.y, c, b.hr, b.hr + 75 * fk, .5, 3); } } }
  else if (a.gaps) ringFx(b.x, b.y, c, b.hr, b.hr + 75 * fk, .5, 3);   // 무단 투하: 안전한 길은 표시하지 않는다
  else if (a.k === 'beam' || a.k === 'jet') ringFx(b.x, b.y, c, b.hr, b.hr + 75 * fk, .5, 3);
  else if (a.k === 'flare') ringFx(b.x, b.y, c, b.hr, a.r, .6, 3);
  else if (a.k === 'hole' || a.k === 'sing') ringFx(a.x, a.y, c, 10 * fk, 80 * fk, .5, 3);
  else if (a.k === 'collapse') ringFx(a.p.x, a.p.y, c, a.p.R, a.r, .5, 3);
  else if (isSkill(a.k)) skillPing(a, b);
  else if (isStar(a.k)) starPing(a, b);
}
// 장벽과 길잡이는 서로 다른 곳으로 이동을 강제할 수 있어 한 번에 하나만 쓴다.
const PRE_WAIT = 3;
const directsRoute = k => k === 'sidebeam' || k === 'guide';
function routeBusy() {
  return G.haz.some(h => !h.dead && h.out == null && (
    (h.k === 's_guide' && h.boom < 0) ||
    (h.k === 'zone' && h.kind === 'sidebeam' && h.t < h.delay + h.fuse + h.blast)
  ));
}

export function queueAttack(kind) {
  const b = foe();
  let pool = b.d.pat.filter(k => k !== b.last && !(k === 'collapse' && aliveP().length < 4) && !(k === 'hole' && G.haz.filter(h => h.k === 'hole').length >= 2) && !(k === 'sing' && G.haz.some(h => h.k === 'hole')) && !b.q.some(a => a.k === k));
  if (!pool.length) pool = b.d.pat.filter(k => !(k === 'collapse' && aliveP().length < 4));
  if (b.pre) { const can = pool.filter(preCan); pool = can.length ? can : b.d.pat.filter(preCan); }   // 가는 길: 판 전체를 가르는 패턴은 가운데 허브가 있을 때만
  if (b.d.pat.some(directsRoute) && (b.q.some(a => directsRoute(a.k)) || routeBusy())) {
    const other = pool.filter(k => !directsRoute(k));
    if (other.length) pool = other;
  }
  const fav = b.d.favor; if (fav) pool = pool.concat(pool.filter(k => fav.includes(k)));   // 우대 패턴은 뽑힐 확률이 두 배
  const k = kind || pickOf(pool); b.last = k;
  const a = mkTele(k); b.q.push(a); return a;
}
/** 디버그/테스트용: 지정한 공격을 t 턴 뒤 발동으로 예고 */
export function forceTele(k, t) { if (k === 'horizon') { startHorizon(G.boss); return; } const a = mkTele(k); a.t = t; foe().q.push(a); telePing(a); }

/* ---------- 턴 진행 ---------- */
/** 턴이 다 된 위험 요소의 퇴장 시간(초): 한 프레임에 사라지지 않고 이만큼 옅어지며 사라진다(그동안은 해가 없고 멈춰 있다).
 *  없는 종류는 바로 지운다 — 자기 연출로 터지거나 넘어가는 것(결정·컨테이너·식) · 그림이 없는 것(바람) */
export const OUT = { hole: .7, s_fade: 1.2, s_fence: .45, s_sooted: .8, s_warden: .6, o_turret: .5 };
/** 퇴장 진행 0(평소) ~ 1(다 사라짐) */
export const outK = h => h.out == null ? 0 : clamp(h.out / OUT[h.k], 0, 1);
function retire(h) {
  h.turns = null; h.out = 0;
  const fk = fs();
  if (h.k === 'hole') { burst(h.x, h.y, '#d8b0ff', 22, 160 * fk); ringFx(h.x, h.y, '#e8d0ff', h.r * 5, h.r * .4, .5, 3); thump(70, 160, .3, .25); }   // 안으로 오므라들며 닫힌다
  else if (h.k === 's_fence') { for (const [p, q] of h.pairs) if (!p.dead && !q.dead) sparks((p.x + q.x) / 2, (p.y + q.y) / 2, h.col, 8, 220 * fk, rnd(0, TAU), PI); noise(.25, .1, 4000, 800); }
  else if (h.k === 's_sooted') { if (!h.p.dead) burst(h.p.x, h.p.y, '#6a6458', 16, 90 * fk); }
  else if (h.k === 's_warden') { for (const m of h.moons) burst(m.x, m.y, h.col, 10, 150 * fk); beep(900, .2, 'sine', .05); }
  else if (h.k === 'o_turret') { if (!h.p.dead) burst(h.p.x, h.p.y, '#9aa2ac', 12, 140 * fk); }
  else if (h.k === 's_fade') beep(1100, .6, 'sine', .05);
}
/** 플레이어가 행성에 착지할 때마다 1턴 */
/** 모든 공격을 거둔다: 퇴장 연출이 있는 것은 해 없이 옅어지며, 나머지는 바로 사라진다(길 중간에 나온 보스가 물러날 때, eagle.js endPre) */
export function disarmAll() { for (const h of G.haz) { if (h.dead || h.out != null) continue; if (OUT[h.k]) retire(h); else h.dead = true; } }
export function bossTurn() {
  const b = foe(); if (!b || b.state !== 'fight' || escaping(b)) return;   // 외피 탈출 중에는 턴이 돌지 않는다
  b.turn++;
  if (b.d.kind === 'quasar' && !b.horizon && b.hp <= b.max / 3) startHorizon(b);   // 체력이 1/3 이하가 된 다음 턴
  // 강제 예약이나 같은 턴 발동도 보호한다. 대기 중인 예고는 다시 울리지 않는다.
  const waiting = new Set();
  let busy = routeBusy();
  for (const a of b.q) {
    if (directsRoute(a.k) && a.t <= 1) {
      if (busy) { a.t = 1; waiting.add(a); continue; }
      busy = true;
    }
    a.t--;
  }
  shieldTurn(b);   // 깨진 방어막이 다시 선다(shield.js)
  // 가는 길: 터질 자리가 지금 없으면(가운데 허브를 지나쳤다 등) 이름만 외치고 헛치지 않는다 — 다음 착지까지 미룬다(최대 PRE_WAIT 번, 그래도 없으면 다른 패턴으로 바꾼다)
  if (b.pre) for (const a of b.q) if (a.late) {
    if (a.t > 0) prePlace(a, b);   // 아직 남은 예고는 지금 자리 기준으로 다시 그린다. 터질 차례인 것은 그려 둔 자리 그대로 터진다
    else if (!a.zones.length) { prePlace(a, b); a.t = 1; if (++a.wait > PRE_WAIT) { a.dead = true; queueAttack().t = 1; } }   // 그린 자리가 없었으면 지금 자리로 그려 두고 한 턴 미룬다(보여 주지 않은 자리로는 치지 않는다)
  }
  b.q = b.q.filter(a => !a.dead);
  const due = b.q.filter(a => a.t <= 0); b.q = b.q.filter(a => a.t > 0);
  const existing = G.haz.length;
  for (const a of due) execAttack(a);
  const added = G.haz.slice(existing), fresh = added.filter(h => h.k === 'zone');
  for (const h of G.haz) if (h.turns != null) { h.turns--; skillTurn(h); starTurn(h); }
  for (const h of G.haz) if (h.turns != null && h.turns <= 0) { if (OUT[h.k]) retire(h); else h.dead = true; }
  G.haz = G.haz.filter(h => !h.dead);
  for (const p of G.planets) if (p.dead && --p.re <= 0) regrow(p);
  if (fresh.length) checkVolley(fresh, inZone);
  // 같은 턴에 발생한 공격과 예고 시간 보정까지 확정한 뒤 틈을 정한다.
  const trails = added.filter(h => h.k === 's_trail');
  if (trails.length && !planTrails(trails, inZone)) {
    G.haz = G.haz.filter(h => !trails.includes(h));
  }
  // 매 턴 쓰지 않는다: 가끔 새 공격을 예고하고, 오래 쉬면 확정 예고
  b.idle = (b.q.length || due.length) ? 0 : b.idle + 1;
  if (b.q.length < b.d.q + b.phase && (Math.random() < (b.d.fill != null ? b.d.fill : .27 + .1 * b.phase) || b.idle >= (b.d.fill != null ? 2 : 4))) { queueAttack(); b.idle = 0; }   // fill: 태양처럼 예고를 자주 채우는 보스
  for (const a of b.q) if (a.t === 1 && !waiting.has(a)) { telePing(a); beep(560, .08, 'square', .06); }
}

/* ---------- 사건의 지평선 (TON 618) ---------- */
/** 맵이 밀려나는 속도를 2배로 올리는 중력장. 보스전이 끝날 때까지 풀리지 않는다 */
function startHorizon(b) {
  const at = ATK.horizon;
  b.horizon = true; G.haz.push({ k: 'horizon', t: 0, f: 0 });
  castMsg(at.cast, at.c, 1.3); b.cast = 1;
  sweep(60, 300, 1.4, .13); thump(60, 25, 1.2, .4); noise(1.4, .2, 900, 60); shakeAdd(12); flashScreen(.3, at.c);
  toast('맵이 2배로 빨라진다 — 멈추면 떨어져!', at.c);
}
/** 사건의 지평선의 실제 효과는 맵이 밀려나는 속도 2배다(boss-arena.js 의 scrollSpeed). 여기서는 연출(아래로 쏟아지는 빛줄기)만 키운다 */
function updateHorizon(h, dt) {
  h.f = Math.min(1, h.f + dt * .9);
  if (Math.random() < dt * 50 * h.f) { // 아래로 쏟아지는 빛줄기
    const K = arenaK();
    G.parts.push({ x: rnd(0, G.w), y: G.arenaBot - rnd(120, 460) * K, vx: 0, vy: rnd(260, 480), t: 0, l: .55, c: Math.random() < .5 ? 'rgba(190,140,255,.75)' : 'rgba(255,190,130,.6)', s: 2.6, line: true });
  }
}

/* ---------- 공격 발동 ---------- */
/** fxw: 한 공격의 존들이 나눠 쓰는 효과 몫. 존이 많은 패턴(벌집 칸 수십 개)도 파티클·소리·흔들림이 존 몇 개 분량을 넘지 않는다 */
function zone(o) { G.haz.push(Object.assign({ k: 'zone', t: 0, delay: 0, fuse: .9, blast: .3, fade: .8, fired: false }, o)); }
const volleyW = n => Math.min(1, 4 / Math.max(1, n));
/** 몫 w 만큼 줄인 개수(소수 부분은 확률로) */
const share = (n, w) => { const v = n * w; return Math.floor(v) + (Math.random() < v % 1 ? 1 : 0); };
let blastAt = -1;   // 같은 순간 여러 존이 터지면 소리·흔들림·번쩍임은 한 번만
function execAttack(a) {
  const b = foe(), at = ATK[a.k], c = at.c, pow = at.pow;
  castMsg(b.d.endless ? '???' : at.cast, c, 1.1); b.cast = .9;
  sweep(110, 460, .9, .11); beep(240, .08, 'square', .05); shakeAdd(3);
  switch (a.late ? '' : a.k) {   // 터질 때 정하는 자리(late)는 모두 아래 존 경로
    case 'meteor': a.zs.forEach((z, i) => zone({ kind: 'meteor', shape: 'c', x: z.x, y: z.y, r: z.r, delay: i * .2, fuse: .95, blast: .3, col: c, pow })); break;
    case 'comet': a.zs.forEach((z, i) => zone({ kind: 'comet', shape: 'c', x: z.x, y: z.y, r: z.r, delay: i * .15, fuse: .62, blast: .22, fade: .6, col: c, pow })); break;
    case 'beam': zone({ kind: 'beam', shape: 'w', anchor: true, x: b.x, y: b.y, a: a.a, half: a.half, len: a.len, fuse: 1.05, blast: .9, col: c, pow }); break;
    case 'jet': for (const an of a.as) zone({ kind: 'jet', shape: 'w', anchor: true, x: b.x, y: b.y, a: an, half: a.half, len: a.len, fuse: 1.15, blast: 1, col: c, pow }); break;
    case 'flare': zone({ kind: 'flare', shape: 'c', anchor: true, x: b.x, y: b.y, r: a.r, fuse: 1.05, blast: .4, fade: 1, col: c, pow }); break;
    case 'hole': G.haz.push({ k: 'hole', x: a.x, y: a.y, turns: at.keep, r: 16 * fs(), t: 0, born: 0, pow }); beep(150, .4, 'sawtooth', .12); break;
    case 'wind': G.haz.push({ k: 'wind', dir: a.dir, turns: at.keep }); noise(1.2, .12, 1800, 300); break;
    case 'collapse': if (!a.p.dead) zone({ kind: 'collapse', shape: 'c', x: a.p.x, y: a.p.y, r: a.r, p: a.p, fuse: 1.1, blast: .4, fade: .9, col: c, pow }); break;
    case 'sing': G.haz.push({ k: 'hole', x: a.x, y: a.y, turns: at.keep, r: a.hr, pull: a.pull, str: 36000, t: 0, born: 0, pow }); beep(90, .7, 'sawtooth', .14); shakeAdd(6); break;
    case 'dump': spawnJunk(a.xs, G.arenaTop - 30 * fs(), 300 * fs(), 70); thump(70, 30, .7, .4, 'sawtooth'); noise(.7, .2, 1500, 200); break;
    case 'scan': case 'turret': case 'crate': case 'arc': case 'homing': case 'ricochet': case 'quake': skillExec(a, b, c, pow); break;
    default: if (isStar(a.k)) starExec(a, b, c, pow);   // 항성 보스의 장치형 패턴과 그 변형(star-skills.js)
      else if (a.zones) {
        const fxw = volleyW(a.zones.length);
        a.zones.forEach(z => zone(Object.assign({ kind: a.k, col: c, pow, fxw }, place(z, b), { anchor: !!(z.rel || z.vert) })));
      }
      break;
  }
}

/* ---------- 존 판정 ---------- */
export function inZone(h, s) {
  const pad = shipR() * .6;
  if (h.shape === 'c') return Math.hypot(s.x - h.x, s.y - h.y) < h.r + pad;
  if (h.shape === 'b') return Math.abs(s.x - h.x) < h.w + pad && Math.abs(s.y - h.y) < h.hh + pad;
  if (h.shape === 'o') { const d = Math.hypot(s.x - h.x, s.y - h.y); return d > h.r1 - pad && d < h.r2 + pad; }
  if (h.shape === 'a') {   // 고리 조각: 가운데 반지름 r · 반두께 th · 방향 a ± half, 양 끝은 둥글다
    const dx = s.x - h.x, dy = s.y - h.y, d = Math.hypot(dx, dy); let df = Math.atan2(dy, dx) - h.a; df = Math.atan2(Math.sin(df), Math.cos(df));
    if (Math.abs(df) <= h.half) return Math.abs(d - h.r) < h.th + pad;
    const e = h.a + Math.sign(df) * h.half; return Math.hypot(s.x - h.x - Math.cos(e) * h.r, s.y - h.y - Math.sin(e) * h.r) < h.th + pad;
  }
  const dx = s.x - h.x, dy = s.y - h.y, d = Math.hypot(dx, dy); if (d > h.len) return false;
  let df = Math.atan2(dy, dx) - h.a; df = Math.atan2(Math.sin(df), Math.cos(df));
  return Math.abs(df) < h.half + Math.atan2(pad, Math.max(d, 30));
}
function zoneBlast(h) {
  const col = h.col, big = h.shape === 'c' && h.r > 100, w = h.fxw ?? 1, loud = blastAt !== G.T; blastAt = G.T;
  if (h.shape === 'c') {
    burst(h.x, h.y, col, share(Math.round(10 + h.r * .3), w), 180 + h.r); burst(h.x, h.y, '#fff', share(8, w), 150);
    ringFx(h.x, h.y, '#fff', 6, h.r * 1.05, .4, 5); ringFx(h.x, h.y, col, 4, h.r * 1.35, .65, 3);
    if (loud) { thump(big ? 90 : 130, 38, .4, big ? .42 : .3); noise(.55, big ? .34 : .22, 3500, 200); }
    shakeAdd((h.kind === 'comet' ? 3.5 : big ? 13 : 8) * w); if (big && loud) { flashScreen(.22, col); punch(.04); }
  } else if (h.shape !== 'w') { // 띠·도넛
    if (loud) { thump(85, 35, .6, .36, 'sawtooth'); noise(.8, .24, 3500, 250); flashScreen(.12, col); punch(.025); }
    shakeAdd(8 * w);
    for (let i = share(24, w); i > 0; i--) { const p = randIn(h); sparks(p.x, p.y, i % 3 ? col : '#fff', 1, 220, -PI / 2, 1.3); }
  } else {
    if (loud) { thump(80, 35, .8, .4, 'sawtooth'); noise(1, .27, 3500, 250); flashScreen(.16, col); punch(.03); }
    shakeAdd(9 * w);
    for (let i = share(26, w); i > 0; i--) { const an = h.a + rnd(-h.half, h.half), r = rnd(80, h.len * .85); sparks(h.x + Math.cos(an) * r, h.y + Math.sin(an) * r, i % 3 ? col : '#fff', 1, 220, an, .7); }
  }
  if (h.p) { // 붕괴·육각 폭발: 대상 행성이 부서진다
    const p = h.p;
    if (!p.dead) { p.dead = true; p.re = 4; burst(p.x, p.y, 'hsl(' + p.hue + ',90%,70%)', 32, 320); hitstop(.06); }
    ejectFrom(p);
  }
}
/** 존에 맞았다. mir: 맞은 것이 둘째 기체(거울상, twin.js)면 맞은 자리를 비춰 첫째에게 일으킨다(둘은 늘 대칭으로 남는다) */
function hurtZone(h, s, mir) {
  const at = (x, y) => hurt(toPrime(x, mir), y, h.pow);
  if (h.shape === 'c' || h.shape === 'o' || h.shape === 'a') { at(h.x, h.y); return; }   // 고리는 가운데(보스)에서 바깥으로
  if (h.shape === 'b') { if (h.w > h.hh) at(s.x, s.y + 30); else at(h.x, s.y); return; }   // 가로 띠는 위로, 세로 띠는 옆으로 튕겨 낸다
  const dx = s.x - h.x, dy = s.y - h.y, sg = (-dx * Math.sin(h.a) + dy * Math.cos(h.a)) >= 0 ? 1 : -1;
  at(s.x + Math.sin(h.a) * sg * 30, s.y - Math.cos(h.a) * sg * 30);
}

/** 행성이 사라지거나 쓸 수 없게 될 때, 그 행성을 돌던 기체를 바깥으로 튕겨 낸다(피해는 없다) */
export function ejectFrom(p) {
  const sh = G.ship;
  if (sh.mode === 'orb' && sh.p === p) { const an = Math.atan2(sh.y - p.y, sh.x - p.x); sh.mode = 'free'; sh.last = null; sh.vx = Math.cos(an) * spd() * .7; sh.vy = Math.sin(an) * spd() * .7; sh.air = 0; sh.hitF = false; sh.charging = false; }
}

/* ---------- 피격 / 충돌 ---------- */
/** 보스 공격에 맞았다: 보스마다 다른 atk(초) × 패턴 배율만큼 산소를 잃는다(장비의 피해 감소만큼 덜) */
export function hurt(x, y, pow = 1) {
  const s = G.ship, b = foe(); if (s.inv > 0 || G.st !== 'play' || !b) return;
  if (satBlock(x, y)) return;   // 방패 위성이 충전돼 있으면 한 번 막는다
  const dm = b.d.atk * pow * (1 + .15 * b.loop) * guardMul();
  s.inv = 1.3; s.gd = 0; G.bo2 -= dm; G.bcombo = 0; G.combo = 0; s.charging = false; heatReset();
  G.shake = 15; hitstop(.1); flashScreen(.5, '#ff4040'); punch(.06); vibe(70);
  burst(s.x, s.y, '#ff6a6a', 22, 260); sparks(s.x, s.y, '#fff', 12, 320, Math.atan2(s.y - y, s.x - x), .8); ringFx(s.x, s.y, '#ff6a6a', 6, 60, .35, 3);
  thump(140, 35, .3, .4, 'sawtooth'); noise(.3, .3, 5000, 300);
  popText(s.x, s.y - 24, '-' + dm.toFixed(1) + '초', '#ff8f8f', 17);
  const an = Math.atan2(s.y - y, s.x - x);
  if (s.mode === 'orb') { s.mode = 'free'; s.last = s.p; s.vx = Math.cos(an) * spd() * .85; s.vy = Math.sin(an) * spd() * .85; s.air = 0; s.hitF = false; s.boost = 1; }
  else { s.vx += Math.cos(an) * 150 * fs(); s.vy += Math.sin(an) * 150 * fs(); }
  if (G.bo2 <= 0) { G.bo2 = 0; die('산소 고갈 — 보스의 공격'); }
}

function updateZone(h, dt, b) {
  const w = h.fxw ?? 1, t0 = h.delay, t1 = t0 + h.fuse, t2 = t1 + h.blast;
  if (h.t < t0) return;
  if (h.t < t1) {
    const f = (h.t - t0) / h.fuse;
    if (h.shape === 'c') {
      if (Math.random() < dt * 60 * w * clamp(h.r / 70, .5, 2.2)) { const an = rnd(0, TAU), r = h.r * 1.15; G.parts.push({ x: h.x + Math.cos(an) * r, y: h.y + Math.sin(an) * r, vx: -Math.cos(an) * r * 1.7, vy: -Math.sin(an) * r * 1.7, t: 0, l: .5, c: h.col, s: 2.5 }); }
    } else if (h.shape !== 'w') {
      if (Math.random() < dt * 50 * w) { const p = randIn(h); G.parts.push({ x: p.x, y: p.y, vx: 0, vy: -140, t: 0, l: .5, c: h.col, s: 2.5 }); }
    } else if (f > .35 && Math.random() < dt * 90 * w) {
      const an = h.a + rnd(-h.half, h.half), sp = rnd(300, 700);
      const r0 = h.r0 != null ? h.r0 : b.hr;   // 광선이 나오는 곳: 보스 표면, 육각 폭발은 행성 표면
      G.parts.push({ x: h.x + Math.cos(an) * r0, y: h.y + Math.sin(an) * r0, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, t: 0, l: .5, c: h.col, s: 3, line: true });
    }
    if (h.kind === 'meteor' && !h.whoosh && f > .4) { h.whoosh = true; noise(.55, .1, 1800, 300); }
  } else if (h.t < t2) {
    if (!h.fired) { h.fired = true; zoneBlast(h); }
    if (h.kind === 'pool' && Math.random() < dt * 18) { const p = randIn(h); G.parts.push({ x: p.x, y: p.y, vx: rnd(-10, 10), vy: -rnd(30, 70), t: 0, l: .9, c: '#9bff8a', s: 3 }); }
    for (const v of shipViews()) if (inZone(h, v.s)) { hurtZone(h, v.s, v.mir); break; }   // 나뉘었으면 두 기체 다 맞는다
  } else if (h.t > t2 + h.fade) h.dead = true;
}
function updateHole(h, dt, s) {
  h.born = Math.min(1, h.born + dt * 2);
  if (s.mode === 'free') {
    const fk = fs(), dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy);
    if (d < (h.pull || 150 * fk)) { const a = (h.str || 16000) * fk / (d / fk + 40); s.vx += dx / d * a * dt; s.vy += dy / d * a * dt; }
    if (d < h.r + shipR() - 1) hurt(h.x, h.y, h.pow);
  }
  if (Math.random() < dt * 50) { const an = rnd(0, TAU); G.parts.push({ x: h.x + Math.cos(an) * 80, y: h.y + Math.sin(an) * 80, vx: -Math.cos(an) * 100, vy: -Math.sin(an) * 100, t: 0, l: .7, c: '#c88aff', s: 2 }); }
}

/** 핵 응축선의 광선: 핵에서 반대 방향 두 줄기가 느리게 돈다. 꺼지지 않고, 체력이 줄수록 조금 빨라진다(ops-core.js) */
function updateRBeam(h, dt, b, s) {
  h.ang += h.spd * (1 + .7 * (1 - b.hp / b.max)) * dt; b.coreA = h.ang; h.born = Math.min(1, h.born + dt * .8);
  if (h.t < 1.3) return;   // 막 나왔을 때는 판정이 없다
  for (const sg of [0, PI]) { const z = { shape: 'w', x: b.x, y: b.y, a: h.ang + sg, half: h.half, len: h.len, pow: h.pow }; if (inZone(z, s)) hurtZone(z, s); }
}

/** 매 프레임 위험 요소(존·블랙홀·항성풍)를 갱신한다 */
export function updateHaz(dt, b) {
  const s = G.ship;
  for (const h of G.haz) {
    h.t = (h.t || 0) + dt;
    if (h.out != null) { h.out += dt; if (h.out >= OUT[h.k]) h.dead = true; continue; }   // 퇴장 중: 멈춰서 옅어진다
    if (h.k === 'zone') updateZone(h, dt, b);
    else if (h.k === 'hole') updateHole(h, dt, s);
    else if (h.k === 'horizon') updateHorizon(h, dt);
    else if (h.k === 'rbeam') updateRBeam(h, dt, b, s);
    else if (h.k.startsWith('o_')) skillUpdate(h, dt, b, s);
    else if (h.k.startsWith('s_')) starUpdate(h, dt, b, s);
    else if (h.k === 'wind') {
      if (s.mode === 'free') s.vx += h.dir * 230 * fs() * dt;
      if (Math.random() < dt * 40) G.parts.push({ x: h.dir > 0 ? -5 : G.w + 5, y: rnd(G.arenaTop, G.arenaBot), vx: h.dir * rnd(300, 500), vy: rnd(-10, 10), t: 0, l: .9, c: 'rgba(150,255,210,.6)', s: 2, line: true });
    }
  }
  G.haz = G.haz.filter(h => !h.dead);
}
