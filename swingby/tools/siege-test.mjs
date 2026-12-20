// node swingby/tools/siege-test.mjs
import assert from 'node:assert/strict';
import { capture, createMatch, tick, SPEED, LIMIT, ITEMS, CHARGE } from '../js/siege-core.js';
import { pilot } from '../js/siege-ai.js';

for(const team of [0,1]) {
  const m=createMatch(123), attacker=m.ships[team], owner=m.ships[1-team], p=m.planets[owner.p];
  Object.assign(attacker,{p:-1,x:p.x,y:p.y-50,vy:200});
  tick(m,[]);
  assert.equal(attacker.p,p.id);
  assert.equal(owner.p,-1);
  assert.equal(owner.last,p.id);
  assert.equal(owner.lock,48);
  assert.ok(Math.abs(Math.hypot(owner.vx,owner.vy)-SPEED*1.3)<1e-5);
  assert.ok((owner.x-p.x)*owner.vx+(owner.y-p.y)*owner.vy>0);
  assert.equal(m.planets.length,7);
  assert.equal(attacker.steals,1);
  Object.assign(owner,{x:p.x,y:p.y+46,vx:0,vy:1});
  tick(m,[]);
  assert.equal(owner.p,-1);
  attacker.shield=true;
  capture(m,owner,p);
  assert.equal(attacker.shield,false);
  assert.equal(attacker.p,p.id);
  assert.equal(owner.p,-1);
}
{
  const m=createMatch(1);
  for(const s of m.ships) Object.assign(s,{p:-1,x:210,y:380+(s.team?49:-49)});
  tick(m,[]);
  assert.ok(m.ships.every(s=>s.p===-1 && s.lock===48));
}
for(const k of Object.keys(ITEMS)) {
  const m=createMatch(3), p=m.planets[3], s=m.ships[0];
  m.bases[0].hp=75; p.item=k;
  capture(m,s,p);
  assert.equal(p.item,null);
  assert.equal(s.items,1);
  if(k==='repair') assert.equal(m.bases[0].hp,89);
  else if(k==='shield') assert.equal(s.shield,true);
  else {
    assert.ok(m.hazards.length && m.hazards.every(h=>h.at>0 && h.k===k));
    for(let i=0;i<94;i++) tick(m,[]);
    assert.equal(m.hazards.length,0);
  }
  while(m.tick<600) tick(m,[]);
  assert.ok(p.item in ITEMS);
}
{
  const m=createMatch(4);
  for(let i=0;i<CHARGE;i++) tick(m,['hold','']);
  tick(m,['release','release']);
  assert.equal(m.ships[0].dash,true);
  assert.equal(m.ships[1].dash,false);
  for(const s of m.ships) Object.assign(s,{x:210,y:m.bases[1-s.team].y,vx:0,vy:0});
  tick(m,[]);
  assert.deepEqual(m.bases.map(b=>b.hp),[89,82]);
  assert.ok(m.ships.every(s=>s.recall>0));
  m.tick=LIMIT-1;
  tick(m,[]);
  assert.equal(m.winner,0);
}
{
  const m=createMatch(5);
  for(const s of m.ships) {
    m.bases[s.team].hp=1;
    Object.assign(s,{p:-1,x:210,y:m.bases[1-s.team].y});
  }
  tick(m,[]);
  assert.equal(m.winner,-1);
}
// 재생 시 AI를 실행하지 않고 입력만으로 똑같은 결과가 나야 한다.
let steals=0;
for(let i=0;i<36;i++){
  const m=createMatch(i), replay=createMatch(i), bots=[pilot(i%3),pilot(Math.floor(i/3)%3)];
  while(m.winner===null) {
    const inputs=bots.map((bot,team)=>bot(m,team));
    tick(m,inputs);tick(replay,inputs);
    assert.ok(m.tick<=LIMIT);
    assert.ok(m.ships.every(s=>Number.isFinite(s.x+s.y+s.vx+s.vy)));
    assert.ok(m.ships[0].p<0||m.ships[0].p!==m.ships[1].p);
  }
  assert.deepEqual(m,replay);
  steals+=m.ships[0].steals+m.ships[1].steals;
}
assert.ok(steals>0);
console.log('Siege mechanics, all items and 36 input replays passed');

// 실제 저장·성도·입력 경로. 사용자 저장소 대신 일회성 메모리만 사용한다.
const noop=()=>{}, storage=new Map();
const canvas={style:{},addEventListener:noop,getContext:()=>({})};
Object.assign(globalThis,{
  window:globalThis, innerWidth:420,innerHeight:760,devicePixelRatio:1,
  location:{search:''},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
  matchMedia:()=>({matches:false,addEventListener:noop}),
  document:{createElement:()=>({...canvas}),getElementById:()=>canvas,addEventListener:noop},
  addEventListener:noop,requestAnimationFrame:noop
});
await import('../js/main.js');
const {G}=await import('../js/state.js');
const {MS,loadMap,enterNode,afterBoss,startRun}=await import('../js/progress.js');
const {nodeById}=await import('../js/data.js');
const {pointerDown,pointerUp}=await import('../js/input.js');
const {arena}=await import('../js/siege.js');
const {step,pauseGame}=await import('../js/game.js');
const {save}=await import('../js/util.js');
function tap(x,y) { pointerDown(x,y,false);pointerUp(x,y,false); }
assert.equal(nodeById('3').reward.unlock,'ops');
assert.equal(nodeById('7').reward.unlock,'siege');
tap(36,258);
assert.equal(arena.mode,'locked');
tap(200,510);
assert.equal(G.st,'title');
const clear7=()=>{
  startRun();enterNode(nodeById('7'));G.kills+=3;G.ckills=2;afterBoss();
};
clear7();
assert.equal(G.reward.unlock,'siege');
assert.equal(G.reward.bonus,400);
assert.ok(MS.un.includes('siege'));
clear7();
assert.equal(G.reward.unlock,null);
assert.equal(G.reward.bonus,0);
save('swingby_map',JSON.stringify({...MS,un:['ops']}));
loadMap();loadMap();
assert.deepEqual(MS.un,['ops','siege']);
startRun();
tap(36,258);
assert.equal(arena.mode,'lobby');
tap(105,487);tap(210,555);
for(let i=0;i<160;i++) step(1/60);
assert.equal(arena.mode,'play');
pointerDown(130,555,false);
step(1/60);pauseGame();
const freezed=arena.match.tick;
step(1/60);
assert.equal(arena.match.tick,freezed);
pointerUp(null,null,true);
tap(210,450);step(1/60);
assert.equal(arena.match.ships[0].held,0);
assert.equal(arena.match.ships[0].p,0);
tap(240,555);step(1/60);
assert.equal(arena.match.ships[0].p,-1);
arena.match.tick=LIMIT-1;step(1/60);
assert.equal(arena.mode,'result');
for(let i=0;i<45;i++) step(1/60);
tap(210,450);
assert.equal(arena.mode,'ready');
pauseGame();tap(210,565);
assert.equal(G.st,'title');
console.log('Stage 7 unlock, old saves, input, pause and rematch passed');
