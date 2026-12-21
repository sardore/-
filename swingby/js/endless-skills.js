// 안개 한 판의 기체에 귀속된다. 진화는 같은 기체를 개조하므로 슬롯을 유지한다.
import { G, V } from './state.js';
import { endlessRun } from './endless.js';
import { fs, ramMul, capOf, o2max } from './stats.js';
import { mkPlanet, shatter } from './planets.js';
import { addScore, burst, ringFx, popText, shakeAdd, punch } from './fx.js';
import { beep, sweep, thump } from './audio.js';
import { clamp } from './util.js';

export const MAX_LEVEL = 5;
const angle = lv => 60 + 24 * lv, guard = lv => .25 + .15 * lv;
const cooldown = lv => 21 - 3 * lv;
const power = lv => 55 + lv * 25;
export const SKILLS = {
  vector: { name:'벡터 시프트', color:'#66edff', trigger:'비행 중 목표 지점 짧게 탭', detail:l=>'발사당 한 번 · 최대 '+angle(l)+'° 선회' },
  sling: { name:'행성 투척', color:'#ff9565', trigger:'보스전 완전 충전 후 발사', detail:l=>'근처 행성 투척 · 충돌력 '+power(l)+'%' },
  seed: { name:'궤도 씨앗', color:'#9ff39b', trigger:'1.6초 연속 비행 시 자동', detail:l=>'구조 행성 소환 · 재사용 '+cooldown(l)+'초' },
  tide: { name:'별의 밀물', color:'#ffdb71', trigger:'항해 중 3콤보마다', detail:l=>'주변 별 흡수 · 기본 +'+(l*50)+'점' },
  veil: { name:'프리즘 장막', color:'#c5a4ff', trigger:'보스전 벽 반사 · 발사당 1회', detail:l=>'피격 무적 '+Number(guard(l).toFixed(2))+'초' },
  echo: { name:'쌍성 추격', color:'#ff8dbc', trigger:'보스에 직접 2회 충돌마다', detail:l=>'유도탄 '+(l+1)+'발 · 각 충돌력 25%' }
};

export const kit = () => endlessRun() ? G.endlessKit : null;
// 기존 강화 선택이 생겼을 때에만 일반 카드 한 칸을 쓴다. 비상 추진기는 보존한다.
export function includeSkill(cards) {
  if (!endlessRun() || !cards.length) return;
  const k = G.endlessKit ??= { slots:[], shots:[], hits:0, cd:0, shieldTime:0 };
  const options = Object.keys(SKILLS).filter(id => k[id] ? k[id] < MAX_LEVEL : k.slots.length < 2);
  if (!options.length) return;
  const slot = cards.length < 3 ? cards.length : cards.findLastIndex(c => c.k !== 'shield');
  if (slot < 0) return;
  const start = options.findIndex(id=>!k[id]);
  cards[slot] = { skill:options[Math.max(0,start)], options };
}
export function cycleSkill(card,dir) {
  if (!card?.skill || card.options.length < 2) return;
  const a = card.options;
  card.skill = a[(a.indexOf(card.skill)+a.length+dir)%a.length];
  beep(470,.045,'triangle',.06);
}
export function learnSkill(card) {
  const k = kit(), id = card.skill;
  if (!k || G.st !== 'pick' || G.pickMode !== 'card' || !G.cards.includes(card) || !SKILLS[id] || k[id] >= MAX_LEVEL) return;
  if (!k[id]) {
    if (k.slots.length >= 2) return;
    k.slots.push(id);
  }
  k[id] = (k[id] || 0) + 1;
  G.st = 'play';
  signal(id, G.ship.x, G.ship.y, ' Lv.' + k[id]);
}

function signal(id, x, y, suffix = '') {
  const k = kit(), { color, name } = SKILLS[id];
  k.flash = id; k.pulse = .6;
  popText(x, y - 42, name + suffix, color, 15);
  ringFx(x,y,color,8,74,.38,3); burst(x,y,color,12,150);
  const f = 240 + Object.keys(SKILLS).indexOf(id) * 85;
  sweep(f, f*2, .16, .08, 'triangle');
}

const fighting = () => G.boss?.state === 'fight' && G.boss.d.endless;
export function launchSkills(from, charge) {
  const k = kit(); if (!k) return;
  k.turned = k.reflected = false;
  if (!k.sling || charge < 1 || !fighting()) return;
  const candidates = G.planets.filter(p=>!p.dead && !p.ghost && !p.noCap && !p.sp && !p.seed);
  if (candidates.length < 3) return; // 발사대와 다음 착지점을 남긴다.
  const dist = p => Math.hypot(p.x-G.ship.x,p.y-G.ship.y);
  const rock = candidates.filter(p=>p!==from && !p.brittle).sort((a,b)=>dist(a)-dist(b))[0];
  if (!rock) return;
  shatter(rock);
  fire(rock, 'sling', power(k.sling)/100, 0, 1);
  signal('sling', rock.x, rock.y); thump(170,48,.25,.25);
}

// 공중에서 시작하고 공중에서 짧게 뗀 입력만 선회한다. 착지 선입력은 기존 충전에 맡긴다.
export function beginAim() {
  const k = kit();
  if (k) k.tap = k.vector && G.ship.mode === 'free' ? { time:G.T, ship:G.ship } : null;
}
export function turnInAir(px, py) {
  const k = kit(), s = G.ship, tap = k?.tap;
  if (!tap || tap.ship !== s || G.T-tap.time > .23 || s.mode !== 'free' || k.turned || s.worm || (G.boss && !fighting())) return false;
  const z = G.vz * (1+G.zoom);
  const x = px == null ? G.boss?.x ?? s.x : G.camX + (px/V.S - V.VW/2)/z;
  const y = py == null ? G.boss?.y ?? s.y-200 : G.camY + V.VH/2 + (py/V.S - V.VH/2)/z;
  const speed = Math.hypot(s.vx,s.vy), a = Math.atan2(s.vy,s.vx), delta = Math.atan2(y-s.y,x-s.x)-a;
  if (speed < 1 || Math.hypot(y-s.y,x-s.x) < 4) return false;
  const max = angle(k.vector)*Math.PI/180;
  const b = a + clamp(Math.atan2(Math.sin(delta),Math.cos(delta)), -max, max);
  s.vx = speed*Math.cos(b); s.vy = speed*Math.sin(b); s.net = s.bumped = false;
  k.turned = true; k.tap = null;
  k.bend = { x:s.x, y:s.y, a, b, t:.32 };
  signal('vector',s.x,s.y); punch(.025);
  return true;
}

export function wallSkill(x,y) {
  const k = kit(); if (!k?.veil || k.reflected || !fighting()) return;
  k.reflected = true; k.shieldTime = guard(k.veil);
  G.ship.inv = Math.max(G.ship.inv,k.shieldTime);
  signal('veil',x,y);
}

export function comboSkill(combo, collect) {
  const k = kit(); if (!k?.tide || G.boss || combo < 3 || combo % 3) return;
  const { x,y } = G.ship, r = (130 + k.tide*55)*fs();
  ringFx(x,y,SKILLS.tide.color,10,r,.58,3);
  addScore(k.tide*50,x,y+34,SKILLS.tide.color);
  for (const star of G.stars) if (!star.got && Math.hypot(star.x-x,star.y-y) <= r) collect(star);
  signal('tide',x,y);
}

function fire(p,id,mul,delay,side) {
  const { x,y } = p;
  kit().shots.push({ id, x, y, x0:x, y0:y, boss:G.boss, t:-delay, side,
    radius:id==='sling' ? Math.min(p.R,38) : 5, hue:p.hue, damage:Math.max(1,Math.round(26*ramMul()*mul)) });
}
export function ramSkill() {
  const k = kit(); if (!k?.echo || !fighting() || G.boss.hp <= 0) return;
  if (++k.hits < 2) return;
  k.hits = 0;
  for (let i=0;i<=k.echo;i++) fire(G.ship,'echo',.25,i*.075,i%2 ? -1 : 1);
  signal('echo',G.ship.x,G.ship.y);
}

// 기체 옆에 붙잡을 수 있는 실제 행성을 둔다. 경로 생성의 마지막 행성, 콤보, 보상 횟수는 바꾸지 않는다.
function summon(k,s) {
  const p = mkPlanet(G.genI,s.x,s.y,'normal','n');
  p.seen = p.seed = true; p.hue = 143; p.R = 17*fs(); p.cap = p.R+80*fs();
  const a = Math.atan2(s.vy,s.vx), r = p.R + Math.min(32*fs(),(capOf(p)-p.R)*.9);
  for (const offset of [1.68,-1.68,2.2,-2.2,2.75,-2.75]) {
    p.x = s.x+r*Math.cos(a+offset); p.y = s.y+r*Math.sin(a+offset);
    if (p.x < p.R || p.x > G.w-p.R || (G.boss && (p.y > G.arenaBot-p.R || p.y < G.arenaTop+p.R))) continue;
    if (G.planets.some(q=>!q.dead && Math.hypot(q.x-p.x,q.y-p.y)<p.R+q.R+12)) continue;
    if (G.boss && Math.hypot(p.x-G.boss.x,p.y-G.boss.y)<G.boss.hr+p.R+24) continue;
    G.planets.unshift(p); k.anchor = p; k.cd = cooldown(k.seed);
    signal('seed',p.x,p.y); return;
  }
}

export function tickSkills(dt, damageBoss) {
  const k = kit(); if (!k) return;
  const s = G.ship, b = G.boss;
  if (k.boss !== b) { k.boss = b; k.shots.length = 0; k.hits = 0; }
  if (k.pulse > 0) k.pulse -= dt;
  if (k.bend && (k.bend.t -= dt) <= 0) k.bend = null;
  k.shieldTime = Math.max(0,k.shieldTime-dt);
  k.cd = Math.max(0,k.cd-dt);
  if (k.anchor && (!G.planets.includes(k.anchor) || (s.mode === 'free' && Math.hypot(s.x-k.anchor.x,s.y-k.anchor.y) > capOf(k.anchor)) || (s.p !== k.anchor && s.mode === 'orb') || s.last === k.anchor)) {
    G.planets = G.planets.filter(p=>p!==k.anchor); k.anchor = null;
  }
  if (k.seed && !k.cd && !k.anchor && s.mode === 'free' && !s.worm && (!b || fighting()) && s.air >= Math.min(1.6,o2max()*.8)) summon(k,s);
  for (let i=k.shots.length-1;i>=0;i--) {
    const q=k.shots[i];
    if (q.boss!==b || !fighting()) { k.shots.splice(i,1); continue; }
    q.t += dt; if (q.t < 0) continue;
    const f=Math.min(1,q.t/(q.id==='sling'?.5:.36)), arc=q.side*Math.sin(f*Math.PI)*Math.min(130,Math.abs(b.y-q.y0)*.35+44);
    q.x=q.x0+(b.x-q.x0)*f+arc; q.y=q.y0+(b.y-q.y0)*f-32*Math.sin(f*Math.PI);
    if (f<1 && Math.hypot(q.x-b.x,q.y-b.y)>b.hr+q.radius) continue;
    k.shots.splice(i,1);
    const color=SKILLS[q.id].color;
    burst(q.x,q.y,color,16,240); ringFx(q.x,q.y,color,4,70,.35,3);
    popText(q.x,q.y-12,'−'+q.damage,color,18); shakeAdd(q.id==='sling'?7:2);
    thump(155,44,.16,.18); damageBoss(q.damage);
  }
}
