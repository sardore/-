/* 게임 루프의 논리 부분: 한 프레임의 갱신(update)과 상태별 진행(step) */
import { arena, updateArena, pauseArena } from './siege.js';
import { SHOP } from './shop.js';
import { G } from './state.js';
import { viewBot, updateCamera } from './camera.js';
import { stepShip, cancelCharge, pushTrail } from './player.js';
import { updateBoss } from './boss.js';
import { gen, growField } from './world.js';
import { animatePlanets } from './planets.js';
import { updateMonsters } from './monsters.js';
import { updateGim } from './zone-gim.js';
import { poleUpdate } from './polar.js';
import { checkProgress, curNode } from './progress.js';
import { updateFx } from './fx.js';
import { endlessNext } from './endless.js';
import { musicSet } from './audio.js';
import { escaping } from './escape.js';
import { orbSpd } from './stats.js';
import { updateTutorial } from './tutorial.js';
import { updateOps, cullOps } from './ops.js';
import { updatePre } from './eagle.js';
import { stepTwin, gatePlanet } from './twin.js';

/** 플레이 중 한 틱 */
function update(dt) {
  if (G.tuto) updateTutorial(dt);
  if (G.boss) updateBoss(dt);
  if (!stepShip(dt)) return;
  updateCamera(dt);
  if (G.ops) updateOps(dt);
  if (!G.boss) { growField(dt); gen(); updateMonsters(dt); updateGim(dt); updatePre(dt); cull(); }
  stepTwin(dt);
  if (G.pole) poleUpdate(dt);   // 북극성 항구: 흑백 극야·항로 개입(polar.js)
  if (!G.boss && G.ship.mode === 'orb') checkProgress();
}

/** 화면 아래로 멀어진 오브젝트 정리 */
function cull() {
  const lim = viewBot() + 260, s = G.ship;
  const gate = gatePlanet();
  if (G.planets.length > 14) G.planets = G.planets.filter(p => p.y < lim || p === s.p || p === gate);
  if (G.stars.length > 40) G.stars = G.stars.filter(t => t.y < lim && !t.got);
  if (G.mons.length > 4) G.mons = G.mons.filter(m => m.y < lim);
  if (G.cargo.length) G.cargo = G.cargo.filter(c => c.y < lim && !c.got);
  if (G.holes.length > 12) G.holes = G.holes.filter(h => h.y < lim);
  if (G.gim.length > 8) G.gim = G.gim.filter(o => o.y < lim);
  if (G.ops) cullOps(lim);
}

/** 앱이 가려지면(다른 앱·화면 꺼짐) 하던 판을 멈춘다. 누르면 이어 간다(input.js) */
export function pauseGame() { if (G.st === 'siege') { pauseArena(); return; } if (G.st === 'play') { G.st = 'pause'; G.held = false; cancelCharge(); } }

/** 곡 상태(audio.js): 타이틀·성도·정비소는 타이틀 곡, 판 중엔 스테이지 곡, 보스전엔 그 스테이지의 보스곡,
 *  베텔게우스 탈출 중엔 탈출곡. 사망·격파·일시정지 중엔 끈다 */
const OFF = { mode: 'off' };
const finale = new URL('../samples/Korobeiniki-Grand-Finale.mp3', import.meta.url).href;
function musicWant() {
  if (G.st === 'siege') return arena.mode === 'play'
    ? { mode: 'boss', song: '7', idx: 1, tier: 5, phase: arena.match.tick > 5400 ? 1 : 0 }
    : { mode: 'calm', song: 'title' };
  if (G.st === 'dead') return OFF;   // 일시정지 중에는 하던 곡을 그대로 튼다
  const musicTrail = SHOP.eq.trail === 'trail_tetris';
  if (G.st === 'title' || G.st === 'map' || G.st === 'opsmap' || G.st === 'shop') return { mode: 'calm', song: musicTrail ? 'noteLobby' : 'title' };
  const b = G.boss, song = musicTrail ? 'noteFlight' : G.ops ? 'ops' : G.tuto ? 'sun' : curNode().id;
  if (!b) return { mode: 'calm', song, preload: musicTrail && !G.ops && !G.tuto && endlessNext() ? finale : null };
  if (b.state === 'dying') return OFF;   // 격파 연출 동안은 음악을 비운다
  if (escaping(b)) return { mode: 'calm', song: musicTrail ? 'noteFlight' : 'escape' };
  return { mode: 'boss', recording: musicTrail && b.d.endless ? finale : null, song: musicTrail ? 'noteBoss' : song, idx: G.ops ? 1 : G.kills - curNode().stage, tier: b.stage, phase: b.phase };
}

/** 한 프레임의 논리 갱신. 그리기에 쓸 dt(G.gdt)도 여기서 정한다 */
export function step(dt) {
  G.T += dt; musicSet(musicWant());
  if (G.st === 'siege') { updateArena(dt); return; }
  if (G.ops && G.st === 'play') G.ops.t += dt;   // 블랙쉽의 작전 시간(스피드런 기록)은 실제 시간. 진화·강화 선택 중에는 멈춘다
  if (G.st === 'pause') { G.gdt = 0; return; }   // 일시정지: 행성·연출·타이머가 모두 멈춘다(G.T 는 안내 깜빡임용으로 흐른다)
  if (G.freeze > 0) { G.freeze -= dt; G.gdt = dt * .1; updateFx(dt, G.gdt); return; }
  const sd = dt * G.ts; G.gdt = sd;
  updateFx(dt, sd);
  if (G.st !== 'pick') animatePlanets(sd);   // 고르는 동안엔 기체가 멈춰 있으니 행성(떠도는 행성·특수 행성)도 멈춘다
  switch (G.st) {
    case 'title': { // 타이틀: 첫 행성을 천천히 돈다
      const s = G.ship; s.a += sd * orbSpd() / s.r; s.x = s.p.x + Math.cos(s.a) * s.r; s.y = s.p.y + Math.sin(s.a) * s.r;
      pushTrail(s, sd); break;
    }
    case 'play': update(sd / 2); if (G.st === 'play') update(sd / 2); break;
    case 'pick': G.pickT += dt; break;
    case 'shop': case 'map': case 'opsmap': break;   // 상점·성도 화면은 입력과 그리기(shop-ui.js · map-ui.js)만 쓴다
    case 'dead': G.deadT += dt; if (G.boss) G.boss.st += sd; break;
    case 'clear': G.clearT += dt; break;
  }
}
