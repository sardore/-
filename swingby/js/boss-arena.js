/* 보스 아레나: 서 있던 행성을 기준으로 전투장을 만들고(행성 배치·보스 등장), 부서진 행성을 되살린다 */
import { freezeSpecial } from './special.js';
import { clearGim } from './zone-gim.js';
import { poleBossStart } from './polar.js';
import { G, V } from './state.js';
import { W0, TAU, rnd, clamp, pickOf } from './util.js';
import { STAGE_N, RETURN_ATK, bossGear, bossSlot, bossAt } from './data.js';
import { capOf, bossO2, fs, arenaK, gearTier } from './stats.js';
import { arenaH } from './camera.js';
import { beep, thump, noise, vibe } from './audio.js';
import { burst, ringFx, flashScreen } from './fx.js';
import { mkPlanet } from './planets.js';
import { endlessNext, makeEndlessBoss } from './endless.js';
import { makeSunBoss } from './sun.js';
import { OPS_BOSSES, OPS } from './ops-data.js';
import { opsPrepare } from './ops.js';
import { bossTag, curNode } from './progress.js';
import { twinInit } from './boss-twin.js';
import { shieldInit, shieldFeed } from './shield.js';

const ARENA_RING = .78;               // 보스전에서 서 있던 행성의 포획 링 폭 비율 (아레나 행성은 처음부터 좁게 만든다)
export const SWAY_FROM = 1, SWAY_Y = 26;   // 보스가 움직이기 시작하는 스테이지(0부터)와 위아래 흔들림 폭
export const aliveP = () => G.planets.filter(p => !p.dead && !p.ghost);

/* ---------- 스크롤 ----------
 * 보스전의 맵은 계속 뒤로(화면 아래로) 밀려난다. 보스는 화면 위에 붙어 있고 새 행성은 보스 아래쪽에서 나타난다.
 * 화면 아래로 밀려나면 일반 지형과 똑같이 심우주로 표류해 죽는다. 속도는 화면 기준 px/초이고 필드 폭(arenaK)에 비례해 늘린다. */
const SCROLL = { base: 12, max: 1.4, ton: 1.8, accel: .8, gap: [58, 86] };
/** 새 행성은 보스 바로 아래에서 유령(투명·포획 불가)으로 나타나, 등장선에서 ACT.ghost 만큼 더 내려와야 실체가 된다(ACT.ramp 동안 서서히 짙어진다) */
const ACT = { ghost: 40, ramp: 24, alpha: .1 };
/** 이동 템포 배율: 첫 보스 1.0 → 후반 보스 1.4(스테이지에 따라 일정하게), TON 618 은 예외로 1.8. 블랙쉽은 첫 보스 1.0 → 마지막 보스 1.8(OPS.scrollMax) */
const scrollTempo = b => b.d.kind === 'quasar' ? SCROLL.ton
  : G.ops ? 1 + (OPS.scrollMax - 1) * Math.min(b.stage, STAGE_N - 1) / (STAGE_N - 1)   // 블랙쉽: 8번째 보스까지 더 가파르게 오른다
  : 1 + (SCROLL.max - 1) * Math.min(b.stage, STAGE_N - 2) / (STAGE_N - 2);
const HORIZON_SCROLL = 2;   // TON 618 의 사건의 지평선: 맵이 밀려나는 속도 배율
const scrollSpeed = b => SCROLL.base * scrollTempo(b) * arenaK() * (b.horizon ? HORIZON_SCROLL : 1);   // 행성 간격은 거리 기준이라 빨라지면 행성이 나오는 빈도(시간당)도 같은 비율로 늘어난다

/* ---------- 시작: 아레나 ---------- */
/** 후반 보스일수록 맵이 크다: 첫 보스 ×1.0 → 마지막 보스 ×(1+ARENA_GROW). 기체·행성·보스는 √ 로만 커지므로 화면에서는 상대적으로 작아지고 거리는 멀어진다 */
const ARENA_GROW = .3;
const arenaGrow = stage => 1 + ARENA_GROW * clamp(stage, 0, STAGE_N - 1) / (STAGE_N - 1);

/** 보스 체력: 바탕 체력 × 회차 × 장비 단계 배율, 십의 자리로 맞춘다 */
export const bossHp = (d, loop, gt) => Math.max(10, Math.round(d.hp * (1 + .6 * loop) * bossGear('hp', gt) / 10) * 10);

/** 보스 한 마리의 상태(보스전의 G.boss · 길 중간에 미리 나온 G.pre 공용). more 로 덧붙인다 */
export function bossState(bi, d, hp, max, more) {
  return Object.assign({
    bi, stage: 0, loop: 0, d, hp, max, R: d.R, hr: d.kind === 'quasar' ? d.R * 1.35 : d.R, mt: 0, mv: 1,
    idle: 0, cast: 0, st: 0, state: 'intro', flash: 0, sq: 0, q: [], turn: 0, phase: 0, hitT: 0, last: '', ph: rnd(0, TAU)
  }, more);
}

/** 지금 서 있는 행성을 기준으로 보스 아레나를 만든다 */
export function startBoss() {
  G.planets.forEach(freezeSpecial); clearGim(); poleBossStart();   // 움직이는 특수 행성·지대 기믹은 보스전에 가져가지 않는다: 서 있던 행성도 평범한 행성으로 굳는다
  const s = G.ship, P = s.p, tuto = !!G.tuto, ops = !!G.ops, endless = !tuto && !ops && endlessNext(), n = G.kills - STAGE_N;   // endless: TON 618 이후의 무한 모드 보스(카탈로그 이름, 무작위 패턴) · tuto: 튜토리얼의 태양
  const bi = tuto ? -2 : ops ? -3 : endless ? -1 : G.nextBi, d0 = tuto ? makeSunBoss() : ops ? OPS_BOSSES[G.kills] : endless ? makeEndlessBoss(n) : bossAt(bi, curNode().id);   // ops: 블랙쉽의 적 함선(OPS_BOSSES)
  const stage = tuto ? 0 : ops ? G.kills : endless ? STAGE_N - 2 : G.kills % STAGE_N, loop = endless || tuto || ops ? 0 : Math.floor(G.kills / STAGE_N);
  // 아레나는 보스가 시작될 때의 필드 폭에 스테이지 가산(ARENA_GROW)을 곱한 폭이다. 필드 폭은 보스전 동안 고정이고, 크기는 fk(√), 거리는 K(선형) 배율을 따른다
  const grow = arenaGrow(endless ? STAGE_N - 1 : stage), px = P.x / G.w;
  G.w *= grow; P.x = px * G.w;
  const fk = fs();
  P.x = clamp(P.x, 70 * fk, G.w - 70 * fk); G.vz = W0 / G.w;
  const enc = d0.enc ? Math.min(d0.enc.length - 1, Math.max(0, G.kills - curNode().stage)) : 0, e = d0.enc ? d0.enc[enc] : null;   // 북극성: 같은 보스를 세 번 만난다(BOSSES 의 enc)
  const ks = clamp(V.VH / 860, .78, 1), d = Object.assign({}, d0, e, { R: d0.R * ks * fk, hp: d0.hp * (e && e.hp || 1) });
  G.stars = []; G.holes = []; G.mons = []; G.cargo = [];
  P.cap = P.R + (P.cap - P.R) * ARENA_RING; s.r = Math.min(s.r, Math.max(P.R + 14, capOf(P) - 6));   // 서 있던 행성의 포획 범위도 같이 줄인다
  const { by, sway } = layArena(P, d.R, stage, grow);
  const gt = gearTier();   // 장비를 감안한 강화 단계
  const am = (bi >= 0 && bossSlot(bi).node !== G.node ? RETURN_ATK : 1) * bossGear('atk', gt);   // 앞 스테이지에서 나왔던 보스가 뒤 스테이지에 다시 나왔으면 ×RETURN_ATK
  if (am !== 1) d.atk = Math.round(d.atk * am);
  const max = bossHp(d, loop, gt), hp = bi >= 0 ? Math.max(1, max - (G.preDmg[bi] || 0)) : max;   // 길 중간에 미리 나왔을 때 깎인 체력은 돌아오지 않는다(eagle.js)
  G.pre = null;
  G.boss = bossState(bi, d, hp, max, { stage, loop,
    sv: 0, made: 0,    // 현재 스크롤 속도
    enc                // 같은 보스를 몇 번째 만나는가(0부터)
  });
  placeBoss(G.boss, by, sway);
  if (d.twin) twinInit(G.boss);   // 카펠라: 표적이 둘(boss-twin.js)
  shieldInit(G.boss);   // 독수리 성운의 보스: 방어막과 두 색 웜홀(shield.js)
  G.bo2max = G.bo2 = endless ? bossO2(STAGE_N - 1, 0) : bossO2(stage, loop) + (tuto ? 8 : 0);   // 보스 순서에 따른 산소 보정은 기존 8보스(마지막 보스까지)에서 끝난다: 무한 모드는 보스를 깨도 더 늘지 않는다
  if (tuto) G.stats.shield = 1;   // 튜토리얼 앞부분에서는 몇 번을 떨어져도 되살려 줬지만 보스전에는 한 번만
  G.bcombo = 0; s.hitF = false; s.charging = false; G.haz = [];
  G.banner = { t: 0, dur: 3, a: tuto ? 'TUTORIAL' : ops ? 'TARGET ' + (stage + 1) + ' / ' + OPS_BOSSES.length : endless ? 'ENDLESS ' + d.endless : bossTag(), b: d.n, c: 'hsl(' + d.hue + ',100%,70%)', sub: d.line };
  if (ops) opsPrepare();
  G.shake = 8; flashScreen(.35, 'hsl(' + d.hue + ',100%,70%)'); thump(70, 28, 1.4, .4); noise(1.6, .25, 900, 60); vibe([40, 30, 80]);
}

/** 서 있는 행성 P 를 아레나 아래쪽에 두고 아레나 창과 행성을 깐다. 보스가 설 높이(by)와 흔들림 폭(sway)을 돌려준다 */
function layArena(P, R, stage, grow) {
  const K = arenaK();
  G.arenaBot = P.y + 110 * K; G.arenaTop = G.arenaBot - arenaH();
  const by = G.arenaTop + (V.VH < 760 ? 118 : 132) * K + R * .6;
  const sway = stage >= SWAY_FROM ? SWAY_Y : 0, list = buildArena(P, by, R, sway, ACT.ghost * K, grow);
  P.seen = true; list.sort((a, b) => b.y - a.y); G.planets = list;
  return { by, sway };
}
/** 보스를 아레나 위쪽 가운데에 세우고 스크롤 기준값(윗변에서 보스·등장선까지 거리, 마지막 행성 높이, 다음 행성 간격)을 맞춘다 */
function placeBoss(b, by, sway) {
  b.x = b.hx = G.w / 2; b.y = b.hy = by;
  b.off = by - G.arenaTop; b.spawnOff = b.off + b.R + (50 + sway) * fs();   // 화면 윗변에서 보스·새 행성 등장선까지의 거리 (실체가 되는 선은 ACT.ghost 아래)
  b.lastY = Math.min(...G.planets.map(q => q.y)); b.gap = rnd(...SCROLL.gap) * arenaK();
}
/** 보스전 도중에 아레나를 새로 깐다(베텔게우스의 외피 탈출이 끝나 목적지 행성에 닿았을 때) */
export function relayArena(b, P) {
  P.cap = P.R + (P.cap - P.R) * ARENA_RING;
  const { by, sway } = layArena(P, b.R, b.stage, arenaGrow(b.stage));
  placeBoss(b, by, sway);
}

/** 아레나용 행성: 일반 행성보다 포획 링이 좁다 (gas 면 가스행성) */
function arenaPlanet(x, y, gas) {
  const fk = fs(), q = mkPlanet(G.genI++, x, y, G.biome, gas ? 'g' : G.ops && Math.random() < .07 ? pickOf(['s', 'd', 'h', 'l']) : 'n');   // 블랙쉽의 아레나에는 시설 행성이 아주 드물게만 섞인다(난잡하지 않게)
  q.R = (gas ? rnd(32, 38) : rnd(20, 27)) * fk; q.cap = q.R + (gas ? 58 : rnd(40, 48)) * fk; q.seen = true;
  return q;
}

/** 보스로 향하는 직선을 가로막지 않는 행성 배치를 찾는다 */
function buildArena(P, by, bossR, sway, skip, grow) {
  const fk = fs(), K = arenaK();
  // 행성 개수는 아레나 확대(grow) 전의 필드 폭 기준 그대로: 맵만 커지고 시작 행성 수는 늘리지 않는다
  const yMin = by + bossR + (50 + sway) * fk + skip, yMax = P.y + (V.VH < 760 ? 18 : -60) * K, want = Math.round(5 * K / grow);
  const clear = (p, L) => { // p→보스 선분 근처에 다른 행성이 없어야 한다
    const ax = p.x, ay = p.y, vx = G.w / 2 - ax, vy = by - ay, len2 = vx * vx + vy * vy;
    for (const q of L) {
      if (q === p) continue;
      const t = ((q.x - ax) * vx + (q.y - ay) * vy) / len2; if (t <= 0 || t >= 1) continue;
      if (Math.hypot(q.x - (ax + vx * t), q.y - (ay + vy * t)) < capOf(q) * .55 + 10 * fk) return false;
    }
    return true;
  };
  let list = [P];
  for (let att = 0; att < 80; att++) {
    const L = [P];
    for (let tries = 0; tries < 300 && L.length < want + (att % 2); tries++) {
      const x = rnd(58 * fk, G.w - 58 * fk), y = rnd(yMin, Math.max(yMin + 10, yMax));
      if (!L.every(q => Math.hypot(q.x - x, q.y - y) > 118 * fk)) continue;
      L.push(arenaPlanet(x, y, L.length === 3));
    }
    if (L.length >= 4 && L.every(q => clear(q, L))) { list = L; break; }
    if (att === 79) list = L;
  }
  return list;
}

/** 한 틱의 스크롤: 아레나 창이 위로 올라가고(= 맵이 밀려난다), 보스가 따라 올라가고, 새 행성이 들어오고, 지나간 행성이 사라진다 */
export function advanceScroll(b, dt) {
  b.sv += (scrollSpeed(b) - b.sv) * Math.min(1, dt * SCROLL.accel);
  return b.sv * dt;
}

export function scrollArena(b, dt) {
  const dy = advanceScroll(b, dt);
  G.arenaTop -= dy; G.arenaBot -= dy; b.hy = G.arenaTop + b.off;
  for (const h of G.haz) if (h.anchor && h.y != null) h.y -= dy;            // 보스에 붙은 광선·제트·플레어는 보스와 함께 올라간다
  feedPlanets(b);
  const act = G.arenaTop + b.spawnOff + ACT.ghost * arenaK(), ramp = ACT.ramp * arenaK();
  for (const p of G.planets) { p.ghost = p.y < act; p.fa = p.ghost ? ACT.alpha : ACT.alpha + (1 - ACT.alpha) * clamp((p.y - act) / ramp, 0, 1); }
  const s = G.ship;
  G.planets = G.planets.filter(p => p.y < G.arenaBot + capOf(p) + 20 || (s.mode === 'orb' && s.p === p));
}
/** 등장선(보스 아래쪽)이 마지막 행성에서 충분히 멀어지면 새 행성을 만든다 */
function feedPlanets(b) {
  const fk = fs(), K = arenaK(), line = G.arenaTop + b.spawnOff;
  if (b.lastY - line < b.gap) return;
  for (let tries = 0; tries < 24; tries++) {
    const x = rnd(58 * fk, G.w - 58 * fk), y = line + rnd(0, 20 * K);
    if (!G.planets.every(q => Math.hypot(q.x - x, q.y - y) > 118 * fk)) continue;
    const q = arenaPlanet(x, y, ++b.made % 4 === 0); q.born = 0; shieldFeed(b, q, b.made);
    G.planets.push(q); b.lastY = y; b.gap = rnd(...SCROLL.gap) * K;
    ringFx(x, y, 'rgba(160,220,255,.7)', 4, q.R + 18 * fk, .5, 2);
    return;
  }
}

/** 유령 상태를 모두 걷어낸다(보스전이 끝났을 때) */
export function solidifyAll() { for (const p of G.planets) { p.ghost = false; p.fa = 1; } }

export function regrow(p) {
  p.dead = false; p.born = 0; p.pulse = 1;
  ringFx(p.x, p.y, 'rgba(160,255,200,.9)', 4, capOf(p), .6, 3); burst(p.x, p.y, '#9dffb0', 14, 120); beep(520, .1, 'sine');
}
export function regrowAll() { for (const p of G.planets) if (p.dead) regrow(p); }
