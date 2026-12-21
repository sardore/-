// node swingby/tools/endless-skills-test.mjs (Node 22+). 렌더러와 오디오 없이 실제 게임 모듈을 실행한다.
import assert from 'node:assert/strict';
const noop = () => {};
const canvas = { style: {}, addEventListener: noop, getContext: () => ({}) };
Object.assign(globalThis, {
  window: globalThis, innerWidth: 420, innerHeight: 860, devicePixelRatio: 1,
  location: { search: '' }, localStorage: { getItem: () => null, setItem: noop },
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  document: { createElement: () => ({...canvas}), getElementById: () => canvas, addEventListener: noop },
  addEventListener: noop, requestAnimationFrame: noop
});
let seed = 123;
Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
await import('../js/main.js');
const {G} = await import('../js/state.js');
const {MAP} = await import('../js/data.js');
const {startRun, enterNode, offer, choose, checkProgress, afterBoss} = await import('../js/progress.js');
const {stepShip,pressStart,pressEnd} = await import('../js/player.js');
const {pointerDown,pointerUp} = await import('../js/input.js');
const {startBoss} = await import('../js/boss-arena.js');
const {bossShot} = await import('../js/boss.js');
const {cycleSkill, tickSkills, comboSkill, wallSkill, ramSkill} = await import('../js/endless-skills.js');
function reset() {
  startRun();
  enterNode(MAP.find(n=>n.id==='fog'));
  G.st='play'; G.debug=true;
  assert.equal(G.endlessKit,null);
}
function learn(id) {
  if(G.st==='play') offer('test',true);
  assert.equal(G.cards.filter(c=>c.skill).length,1);
  const i=G.cards.findIndex(c=>c.skill), card=G.cards[i];
  assert.ok(card.options.includes(id));
  for(let j=0;j<6 && card.skill!==id;j++) cycleSkill(card,1);
  assert.equal(card.skill,id);
  choose(i);
  assert.equal(G.st,'play');
}
function fight() {
  startBoss(); G.boss.state='fight'; tickSkills(.01,bossShot);
}
startRun(); offer('test',true);
assert.ok(!G.cards.some(c=>c.skill));
reset();
for(let i=0;i<8;i++) { G.hops=i; checkProgress(); assert.equal(G.st,'play'); }
G.hops=8; checkProgress(); assert.equal(G.pickMode,'evo'); choose(0);
G.kills++; afterBoss();
learn('vector'); learn('seed');
const s=G.ship;
pressStart(); pressEnd();
assert.equal(s.mode,'free');
const speed=Math.hypot(s.vx,s.vy);
function tap(){pointerDown(200,100,false,77); pointerUp(200,100,false,77);}
tap();
assert.ok(G.endlessKit.turned);
assert.ok(Math.abs(speed-Math.hypot(s.vx,s.vy))<1e-6);
const vx=s.vx;
tap(); assert.equal(vx,s.vx);
Object.assign(s,{x:210,y:-200,vx:0,vy:-200,air:1.61,charging:false});
pointerDown(200,100,false,77); G.T+=.3;
tickSkills(.01,bossShot);
assert.ok(G.endlessKit.anchor);
for(let i=0;i<4;i++) stepShip(.008);
assert.equal(s.mode,'orb'); assert.equal(s.p,G.endlessKit.anchor);
assert.ok(s.charging && s.charge>0);
pointerUp(200,100,false,77); tickSkills(.01,bossShot);
assert.equal(s.mode,'free'); assert.equal(G.endlessKit.anchor,null);
offer(); assert.deepEqual(G.cards.find(c=>c.skill).options,['vector','seed']);
for(let i=1;i<5;i++) { learn('vector'); learn('seed'); }
offer('test',true);
assert.ok(!G.cards.some(c=>c.skill));
assert.deepEqual(G.endlessKit.slots,['vector','seed']);
assert.equal(G.endlessKit.vector,5);
reset(); learn('sling'); learn('echo'); fight();
const hp=G.boss.hp;
pressStart(); G.ship.charge=1; pressEnd();
assert.equal(G.endlessKit.shots.length,1);
tickSkills(.6,bossShot); assert.ok(G.boss.hp<hp);
ramSkill(); assert.equal(G.endlessKit.shots.length,0);
ramSkill(); assert.equal(G.endlessKit.shots.length,2);
const remaining=G.boss.hp;
tickSkills(.6,bossShot); assert.ok(G.boss.hp<remaining);
reset(); learn('veil'); learn('tide');
G.stars=[{x:G.ship.x,y:G.ship.y}];
let collected=0;
comboSkill(2,()=>collected++); assert.equal(collected,0);
comboSkill(3,()=>collected++); assert.equal(collected,1);
fight();
const score=G.score;
comboSkill(6,()=>collected++); assert.equal(G.score,score);
G.ship.inv=0; wallSkill(0,0); assert.ok(G.ship.inv>0);
G.ship.inv=0; wallSkill(0,0); assert.equal(G.ship.inv,0);
console.log('Endless skills OK');
