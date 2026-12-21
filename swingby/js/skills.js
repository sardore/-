/* 무한 모드 스킬(skills-data.js)의 발동과 효과: 행성 투척 · 궤도 꺾기 · 행성 소환 · 초신성 고리 · 유도 위성탄 · 중력 창.
 * 발동은 player.js(착지·발사)와 input.js(비행 중 탭)가 부르고, 날아가는 것들(G.sk)은 매 틱 skillStep 이 움직인다. 그림은 skill-art.js */
import { G } from './state.js';
import { PI, TAU, rnd, clamp } from './util.js';
import { SKILLS, SKILL_IDS, SKILL_MAX, SKILL_SLOTS, skillVals, skillHsl } from './skills-data.js';
import { fs, o2max, spd, capOf } from './stats.js';
import { impactDamage } from './impact.js';
import { bossBody, zapBoss } from './boss.js';
import { hurtMonster } from './monsters.js';
import { grabStar } from './player.js';
import { mkPlanet } from './planets.js';
import { viewBot, viewTop } from './camera.js';
import { endlessRun } from './endless.js';
import { beep, thump, sweep, noise, vibe } from './audio.js';
import { burst, sparks, ringFx, hitstop, punch, shakeAdd, flashScreen, popText, slowmo } from './fx.js';

const own = id => G.skills.find(k => k.id === id);
const ready = id => { const k = own(id); return k && k.cd <= 0 ? k : null; };
/** 발동: 재사용 대기를 걸고 HUD 칸을 번쩍인다 */
function fire(k, cd) { k.cd = cd; k.full = cd; k.fl = 1; }

/* ---------- 선택지 ---------- */
/** 스킬 선택지를 띄운다. 고를 것이 없으면(두 칸이 다 만렙) false */
export function offerSkills() {
  if (!endlessRun()) return false;
  const ups = G.skills.filter(k => k.lv < SKILL_MAX).map(k => ({ id: k.id, lv: k.lv + 1 }));
  const fresh = G.skills.length < SKILL_SLOTS ? SKILL_IDS.filter(id => !own(id)).map(id => ({ id, lv: 1 })) : [];
  const opts = ups.slice();   // 지닌 스킬의 다음 단계는 늘 나온다
  while (opts.length < 3 && fresh.length) opts.push(fresh.splice(Math.random() * fresh.length | 0, 1)[0]);
  if (!opts.length) return false;
  G.skillOpts = opts; G.st = 'pick'; G.pickMode = 'skill'; G.pickT = 0;
  beep(520, .1, 'triangle'); setTimeout(() => beep(780, .12, 'triangle'), 80); setTimeout(() => beep(1170, .18, 'sine'), 170);
  return true;
}
export function pickSkill(o) {
  const k = own(o.id);
  if (k) k.lv = o.lv; else G.skills.push({ id: o.id, lv: 1, cd: 0, full: 1, fl: 0, n: 0 });
  G.st = 'play';
  const s = G.ship, c = skillHsl(o.id);
  popText(s.x, s.y - 26, SKILLS[o.id].n + (o.lv > 1 ? ' Lv' + o.lv : ''), c, 17);
  ringFx(s.x, s.y, c, 6, 90, .55, 3); ringFx(s.x, s.y, '#fff', 4, 50, .35, 2); burst(s.x, s.y, c, 22, 220);
  beep(880, .1, 'triangle'); setTimeout(() => beep(1320, .16, 'sine'), 90);
}

/* ---------- 발동 ---------- */
/** 착지(player.js latch): close 는 근접 스윙, counted 는 처음 밟은 행성(콤보가 오른 착지) */
export function skillLand(p, close, counted) {
  if (!G.skills.length) return;
  for (const k of G.skills) k.n = 0;
  const bf = G.boss && G.boss.state === 'fight';
  let k;
  if (bf && (k = ready('hurl'))) hurl(k, p);
  if (close && (bf || counted) && (k = ready('swarm'))) swarm(k);
  if ((k = own('nova'))) {   // 보스전: 보스를 연속으로 때린 착지 every 번마다 · 평소: 콤보 every + 3 마다
    const L = skillVals('nova', k.lv);
    if (bf ? G.bcombo > 0 && G.bcombo % L.every === 0 : !G.boss && counted && G.combo % (L.every + 3) === 0) nova(k, L);
  }
}
/** 발사(player.js release): full 은 다 모은 차지 */
export function skillRelease(from, full) {
  if (from.summon) collapse(from);
  let k;
  if (full && (k = ready('lance'))) lance(k);
}
/** 비행 중 탭(input.js). 쓰였으면 true */
export function skillTap() {
  const s = G.ship, k = own('bend');
  if (!k || G.st !== 'play' || s.mode !== 'free' || k.cd > 0 || s.worm) return false;
  const L = skillVals('bend', k.lv); if (k.n >= L.n2) return false;
  const t = bendTarget(); if (!t) return false;
  const toBoss = !!bossBody();
  k.n++; if (k.n >= L.n2) fire(k, L.cd); else k.fl = 1;
  const a0 = Math.atan2(s.vy, s.vx), a1 = Math.atan2(t.y - s.y, t.x - s.x), v = Math.max(Math.hypot(s.vx, s.vy), spd() * (toBoss ? 2 : 1)) * L.kick;
  s.vx = Math.cos(a1) * v; s.vy = Math.sin(a1) * v;
  if (toBoss) s.bendT = 2;   // 보스로 꺾었으면 부딪힐 때까지 행성에 붙잡히지 않고 보스를 쫓는다
  G.sk.push({ k: 'kink', x: s.x, y: s.y, a0, a1, t: 0, tx: t.x, ty: t.y });
  const c = skillHsl('bend');
  sparks(s.x, s.y, '#fff', 10, 360, a0 + PI, .6); sparks(s.x, s.y, c, 14, 300, a1, .35); ringFx(s.x, s.y, c, 4, 40, .3, 3);
  sweep(500, 1500, .12, .08, 'triangle'); noise(.12, .14, 6000, 900); shakeAdd(2.5); punch(.015); vibe(12);
  return true;
}
/** 꺾을 곳: 보스전은 보스, 아니면 앞쪽(위)의 행성 중 지금 방향에서 덜 꺾이고 가까운 것 */
function bendTarget() {
  const s = G.ship, o = bossBody(); if (o) return o;
  if (G.boss) return null;
  const a0 = Math.atan2(s.vy, s.vx), far = 560 * fs();
  let best = null, bs = Infinity;
  for (const p of G.planets) {
    if (p.dead || p.ghost || p.noCap || p === s.last || p.summon || p.y > s.y + 20) continue;
    const d = Math.hypot(p.x - s.x, p.y - s.y); if (d > far || d < capOf(p)) continue;
    let da = Math.abs(Math.atan2(p.y - s.y, p.x - s.x) - a0) % TAU; if (da > PI) da = TAU - da;
    const sc = d + da * 260 + (p.seen ? 400 : 0);
    if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}

/** 행성 투척: 가까운 행성(지금 도는 행성 말고)을 그대로 뽑아 보스에게 던진다. 던진 행성은 제자리에서 부서진 행성이 되어 두 턴 뒤 다시 자란다 */
function hurl(k, from) {
  const L = skillVals('hurl', k.lv), s = G.ship, far = 620 * fs();
  const pool = G.planets.filter(p => p !== from && !p.dead && !p.ghost && !p.noCap && !p.sp && !p.gm && !p.drift && !p.summon && !p.escGoal && Math.hypot(p.x - s.x, p.y - s.y) < far)
    .sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y)).slice(0, L.n2);
  if (!pool.length) return;
  fire(k, L.cd);
  pool.forEach((p, i) => {
    p.noCap = true; p.hurl = true; p.spin = 0;
    const o = bossBody(p) || { x: p.x, y: p.y - 300 }, side = (p.x < o.x ? -1 : 1) * (i ? -1 : 1);
    G.sk.push({ k: 'throw', p, hx: p.x, hy: p.y, t: -i * .12, dur: .62, side, dmg: impactDamage(L.dmg), tx: o.x, ty: o.y, pts: [] });
    ringFx(p.x, p.y, skillHsl('hurl'), p.R, p.R * 2.6, .4, 4); burst(p.x, p.y, 'hsl(' + p.hue + ',70%,60%)', 16, 200);
  });
  thump(90, 40, .35, .35); sweep(200, 60, .5, .12, 'sawtooth'); noise(.4, .2, 1200, 200); shakeAdd(5); vibe(20);
}
function stepThrow(o, dt) {
  const p = o.p; o.t += dt; if (o.t < 0) return;
  const b = bossBody(p); if (b) { o.tx = b.x; o.ty = b.y; }
  const u = Math.min(1, o.t / o.dur), e = u * u * (1.6 - .6 * u);   // 처음엔 들어 올리듯 느리게, 끝엔 빠르게
  const mx = (o.hx + o.tx) / 2, my = (o.hy + o.ty) / 2, dx = o.tx - o.hx, dy = o.ty - o.hy, d = Math.hypot(dx, dy) || 1;
  const cx = mx - dy / d * d * .32 * o.side, cy = my + dx / d * d * .32 * o.side;   // 옆으로 휘는 포물선
  p.x = (1 - e) * (1 - e) * o.hx + 2 * (1 - e) * e * cx + e * e * o.tx;
  p.y = (1 - e) * (1 - e) * o.hy + 2 * (1 - e) * e * cy + e * e * o.ty;
  p.spin += dt * (4 + 18 * u);
  o.pts.push(p.x, p.y); if (o.pts.length > 28) o.pts.splice(0, 2);
  if (Math.random() < dt * 90) G.parts.push({ x: p.x + rnd(-p.R, p.R) * .7, y: p.y + rnd(-p.R, p.R) * .7, vx: rnd(-40, 40), vy: rnd(-40, 40), t: 0, l: .45, c: 'hsl(' + p.hue + ',60%,' + rnd(45, 70) + '%)', s: rnd(2, 4) });
  if (Math.random() < dt * 60) G.parts.push({ x: p.x, y: p.y, vx: rnd(-20, 20), vy: rnd(-20, 20), t: 0, l: .3, c: skillHsl('hurl', 70, .9), s: 3 });
  if (u < 1) return;
  o.dead = true;
  const hit = G.boss ? zapBoss(o.dmg, p, { c: skillHsl('hurl', 68), k: 1, label: '행성 투척' }) : null, x = hit ? hit.x : p.x, y = hit ? hit.y : p.y, col = 'hsl(' + p.hue + ',75%,62%)';
  burst(x, y, col, 34, 380); burst(x, y, skillHsl('hurl', 70), 20, 300); burst(x, y, '#fff', 12, 220);
  sparks(x, y, '#ffe0b0', 18, 520, Math.atan2(o.hy - y, o.hx - x), 1.4);
  ringFx(x, y, '#fff', p.R * .6, p.R * 3.4, .45, 5); ringFx(x, y, skillHsl('hurl'), p.R, p.R * 5, .6, 3);
  for (let i = 0; i < 14; i++) { const a = Math.atan2(o.hy - y, o.hx - x) + rnd(-1.6, 1.6), v = rnd(160, 520); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: rnd(.5, .9), c: 'hsl(' + p.hue + ',50%,' + rnd(30, 55) + '%)', s: rnd(4, 7), fall: 260 }); }   // 행성 파편 덩어리
  hitstop(.12); slowmo(.35, .22); shakeAdd(18); thump(55, 25, .6, .5); noise(.6, .35, 2400, 90); vibe([20, 20, 50]);
  p.x = o.hx; p.y = o.hy; p.noCap = false; p.hurl = false; p.spin = 0;
  if (G.boss) { p.dead = true; p.re = 2; }   // 제자리에서 부서진 채 두 턴 뒤 다시 자란다(보스 턴 boss-attacks.js)
}

/** 유도 위성탄: 근접 스윙의 반동으로 위성탄이 퍼져 나갔다가 보스·독 행성(없으면 별)을 쫓는다 */
function swarm(k) {
  const L = skillVals('swarm', k.lv), s = G.ship; fire(k, L.cd);
  const dmg = impactDamage(L.dmg), a0 = Math.atan2(s.y - s.p.y, s.x - s.p.x);
  for (let i = 0; i < L.shots; i++) {
    const a = a0 + (i - (L.shots - 1) / 2) * .55 + rnd(-.1, .1), v = 420;
    G.sk.push({ k: 'shot', i, last: i === L.shots - 1, x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: -i * .04, dmg, tgt: null, pts: [], seed: Math.random() * TAU });
  }
  beep(1250, .05, 'square', .05); setTimeout(() => beep(1500, .05, 'square', .05), 50); ringFx(s.x, s.y, skillHsl('swarm'), 4, 46, .3, 2);
}
function shotTarget(o) {
  const b = bossBody(o); if (b) return { x: b.x, y: b.y, r: b.r, boss: true };
  let best = null, bd = 760 * fs();
  for (const m of G.mons) { const d = Math.hypot(m.x - o.x, m.y - o.y); if (!m.dead && d < bd) { bd = d; best = m; } }
  if (best) return { m: best, x: best.x, y: best.y, r: best.R };
  bd = 520 * fs();
  for (const t of G.stars) { const d = Math.hypot(t.x - o.x, t.y - o.y); if (!t.got && !t.claim && d < bd) { bd = d; best = t; } }
  if (best) { best.claim = true; return { st: best, x: best.x, y: best.y, r: 10 }; }
  return null;
}
function stepShot(o, dt) {
  o.t += dt; if (o.t < 0) { o.x = G.ship.x; o.y = G.ship.y; return; }
  if (o.tgt && (o.tgt.m && o.tgt.m.dead || o.tgt.st && o.tgt.st.got)) o.tgt = null;
  if (!o.tgt && o.t > .14) o.tgt = shotTarget(o);
  const T = o.tgt;
  if (T) {
    if (T.boss) { const b = bossBody(o); if (b) { T.x = b.x; T.y = b.y; T.r = b.r; } else o.tgt = null; }
    else if (T.m) { T.x = T.m.x; T.y = T.m.y; }
    const want = Math.atan2(T.y - o.y, T.x - o.x), v = 380 + 900 * Math.min(1, o.t / .7);
    const cur = Math.atan2(o.vy, o.vx); let da = want - cur; while (da > PI) da -= TAU; while (da < -PI) da += TAU;
    const a = cur + clamp(da, -1, 1) * Math.min(1, dt * (6 + o.t * 14));
    o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v;
  } else { o.vx *= 1 - dt * .8; o.vy *= 1 - dt * .8; }
  o.x += o.vx * dt; o.y += o.vy * dt;
  o.pts.push(o.x, o.y); if (o.pts.length > 20) o.pts.splice(0, 2);
  if (o.t > 2.2) { o.dead = true; if (T && T.st) T.st.claim = false; burst(o.x, o.y, skillHsl('swarm'), 5, 80); return; }
  if (T && Math.hypot(T.x - o.x, T.y - o.y) < T.r + 6) {
    o.dead = true; const c = skillHsl('swarm', 72);
    if (T.boss) { zapBoss(o.dmg, o, { c: skillHsl('swarm', 74), k: o.last ? .5 : .2, label: o.last ? '위성탄' : null }); beep(900 * Math.pow(1.12, o.i), .06, 'square', .06); }   // 맞을수록 음이 오른다
    else if (T.m) hurtMonster(T.m, o.dmg, Math.atan2(o.y - T.m.y, o.x - T.m.x));
    else { T.st.claim = false; if (!T.st.got) grabStar(T.st); }
    burst(o.x, o.y, c, 10, 160); ringFx(o.x, o.y, c, 2, 26, .25, 2); beep(1700, .03, 'square', .04);
  }
}

/** 초신성 고리: 기체에서 퍼지는 충격파가 별을 쓸어 담고 독 행성을 때린다 */
function nova(k, L) {
  const s = G.ship; k.fl = 1;
  const b = bossBody(), R = Math.max(L.r * fs(), b ? Math.hypot(b.x - s.x, b.y - s.y) + b.r : 0);   // 보스전은 보스까지 반드시 닿는다
  G.sk.push({ k: 'wave', x: s.x, y: s.y, t: 0, dur: b ? .7 : .55, R, dmg: impactDamage(L.dmg), hit: new Set() });
  const c = skillHsl('nova', 70);
  flashScreen(.22, c); punch(.04); shakeAdd(7); hitstop(.05); thump(70, 30, .45, .4); sweep(1600, 300, .5, .09, 'sine'); noise(.5, .2, 8000, 600); vibe(30);
  burst(s.x, s.y, '#fff', 20, 260); burst(s.x, s.y, c, 30, 340);
}
function stepWave(o, dt) {
  o.t += dt; const u = Math.min(1, o.t / o.dur), r = o.R * (1 - Math.pow(1 - u, 3));
  for (const t of G.stars) if (!t.got && !o.hit.has(t) && Math.hypot(t.x - o.x, t.y - o.y) < r) { o.hit.add(t); grabStar(t); }
  for (const m of G.mons.slice()) if (!o.hit.has(m) && Math.hypot(m.x - o.x, m.y - o.y) < r + m.R) { o.hit.add(m); hurtMonster(m, o.dmg, Math.atan2(o.y - m.y, o.x - m.x)); }
  const b = !o.hit.has('boss') && bossBody(o);
  if (b && Math.hypot(b.x - o.x, b.y - o.y) < r + b.r) {
    o.hit.add('boss'); const d = Math.hypot(b.x - o.x, b.y - o.y) || 1, h = zapBoss(o.dmg, { x: b.x + (o.x - b.x) / d * (b.r + 20), y: b.y + (o.y - b.y) / d * (b.r + 20) }, { c: skillHsl('nova', 68), k: .85, label: '초신성' });
    if (h) { const c = skillHsl('nova', 72); burst(h.x, h.y, c, 26, 300); ringFx(h.x, h.y, c, 6, b.r * 1.6, .4, 4); }
  }
  if (u >= 1 && o.t > o.dur + .35) o.dead = true;
}

/** 중력 창: 다 모은 차지로 쏠 때 발사 방향으로 꿰뚫는 창이 나간다. 조준은 직접(궤도에서 떠나는 방향) — 빗나가기 쉬운 대신 피해가 크다 */
function lance(k) {
  const L = skillVals('lance', k.lv), s = G.ship; fire(k, L.cd);
  const a0 = Math.atan2(s.vy, s.vx), dmg = impactDamage(L.dmg);
  for (let i = 0; i < L.n2; i++) {
    const a = a0 + (L.n2 > 1 ? (i ? .13 : -.13) : 0);
    G.sk.push({ k: 'lance', x: s.x, y: s.y, x0: s.x, y0: s.y, a, t: 0, v: 1100 * Math.sqrt(fs()), dmg, hit: new Set(), w: (8 + k.lv * 1.5) * fs() });
  }
  const c = skillHsl('lance', 70);
  thump(140, 40, .3, .3); sweep(2000, 200, .35, .1, 'sawtooth'); noise(.3, .22, 9000, 1500); flashScreen(.12, c); shakeAdd(5); hitstop(.04); punch(.025);
  sparks(s.x, s.y, c, 16, 520, a0, .25);
}
function stepLance(o, dt) {
  o.t += dt; const run = o.t < .9;
  const px = o.x, py = o.y;
  if (run) { o.x += Math.cos(o.a) * o.v * dt; o.y += Math.sin(o.a) * o.v * dt; }
  if (run) {
    const b = bossBody(o);
    if (b && !o.hit.has('boss') && segDist(b.x, b.y, px, py, o.x, o.y) < b.r + o.w) { o.hit.add('boss'); const h = zapBoss(o.dmg, { x: o.x - Math.cos(o.a) * 40, y: o.y - Math.sin(o.a) * 40 }, { c: skillHsl('lance', 72), k: 1, label: '관통' }); if (h) { lanceHit(h.x, h.y, o.a); slowmo(.3, .25); } }
    for (const m of G.mons.slice()) if (!o.hit.has(m) && Math.hypot(m.x - o.x, m.y - o.y) < m.R + o.w) { o.hit.add(m); hurtMonster(m, o.dmg, o.a + PI); lanceHit(o.x, o.y, o.a); }
    for (const t of G.stars) if (!t.got && Math.hypot(t.x - o.x, t.y - o.y) < o.w + 22 * fs()) grabStar(t);
    if (o.x < -60 || o.x > G.w + 60 || o.y < viewTop() - 200) o.t = Math.max(o.t, .9);
  }
  if (o.t > 1.3) o.dead = true;
}
/** 점(x,y)과 선분 사이 거리: 빠른 창이 한 틱에 보스를 건너뛰지 않게 */
function segDist(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1);
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}
function lanceHit(x, y, a) {
  const c = skillHsl('lance', 72);
  sparks(x, y, c, 16, 460, a, .5); sparks(x, y, '#fff', 8, 300, a + PI, 1.2); ringFx(x, y, c, 4, 60, .35, 3); hitstop(.05); shakeAdd(6);
}

/** 행성 소환: 떨어지거나 산소가 바닥나려 할 때 앞길에 임시 행성이 응결한다. 떠나면(또는 한동안 안 쓰면) 무너진다 */
function summonCheck() {
  const k = ready('summon'), s = G.ship; if (!k || s.mode !== 'free' || s.worm || G.twin) return;
  const bf = G.boss && G.boss.state === 'fight'; if (G.boss && !bf) return;
  const bot = bf ? G.arenaBot : viewBot(), danger = (s.vy > 0 && s.y > bot - 150 * fs()) || (bf ? G.bo2 < G.bo2max * .12 : s.air > o2max() * .75);
  if (!danger) return;
  const L = skillVals('summon', k.lv), fk = fs();
  const x = clamp(s.x + s.vx * .3, 70 * fk, G.w - 70 * fk), y = Math.min(s.y + s.vy * .3, bot - 90 * fk);
  const p = mkPlanet(999, x, y, G.boss ? 'normal' : G.biome, 'n');
  p.cap = p.R + (p.cap - p.R) * L.capK; p.born = .3; p.seen = true; p.summon = { t: 0 }; p.pulse = 1;
  G.planets.push(p); fire(k, L.cd);
  G.sk.push({ k: 'form', x, y, R: p.R, cap: capOf(p), t: 0, hue: p.hue });
  const c = skillHsl('summon', 70);
  for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r = rnd(60, 110) * fk; G.parts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.6, vy: -Math.sin(a) * r * 2.6, t: 0, l: .38, c: i % 3 ? c : '#fff', s: rnd(2, 3.5) }); }
  ringFx(x, y, c, p.cap * 1.4, p.R, .45, 3); thump(240, 90, .2, .3); sweep(300, 900, .35, .08, 'sine'); vibe(15);
  if (L.stars) for (let i = 0; i < L.stars; i++) { const a = i / L.stars * TAU; G.stars.push({ x: clamp(x + Math.cos(a) * p.cap * .8, 14, G.w - 14), y: y + Math.sin(a) * p.cap * .8, got: false, ph: rnd(0, TAU), br: 'sum' }); }
}
/** 소환한 행성이 무너진다(떠날 때 · 오래 안 쓸 때) */
function collapse(p) {
  const i = G.planets.indexOf(p); if (i < 0) return;
  G.planets.splice(i, 1);
  const c = 'hsl(' + p.hue + ',70%,62%)';
  burst(p.x, p.y, c, 22, 200); burst(p.x, p.y, skillHsl('summon', 72), 12, 140); ringFx(p.x, p.y, skillHsl('summon', 70), p.R, p.R * 2.2, .4, 2);
  G.sk.push({ k: 'shell', x: p.x, y: p.y, R: p.R, t: 0, hue: p.hue });
  noise(.25, .12, 2500, 300);
}

/** 보스로 꺾은 돌진: 움직이는 보스를 쫓아 부딪힌다. 부딪히거나(ram 의 ramT) 착지·시간이 다 되면 끝 */
function bendChase(dt) {
  const s = G.ship; if (!(s.bendT > 0)) return;
  const b = bossBody();
  if (b && s.ramT > 0) {   // 꺾어 돌진해 부딪혔다: 충돌 위에 한 겹 더
    const c = skillHsl('bend', 74), a = Math.atan2(s.y - b.y, s.x - b.x), hx = b.x + Math.cos(a) * b.r, hy = b.y + Math.sin(a) * b.r;
    sparks(hx, hy, c, 18, 460, a, .7); ringFx(hx, hy, c, 6, 80, .4, 4); slowmo(.4, .18); popText(hx + Math.cos(a) * 46, hy + Math.sin(a) * 46, '꺾기 돌진', c, 16); sweep(1400, 300, .2, .08, 'triangle');
  }
  if (!b || s.mode !== 'free' || s.ramT > 0 || (s.bendT -= dt) <= 0) { s.bendT = 0; return; }
  const want = Math.atan2(b.y - s.y, b.x - s.x), cur = Math.atan2(s.vy, s.vx), v = Math.max(Math.hypot(s.vx, s.vy), spd() * 2);
  let da = want - cur; while (da > PI) da -= TAU; while (da < -PI) da += TAU;
  const a = cur + da * Math.min(1, dt * 10); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v;
  if (Math.random() < dt * 60) G.parts.push({ x: s.x, y: s.y, vx: -s.vx * .1, vy: -s.vy * .1, t: 0, l: .3, c: skillHsl('bend', 75, .9), s: 3 });
}

/* ---------- 매 틱 ---------- */
const STEP = { throw: stepThrow, shot: stepShot, wave: stepWave, lance: stepLance };
export function skillStep(dt) {
  bendChase(dt);
  for (const k of G.skills) { if (k.cd > 0) k.cd = Math.max(0, k.cd - dt); if (k.fl > 0) k.fl = Math.max(0, k.fl - dt * 2.2); }
  if (own('summon')) summonCheck();
  const s = G.ship;
  for (const p of G.planets.slice()) if (p.summon && !(s.mode === 'orb' && s.p === p) && (p.summon.t += dt) > 4) collapse(p);
  for (const o of G.sk) { const f = STEP[o.k]; if (f) f(o, dt); else if ((o.t += dt) > .6) o.dead = true; }
  if (G.sk.some(o => o.dead)) G.sk = G.sk.filter(o => !o.dead);
}
