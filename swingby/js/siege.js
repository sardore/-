// 궤도 공성전의 로컬 세션. 전투 상태와 입력 공급자, 화면용 효과를 분리한다.
import { G, V } from './state.js';
import { beep } from './audio.js';
import { createMatch, tick, HZ, WIDTH, HEIGHT } from './siege-core.js';
import { pilot } from './siege-ai.js';

export const arena = { level: 1, mode: 'lobby' };
export const arenaScale = () => Math.min(V.VW / WIDTH, V.VH / HEIGHT);
export const levels = ['견습', '정예', '에이스'];
export function openArena(unlocked) {
  G.st = 'siege';
  Object.assign(arena, {
    mode: unlocked ? 'lobby' : 'locked', match: createMatch(Date.now()),
    owner: null, pending: '', elapsed: 0, delay: 0, fx: [], trails: [[], []], bot: pilot(arena.level)
  });
}
function start() {
  openArena(true);
  arena.mode = 'ready';
  arena.delay = 2.4;
  beep(440, .12);
}
function change(mode) {
  arena.mode = mode;
  arena.owner = null;
  arena.pending = '';
  arena.match.ships[0].held = 0;
}
export function pauseArena() {
  if (arena.mode === 'play' || arena.mode === 'ready') change('pause');
}
export function arenaBack() {
  if (['play','ready'].includes(arena.mode)) pauseArena();
  else if (arena.mode === 'pause') change(arena.delay > 0 ? 'ready' : 'play');
  else G.st = 'title';
}
export function arenaDown(px,py,key,id) {
  const x = (px-V.VW/2)/arenaScale()+WIDTH/2, y = (py-V.VH/2)/arenaScale()+HEIGHT/2;
  const inside = (cx,cy,w,h) => !key && Math.abs(x-cx)<=w/2 && Math.abs(y-cy)<=h/2;
  const a = arena;
  if (inside(33,31,60,54)) { arenaBack(); return; }
  if (a.mode === 'locked') { arenaBack(); return; }
  if (a.mode === 'lobby') {
    for (let i=0;i<3;i++) if (inside(106+i*104,487,100,46)) { a.level=i; beep(490+i*95,.08); return; }
    if (key || inside(210,552,268,46)) start();
    return;
  }
  if (a.mode === 'pause' || a.mode === 'result') {
    if (a.mode === 'result' && a.delay>0) return;
    if (key || inside(210,450,268,54)) {
      if (a.mode === 'pause') arenaBack(); else start();
    } else if (inside(210,511,268,46)) openArena(true);
    else if (inside(210,565,268,46)) G.st='title';
    return;
  }
  if (a.mode==='play' && a.owner===null && a.match.ships[0].p>=0) {
    a.owner=id;
    a.pending='';
  }
}
export function arenaUp(id,cancel) {
  if (id!==arena.owner) return;
  arena.owner=null;
  arena.pending=cancel?'cancel':'release';
}
export function updateArena(dt) {
  const a=arena, m=a.match;
  if (a.mode==='ready' || a.mode==='result') {
    const was=Math.ceil(a.delay);
    a.delay=Math.max(0,a.delay-dt);
    if (a.mode==='ready' && Math.ceil(a.delay)!==was) {
      beep(a.delay?520:1020,.12);
      if (!a.delay) a.mode='play';
    }
    return;
  }
  if (a.mode!=='play') return;
  a.elapsed+=dt*HZ;
  while (a.elapsed>=1) {
    a.elapsed--;
    tick(m,[a.pending || (a.owner!==null?'hold':''),a.bot(m,1)]);
    a.pending='';
    if (m.ships[0].p<0) a.owner=null;
    for (const s of m.ships) {
      const trail=a.trails[s.team];
      if (s.recall) trail.length=0;
      else trail.push({x:s.x,y:s.y});
      if (trail.length>16) trail.shift();
    }
    a.fx=a.fx.filter(f=>m.tick-f.start<39);
    for (const e of m.events) {
      a.fx.push({...e,start:m.tick});
      if (e.kind==='hit') beep(95,.21,'sawtooth',.08);
      else if (e.kind==='loot') beep(1040,.16);
      else if (e.kind==='steal') beep(330,.19,'triangle',.11);
      else if (e.kind==='launch') beep(590,.07,'sine',.04);
    }
    if (m.winner!==null) {
      change('result'); a.delay=.6;
      beep(m.winner===0?880:180,.44,'triangle',.16);
      break;
    }
  }
}
