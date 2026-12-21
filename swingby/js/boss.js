/* 항성 보스전의 진행: 프레임 갱신·이동, 기체의 충돌(피해), 격파와 다음 구간으로의 전환. 아레나는 boss-arena.js, 공격은 boss-attacks.js */
import { G, foe } from './state.js';
import { TAU, rnd, clamp, pickOf } from './util.js';
import { STAGE_N, GUEST } from './data.js';
import { capOf, fs } from './stats.js';
import { beep, thump, noise, vibe } from './audio.js';
import { burst, sparks, ringFx, hitstop, punch, shakeAdd, flashScreen, slowmo, addScore, lastCast } from './fx.js';
import { afterBoss, nodeEnds, stageBoss, nextStageBoss } from './progress.js';
import { heatRam, heatMul, flameColor } from './heat.js';
import { isDashing, impactDamage, bounceShip, bounceSpeed, standoff, endWorm } from './impact.js';
import { SWAY_FROM, SWAY_Y, regrowAll, scrollArena, solidifyAll } from './boss-arena.js';
import { queueAttack, beamAngle, updateHaz, refitZones } from './boss-attacks.js';
import { ENDLESS, endlessBiome, endlessGuest } from './endless.js';
import { tutorialClear } from './tutorial.js';
import { opsAfterBoss, opsProgress } from './ops.js';
import { opsFinalForm } from './ops-core.js';
import { moveOpsBoss } from './ops-boss-move.js';
import { startEscape, stepEscape } from './escape.js';
import { startRage } from './star-deep.js';
import { startFlee, stepFlee, poleAfterFlee } from './polar.js';
import { twinStep, twinDamage, twinAlive } from './boss-twin.js';
import { escaping } from './escape.js';
import { shieldStep, shieldEnd } from './shield.js';

/* ---------- 프레임 갱신 ---------- */
export function updateBoss(dt) {
  const b = G.boss;
  tickBoss(b, dt);
  if (b.core) b.coreT += dt;
  if (b.state === 'intro') {
    if (b.st > 2.6) {
      b.state = 'fight'; b.st = 0;
      if (G.tryEscape && b.d.escape) { G.tryEscape = false; b.hp = Math.ceil(b.max / 2); b.phase = 1; startEscape(b); return; }   // ?escape 체험: 싸움이 시작되자마자 외피 탈출
      queueAttack().t = 3;   // 맵이 밀려나는 규칙은 튜토리얼이 가르친다(보스전마다 안내 글을 띄우지 않는다)
    }
    return;
  }
  if (b.state === 'flee') { if (stepFlee(b, dt)) { G.kills++; finishBoss(); } return; }   // 북극성: 체력 절반에서 위로 달아났다. 격파로 셈한다(polar.js)
  if (b.state === 'dying') {
    if (Math.random() < dt * 14) {
      const an = rnd(0, TAU), r = rnd(0, b.R);
      burst(b.x + Math.cos(an) * r, b.y + Math.sin(an) * r, pickOf(['#fff', '#ffd070', b.d.col ? b.d.col[1] : 'hsl(' + b.d.hue + ',100%,65%)']), 10, 260);
      ringFx(b.x + Math.cos(an) * r, b.y + Math.sin(an) * r, '#fff', 2, 40, .3, 2); shakeAdd(8); if (Math.random() < .25) noise(.2, .2, 3000, 200);
    }
    if (b.st > 2.6) finishBoss();
    return;
  }
  if (b.esc && stepEscape(b, dt)) { updateHaz(dt, b); return; }   // 외피 탈출 중에는 스크롤·이동·시전을 탈출이 맡는다
  scrollArena(b, dt);
  moveBoss(dt, b);
  for (const a of b.q) if (a.refit) refitZones(a, b);   // 흐르는 아레나에 맞춘 예고(boss-zones.js REFIT)
  if (b.tw) twinStep(b, dt);   // 카펠라: 두 별이 보스 자리를 가운데 두고 돈다(boss-twin.js)
  if (b.sh) shieldStep(b, dt);   // 방어막과 보스를 겨누는 웜홀(shield.js)
  updateHaz(dt, b);
}
/** 2스테이지부터 보스가 아레나 안을 천천히 떠다닌다. 보스 위치에서 뻗는 공격(빔·제트·플레어)이 나가는 동안은 멈춰 선다 */
export function moveBoss(dt, b, elapsed = 0) {
  if (b.d.ship) { moveOpsBoss(b, dt, G.haz.some(h => h.anchor && !h.dead && h.t < h.delay + h.fuse + h.blast)); return; }   // 블랙쉽의 적 함선: 늘 흔들리고 가끔 급이동
  if (b.stage < SWAY_FROM) { b.y = b.hy; return; }       // 스크롤 때문에 제자리여도 y 는 계속 올라간다
  const planted = G.haz.some(h => h.anchor && !h.dead && h.t + elapsed < h.delay + h.fuse + h.blast);
  b.mv += ((planted ? 0 : 1) - b.mv) * Math.min(1, dt * 5);
  b.mt += dt * b.mv;
  const k = b.stage - SWAY_FROM, ease = clamp(b.mt / 2, 0, 1);
  const fk = fs(), ax = Math.min(G.w / 2 - b.hr - 26 * fk, (55 + 22 * k) * fk) * ease, ay = Math.min(SWAY_Y, 14 + 4 * k) * fk * ease;
  b.x = b.hx + ax * Math.sin(b.mt * (.45 + .05 * k) + b.ph);
  b.y = b.hy + ay * (.5 + .5 * Math.sin(b.mt * (.8 + .07 * k)));    // 위로는 HUD, 아래로는 행성이 있어 아래쪽으로만 흔들린다
  for (const a of b.q) if (a.k === 'beam' && !a.late) a.a = beamAngle(a, b);
}

/** 보스 공용 시계: 경과·예고 나이·번쩍임·찌그러짐·피격 표시·시전(보스전 · 미리 나온 보스) */
export function tickBoss(b, dt) {
  b.st += dt; for (const a of b.q) a.age += dt;
  if (b.flash > 0) b.flash -= dt; if (b.sq > 0) b.sq = Math.max(0, b.sq - dt * 5); if (b.hitT > 0) b.hitT -= dt;
  if (b.cast > 0) {   // 시전: 빨려 드는 빛 알갱이
    b.cast = Math.max(0, b.cast - dt);
    if (Math.random() < dt * 70) { const an = rnd(0, TAU), r = b.R * rnd(2, 3); G.parts.push({ x: b.x + Math.cos(an) * r, y: b.y + Math.sin(an) * r, vx: -Math.cos(an) * r * 2.6, vy: -Math.sin(an) * r * 2.6, t: 0, l: .4, c: lastCast() ? lastCast().c : '#fff', s: 3 }); }
  }
}

/** 기체가 보스(foe: 보스전 또는 길 중간에 미리 나온 보스)에 부딪혔다: 반사 + 피해. 돌격 중이면 더 아프다.
 *  tw: 카펠라의 두 별 중 부딪힌 별(boss-twin.js) · at: 부딪힌 몸의 자리(쌍둥이 기체의 둘째가 부딪혔으면 거울에 비춘 보스, twin.js) */
export function ram(tw, at) {
  const b = foe(), s = G.ship, o = tw || at || { x: b.x, y: b.y, r: b.hr };
  const nx0 = s.x - o.x, ny0 = s.y - o.y, L = Math.hypot(nx0, ny0) || 1, nx = nx0 / L, ny = ny0 / L;
  const dashing = isDashing(), dmg = hitBoss(b, tw, impactDamage((1 + .12 * Math.min(G.bcombo, 6)) * heatRam()));
  b.flash = tw ? 0 : .18; b.sq = tw ? 0 : 1; b.hitT = .5; s.ramT = .35; s.hitF = true;
  bounceShip(o.x, o.y, nx, ny, standoff(o.r, 5), bounceSpeed(heatMul()));
  const col = 'hsl(' + b.d.hue + ',100%,70%)', ang = Math.atan2(ny, nx);
  hitstop(.09 + Math.min(dmg, 40) / 700 + (dashing ? .04 : 0)); shakeAdd(11 + dmg * .12 + (dashing ? 5 : 0)); punch(.05 + (dashing ? .03 : 0)); flashScreen(.28, '#fff'); vibe(35);
  if (s.heat) sparks(s.x, s.y, flameColor(66), 8 + s.heat * 4, 420, ang, 1.3);
  sparks(s.x, s.y, '#fff', 16, 480, ang, .9); sparks(s.x, s.y, col, 14, 380, ang, 1.2); burst(o.x + nx * o.r, o.y + ny * o.r, col, 18, 240);
  ringFx(o.x + nx * o.r, o.y + ny * o.r, '#fff', 4, 70, .35, 4); ringFx(o.x, o.y, col, o.r, o.r + 60, .5, 3);
  thump(190, 38, .3, .42); noise(.22, .3, 6000, 300); beep(820 + Math.min(G.bcombo, 6) * 60, .05, 'square', .07);
  G.texts.push({ x: o.x + nx * (o.r + 22), y: o.y + ny * (o.r + 22), t: 0, s: '-' + dmg, c: '#ffe27a', sz: clamp(18 + dmg * .45, 20, 40) });
  addScore(dmg * 3, s.x, s.y - 14, '#ffe27a', dashing ? '돌격!' : '충돌', 16);
  afterHit(b);
}
/** 보스(카펠라면 맞은 별 tw)의 체력을 깎고 실제로 깎인 양을 돌려준다(충돌 · 위성 레이저 공용). 두 별이 다 쓰러지면 보스 자리를 마지막 별로.
 *  미리 나온 보스는 1 밑으로 깎이지 않고, 깎인 만큼이 보스전 체력에서 빠진다(G.preDmg, boss-arena.js startBoss) */
function hitBoss(b, tw, dmg) {
  if (b.pre) { dmg = Math.max(0, Math.min(dmg, Math.ceil(b.hp) - 1)); G.preDmg[b.bi] = (G.preDmg[b.bi] || 0) + dmg; }
  if (tw) { if (twinDamage(b, tw, dmg) && b.hp <= 0) { b.x = tw.x; b.y = tw.y; } } else b.hp -= dmg;   // 이기는 별(goal, 없으면 마지막 별)이 쓰러졌으면 보스 자리를 그 별로
  return dmg;
}
/** 지금 때릴 수 있는 보스의 몸(카펠라는 from 에 가까운 별): { x, y, r, tw }. 싸우는 중이 아니면 null */
export function bossBody(from = G.ship) {
  const b = G.boss; if (!b || b.state !== 'fight' || escaping(b) || G.st !== 'play') return null;
  if (!b.tw) return { x: b.x, y: b.y, r: b.hr, tw: null };
  const tw = twinAlive(b).sort((p, q) => Math.hypot(from.x - p.x, from.y - p.y) - Math.hypot(from.x - q.x, from.y - q.y))[0];
  return tw ? { x: tw.x, y: tw.y, r: tw.r, tw } : null;
}
/** 기체가 아닌 것(포탑 위성 sat.js 의 레이저 · 스킬 skills.js)이 보스에 피해. from 은 날아온 쪽.
 *  맞은 자리 { x, y, a(맞은 쪽 방향), dmg }를 돌려주고, 맞힐 수 없으면 null. fx 를 주면 strikeFx 로 충돌급 타격감 */
export function zapBoss(dmg, from = G.ship, fx = null) {
  const b = G.boss, o = bossBody(from); if (!o) return null;
  const tw = o.tw;
  dmg = hitBoss(b, tw, dmg); b.hitT = fx ? .5 : .25; if (tw) tw.flash = .12; else b.flash = fx ? .18 : .1;
  const a = Math.atan2(from.y - o.y, from.x - o.x), hx = o.x + Math.cos(a) * o.r, hy = o.y + Math.sin(a) * o.r, h = { x: hx, y: hy, a, dmg };
  if (fx) strikeFx(b, o, h, fx);
  else {
    sparks(hx, hy, '#ffb090', 8, 260, a, .9); ringFx(hx, hy, '#fff', 3, 26, .25, 2);
    G.texts.push({ x: hx + Math.cos(a) * 18, y: hy + Math.sin(a) * 18, t: 0, s: '-' + dmg, c: '#ffb090', sz: 15 });
  }
  afterHit(b);
  return h;
}
/** 스킬 적중의 타격감(충돌 ram 과 같은 틀, k 0~1 세기): 보스가 찌그러지고 멈칫하고 흔들리고, 맞은 쪽 반대로 파편이 뚫고 나간다. 피해 숫자는 스킬 색으로 크게 */
function strikeFx(b, o, h, { c = '#fff', k = 1, label = null }) {
  const { x, y, a, dmg } = h, back = a + Math.PI;
  if (!o.tw) b.sq = Math.max(b.sq || 0, .4 + .6 * k);
  hitstop(.025 + .08 * k + Math.min(dmg, 80) / 1400); shakeAdd(3 + 11 * k + Math.min(dmg, 80) * .1); punch(.015 + .045 * k); flashScreen(.06 + .2 * k, c); vibe(Math.round(10 + 30 * k));
  sparks(x, y, '#fff', Math.round(6 + 14 * k), 260 + 320 * k, a, .8); sparks(x, y, c, Math.round(8 + 16 * k), 220 + 280 * k, a, 1.3);
  if (k >= .6) { const ex = o.x + Math.cos(back) * o.r, ey = o.y + Math.sin(back) * o.r; sparks(ex, ey, c, Math.round(12 * k), 420, back, .35); }   // 뚫고 나가는 파편
  ringFx(x, y, '#fff', 4, 30 + 50 * k, .3, 2 + 2 * k); ringFx(o.x, o.y, c, o.r, o.r + 20 + 50 * k, .45, 2 + k);
  thump(150 + 60 * (1 - k), 34, .15 + .2 * k, .25 + .2 * k); noise(.12 + .15 * k, .15 + .15 * k, 5000, 300);
  G.texts.push({ x: x + Math.cos(a) * (22 + 10 * k), y: y + Math.sin(a) * (22 + 10 * k), t: 0, s: '-' + dmg, c, sz: clamp(15 + dmg * .4 * (.5 + .5 * k), 16, 44) });
  if (label) addScore(dmg * 3, G.ship.x, G.ship.y - 14, c, label, 16);   // 연달아 맞는 작은 타(위성탄)는 점수 글자를 띄우지 않는다
}
/** 피해를 받은 뒤: 분노 단계 진입 · 체력 0 이면 격파(블랙쉽의 기함은 핵 응축선으로 한 번 더) */
function afterHit(b) {
  if (b.pre) return;   // 미리 나온 보스는 분노·격파하지 않는다
  if (b.d.flee && b.hp <= b.max / 2) { b.hp = Math.max(1, Math.ceil(b.max / 2)); startFlee(b); fightOver(G.ship); return; }   // 북극성 1·2번째: 절반에서 달아난다
  const phases = b.tw ? [] : b.d.kind === 'quasar' ? [.66, .33] : [.5];   // 카펠라는 체력 절반 분노 대신 한 별이 쓰러질 때 남은 별이 분노한다(boss-twin.js)
  if (b.phase < phases.length && b.hp <= b.max * phases[b.phase] && b.hp > 0) {
    b.phase++;
    G.banner = { t: 0, dur: 2, a: b.d.kind === 'quasar' && b.phase === 2 ? '최종 형태' : '분노!', b: b.d.n, c: '#ff6a6a' };
    G.shake = 18; flashScreen(.5, '#ff6a6a'); thump(60, 25, 1, .4); noise(1, .3, 1500, 80);
    if (b.d.escape && b.phase === 1) startEscape(b);   // 베텔게우스: 첫 분노는 외피 탈출(escape.js)
    else if (b.q.length < b.d.q + b.phase) queueAttack();
    if (b.d.rage && b.phase === 1) startRage(b);   // 뒤쪽 스테이지 보스: 죽을 때까지 남는 분노 기믹(star-deep.js)
  }
  if (b.hp <= 0) { b.hp = 0; if (!opsFinalForm(b)) bossDefeat(); }   // 블랙쉽의 기함은 터진 뒤 핵 응축선으로 한 번 더
}

/** 충돌이 아닌 피해(블랙쉽 돌진 포대의 포탄): 체력을 깎고 분노·격파 처리까지 같이 한다 */
export function bossShot(dmg) {
  const b = G.boss; if (!b || b.state !== 'fight') return;
  b.hp -= dmg; b.flash = .12; b.sq = Math.max(b.sq, .35); b.hitT = .3;
  afterHit(b);
}

/* ---------- 격파 ---------- */
function bossDefeat() {
  const b = G.boss; b.state = 'dying'; b.st = 0; b.sv = 0; G.haz = []; b.q = []; G.kills++;
  fightOver(G.ship);
  hitstop(.3); slowmo(.28, 1.5); G.shake = 24; flashScreen(.9, '#fff'); punch(.12); vibe([80, 40, 160]); thump(80, 20, 1.4, .5); noise(1.6, .35, 5000, 60);
}
function finishBoss() {
  const b = G.boss, s = G.ship, stage = b.stage;
  if (G.tuto) { regrowAll(); solidifyAll(); fightOver(s); G.boss = null; G.haz = []; tutorialClear(); return; }   // 튜토리얼의 태양: 보상을 주고 끝낸다
  addScore((400 * (stage + 1) + b.loop * 500) * (b.fled ? 1 : b.d.killMul || 1), s.x, s.y - 30, '#ffe27a', b.d.n + (b.fled ? ' 퇴각!' : ' 격파!'), 24);
  if (b.fled) poleAfterFlee(b);   // 다음 구간: 흑백 극야 또는 항로 개입
  regrowAll(); solidifyAll(); fightOver(s);
  G.boss = null; G.haz = [];
  if (G.ops) { // 블랙쉽: 무한 모드가 없다. 구출·기록·다음 구역은 ops.js
    if (opsAfterBoss(b)) return;   // 마지막 보스: 클리어
    settleAfterBoss(s); opsProgress(); return;
  }
  if (nodeEnds()) { settleAfterBoss(s); afterBoss(); return; }   // 스테이지의 마지막 보스: 바로 보상창
  if (stageBoss() != null) { nextStageBoss(); settleAfterBoss(s); afterBoss(); return; }   // 스테이지의 다음 보스로 이어 간다
  G.biome = endlessBiome();   // 무한 모드: 바이옴은 무작위, 다음 보스는 무작위 카탈로그 보스(-1). 깊이가 차면 인력이 줄기 시작한다
  G.nextBi = -1; G.nextBoss = G.hops + ENDLESS.gap;
  G.guest = endlessGuest(); G.guestAt = G.genI + GUEST.from;   // 스테이지처럼 구간 가운데에 공용 지대가 끼어든다
  if (G.endHop == null && G.kills - STAGE_N >= ENDLESS.gravFrom) G.endHop = G.hops;
  settleAfterBoss(s);
  afterBoss();
}
/** 싸움이 끝난 순간(쓰러져 터지기 시작할 때 · 달아났을 때): 아레나 웜홀은 평범한 행성으로 돌아가고, 웜홀로 쏘아져 날던 중이면 그 비행도 끝난다.
 *  보스를 겨눈 웜홀 비행은 출구 행성이 없어 그대로 두면 아무 행성도 붙잡지 못하고 떠내려간다. 웜홀이던 행성을 돌던 중이면 빨리 줄던 궤도를 넓혀 둔다 */
function fightOver(s) {
  shieldEnd(); endWorm(s);
  if (s.mode === 'orb') s.r = Math.max(s.r, (s.p.R + capOf(s.p)) / 2);
}
/** 보스전이 끝난 직후엔 궤도가 무너지지 않게 보호하고, 월드 생성을 아레나의 가장 높은 행성 위에서 이어 간다 */
function settleAfterBoss(s) {
  s.grace = 4; s.air = s.mode === 'free' ? -2.5 : 0; s.inv = Math.max(s.inv, 1.5);
  G.genY = Math.min(...G.planets.map(p => p.y)) - 30;
  G.safeGen = 3;   // 격파 직후 새로 만들어지는 첫 행성 3개 구간에는 블랙홀·독 행성을 두지 않는다: 날아가던 경로에 갑자기 놓이지 않게
}
