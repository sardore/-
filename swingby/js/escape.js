/* 베텔게우스의 외피 탈출: 처음 분노할 때 딱 한 번 쓰는 단계 전환 패턴(BOSSES 의 escape).
 * 1) 도입(ESC.intro 초): 보스 HUD 가 위로 올라가 사라지고, 외피가 부풀며 보스가 화면 아래로 가라앉는다.
 *    행성 하나가 맨 위로 끌려와 붉게 빛나며 목적지로 표시되고, 위로 날아가 사라진다. 그동안 필드 폭(G.w)은 ESC.widen 배로 넓어지고,
 *    화면은 거꾸로 ESC.view 배 폭만 담아 기체를 크게 보이며 옆으로 따라간다(camera.js 의 G.viewW): 벽이 화면 밖까지 이어진다.
 * 2) 회랑: 서 있던 행성에서 목적지까지 구불구불한 길이 세로로 길게 놓인다. 길 양옆은 용암 잔해 덩어리 벽(닿으면 보스 공격처럼 피격),
 *    길 바깥은 큼직한 용암 덩어리로 메운다(두 길 사이에는 한 줄을 따로 세운다). 길 안에는 소행성(떠나면 부서진다)과 가끔 작은 행성이 디딤돌로 있다. 길은 가끔 두 갈래로 나뉘고 한쪽은 막다른 길이다:
 *    기체가 그 끝 높이를 지나면 막다른 길이 끝에서부터 터진다(안에 있으면 맞고, 벽이 같이 무너져 본 길로 빠져나갈 수 있다).
 *    보스는 회랑 아래에서 따라 올라오며 화면 아래쪽에 용암 폭발을 계속 일으킨다. 느리면 폭발에 맞고, 화면 아래로 떨어지면 표류해 죽는다.
 * 3) 목적지 행성에 앉으면 필드와 화면이 원래 폭으로 돌아오고, 그 행성을 기준으로 아레나를 다시 깐 뒤 보스전이 이어진다(HUD 가 내려온다).
 * 탈출 중에는 턴이 돌지 않고(새 예고·부서진 행성 재생 없음) 보스와 부딪혀도 공격이 되지 않는다.
 * 시작할 때 산소를 ESC.o2 까지 채워 벽에 한두 번 부딪혀도 죽지 않게 한다. 그리기는 draw-escape.js */
import { G } from './state.js';
import { PI, TAU, rnd, clamp } from './util.js';
import { ATK } from './data.js';
import { fs, shipR } from './stats.js';
import { arenaH } from './camera.js';
import { mkPlanet } from './planets.js';
import { hurt, ejectFrom } from './boss-attacks.js';
import { bounceShip, bounceSpeed, standoff } from './impact.js';
import { relayArena } from './boss-arena.js';
import { burst, sparks, ringFx, shakeAdd, flashScreen, punch, popText } from './fx.js';
import { beep, thump, noise, sweep, vibe } from './audio.js';

export const ESC = {
  intro: 3.1, hud: .6,                 // 도입 길이 · HUD 가 빠지고 돌아오는 시간
  sink: [.35, 1.5], lift: [.3, 1.3], fly: [2.2, 2.9],   // 보스가 가라앉는 · 목적지가 끌려 올라오는 · 날아가며 필드가 넓어지고 화면이 다가가는 구간(초)
  widen: 1.45, view: .86,              // 필드 폭 · 화면에 담는 폭(둘 다 탈출 전 필드 폭의 배수)
  len: 5,                            // 회랑 길이(아레나 높이의 배수)
  hw: 110, cell: 112, rock: [.62, .74],    // 길 반폭 · 용암 덩어리 격자 한 칸 (fk 단위) · 덩어리 반지름(칸의 배수): 큼직하고 드문드문, 이웃과 살짝 닿을 만큼만
  step: [125, 150],                    // 디딤돌 사이 세로 간격
  wave: [240, 300], swing: .3,         // 굽이 사이 세로 간격 · 한 굽이에 옆으로 가는 최대 거리(필드 폭 배수)
  forks: 3, decoy: 430, sep: 2.6, merge: 260,   // 갈림길 수 · 막다른 길 길이 · 두 길 중심 사이(반폭 배수) · 막다른 길이 끝난 뒤 본 길이 가운데로 돌아오는 거리
  chase: [50, 95], ramp: 40, grace: 1.5,   // 아래에서 밀고 올라오는 속도(fk/초): 처음 → ramp 초 뒤 · 회랑이 열린 뒤 쫓기 시작할 때까지
  boomGap: .26, boomR: 56, band: .24,  // 폭발 간격 · 반지름 · 화면 아래 폭발 띠 높이(아레나 높이 배수)
  wallPow: .45, boomPow: .7,           // 피해 배율(보스 atk 에 곱한다)
  o2: 85, o2goal: 15,                  // 시작할 때 채워 두는 산소 · 목적지에 닿으면 더하는 산소(초)
  follow: .32                          // 기체가 화면 위에서 이 비율보다 위로 가면 창이 따라 올라간다
};

const ease = f => f * f * (3 - 2 * f);
const seg = (t, [a, b]) => clamp((t - a) / (b - a), 0, 1);
const lerp = (a, b, f) => a + (b - a) * f;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** 탈출 중인가(끝난 뒤 HUD 가 돌아오는 동안은 아니다) */
export const escaping = b => !!(b && b.esc && b.esc.ph !== 'out');
/** 보스 HUD 를 얼마나 치웠나(0 보임 ~ 1 사라짐) */
export function hudHide(b) {
  const e = b && b.esc; if (!e) return 0;
  return e.ph === 'intro' ? clamp(e.t / ESC.hud, 0, 1) : e.ph === 'run' ? 1 : 1 - clamp(e.t / ESC.hud, 0, 1);
}
/** 회랑을 얼마나 올라왔나(0~1) */
export const escProgress = e => clamp((e.y0 - G.ship.y) / (e.y0 - e.yG), 0, 1);

/* ---------- 시작 ---------- */
export function startEscape(b) {
  const s = G.ship, al = G.planets.filter(p => !p.dead && !p.ghost && p !== s.p);
  let goal = al.length ? al.reduce((u, v) => (v.y < u.y ? v : u)) : null;   // 가장 높은 행성을 목적지로 끌어올린다
  if (!goal) { goal = mkPlanet(G.genI++, G.w / 2, G.arenaTop + arenaH() * .3, G.biome, 'n'); goal.R = 24 * fs(); goal.born = 0; G.planets.push(goal); }
  b.q = []; G.haz = []; b.sv = 0;
  b.esc = { ph: 'intro', t: 0, w0: G.w, goal, gx: goal.x, gy: goal.y, bx: b.x, by: b.y, ay: s.mode === 'orb' ? s.p.y : s.y, env: b.hr };
  b.esc.af = (b.esc.ay - G.arenaTop) / arenaH();
  goal.dead = false; goal.brittle = false; goal.escGoal = true;
  const c = ATK.swell.c;
  G.castO = { t: 0, dur: 1.6, name: ATK.swell.cast, c }; b.cast = 1.2;
  G.banner = { t: 0, dur: 2.6, a: '분노!  외피 팽창', b: '목적지까지 탈출하라', c, sub: '붉게 빛나는 행성까지 용암 회랑을 올라가라' };
  G.bo2 = Math.max(G.bo2, ESC.o2); G.bo2max = Math.max(G.bo2max, G.bo2);
  sweep(50, 240, 1.8, .14); thump(40, 16, 1.8, .5); noise(1.8, .25, 700, 60); shakeAdd(16); flashScreen(.45, c); punch(.06); vibe([60, 40, 120]);
}

/** 한 프레임. 이 프레임의 보스 갱신을 대신했으면 true(끝난 뒤 HUD 가 돌아오는 동안은 false) */
export function stepEscape(b, dt) {
  const e = b.esc;
  e.t += dt;
  if (e.ph === 'out') { if (e.t > ESC.hud) b.esc = null; return false; }
  if (e.ph === 'intro') intro(e, b, dt); else run(e, b, dt);
  return true;
}

/* ---------- 도입 ---------- */
function intro(e, b, dt) {
  const t = e.t, s = G.ship, fk = fs();
  b.sv = 0;
  e.env = b.hr * (1 + 1.5 * ease(clamp(t / .8, 0, 1)));   // 부풀어 오른 외피(그리기)
  const fs1 = ease(seg(t, ESC.sink));
  b.x = b.hx = lerp(e.bx, G.w / 2, fs1); b.y = b.hy = lerp(e.by, G.arenaBot + b.hr * .25, fs1);
  const g = e.goal;
  {
    if (t < ESC.fly[0]) { const f = 1 - Math.pow(1 - seg(t, ESC.lift), 3); g.x = lerp(e.gx, G.w / 2, f); g.y = lerp(e.gy, G.arenaTop + arenaH() * .16, f); e.gTop = g.y; }
    else { const f = seg(t, ESC.fly); g.y = e.gTop - f * f * arenaH() * 1.1; g.x = G.w / 2; }
    if (Math.random() < dt * 30) G.parts.push({ x: g.x + rnd(-1, 1) * g.R, y: g.y + rnd(-1, 1) * g.R, vx: rnd(-20, 20), vy: rnd(-60, -20), t: 0, l: .6, c: '#ff6a4a', s: 2.5 });
  }
  if (t >= ESC.fly[0] && !e.whoosh) { e.whoosh = true; sweep(300, 1400, .7, .1); noise(.7, .2, 3000, 400); }
  const fw = ease(seg(t, ESC.fly));
  widenTo(lerp(e.w0, e.w0 * ESC.widen, fw)); G.viewW = lerp(e.w0, e.w0 * ESC.view, fw);
  G.arenaTop = e.ay - e.af * arenaH(); G.arenaBot = G.arenaTop + arenaH();   // 화면 폭이 바뀌어도 서 있던 높이는 화면의 같은 자리에
  if (s.mode === 'free' && s.y > G.arenaBot - 12 && s.vy > 0) { s.y = G.arenaBot - 12; s.vy *= -1; }   // 도입 동안은 바닥이 막아 준다
  if (Math.random() < dt * 40) G.parts.push({ x: b.x + rnd(-1, 1) * e.env, y: b.y + rnd(-.5, .5) * e.env, vx: rnd(-40, 40), vy: rnd(-90, -30), t: 0, l: .8, c: Math.random() < .5 ? '#ff6a2a' : '#ffc070', s: 3 * fk });
  if (t >= ESC.intro) build(e, b);
}

/** 필드 폭을 바꾼다: 모든 것을 가로 가운데 기준으로 옮긴다 */
function widenTo(w) {
  const dx = (w - G.w) / 2; if (!dx) return;
  G.w = w;
  const s = G.ship, b = G.boss;
  for (const p of G.planets) p.x += dx;
  for (const h of G.haz) if (h.x != null) h.x += dx;
  for (const q of G.parts) q.x += dx;
  s.x += dx; b.x += dx; b.hx += dx; G.camX += dx;
  if (b.esc) { b.esc.gx += dx; b.esc.bx += dx; }
}

/* ---------- 회랑 만들기 ---------- */
function build(e, b) {
  const s = G.ship, fk = fs(), W = G.w, H = arenaH(), hw = ESC.hw * fk, c = ESC.cell * fk, m = hw + c * 1.2;
  const goal = e.goal;
  let S = s.mode === 'orb' && s.p !== goal ? s.p : null;
  if (!S) S = G.planets.filter(p => !p.dead && p !== goal).sort((u, v) => dist(u, s) - dist(v, s))[0];
  if (!S) { S = mkPlanet(G.genI++, s.x, s.y + 60 * fk, G.biome, 'n'); S.R = 22 * fk; S.cap = S.R + 46 * fk; }
  S.x = clamp(S.x, m, W - m);
  const y0 = S.y, yG = y0 - ESC.len * H, yBot = y0 + .55 * H, yTop = yG - hw * 2.4;
  // 갈림길 자리: 여기서 길이 둘로 벌어진다(한쪽은 ESC.decoy 만큼 가다 막힌다)
  const forks = [], top0 = y0 - .16 * (y0 - yG), top1 = yG + .24 * (y0 - yG);
  for (let i = 0; i < ESC.forks; i++) { const yF = top0 + (top1 - top0) * (i + rnd(.2, .8)) / ESC.forks; forks.push({ yF, yE: yF - ESC.decoy * fk, sd: Math.random() < .5 ? -1 : 1 }); }
  const atFork = y => forks.find(f => y <= f.yF + 120 * fk && y >= f.yE - ESC.merge * fk);
  // 길 한가운데 선: 굽이마다 옆으로 옮겨 가며 코사인으로 잇는다. 갈림길 근처에서는 두 길이 다 들어가도록 가운데로 모인다
  const ctl = [{ y: yBot + 400, x: S.x }, { y: y0, x: S.x }];
  let x = S.x;
  for (let y = y0 - rnd(...ESC.wave) * fk; y > yTop; y -= rnd(...ESC.wave) * fk) {
    let nx = x;
    if (atFork(y)) nx = W / 2 + rnd(-.04, .04) * W;
    else for (let tr = 0; tr < 12; tr++) { nx = clamp(x + rnd(-1, 1) * ESC.swing * W, m, W - m); if (Math.abs(nx - x) > .1 * W) break; }
    x = nx; ctl.push({ y, x });
  }
  ctl.push({ y: yTop - 600, x });
  const C = y => {
    for (let i = 0; i < ctl.length - 1; i++) { const a = ctl[i], n = ctl[i + 1]; if (y <= a.y && y >= n.y) return a.x + (n.x - a.x) * (1 - Math.cos((a.y - y) / (a.y - n.y) * PI)) / 2; }
    return y > ctl[0].y ? ctl[0].x : ctl[ctl.length - 1].x;
  };
  /** 갈림길에서 두 길이 가운데 선에서 벌어지는 정도(반) */
  const half = (f, y) => hw * ESC.sep / 2 * ease(clamp((f.yF - y) / (200 * fk), 0, 1)) * (y >= f.yE ? 1 : ease(clamp(1 - (f.yE - y) / (ESC.merge * fk), 0, 1)));
  const X = y => { const f = atFork(y); return clamp(f ? C(y) - f.sd * half(f, y) : C(y), m * .8, W - m * .8); };
  const gx = X(yG);
  const decoys = forks.map((f, id) => ({ id, yF: f.yF, yE: f.yE, D: y => clamp(C(Math.max(y, f.yE)) + f.sd * half(f, Math.max(y, f.yE)), m * .8, W - m * .8), boom: false, bt: 0, ps: [], chain: [] }));
  const inMain = (px, py) => py >= yG ? Math.abs(px - X(py)) < hw : Math.hypot(px - gx, py - yG) < hw * 1.3;
  const inDecoy = (d, px, py) => py <= d.yF && (py >= d.yE ? Math.abs(px - d.D(py)) < hw * .9 : Math.hypot(px - d.D(d.yE), py - d.yE) < hw * .9);
  // 벽: 길 바깥 칸마다 용암 잔해 덩어리 하나(줄마다 반 칸 엇갈린다). 덩어리가 길로 삐져나오지 않게 길을 조금 넓혀서 가른다. 막다른 길에 붙은 덩어리는 그 길이 터질 때 같이 무너진다
  const cols = Math.ceil(W / c) + 1, nr = Math.ceil((yBot - yTop) / c) + 1, kind = [], pad = c * .4, cx = (i, j) => (i + (j % 2) * .5) * c;
  for (let j = 0; j < nr; j++) {
    const row = [], py = yTop + j * c;
    for (let i = 0; i < cols; i++) {
      const px = cx(i, j), near = (f, ...a) => f(...a) || f(a[0] - pad, a[1]) || f(a[0] + pad, a[1]) || f(a[0], a[1] - pad) || f(a[0], a[1] + pad);
      let k = near(inMain, px, py) ? 1 : 0; if (!k) for (const d of decoys) if (near((x2, y2) => inDecoy(d, x2, y2), px, py)) { k = 2 + d.id; break; }
      row.push(k);
    }
    kind.push(row);
  }
  const rows = [], rock = (px, py, d, k) => ({ x: px, y: py, r: c * (k || rnd(...ESC.rock)), a: rnd(0, TAU), v: Math.floor(rnd(0, 8)), d, dead: false });
  for (let j = 0; j < nr; j++) {
    const r = []; rows.push(r);
    for (let i = 0; i < cols; i++) {
      if (kind[j][i]) continue;
      let d = -1;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const k = (kind[j + dj] || [])[i + di]; if (k >= 2) d = k - 2; }
      r.push(rock(cx(i, j) + rnd(-.12, .12) * c, yTop + j * c + rnd(-.12, .12) * c, d));
    }
  }
  for (const d of decoys) for (let y = d.yF - 150 * fk; y > d.yE - hw * .5; y -= c * .8) {   // 두 길 사이를 가르는 한 줄
    const px = (X(y) + d.D(y)) / 2, j = clamp(Math.round((y - yTop) / c), 0, nr - 1);
    rows[j].push(rock(px, y, d.id, .45));
  }
  // 디딤돌: 소행성, 세 번째마다 작은 행성
  const ps = [];
  let n = 0;
  const stone = (px, py, solid) => { const q = mkPlanet(G.genI++, px, py, G.biome, solid ? 'n' : 'a'); q.R = (solid ? rnd(18, 22) : rnd(15, 19)) * fk; q.cap = q.R + 42 * fk; q.seen = true; q.born = 0; return q; };
  for (let y = y0 - rnd(...ESC.step) * fk; y > yG + 100 * fk; y -= rnd(...ESC.step) * fk) ps.push(stone(X(y) + rnd(-.12, .12) * hw, y, ++n % 3 === 0));
  for (const d of decoys) for (let y = d.yF - 230 * fk; y > d.yE + 60 * fk; y -= rnd(...ESC.step) * fk) { const q = stone(d.D(y) + rnd(-.1, .1) * hw, y, false); d.ps.push(q); ps.push(q); }
  // 목적지
  goal.x = gx; goal.y = yG; goal.cap = goal.R + 64 * fk; goal.ghost = false; goal.dead = false;
  for (const p of G.planets) if (p !== S && p !== goal && !p.dead) burst(p.x, p.y, '#ff6a2a', 14, 180);   // 아레나 행성은 외피에 삼켜진다
  G.planets = [S, ...ps, goal];
  const line = [];
  for (let y = yBot; y > yG; y -= 36 * fk) line.push({ x: X(y), y });
  line.push({ x: gx, y: yG });
  Object.assign(e, { ph: 'run', t: 0, rowVer: [], boom: ESC.grace, w1: W, y0, yG, yTop, c, rows, decoys, line, X, start: S });
  G.arenaTop = Math.min(s.y, S.y) - .6 * H; G.arenaBot = G.arenaTop + H;
  b.x = b.hx = s.x; b.y = b.hy = G.arenaBot + b.hr * .25;
  flashScreen(.3, '#ff8a4a'); thump(55, 22, .9, .45); noise(1, .25, 1200, 80); shakeAdd(10);
}

/* ---------- 회랑 ---------- */
function run(e, b, dt) {
  const s = G.ship, fk = fs(), H = arenaH(), sr = shipR();
  const go = e.t > ESC.grace, v = go ? lerp(ESC.chase[0], ESC.chase[1], clamp((e.t - ESC.grace) / ESC.ramp, 0, 1)) * fk : 0;
  const top0 = G.arenaTop;
  G.arenaTop -= v * dt;
  const want = s.y - ESC.follow * H; if (want < G.arenaTop) G.arenaTop += (want - G.arenaTop) * Math.min(1, dt * 4);
  G.arenaTop = Math.max(G.arenaTop, e.yTop - 60 * fk);   // 회랑 맨 위가 천장: 그 위로는 날아가지 못한다(player.js 의 천장 반사)
  G.arenaBot = G.arenaTop + H; b.sv = (top0 - G.arenaTop) / Math.max(dt, 1e-4);
  b.x += (s.x - b.x) * Math.min(1, dt * .7); b.hx = b.x;
  b.y = b.hy = G.arenaBot + b.hr * (.25 + .08 * Math.sin(G.T * 2));
  // 아래에서 쏘아 올리는 용암 폭발
  if (go && (e.boom -= dt) <= 0) {
    e.boom += ESC.boomGap;
    const x = Math.random() < .45 ? clamp(s.x + rnd(-90, 90) * fk, 0, G.w) : rnd(.04, .96) * G.w, y = G.arenaBot - rnd(.03, ESC.band) * H;
    G.haz.push({ k: 'zone', kind: 'erupt', shape: 'c', x, y, r: ESC.boomR * fk * rnd(.85, 1.2), t: 0, delay: 0, fuse: .6, blast: .28, fade: .7, fired: false, col: ATK.swell.c, pow: ESC.boomPow });
  }
  if (Math.random() < dt * 50) G.parts.push({ x: rnd(0, G.w), y: G.arenaBot + rnd(-20, 40), vx: rnd(-20, 20), vy: -rnd(80, 220), t: 0, l: rnd(.6, 1.2), c: Math.random() < .6 ? '#ff7a30' : '#ffd080', s: rnd(2, 4) * fk });
  // 벽
  // 벽: 독 행성처럼 단단한 몸이다. 날다 닿으면 튕겨 나오고(impact.js), 무적 중이 아니면 피해도 입는다
  const j0 = Math.floor((s.y - e.yTop) / e.c);
  if (s.mode === 'free') wall: for (let j = j0 - 1; j <= j0 + 1; j++) for (const ch of e.rows[j] || []) {
    const dx = s.x - ch.x, dy = s.y - ch.y, d = Math.hypot(dx, dy);
    if (ch.dead || d >= ch.r + sr * .6) continue;
    const nx = d ? dx / d : 0, ny = d ? dy / d : -1;
    s.bumped = true; s.last = null;
    bounceShip(ch.x, ch.y, nx, ny, standoff(ch.r, 2), bounceSpeed());
    sparks(ch.x + nx * ch.r, ch.y + ny * ch.r, '#ffb060', 12, 260, Math.atan2(ny, nx), 1); thump(120, 40, .16, .3);
    hurt(ch.x, ch.y, ESC.wallPow);
    break wall;
  }
  // 막다른 길: 기체가 그 끝 높이를 지나면 끝에서부터 터진다
  for (const d of e.decoys) {
    if (!d.boom && s.y < d.yE + 40 * fk) explode(d, fk);
    if (!d.boom) continue;
    d.bt += dt;
    for (const p of d.chain) if (!p.done && d.bt >= p.at) blowAt(e, d, p, fk, sr);
  }
  G.planets = G.planets.filter(q => !q.dead);   // 탈출 중에는 다시 자라지 않는다: 부서진 디딤돌은 치운다
  if (s.mode === 'orb' && s.p === e.goal) finish(e, b);
}
function explode(d, fk) {
  d.boom = true;
  let i = 0;
  for (let y = d.yE - 30 * fk; y <= d.yF - 120 * fk; y += 55 * fk) d.chain.push({ x: d.D(y), y, at: i++ * .05, done: false });
  thump(60, 22, 1, .5); noise(1.2, .3, 1800, 120); shakeAdd(12); flashScreen(.15, '#ff6a2a');
  if (d.chain[0]) popText(d.chain[0].x, d.chain[0].y, '막다른 길 붕괴!', '#ffb070', 18);
}
function blowAt(e, d, p, fk, sr) {
  p.done = true;
  const s = G.ship, R = ESC.hw * fk;
  ringFx(p.x, p.y, '#fff', 6, R * .9, .35, 5); ringFx(p.x, p.y, ATK.swell.c, 6, R * 1.3, .55, 3); burst(p.x, p.y, '#ff7a30', 22, 300); burst(p.x, p.y, '#ffe0a0', 8, 180);
  if (Math.random() < .4) thump(80, 30, .3, .35);
  if (Math.hypot(s.x - p.x, s.y - p.y) < R * .95 + sr * .5) hurt(p.x, p.y, ESC.boomPow);
  for (let j = Math.floor((p.y - e.yTop) / e.c) - 6, j1 = j + 12; j <= j1; j++) for (const ch of e.rows[j] || []) {
    if (ch.dead || ch.d !== d.id || Math.hypot(ch.x - p.x, ch.y - p.y) > R * 1.7) continue;
    ch.dead = true; e.rowVer[j] = (e.rowVer[j] || 0) + 1; sparks(ch.x, ch.y, '#ff8a3a', 4, 260, Math.atan2(ch.y - p.y, ch.x - p.x), 1.2);   // rowVer: 그 줄의 벽 그림(draw-escape.js 의 미리 그린 조각)을 다시 그리라는 표시
  }
  for (const q of d.ps) if (!q.dead && Math.hypot(q.x - p.x, q.y - p.y) < R) { ejectFrom(q); q.dead = true; burst(q.x, q.y, '#ffb070', 14, 200); }
}

/* ---------- 목적지 ---------- */
function finish(e, b) {
  const s = G.ship, goal = e.goal, fk0 = fs();
  widenTo(e.w0); G.viewW = 0;
  goal.x = clamp(goal.x, 70 * fk0, G.w - 70 * fk0); goal.escGoal = false;
  G.haz = []; G.planets = [goal];
  relayArena(b, goal);
  b.esc = { ph: 'out', t: 0 }; b.sv = 0; b.q = []; b.idle = 3;
  G.bo2 = Math.min(G.bo2max, G.bo2 + ESC.o2goal);
  s.inv = Math.max(s.inv, 1.5);
  G.banner = { t: 0, dur: 2, a: '외피 돌파!', b: b.d.n, c: '#ffb070' };
  flashScreen(.8, '#fff'); punch(.08); shakeAdd(14); thump(70, 26, 1, .45); beep(660, .2, 'triangle', .1); vibe([40, 30, 90]);
  ringFx(goal.x, goal.y, '#fff', goal.R, goal.R + 140, .6, 5);
}

/** 봇·테스트용: 탈출 중 기체가 다음에 노릴 행성(위쪽에서 가장 가까운 것) */
export function escapeNext() {
  const b = G.boss, e = b && b.esc, s = G.ship;
  if (!e || e.ph !== 'run' || s.mode !== 'orb') return null;
  const fk = fs(), p = s.p;
  if (dist(e.goal, p) < 330 * fk) return e.goal;
  let bp = null;
  for (const q of G.planets) { if (q === p || q.dead || q.y > p.y - 40 * fk || dist(q, p) > 330 * fk || e.decoys.some(d => d.ps.includes(q))) continue; if (!bp || dist(q, p) < dist(bp, p)) bp = q; }
  return bp;
}
