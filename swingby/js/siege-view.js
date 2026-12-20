import { G, V, g } from './state.js';
import { txt, telemetry, reducedMotion, poly, cut } from './gfx.js';
import { drawPlanet2 } from './draw-planet2.js';
import { drawShip } from './ship-art.js';
import { arena, arenaScale, levels } from './siege.js';
import { CAP, ORBIT, ITEMS, WIDTH, HEIGHT, HZ, LIMIT, CHARGE, heading } from './siege-core.js';

const colors = ['#62ebff','#ff826e'], ink='#080f22', white='#f3f6ff', gold='#ffda86';
const bodies=['sea','ice','dune','crystal','dune','ice','ember'].map((skin,i)=>({
  skin,t:'n',R:i===3?25:21,hue:[193,208,34,265,34,208,14][i],
  born:1,sq:0,pulse:0,ph:i+1.3
}));
const ships=colors.map((_,i)=>({t:2,L:{h:i?9:192,kind:'dart',engines:2,fins:1}}));
const tau=Math.PI*2;
function box(x,y,w,h,fill,stroke,r=8) {
  cut(x,y,w,h,r); g.fillStyle=fill; g.fill();
  if(stroke) { g.lineWidth=1; g.strokeStyle=stroke; g.stroke(); }
}
function circle(x,y,r,color,width=1,angle=tau) {
  g.beginPath();if (angle>=tau) g.arc(x,y,r,0,tau); else g.arc(x,y,r,-Math.PI/2,-Math.PI/2+angle);
  g.lineWidth=width;g.strokeStyle=color;g.stroke();
}
function glow(x,y,r,c) {
  const f=g.createRadialGradient(x,y,0,x,y,r);
  f.addColorStop(0,c);f.addColorStop(1,c.slice(0,7)+'00');
  g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2);
}
function line(x,y,u,v,c,w=1) {
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
}
function button(y,label,c,primary=false) {
  box(76,y-23,268,46,primary?c:'#18233b',c,11);
  txt(label,210,y+5,15,primary?ink:c,'center',900);
}
function base(b,i,t) {
  const c=colors[i], {x,y}=b;
  glow(x,y,80,c+'52');
  g.save();g.translate(x,y);
  for(let k=0;k<6;k++){
    g.rotate(Math.PI/3);
    box(-11,-39,22,10,'#152438',c,3);
    line(-5,-34,5,-34,c,2);
  }
  g.rotate(t*.4);
  poly(0,0,28,6);g.fillStyle='#10172c';g.fill();g.strokeStyle=c;g.stroke();
  glow(0,0,32,c);
  poly(0,0,13,6);g.fillStyle=c;g.fill();
  poly(0,0,7,6);g.fillStyle=white;g.fill();
  g.restore();
  const left=i?58:252;
  txt(i?'적 기지':'내 기지',left,y-4,12,c,'left',900);
  telemetry(String(b.hp),left+116,y-4,15,white,'right');
  box(left,y+4,116,8,'#323852',null,2);
  if(b.hp>0) { g.fillStyle=c;g.fillRect(left+1,y+5,114*b.hp/100,6); }
}
function world(m,t) {
  const f=g.createLinearGradient(0,0,0,760);
  f.addColorStop(0,'#311b31'); f.addColorStop(.47,'#0d1026'); f.addColorStop(1,'#082337');
  g.fillStyle=f;g.fillRect(0,0,420,760);
  glow(210,380,231,'#6833bc4a');
  for(let n=0;n<205;n++){
    g.fillStyle=n%5?'#a2bcfd73':'#fff9da';
    g.fillRect((n*107.9)%420,(n*n*3.57+t*2)%760,n%4?.9:1.8,1.3);
  }
  for(const side of [6,414]) line(side,0,side,760,'#747da451',2);
  g.setLineDash([3,7]); line(6,380,414,380,'#9385d050');g.setLineDash([]);
  m.bases.forEach((b,i)=>base(b,i,t));
  for(const p of m.planets) {
    const s=m.ships.find(v=>v.p===p.id), c=s?colors[s.team]:'#a5bbe7';
    g.setLineDash([3,6]); circle(p.x,p.y,CAP,c+'88');g.setLineDash([]);
    if(s) circle(p.x,p.y,ORBIT,c,1.6);
    const body=bodies[p.id];body.x=p.x;body.y=p.y;drawPlanet2(body);
    if(p.item){
      const itemColor=p.item==='repair'||p.item==='shield'?'#88ffb5':gold;
      const y=p.y+Math.sin(t*3)*2;
      glow(p.x,y,28,itemColor+'48');
      box(p.x-32,y-10,64,20,'#080e20ee',itemColor,5);
      txt(ITEMS[p.item],p.x,y+4,11,itemColor);
    }
  }
}
function hazard(h,tick) {
  const c=colors[h.team], left=h.at-tick;
  g.save();
  g.fillStyle=c+'28';g.strokeStyle=c;
  if(h.k==='beam') {
    g.fillRect(h.x-h.r,0,h.r*2,HEIGHT);
    for(const x of [h.x-h.r,h.x+h.r]) line(x,0,x,HEIGHT,c);
  } else {
    circle(h.x,h.y,h.r,c,1.4);g.fill();
    circle(h.x,h.y,h.r*Math.min(1,left/55),c,2);
  }
  if(h.k!=='nova')txt(ITEMS[h.k],h.x,Math.max(24,h.y-24),12,white);
  g.restore();
}
// 첫 포획점 또는 기지 충돌까지. 벽을 맞으면 한 번 꺾인 방향도 보여준다.
function guide(s,charged) {
  let x=s.x,y=s.y,dx=Math.cos(heading(s)),dy=Math.sin(heading(s)),bounces=0;
  const m=arena.match, color=charged?gold:colors[0];
  g.save(); g.setLineDash([5,5]); g.beginPath(); g.moveTo(x,y);
  let target;
  for(let i=0;i<150;i++) {
    x+=dx*3; y+=dy*3;
    if(x<9||x>WIDTH-9) { x=Math.max(9,Math.min(WIDTH-9,x)); dx*=-1; bounces++; }
    if(y<9||y>HEIGHT-9) { y=Math.max(9,Math.min(HEIGHT-9,y)); dy*=-1; bounces++; }
    g.lineTo(x,y);
    target=m.planets.find(p=>p.id!==s.p && Math.hypot(p.x-x,p.y-y)<=CAP);
    if(Math.hypot(m.bases[1].x-x,m.bases[1].y-y)<=40) target=m.bases[1];
    if(target||bounces>1) break;
  }
  g.lineWidth=1.6;g.strokeStyle=color;g.stroke();g.restore();
  if(target) {
    circle(x,y,5,color,2);
    const attack=target===m.bases[1], steal=m.ships[1].p===target.id && !attack;
    if(attack||steal) {
      const label=attack?'기지 타격':m.ships[1].shield?'보호막':'탈취';
      box(x-27,y-28,54,19,ink,color,5);txt(label,x,y-14,11,color);
    }
  }
}
function craft(s,t) {
  const c=colors[s.team], charged=s.held>=CHARGE;
  if(s.recall) {
    telemetry((s.recall/HZ).toFixed(1),s.x,s.y+5,15,ink);
    return;
  }
  const trail=arena.trails[s.team];
  if(!reducedMotion()) for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i];
    g.globalAlpha=i/22;line(a.x,a.y,b.x,b.y,c,(s.dash?7:4)*i/16);
  }
  g.globalAlpha=1;
  if (s.p>=0 && !s.team) guide(s,charged);
  g.save();g.translate(s.x,s.y);g.rotate(heading(s));
  glow(0,0,charged?37:24,charged?'#ffcb5577':c+'60');
  drawShip(g,ships[s.team],s.p<0?1:.25,t,1);
  g.restore();
  if(s.shield || s.inv) circle(s.x,s.y,20,s.shield?'#98ffba':white,1.7);
  if(s.held) circle(s.x,s.y,17,charged?gold:c,2.5,tau*Math.min(1,s.held/CHARGE));
}
function effects(m) {
  for(const f of arena.fx) {
    const k=(m.tick-f.start)/39,c=colors[f.team];
    g.globalAlpha=1-k;
    if(f.kind==='beam') {
      line(f.x,0,f.x,760,c,54*(1-k));
      line(f.x,0,f.x,760,white,16*(1-k));
    } else if (f.kind==='meteor'||f.kind==='nova') {
      glow(f.x,f.y,66,'#ffac4beb');
      if(f.kind==='meteor') line(f.x+50*k,f.y-140*k,f.x,f.y,gold,7*(1-k));
    } else if(f.kind==='wave'||f.kind==='gravity') {
      circle(f.x,f.y,f.kind==='wave'?220*k:120*(1-k),c,4);
    }
    if(!reducedMotion()) {
      circle(f.x,f.y,6+k*(f.kind==='hit'?95:48),c,2*(1-k));
      if(f.kind==='hit'||f.kind==='steal'||f.kind==='eject'){
        for(let n=0;n<16;n++){
          const a=n*tau/16,r=k*(47+n%3*14);
          line(f.x+r*Math.cos(a),f.y+r*Math.sin(a),f.x+(r+9)*Math.cos(a),f.y+(r+9)*Math.sin(a),c,2);
        }
      }
    }
    if(f.text) {
      g.globalAlpha=Math.min(1,2-2*k);
      const x=Math.min(369,Math.max(51,f.x)), y=f.y-28-22*k;
      box(x-40,y-13,80,19,'#050b1cdb',null,5);
      txt(f.text,x,y+1,12,white);
    }
  }
  g.globalAlpha=1;
}
function overlay(m) {
  const mode=arena.mode;
  if(mode==='play') return;
  if(mode==='ready'){
    box(133,342,154,76,ink,gold);
    telemetry(String(Math.ceil(arena.delay)),210,380,32,gold);
    txt('아래쪽 파란 기체',210,403,13,colors[0]);return;
  }
  g.fillStyle='#030818a8';g.fillRect(0,0,420,760);
  const lobby=mode==='lobby',locked=mode==='locked',result=mode==='result';
  const accent=result?(colors[m.winner]||gold):colors[0];
  box(30,161,360,441,'#0b1329f7','#495575',19);
  glow(210,219,129,accent+'24');
  telemetry('O R B I T A L   S I E G E',210,208,12,accent);
  const title=lobby||locked?'궤도 공성전':result?(['승리','패배'][m.winner]||'무승부'):'일시 정지';
  txt(title,210,254,32,white,'center',900);
  if(locked) {
    txt('STAGE  7',210,343,18,gold);
    txt('초거성의 끝을 클리어하면 열려요.',210,380,17,white);
    button(511,'타이틀로',accent);return;
  }
  if(lobby) {
    txt('2분 안에 위쪽 적 기지를 파괴하세요',210,287,15,gold);
    const tips=[['발사','점선이 목표를 향할 때 손을 떼세요.'],['돌진','꾹 눌러 금빛으로 바뀌면 피해가 커져요.'],
      ['탈취','적이 도는 행성에 붙어 적을 튕겨내세요.'],['보급','아이템이 뜬 행성에 붙으면 즉시 발동해요.']];
    tips.forEach(([key,val],i)=>{
      txt(key,56,328+i*30,13,accent,'left',900);
      txt(val,103,328+i*30,12,white,'left',600);
    });
    txt('상대 AI 난이도',210,455,12,'#adbedf');
    levels.forEach((n,i)=>{
      const sel=i===arena.level,x=106+i*104;
      box(x-48,467,96,38,sel?'#164360':'#151e36',sel?accent:'#3d4865');
      txt(n,x,491,14,sel?accent:white);
    });
    button(552,'출격',accent,true);
    return;
  }
  if(result) {
    const s=m.ships[0];
    txt('기지 내구도   '+m.bases[0].hp+'   :   '+m.bases[1].hp,210,305,19,white);
    txt('돌진·충돌 '+s.hits+'회    궤도 탈취 '+s.steals+'회    보급 '+s.items+'회',210,350,13,accent);
    txt(levels[arena.level]+' AI   ·   '+(m.tick/HZ).toFixed(1)+'초',210,384,13,'#bacbe6');
  } else {
    txt('아이템과 공격 예고도 함께 멈췄어요.',210,332,14,white);
    txt('시간이 끝나면 기지 내구도가 높은 쪽이 승리합니다.',210,368,12,gold);
  }
  button(450,result?'다시 대결':'계속하기',accent,true);
  button(511,'난이도 선택',accent);
  button(565,'타이틀로','#a7b8db');
}
export function drawArena() {
  g.save();
  g.fillStyle=ink;g.fillRect(0,0,V.VW,V.VH);
  g.translate(V.VW/2,V.VH/2);g.scale(arenaScale(),arenaScale());g.translate(-WIDTH/2,-HEIGHT/2);
  g.beginPath();g.rect(0,0,WIDTH,HEIGHT);g.clip();
  const m=arena.match, t=reducedMotion()?0:m.tick/HZ;
  world(m,t);
  for(const h of m.hazards) hazard(h,m.tick);
  for(const s of m.ships) craft(s,t);
  effects(m);
  const sec=Math.ceil((LIMIT-m.tick)/HZ);
  telemetry(Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'),375,35,18,sec<=15?colors[1]:white);
  const me=m.ships[0];
  txt(me.recall?'타격 성공  ·  재출격 중':me.p<0?'다음 행성으로 비행 중':me.held>=CHARGE?'손을 떼면 돌진':'눌렀다 떼서 발사  ·  길게 눌러 돌진',210,748,12,me.held>=CHARGE?gold:white);
  overlay(m);
  box(12,12,42,38,'#121c32','#546383');
  txt(['play','ready'].includes(arena.mode)?'Ⅱ':'‹',33,37,19,white);
  g.restore();
}

export function drawSiegeIcon(x,y) {
  for (const side of [-1,1]) {
    g.save(); g.translate(x+side*7,y); g.rotate(side*.7);
    g.fillStyle=side<0?'#55eaff':'#ff807e'; g.fillRect(-2,-14,4,23);
    g.fillRect(-6,5,12,3); g.fillRect(-1,8,2,6); g.restore();
  }
}
