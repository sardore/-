/* 방어막 보스(독수리 성운): 보스가 보라(v) 또는 빨강(r) 방어막을 두른다. 방어막은 외피 회랑의 벽처럼 단단해서
 * 날다 닿으면 튕겨 나오고 다친다(escape.js 와 같은 bumpOff · hurt). 아레나에는 보라·빨강 웜홀 행성이 섞여 나오고, 화살표는 늘 보스를 겨눈다.
 * 방어막과 같은 색 웜홀을 타고 돌진해야 방어막이 깨지고 그대로 들이받는다. 깨진 방어막은 SHIELD.back 턴 뒤 무작위 색으로 다시 선다 */
import { G } from './state.js';
import { pickOf } from './util.js';
import { fs, shipR } from './stats.js';
import { SPECIAL, WORM_HEX } from './special.js';
import { bumpOff, standoff } from './impact.js';
import { hurt } from './boss-attacks.js';
import { ram } from './boss.js';
import { beep, thump, noise, vibe } from './audio.js';
import { burst, sparks, ringFx, hitstop, shakeAdd, flashScreen, punch, castMsg } from './fx.js';

export const SHIELD = {
  gap: 30,        // 몸 가장자리에서 방어막까지
  pow: .5,        // 방어막에 부딪혔을 때 피해 배율(보스 atk 에 곱한다). 외피 회랑의 벽(ESC.wallPow)과 비슷하게
  back: 4,        // 깨진 뒤 다시 서기까지의 턴
  dec: .45,       // 아레나 웜홀의 궤도 붕괴 배율(SPECIAL.worm.dec 에 곱한다): 길 위의 웜홀보다 느려 탈지 말지 고를 틈이 있다
  every: 3        // 새로 들어오는 아레나 행성 몇 개마다 하나가 웜홀인가
};
const COLS = ['v', 'r'];

/** 보스전 시작: 방어막과 아레나의 웜홀 두 색 */
export function shieldInit(b) {
  if (!b.d.shield) return;
  b.sh = { col: pickOf(COLS), up: true, down: 0, f: 0, hitT: 0 };
  const P = G.ship.p, cand = G.planets.filter(p => p !== P).sort((p, q) => p.y - q.y);
  COLS.forEach((c, i) => { if (cand[i]) arenaWorm(cand[i], c); });
}
/** 아레나 행성 p 를 c 색 웜홀로. 화살표는 매 프레임 보스를 겨눈다(shieldStep) */
export function arenaWorm(p, c) {
  const h0 = p.sp && p.sp.arena ? p.sp.h0 : p.hue;
  p.hue = c === 'r' ? 356 : 286;
  p.sp = { k: 'worm', col: c, arena: true, h0, trap: null, a: -Math.PI / 2, t: 0, w: 1, dec: SPECIAL.worm.dec * SHIELD.dec, orb: 1 };
}
/** 새로 들어온 아레나 행성(boss-arena.js feedPlanets): 몇 개마다 하나를 웜홀로. 방어막 색 웜홀이 아레나에 없으면 그 색부터 */
export function shieldFeed(b, q, n) {
  if (!b.sh || n % SHIELD.every) return;
  const have = c => G.planets.some(p => !p.dead && p.sp && p.sp.arena && p.sp.col === c);
  arenaWorm(q, have(b.sh.col) ? pickOf(COLS) : b.sh.col);
}
/** 보스전이 끝났다(boss.js finishBoss): 보스를 겨누던 아레나 웜홀은 평범한 행성으로 돌아간다(겨눌 보스가 없다) */
export function shieldEnd() {
  for (const p of G.planets) if (p.sp && p.sp.arena) { p.hue = p.sp.h0; p.sp = null; }
}
/** 매 프레임: 화살표가 보스를 겨누고, 방어막이 깜빡인다 */
export function shieldStep(b, dt) {
  const sh = b.sh; if (!sh) return;
  sh.f = Math.min(1, Math.max(0, sh.f + (sh.up ? dt * 3 : -dt * 4))); if (sh.hitT > 0) sh.hitT -= dt;
  for (const p of G.planets) if (p.sp && p.sp.arena) p.sp.a = Math.atan2(b.y - p.y, b.x - p.x);
}
/** 착지 한 턴(boss-attacks.js bossTurn): 깨진 방어막이 다시 선다 */
export function shieldTurn(b) {
  const sh = b.sh; if (!sh || sh.up || --sh.down > 0) return;
  sh.up = true; sh.col = pickOf(COLS); sh.hitT = .6;
  const hex = WORM_HEX[sh.col]; ringFx(b.x, b.y, hex, b.hr, shieldR(b) * 1.2, .55, 4); beep(500, .2, 'sine', .07); noise(.4, .12, 2400, 600);
}
export const shieldR = b => b.hr + SHIELD.gap * fs();

/** 날던 기체가 방어막에 닿았는가: 같은 색 웜홀로 돌진 중이면 깨고 들이받는다, 아니면 벽처럼 튕기고 다친다. 닿았으면 true */
export function shieldTouch(b) {
  const sh = b.sh, s = G.ship; if (!sh.up) return false;
  const r = shieldR(b), dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy);
  if (d >= r + shipR() * .6) return false;
  const nx = d ? dx / d : 0, ny = d ? dy / d : 1, hx = b.x + nx * r, hy = b.y + ny * r, hex = WORM_HEX[sh.col];
  if (s.worm && s.wormC === sh.col) {   // 같은 색 웜홀의 돌진: 방어막이 깨진다
    sh.up = false; sh.down = SHIELD.back;
    burst(hx, hy, hex, 40, 420); burst(b.x, b.y, '#fff', 20, 300); sparks(hx, hy, '#fff', 20, 520, Math.atan2(-ny, -nx), 1.2);
    ringFx(b.x, b.y, hex, r, r * 2, .6, 6); ringFx(b.x, b.y, '#fff', r * .6, r * 1.5, .4, 3);
    hitstop(.12); flashScreen(.35, hex); punch(.06); shakeAdd(16); vibe([40, 30, 90]); thump(70, 30, .8, .5); noise(.9, .35, 5000, 200);
    castMsg('방어막 붕괴', hex, 1.2);
    s.worm = false; ram(); G.ship.net = true;
    return true;
  }
  s.worm = false; sh.hitT = .35;
  bumpOff(b.x, b.y, nx, ny, standoff(r, 2));
  sparks(hx, hy, hex, 14, 280, Math.atan2(ny, nx), 1); ringFx(hx, hy, hex, 4, 40 * fs(), .3, 3); thump(120, 40, .16, .3);
  hurt(b.x, b.y, SHIELD.pow);
  return true;
}
