/* 플레이어 기체: 입력 동작(발사·차지), 포획, 사망, 매 프레임의 이동·충돌 */
import { G } from './state.js';
import { PI, TAU, rnd } from './util.js';
import { spd, capOf, o2max, magRange, shipR, minOrbit, fs, TRAIL_PTS } from './stats.js';
import { chargeTime, launch, advanceOrbit, regulateSpeed, move, reflect, contact } from './trajectory.js';
import { wormGo, megaPull } from './special.js';
import { viewBot } from './camera.js';
import { beep, thump, sweep, noise, vibe } from './audio.js';
import { burst, sparks, ringFx, hitstop, punch, shakeAdd, flashScreen, toast, addScore } from './fx.js';
import { shatter } from './planets.js';
import { die } from './death.js';
import { netAssist, rescueAssist } from './assist.js';
import { bossTurn } from './boss-attacks.js';
import { ram } from './boss.js';
import { hitMonsters } from './monsters.js';
import { hitOps } from './ops.js';
import { batteryStart } from './ops-battery.js';
import { onLand } from './ops-gimmick.js';
import { landGim } from './zone-gim.js';
import { DASH_MIN, endWorm } from './impact.js';
import { heatUp, heatReset, emitFlames } from './heat.js';
import { stepDebris } from './decor.js';
import { cfg, shipHue, emitDecor, starHsl } from './cos.js';
import { BIOMES } from './data.js';
import { spawnLand } from './land-fx.js';
import { escaping } from './escape.js';
import { twinHit } from './boss-twin.js';
import { collectCargo } from './cargo.js';
import { satStep, satStarMul } from './sat.js';
import { shipViews } from './twin.js';
import { eagleLand, preBody } from './eagle.js';
import { shieldTouch } from './shield.js';
import { skillLand, skillRelease } from './skills.js';

/* ---------- 입력 동작 ---------- */
const canAct = () => G.st === 'play' && G.ship.mode === 'orb' && !(G.boss && G.boss.state !== 'fight');

/** 누름: 차지를 시작한다 (뗄 때 발사) */
export function pressStart() {
  if (!canAct()) return;
  const s = G.ship; s.charging = true; s.charge = 0; s.chFull = false;
  stopChargeSnd(); chSnd = sweep(180, 900, chargeTime(), .07) || null;
}
let chSnd = null;   // 지금 울리는 충전 소리를 끊는 함수
function stopChargeSnd() { if (chSnd) { chSnd(); chSnd = null; } }
/** 모으던 차지를 쏘지 않고 버린다(일시정지) */
export function cancelCharge() { const s = G.ship; if (s) { s.charging = false; s.charge = 0; } stopChargeSnd(); }
/** 뗌: 차지 중이었다면 그 세기로 발사 */
export function pressEnd() {
  const s = G.ship; if (!s || !s.charging) return;
  const c = s.charge; s.charging = false; s.charge = 0; stopChargeSnd();
  if (canAct()) release(c);
}

/** 궤도를 벗어나 접선 방향으로 날아간다. charge(0~1)가 크면 돌격 속도 */
function release(charge) {
  const s = G.ship; if (s.mode !== 'orb') return;
  if (G.boss && G.boss.state !== 'fight') return;
  const from = s.p, full = s.chFull && charge >= 1, boost = launch(s, charge); G.starChain = 0;
  const back = Math.atan2(-s.vy, -s.vx);
  beep(620, .04); noise(.22, .16, 5000, 400);
  sparks(s.x, s.y, '#bfeaff', 9, 260, back, .5); ringFx(s.x, s.y, 'rgba(190,235,255,.8)', 4, 26, .3, 2); shakeAdd(2.2);
  if (boost > DASH_MIN) { // 돌격!
    const f = boost - 1;
    if (G.ops) batteryStart();   // 블랙쉽: 돌진 포대가 있는 기체는 비행 중 포탄을 쏜다
    thump(260, 50, .25, .3); sweep(300, 1400, .3, .1, 'square'); noise(.3, .22, 7000, 500);
    sparks(s.x, s.y, '#fff', 16, 520, back, .35); sparks(s.x, s.y, 'hsl(' + shipHue() + ',100%,70%)', 14, 420, back, .5);
    ringFx(s.x, s.y, '#fff', 6, 60 + f * 40, .35, 4); shakeAdd(4 + f * 5); punch(.02 + f * .02); flashScreen(.1 + f * .08, '#fff'); vibe(25);
  }
  if (from.brittle) { // 소행성은 떠나는 순간 부서진다
    shatter(from);
    burst(from.x, from.y, 'hsl(' + from.hue + ',50%,60%)', 22, 220); sparks(from.x, from.y, '#e8d0b0', 12, 260, rnd(0, TAU), PI);
    ringFx(from.x, from.y, 'rgba(230,200,160,.8)', from.R, from.R + 36, .4, 3); noise(.35, .2, 3000, 300);
  }
  skillRelease(from, full);
}

/* ---------- 포획 ---------- */
function latch(p, dx, dy, d) {
  const s = G.ship;
  const was = s.p && s.p.z;
  s.mode = 'orb'; s.p = p; s.r = Math.max(d, minOrbit(p)); s.a = Math.atan2(dy, dx); s.dir = (dx * s.vy - dy * s.vx) >= 0 ? 1 : -1;
  const quick = s.swept < TAU * 1.05;
  s.travel = 0; s.swept = 0; s.air = 0; s.last = null; s.boost = 1; endWorm(s); s.charging = false; s.charge = 0; s.gd = 0; s.net = false; s.bumped = false; heatReset();
  p.pulse = 1; p.sq = .55;
  spawnLand(G.fxr, G.parts, p.x, p.y, p.R, capOf(p), shipHue(), cfg().landshape);   // 착지 링: 색은 늘 기체 색, 모양은 상점 상품
  if (cfg().landshape) burst(s.x, s.y, 'hsl(' + shipHue() + ',90%,70%)', 10, 160);
  thump(170, 60, .16, .2);
  if (G.ops && p.gim) onLand(p);
  if (!G.boss) landGim(p);
  eagleLand(p);   // 독수리 성운: 거울 짝 행성 · 항로 신호 · 미리 나온 보스의 턴(eagle.js)   // 앞쪽 얼음 조각 구름이 모인다(zone-gim.js)   // 거대 행성 기믹(보급 부두의 보상)
  const close = d < p.R + 24;   // 근접 스윙
  if (G.boss) {
    if (G.boss.state === 'fight') { G.bcombo = s.hitF ? G.bcombo + 1 : 0; s.hitF = false; beep(330, .07); bossTurn(); }
    skillLand(p, close, false);
    return;
  }
  const counted = !p.seen;
  if (!p.seen) {
    if (was && p.z !== was) toast(BIOMES[p.z].n, BIOMES[p.z].c);   // 다른 지대에 들어섰다(공용 지대 구간의 시작과 끝)
    p.seen = true; G.hops++; G.combo = quick ? G.combo + 1 : 1; G.maxCombo = Math.max(G.maxCombo, G.combo);
    const combo = G.combo;
    addScore((p.t === 'r' ? 20 : 10) * combo + (close ? 10 : 0), p.x, p.y - p.R - 16, combo > 1 ? '#7dd3ff' : '#fff', close ? '근접 스윙!' : combo > 1 ? 'x' + combo + ' 콤보' : null, close ? 19 : 15);
    beep(420 + Math.min(combo, 12) * 55, .1); burst(s.x, s.y, 'hsl(' + p.hue + ',90%,72%)', 12 + Math.min(combo, 10));
    if (close) { hitstop(.045); punch(.025); shakeAdd(3.5); sparks(s.x, s.y, '#fff', 10, 300, TAU * Math.random(), PI); }
    if (combo >= 5 && combo % 5 === 0) { flashScreen(.18, '#7dd3ff'); punch(.03); toast('x' + combo + ' 콤보!', '#7dd3ff'); }
  } else beep(300, .06);
  skillLand(p, close, counted);
}

/* ---------- 프레임 이동 ---------- */
/** 이 프레임에 죽었다: 비상 추진기로 다른 행성에 되살아났어도 이 프레임의 나머지 검사는 하지 않는다
 *  (되살아난 자리로 같은 프레임에 다른 사망 조건을 또 따져 추진기가 한 번에 둘 깎이던 문제). 판이 끝났으면 false */
function died(why) { die(why); return G.st === 'play'; }
/** 기체를 dt 만큼 움직이고 충돌·산소·별을 처리한다. 판이 끝났으면 false */
export function stepShip(dt) {
  const s = G.ship, v = spd(), boss = G.boss, bf = boss && boss.state === 'fight';
  if (chSnd && !(s.charging && s.mode === 'orb')) stopChargeSnd();   // 피격·보스 연출 등으로 충전이 풀렸으면 소리도 끈다
  if (s.inv > 0) s.inv -= dt; if (s.ramT > 0) s.ramT -= dt; if (s.grace > 0) s.grace -= dt; if (s.fallT > 0) s.fallT -= dt;
  if (s.evoT > 0) s.evoT = Math.max(0, s.evoT - dt / 1.1);
  for (let i = s.ghosts.length - 1; i >= 0; i--) { s.ghosts[i].t += dt; if (s.ghosts[i].t > .32) s.ghosts.splice(i, 1); }

  if (s.mode === 'orb') {
    const p = s.p;
    advanceOrbit(s, dt);
    if (s.charging) chargeFx(dt);
    else if (G.held && canAct()) pressStart();   // 누르고 있는데 충전 중이 아니면(비행 중 선입력·보스 연출·피격으로 풀림) 행동 가능해진 순간부터 충전
    if (s.r <= p.R + 3 && !wormGo(p)) return died('궤도가 붕괴해 행성에 추락');   // 웜홀은 추락 대신 화살표 방향으로 쏘아진다
    if (bf && s.y > G.arenaBot + 40) return died('행성과 함께 뒤로 밀려나 표류');   // 행성이 화면 아래로 사라졌다
  } else {
    regulateSpeed(s, dt, v);
    if (!boss) megaPull(s, dt);   // 메가 블랙홀(웜홀로 쏘아진 동안은 받지 않는다)
    if (s.net && bf) netAssist(dt);
    else if (!boss && s.net) rescueAssist(dt);
    if (!boss && s.bumped) netAssist(dt);   // 독 행성·소형함·넉백에 튕겼으면 보스를 때렸을 때처럼 바닥이 가까워질수록 행성 쪽으로 서서히 끌려간다   // 격파 직후
    move(s, dt);
    const wt = s.wormTo; if (s.worm && wt && (wt.dead || s.y < wt.y - capOf(wt) || !G.planets.includes(wt))) endWorm(s);   // 웜홀의 출구 행성을 지나쳤거나 사라졌으면 다른 행성도 붙잡는다
    if (Math.random() < dt * 60 * .7) G.parts.push({ x: s.x, y: s.y, vx: rnd(-12, 12), vy: rnd(-12, 12), t: 0, l: .28, c: 'rgba(160,220,255,.9)', s: 2 });
    const cf = cfg();
    if (s.boost > 1.2 || s.worm || (cf.trail && cf.trail.style === 'ghost')) dashTrail(dt);
    emitDecor(cf, s.x, s.y, s.vx, s.vy, dt, fs(), G.parts);
    if (bf) emitFlames(dt);
    reflect(s, G.arenaTop, dir => {
      if (dir === PI / 2) { if (bf) heatUp(s.x, s.y, dir); }
      else wallHit(s.x, s.y, dir, bf);
    });
    const tw = bf && boss.tw && s.ramT <= 0 ? twinHit(boss, s, shipR() + 3) : null;   // 카펠라: 두 별 어느 쪽에든 부딪힌다
    if (bf && boss.sh && s.ramT <= 0 && shieldTouch(boss)) { if (G.st !== 'play' || !G.boss || G.boss.state !== 'fight') return false; }   // 방어막(shield.js): 같은 색 웜홀로 돌진해야 깨진다
    else if (tw || bf && !boss.tw && !escaping(boss) && s.ramT <= 0 && Math.hypot(s.x - boss.x, s.y - boss.y) < boss.hr + shipR() + 3) { ram(tw); G.ship.net = true; if (G.st !== 'play' || !G.boss || G.boss.state !== 'fight') return false; }
    const pb = !boss && preBody();   // 길 중간에 미리 나온 보스(eagle.js)도 보스전과 같은 충돌
    if (pb) { ram(null, pb); s.net = true; }
    if (!boss) hitMonsters();
    if (G.ops) hitOps();
    const hit = !(s.bendT > 0) && contact(s);   // 보스로 꺾은 돌진 중(skills.js)엔 행성에 붙잡히지 않는다
    if (hit) latch(hit.p, hit.dx, hit.dy, hit.d);
    if (G.st !== 'play') return false;
    if (s.mode === 'free') {
      if (boss) { if (boss.state === 'fight') { G.bo2 -= dt; if (G.bo2 <= 0) { G.bo2 = 0; return died('산소 고갈'); } } }
      else if (s.air > o2max()) return died('산소 고갈');
      if (boss && !bf) { if (s.y > G.arenaBot - 12 && s.vy > 0) { s.y = G.arenaBot - 12; s.vy *= -1; } }   // 등장·격파 연출 중에만 바닥이 막아 준다
      else if (bf && s.net && s.y > G.arenaBot + 24 && s.vy > 0) { s.y = G.arenaBot + 24; s.vy = -Math.abs(s.vy) * .8; s.net = false; }   // 안전망의 마지막 수단: 이미 화면 밖이라 눈에 띄지 않는다
      else if (s.y > (boss ? G.arenaBot : viewBot()) + 40 && !(s.fallT > 0)) return died(boss ? '뒤처져 심우주로 표류' : '심우주로 표류');   // 보스전도 일반 지형과 같은 낙사
    }
  }
  // 보스 격파 직후(grace)·피격 직후(inv)에는 블랙홀에 흡수되지 않는다
  if (!boss && !(s.grace > 0) && !(s.inv > 0)) for (const h of G.holes) { if (Math.hypot(s.x - h.x, s.y - h.y) < h.r + 6) return died('블랙홀에 흡수'); }
  collectStars(); collectCargo(); satStep(dt);
  pushTrail(s, dt);
  return true;
}

/** 옆 벽에 튕김. 보스전에서는 열기가 쌓인다 */
function wallHit(x, y, dir, bf) {
  G.ship.gd = 0;
  if (bf) { endWorm(); heatUp(x, y, dir); return; }
  beep(170, .05); sparks(x, y, '#bfeaff', 7, 220, dir, .8); shakeAdd(2.5);
}

function dashTrail(dt) {
  const s = G.ship; s.gt = (s.gt || 0) - dt;
  if (s.gt <= 0) { s.gt = s.boost > 1.2 || s.worm ? .025 : .05; s.ghosts.push({ x: s.x, y: s.y, a: Math.atan2(s.vy, s.vx), t: 0 }); }
}
function chargeFx(dt) {
  const s = G.ship;
  s.charge = Math.min(1, s.charge + dt / chargeTime());
  const col = 'hsl(' + shipHue() + ',100%,75%)';
  if (Math.random() < dt * 70 * (.3 + s.charge)) { // 기체로 빨려드는 입자
    const an = rnd(0, TAU), r = 38 - s.charge * 14;
    G.parts.push({ x: s.x + Math.cos(an) * r, y: s.y + Math.sin(an) * r, vx: -Math.cos(an) * r * 3, vy: -Math.sin(an) * r * 3, t: 0, l: .25, c: col, s: 2 });
  }
  if (s.charge >= 1 && !s.chFull) { // 가득 참
    s.chFull = true; beep(1100, .09, 'square', .09); ringFx(s.x, s.y, '#fff', 8, 44, .3, 3); shakeAdd(2); vibe(15);
  }
}
/** 지금 자리를 꼬리에 더하고, 길이를 넘친 꼬리 끝을 버린다 */
export function pushTrail(s, dt) {
  if (!s.trail.length) s.debris = null;
  stepDebris(s, cfg().trail?.style, s.x, s.y, dt);
  s.trail.push(s.x, s.y);
  if (s.trail.length > TRAIL_PTS * 2) s.trail.splice(0, 2);
}
function collectStars() {
  const mr = magRange();
  for (const { s } of shipViews()) for (const t of G.stars) if (!t.got && Math.hypot(s.x - t.x, s.y - t.y) < mr) grabStar(t);   // 나뉘었으면 두 기체 다 줍는다
}
/** 별 하나를 줍는다(기체 · 수집 드론 위성 sat.js 공용): 연쇄 점수와 연출 */
export function grabStar(t) {
  t.got = true; G.starChain++;
  G.starScore += addScore(Math.round((5 + G.starChain - 1) * satStarMul()), t.x, t.y, '#ffe27a');   // 렌즈 위성이 있으면 더
  const sc = () => starHsl(70) || '#ffe27a';   // 상점 별 파티클 색 (다색이면 부를 때마다 두 색 중 하나라 한 번 터질 때 두 색이 섞인다)
  beep(990 * Math.pow(1.07, Math.min(G.starChain - 1, 8)), .06, 'sine');
  for (const q of t.mir ? [t, t.mir] : [t]) { q.got = true; burst(q.x, q.y, sc(), 4, 110); burst(q.x, q.y, sc(), 4, 110); ringFx(q.x, q.y, sc(), 3, 22, .3, 2); }   // 거울 짝 별(eagle.js)은 같이 사라지고 점수는 한 번
}
