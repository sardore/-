// 순수 전투 시뮬레이션. 같은 시드와 틱별 양쪽 입력으로 재생한다. 시간·DOM·AI 의존성 없음.
export const WIDTH = 420, HEIGHT = 760, HZ = 60, LIMIT = 120 * HZ;
export const TURN = 3.15, SPEED = 265, CHARGE = 22, CAP = 51, ORBIT = 39;
export const ITEMS = {
  beam: '관통 광선', meteor: '유성우', gravity: '중력장', wave: '충격파',
  shield: '보호막', repair: '기지 수리', nova: '초신성'
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = m => (m.seed = (Math.imul(m.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const emit = (m, kind, at, team, text = '') => m.events.push({kind, x: at.x, y: at.y, team, text});
const layout = [[210,589],[88,486],[332,486],[210,380],[88,274],[332,274],[210,171]];
export function createMatch(seed) {
  const m = {seed: seed >>> 0, tick:0, winner:null, events:[], hazards:[], ships:[],
    bases:[{x:210,y:692,hp:100},{x:210,y:68,hp:100}], planets:[]};
  m.planets = layout.map(([x,y], i) => ({x,y,id:i, item:null, next:120 + Math.floor(rand(m)*270)}));
  for (let i=0;i<2;i++) {
    const p = m.planets[i*6];
    m.ships.push({team:i, p:p.id, x:p.x+(i?-ORBIT:ORBIT), y:p.y, angle:i*Math.PI,
      dir:-1, vx:0, vy:0, last:-1, lock:0, inv:0, air:0, held:0, dash:false,
      recall:0, shield:false, hits:0, steals:0, items:0, damage:0});
  }
  return m;
}
export const heading = s => s.p < 0 ? Math.atan2(s.vy,s.vx) : s.angle+s.dir*Math.PI/2;
function fly(s,a,v,lock) {
  if(s.p>=0) s.last=s.p;
  s.p=-1; s.lock=lock; s.held=0; s.air=0;
  s.vx=v*Math.cos(a); s.vy=v*Math.sin(a);
}
// bombBlast와 같은 방사 방향, 1.3배 속도. 점유권만 바꾸며 행성은 남긴다.
function eject(m,s,from) {
  const center=m.planets[s.p] || from;
  const a=Math.atan2(s.y-center.y,s.x-center.x);
  fly(s,a,SPEED*1.3,48);
  s.inv=24; s.dash=false;
  emit(m,'eject',s,1-s.team,'궤도 이탈');
}
function shield(m,s) {
  if(!s.shield) return false;
  s.shield=false;
  emit(m,'block',s,s.team,'방어');
  return true;
}
function hit(m,team,dmg) {
  const b=m.bases[1-team], amount=Math.min(b.hp,dmg);
  b.hp-=amount; m.ships[team].damage+=amount;
  emit(m,'hit',b,team,'−'+amount);
}
function take(m,s,p) {
  const k=p.item;
  if(!k) return;
  p.item=null; p.next=m.tick+360+Math.floor(rand(m)*240);
  s.items++; emit(m,'loot',p,s.team,ITEMS[k]);
  const home=m.bases[s.team], other=m.ships[1-s.team], target=m.bases[1-s.team];
  if(k==='shield') { s.shield=true; return; }
  if(k==='repair') { home.hp=Math.min(100,home.hp+14); return; }
  const add=(x,y,r,delay,dmg)=>m.hazards.push({k,x,y,r,team:s.team,at:m.tick+delay,dmg});
  if(k==='beam') add(other.x,other.y,27,48,12);
  if(k==='wave') add(p.x,p.y,220,32,13);
  if(k==='gravity') add(other.x,other.y,120,84,10);
  if(k==='meteor') {
    for(let i=0;i<3;i++) add(other.x+(i-1)*51,other.y,50,43+i*12,6);
    add(target.x,target.y,42,92,8);
  }
  if(k==='nova') for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    add(p.x+Math.cos(a)*139,p.y+Math.sin(a)*139,62,54,10);
  }
}
export function capture(m,s,p) {
  const old=m.ships[1-s.team];
  if(old.p===p.id) {
    if(shield(m,old)) { eject(m,s,p); s.last=p.id; return; }
    eject(m,old,p); s.steals++;
    emit(m,'steal',p,s.team,'궤도 탈취');
  }
  const dx=s.x-p.x,dy=s.y-p.y;
  s.dir=dx*s.vy-dy*s.vx>=0?1:-1; s.angle=Math.atan2(dy,dx);
  s.p=p.id; s.x=p.x+Math.cos(s.angle)*ORBIT; s.y=p.y+Math.sin(s.angle)*ORBIT;
  s.vx=s.vy=s.air=s.lock=s.held=0; s.dash=false;
  emit(m,'dock',p,s.team); take(m,s,p);
}
function move(m,s,cmd) {
  if(s.recall) {
    if(!--s.recall) {
      const home=m.bases[s.team];
      s.x=home.x; s.y=home.y; s.last=-1;
      fly(s,s.team?Math.PI/2:-Math.PI/2,SPEED,0);
      emit(m,'return',s,s.team,'출격');
    }
    return;
  }
  if(s.inv) s.inv--;
  if(s.lock) s.lock--;
  if(s.p>=0) {
    const p=m.planets[s.p];
    if(cmd==='hold') s.held++;
    if(cmd==='cancel') s.held=0;
    if(cmd!=='release') {
      s.angle+=s.dir*TURN/HZ;
      s.x=p.x+ORBIT*Math.cos(s.angle); s.y=p.y+ORBIT*Math.sin(s.angle);
      return;
    }
    s.dash=s.held>=CHARGE;
    fly(s,heading(s),SPEED*(s.dash?1.65:1),18);
    emit(m,'launch',s,s.team);
  }
  s.x+=s.vx/HZ; s.y+=s.vy/HZ; s.air++;
  for(const [k,v,edge] of [['x','vx',WIDTH],['y','vy',HEIGHT]]) {
    if(s[k]<9 || s[k]>edge-9) {
      s[k]=Math.max(9,Math.min(edge-9,s[k])); s[v]*=-1;
    }
  }
  const b=m.bases[1-s.team];
  if(dist(b,s)<40) {
    hit(m,s.team,s.dash?18:11); s.hits++;
    // 기지 바로 옆 행성에서 연타하지 않도록 본진에서 재출격한다.
    s.recall=90; s.dash=false; s.inv=24; s.vx=s.vy=0;
    s.x=m.bases[s.team].x; s.y=m.bases[s.team].y;
    return;
  }
  if(s.air>165) {
    const p=m.planets[s.team*6];
    fly(s,Math.atan2(p.y-s.y,p.x-s.x),SPEED,0);
    s.dash=false;
  }
}
export function threatens(h,o) {
  return h.k==='beam' ? Math.abs(o.x-h.x)<=h.r : dist(h,o)<=h.r;
}
function hazards(m) {
  for(const h of m.hazards) {
    const target=m.ships[1-h.team], base=m.bases[1-h.team];
    if(h.k==='gravity' && !target.recall && target.p<0 && threatens(h,target)) {
      target.vx+=(h.x-target.x)*.09; target.vy+=(h.y-target.y)*.09;
    }
    if(h.at!==m.tick) continue;
    emit(m,h.k,h,h.team);
    if(threatens(h,base)) hit(m,h.team,h.dmg);
    if(!target.recall && !target.inv && threatens(h,target) && !shield(m,target)) eject(m,target,h);
  }
  m.hazards=m.hazards.filter(h=>h.at>m.tick);
}
// 두 입력을 모두 받은 다음 이동, 포획, 공격, 승패 순서로 판정한다.
export function tick(m,inputs) {
  m.events=[];
  if(m.winner!==null) return;
  m.tick++;
  for(const p of m.planets) {
    if(m.tick>=p.next) {
      const keys=Object.keys(ITEMS);
      p.item=keys[Math.floor(rand(m)*keys.length)]; p.next=m.tick+600;
    }
  }
  for(const s of m.ships) move(m,s,inputs[s.team]);
  for(const p of m.planets) {
    const arrivals=m.ships.filter(s=>!s.recall && s.p<0 && !(s.lock && s.last===p.id) && dist(s,p)<=CAP);
    if(arrivals.length===2) {
      // 같은 틱의 경합은 양쪽 모두 반사한다.
      for(const s of arrivals) { eject(m,s,p); s.last=p.id; }
    } else if(arrivals.length) capture(m,arrivals[0],p);
  }
  hazards(m);
  const [a,b]=m.bases;
  if(!a.hp || !b.hp || m.tick>=LIMIT) m.winner=a.hp===b.hp?-1:a.hp>b.hp?0:1;
}
