import { G, V, g } from './state.js';
import { SKILLS, MAX_LEVEL, kit } from './endless-skills.js';
import { cut, txt, telemetry, ring, disc, poly, line, reducedMotion } from './gfx.js';
import { TAU } from './util.js';

function icon(id,x,y,size) {
  const c=SKILLS[id].color;
  g.save(); g.translate(x,y); g.scale(size/20,size/20);
  g.strokeStyle=c; g.fillStyle=c; g.lineWidth=2.3; g.lineCap='round'; g.lineJoin='round';
  switch (id) {
    case 'vector':
      line(-15,12,-2,-1); line(-2,-1,14,4); line(14,4,9,-5); line(14,4,5,8);
      disc(-2,-1,3); line(-8,-10,-1,-10); break;
    case 'sling':
      disc(6,-5,8); line(-14,5,-4,-5); line(-8,14,3,3); line(-15,14,-3,2); break;
    case 'seed':
      ring(0,0,9); g.rotate(-.5); g.beginPath();g.ellipse(0,0,17,5,0,0,TAU);g.stroke();
      disc(16,1,3); break;
    case 'tide':
      for(let i=0;i<4;i++) { g.rotate(TAU/4); poly(10,0,5,4);g.fill(); } disc(0,0,2); break;
    case 'veil':
      g.beginPath();g.moveTo(0,-15);g.lineTo(13,-9);g.quadraticCurveTo(13,8,0,15);
      g.quadraticCurveTo(-13,8,-13,-9);g.closePath();g.stroke();poly(0,-1,6,4);g.fill();break;
    case 'echo':
      ring(0,0,11);disc(-8,8,5);disc(8,-8,5);poly(0,0,4,4);g.fill();break;
  }
  g.restore();
}

export function drawSkillCard(r,card,index) {
  const k=kit(), id=card.skill, {name,color,trigger,detail}=SKILLS[id], lv=(k[id]||0)+1;
  const {x,y,w,h}=r, cy=y+h/2, multi=card.options.length>1;
  const bg=g.createLinearGradient(x,y,x+w,y+h);
  bg.addColorStop(0,color+'45');bg.addColorStop(.42,'#111c30');bg.addColorStop(1,color+'22');
  cut(x,y,w,h,11);g.fillStyle='#081120';g.fill();g.fillStyle=bg;g.fill();
  g.strokeStyle=color;g.lineWidth=1.6;g.stroke();
  if (multi) for (const dir of [-1,1]) {
    const ax=x+w/2+dir*(w/2-23);
    g.strokeStyle=color+'50';g.lineWidth=1;line(ax-dir*22,y+8,ax-dir*22,y+h-8);
    g.strokeStyle=color;g.lineWidth=2.6;line(ax+dir*3,cy,ax-dir*4,cy-7);line(ax+dir*3,cy,ax-dir*4,cy+7);
  }
  const cx=x+75;
  telemetry(String(index+1),cx,y+11,11,color);
  g.strokeStyle=color+'80';g.lineWidth=1;poly(cx,cy-4,22,6,Math.PI/6);g.stroke();
  icon(id,cx,cy-4,19);
  telemetry((card.options.indexOf(id)+1)+' / '+card.options.length,cx,y+76,10,color);
  txt(name,x+107,y+25,17,'#fff','left',800);
  txt(trigger,x+107,y+47,13,color,'left',700);
  txt(detail(lv),x+107,y+68,12,'#e3edff','left',500);
  telemetry(lv===1?'NEW':'LV '+(lv-1)+' > '+lv,x+w-55,y+19,11,color,'right');
  for(let j=0;j<MAX_LEVEL;j++){
    g.fillStyle=j===lv-1?'#fff':j<lv?color:'#506073';
    g.fillRect(x+w-108+j*11,y+25,8,3);
  }
}

function readout(k,id) {
  if (id==='seed') return k.cd>0 ? Math.ceil(k.cd)+'s' : '1.6s';
  if (id==='vector') return k.turned && G.ship.mode==='free' ? '사용' : '탭';
  if (id==='tide') return G.boss?'항해':(G.combo%3)+'/3';
  if (!G.boss) return '보스';
  if (id==='echo') return k.hits+'/2';
  if (id==='veil') return k.reflected && G.ship.mode==='free'?'사용':'반사';
  return G.ship.chFull && G.ship.charging ? '준비':'완충';
}

export function drawSkillHud() {
  const k=kit(); if (!k?.slots.length || G.st!=='play') return;
  g.save();
  k.slots.forEach((id,i)=>{
    const {color,name}=SKILLS[id], x=V.VW/2-145*k.slots.length/2+i*145, y=V.VH-(G.boss?96:48);
    const lit=k.flash===id && k.pulse>0;
    cut(x,y,140,33,6);g.fillStyle='#061126e0';g.fill();
    if (lit) {g.fillStyle=color+'50';g.fill();}
    g.strokeStyle=lit?'#fff':color+'99';g.lineWidth=1;g.stroke();
    icon(id,x+16,y+16,13);
    txt(name,x+31,y+16,12,'#f5faff','left',700);
    txt(readout(k,id),x+132,y+21,11,color,'right',700);
    for(let j=0;j<MAX_LEVEL;j++){g.fillStyle=j<k[id]?color:'#404e68';g.fillRect(x+31+j*12,y+22,9,3);}
  });
  g.restore();
}

export function drawSkillWorld() {
  const k=kit(); if (!k?.slots.length || G.st==='dead') return;
  const s=G.ship;
  g.save();g.lineCap='round';
  if (k.shieldTime>0) {
    const c=SKILLS.veil.color;
    poly(s.x,s.y,28,6,reducedMotion()?0:G.T*2);g.fillStyle=c+'33';g.fill();
    g.lineWidth=2;g.strokeStyle=c;g.stroke();ring(s.x,s.y,22);
  }
  if (k.bend) {
    const {x,y,a,b,t}=k.bend;
    g.save();g.globalAlpha=t/.32;g.strokeStyle=SKILLS.vector.color;g.lineWidth=4;
    line(x,y,x-Math.cos(a)*48,y-Math.sin(a)*48);
    line(x,y,x+Math.cos(b)*48,y+Math.sin(b)*48);ring(x,y,12);g.restore();
  }
  if (k.anchor && !k.anchor.dead) {
    g.strokeStyle=SKILLS.seed.color;g.lineWidth=2;ring(k.anchor.x,k.anchor.y,k.anchor.R+5);
  }
  for(const q of k.shots) {
    if (q.t<0) continue;
    const c=SKILLS[q.id].color, r=q.radius;
    g.save();g.translate(q.x,q.y);g.rotate(Math.atan2(q.boss.y-q.y,q.boss.x-q.x));
    const trail=g.createLinearGradient(-98,0,0,0);
    trail.addColorStop(0,c+'00');trail.addColorStop(1,c);
    g.fillStyle=trail;g.beginPath();g.moveTo(-98,0);g.lineTo(0,-r);g.lineTo(0,r);g.fill();
    const core=g.createRadialGradient(r*.35,-r*.3,0,0,0,r);
    core.addColorStop(0,'#fff');core.addColorStop(.55,q.id==='sling'?'hsl('+q.hue+',85%,62%)':c);
    core.addColorStop(1,'#29203b');g.fillStyle=core;disc(0,0,r);
    g.strokeStyle=c;g.lineWidth=2;ring(0,0,r+2);
    if(q.id==='sling'){g.rotate(-.45);g.beginPath();g.ellipse(0,0,r*1.4,r*.34,0,0,Math.PI);g.stroke();}
    g.restore();
  }
  g.restore();
}
