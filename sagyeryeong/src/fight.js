import * as T from 'three';
import {Body} from './chars.js';import {Trail} from './fx.js';import {blockers,cutGrass} from './world.js';
import {height,pathX,halfW,LEN,TOTAL,END,clamp,lerp} from './terrain.js';import {env} from './env.js';import {play} from './audio.js';
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),turn=(a,b,m)=>a+clamp(wrap(b-a),-m,m);
const D=(o)=>({wu:1,sp:1,dmg:10,post:12,reach:1.55,arc:1.25,lunge:0,...o});
// 동작마다 칼이 실제로 지나가는 시각을 재서 넣었다(초, 원래 속도 기준)
export const ATK={
  p1:D({clip:'Sword_Regular_A',sp:1.2,hit:[[.17,.32]],end:.43,link:.33,dmg:13,post:13,lunge:1.5,reach:1.75}),
  p2:D({clip:'Sword_Regular_B',sp:1.25,hit:[[.19,.36]],end:.53,link:.38,dmg:14,post:14,lunge:1.5,reach:1.75}),
  p3:D({clip:'Sword_Regular_C',from:.3,sp:1.5,hit:[[.56,.76]],end:1.35,link:1.0,dmg:25,post:26,lunge:2.0,reach:1.9,arc:1.6,big:1}),
  ph:D({clip:'Sword_Attack',from:.12,sp:1.25,hit:[[.37,.54]],end:.95,link:.72,dmg:36,post:44,lunge:2.2,reach:1.95,big:1,smash:1}),
  pd:D({clip:'Sword_Dash',from:.1,sp:1.35,hit:[[.24,.4]],end:.78,link:.55,dmg:20,post:20,lunge:4.2,reach:1.9,big:1}),
  // 산적
  e1:D({clip:'Sword_Regular_A',wu:.34,sp:1,hit:[[.18,.32]],end:.43,dmg:11,post:20,lunge:1.7}),
  e2:D({clip:'Sword_Regular_B',wu:.55,sp:1,hit:[[.2,.36]],end:.53,dmg:12,post:20,lunge:1.6}),
  e3:D({clip:'Sword_Attack',wu:.62,sp:1.05,hit:[[.37,.53]],end:1.1,dmg:18,post:30,lunge:1.7,big:1}),
  s1:D({clip:'Sword_Dash',wu:.34,sp:1.1,hit:[[.25,.4]],end:.9,dmg:15,post:24,lunge:3.4,reach:2.2,arc:.6}),
  s2:D({clip:'Sword_Regular_B',wu:.4,sp:1,hit:[[.2,.36]],end:.53,dmg:12,post:20,lunge:1,reach:2.2}),
  k1:D({clip:'OverhandThrow',wu:.55,sp:1.1,hit:[],shot:.4,end:1.0,dmg:9,post:14}),
  g1:D({clip:'Sword_Attack',wu:.42,sp:.95,hit:[[.37,.55]],end:1.4,dmg:20,post:38,lunge:2.2,reach:2.1,big:1,smash:1,armor:1}),
  g2:D({clip:'TreeChopping_Loop',wu:.14,sp:.95,hit:[[.12,.24]],end:.8,dmg:15,post:30,lunge:1.6,reach:2.1,arc:1.7,big:1,armor:1}),
  g3:D({clip:'Sword_Dash',wu:.27,sp:.85,hit:[[.24,.42]],end:1.1,dmg:24,post:0,lunge:5.0,reach:2.0,big:1,un:1,armor:1}),
  // 우두머리
  b1a:D({clip:'Sword_Regular_A',wu:.48,sp:1.05,hit:[[.18,.32]],end:.40,dmg:12,post:20,lunge:2.0,reach:1.8}),
  b1b:D({clip:'Sword_Regular_B',wu:.8,sp:1.05,hit:[[.2,.36]],end:.46,dmg:12,post:20,lunge:1.8,reach:1.8}),
  b1c:D({clip:'Sword_Regular_C',from:.2,wu:.75,sp:1.1,hit:[[.57,.76]],end:1.4,dmg:20,post:34,lunge:2.2,reach:2,big:1}),
  b1d:D({clip:'Sword_Dash',wu:.30,sp:1.25,hit:[[.24,.4]],end:.95,dmg:24,post:0,lunge:6.2,reach:1.9,arc:.7,big:1,un:1,armor:1}),
  hv:D({clip:'Sword_Heavy_Combo',from:.1,wu:.8,sp:.95,hit:[[.36,.44],[.48,.6],[1.12,1.28],[1.78,2.08]],end:2.6,dmg:14,post:24,lunge:5.2,l0:.3,l1:2.0,reach:2.1,arc:1.7,big:1,armor:1}),
  w1:D({clip:'Sword_Regular_C',from:.1,wu:.62,sp:1.05,hit:[[.57,.78]],end:1.45,dmg:21,post:36,lunge:2.4,reach:2.6,arc:2,big:1,armor:1}),
  w2:D({clip:'TreeChopping_Loop',wu:.18,sp:1.15,hit:[[.12,.24]],end:.62,dmg:17,post:30,lunge:2.4,reach:2.6,arc:1.8,big:1,armor:1})
};
export const WAVE=D({dmg:46,post:46,big:1});
export class Fighter{
  constructor(G,look,o={}){this.G=G;this.body=new Body(G.scene,look);this.pos=this.body.group.position;this.yaw=0;this.kb=new T.Vector3();this.mv=new T.Vector3();this.hp=this.mhp=o.hp||50;this.post=0;this.mpost=o.mpost||60;this.state='idle';this.st=0;this.spd=0;this.r=.42*this.body.scale;this.trail=new Trail(G.scene);this.trail2=this.body.w2?new Trail(G.scene):null;this.flash=0;this.foot=0;this.dead=false;this.stepT=0}
  put(x,z,yaw=0){this.pos.set(x,height(x,z),z);this.yaw=yaw;this.body.group.rotation.y=yaw;for(const c of this.body.cloths)c.first=true}
  set(s){this.state=s;this.st=0}
  fwd(){return new T.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw))}
  chest(k=1.2){return new T.Vector3(this.pos.x,this.pos.y+k*this.body.scale,this.pos.z)}
  start(id,tgt){const a=this.atk=ATK[id];this.atkId=id;this.at=a.from||0;this.hitset=new Set();this.tgt=tgt;this.glint=false;this.shot=false;this.sw=-1;this.set('atk');this.body.play(a.clip,{speed:0,from:this.at,fade:this.hero?.07:.12,loop:false});const c=this.hero?'#bcd6ff':a.un?'#ff3a22':'#ffd9a8';this.trail.color(c,this.hero?1:a.un?1.6:.8);this.trail2?.color(c,.8)}
  // 휘두르기 진행. 준비 동작은 느리게, 베는 순간은 제 속도로.
  swing(dt){const a=this.atk,G=this.G,h0=a.hit[0]?.[0]??a.shot??.3,pre=this.at<h0-.02,sp=(pre?a.wu:a.sp)*(this.rage||1);const t0=this.at;this.at+=dt*sp;this.body.cur.time=Math.min(this.at,this.body.cur.getClip().duration-.001);
    if(!this.hero&&!this.glint&&(h0-this.at)/sp<.36){this.glint=true;if(a.un){play('warn');G.fx.flare(this.body.tipP,'#ff2a14',2.6,.5,this.body.tipP);G.fx.flare(this.chest(1.4),'#ff2a14',1.4,.45)}else{play('glint',.8);G.fx.flare(this.body.tipP,'#fff3dc',1.0,.26,this.body.tipP)}}
    const l0=a.l0??h0-.12,l1=a.l1??(a.hit[a.hit.length-1]?.[1]??h0);if(a.lunge&&this.at>l0&&t0<l1){let v=a.lunge/((l1-l0)/sp);const T0=this.tgt;if(T0&&!T0.dead){const d=Math.hypot(T0.pos.x-this.pos.x,T0.pos.z-this.pos.z)-this.r-T0.r;if(d<.35)v=0;else v=Math.min(v,(d-.3)/dt)}const f=this.fwd();this.pos.x+=f.x*v*dt;this.pos.z+=f.z*v*dt}
    if(this.tgt&&!this.tgt.dead){const w=Math.atan2(this.tgt.pos.x-this.pos.x,this.tgt.pos.z-this.pos.z);this.yaw=turn(this.yaw,w,dt*(pre?(this.hero?22:a.un?3.4:5.5):a.l1?3:0))}
    let act=false;for(let i=0;i<a.hit.length;i++){const [x,y]=a.hit[i];if(this.at>=x&&t0<y){act=true;if(this.sw!==i){this.sw=i;this.hitset.clear();play(a.big?'heavy':'swish',this.hero?1:.7);if(!this.hero&&(this.K.quake===this.atkId||this.K.moon===this.atkId&&this.p2))G.foeWave(this)}for(const o of G.foes(this)){if(this.hitset.has(o)||o.dead||o.gone)continue;const dx=o.pos.x-this.pos.x,dz=o.pos.z-this.pos.z,d=Math.hypot(dx,dz);if(d>a.reach*(.55+.45*this.body.scale)+o.r||Math.abs(o.pos.y-this.pos.y)>2.4)continue;const g=Math.abs(wrap(Math.atan2(dx,dz)-this.yaw));if(g>a.arc&&d>.8)continue;this.hitset.add(o);o.hurt(this,a)}
      const f=this.fwd(),n=cutGrass(this.pos.x+f.x*1.05,this.pos.z+f.z*1.05,1.15*(a.big?1.25:1));if(n>3){G.fx.grass(this.pos.x+f.x*1.1,this.pos.y,this.pos.z+f.z*1.1,env.v,Math.min(12,n));if(Math.random()<.5)play('grass')}}}
    if(a.shot&&!this.shot&&this.at>=a.shot){this.shot=true;G.throwKnife(this)}
    this.act=act||(a.hit.some(([x,y])=>this.at>x-.07&&this.at<y+.04));return this.at>=a.end}
  move(dt){if(this.kb.lengthSq()>.001){this.pos.x+=this.kb.x*dt;this.pos.z+=this.kb.z*dt;this.kb.multiplyScalar(Math.pow(.0025,dt))}
    this.pos.x+=this.mv.x*dt;this.pos.z+=this.mv.z*dt;const p=this.pos;
    for(const b of this.G.near){const dx=p.x-b.x,dz=p.z-b.z,R=b.r+this.r*.75,d2=dx*dx+dz*dz;if(d2<R*R&&d2>1e-5){const d=Math.sqrt(d2);p.x=b.x+dx/d*R;p.z=b.z+dz/d*R}}
    for(const o of this.G.all){if(o===this||o.dead||o.gone||this.state==='exec'||o.state==='exec')continue;const dx=p.x-o.pos.x,dz=p.z-o.pos.z,R=this.r+o.r,d2=dx*dx+dz*dz;if(d2<R*R&&d2>1e-5){const d=Math.sqrt(d2),k=(R-d)*(this.hero?.35:.65);p.x+=dx/d*k;p.z+=dz/d*k}}
    const s=-p.z,w=halfW(s)-1,c=pathX(s);p.x=clamp(p.x,c-w,c+w);const lim=this.G.limit(this);if(s>lim)p.z=-lim;if(s<-6)p.z=6;const lo=this.G.lower(this);if(s<lo)p.z=-lo;
    const y=height(p.x,p.z);p.y=lerp(y,p.y,Math.pow(.00001,dt));this.body.group.rotation.y=this.yaw}
  // 걷기, 뛰기 모션 고르기
  loco(v,combat,dt){const c=v<.25?(combat?'Sword_Idle':this.idle||'Idle_Loop'):v<2.6?'Walk_Loop':v<6?'Jog_Fwd_Loop':'Sprint_Loop';const base={Walk_Loop:1.55,Jog_Fwd_Loop:3.9,Sprint_Loop:6.3}[c];this.body.play(c,{fade:.18,speed:base?clamp(v/base/Math.sqrt(this.body.scale),.7,1.5):1});this.body.cur.timeScale=base?clamp(v/base/Math.sqrt(this.body.scale),.7,1.5):1;if(v>1){this.stepT+=dt*v;if(this.stepT>(v>5?2.3:1.35)){this.stepT=0;if(this.hero||v>3)play('step',this.hero?1:.5);if(v>5)this.G.fx.dust(this.pos,env.v,2)}}}
  fin(dt,sim=true){this.flash=Math.max(0,this.flash-dt*6);this.body.hit(this.flash);this.body.update(dt,sim);const on=this.state==='atk'&&this.act||this.state==='ki'&&this.st<.4||this.hero&&this.state==='exec'&&this.st<.5;this.trail.push(this.body.baseP,this.body.tipP,on,dt);if(this.trail2){const m=this.body.gl.matrixWorld;this._a=(this._a||new T.Vector3()).set(0,.1,0).applyMatrix4(m);this._b=(this._b||new T.Vector3()).set(0,.92,0).applyMatrix4(m);this.trail2.push(this._a,this._b,on,dt)}}
  knock(from,v){const dx=this.pos.x-from.pos.x,dz=this.pos.z-from.pos.z,d=Math.hypot(dx,dz)||1;this.kb.set(dx/d*v,0,dz/d*v)}
  dispose(){this.body.dispose();this.trail.dispose();this.trail2?.dispose();this.gone=true}
}
/* ---------- 주인공 ---------- */
export class Hero extends Fighter{
  constructor(G){super(G,'hero',{hp:100,mpost:100});this.hero=true;this.combo=0;this.buf=null;this.bt=0;this.ki=0;this.flask=3;this.run=0;this.blockT=9;this.lastHit=9;this.idle='Idle_Loop'}
  press(k){this.buf=k;this.bt=.32}
  aim(I){const G=this.G;let best=null,bv=1e9;const m=I.mv.lengthSq()>.04?Math.atan2(I.mv.x,I.mv.z):null;for(const e of G.enemies){if(e.dead||e.gone)continue;const dx=e.pos.x-this.pos.x,dz=e.pos.z-this.pos.z,d=Math.hypot(dx,dz);if(d>6.5)continue;const w=Math.abs(wrap(Math.atan2(dx,dz)-(m??this.yaw)));const v=d+w*(m!==null?2.4:1.3)-(e===G.lock?1.5:0)-(e.state==='broken'?2:0);if(v<bv){bv=v;best=e}}return best}
  update(dt,I){const G=this.G;this.st+=dt;this.bt-=dt;if(this.bt<0)this.buf=null;this.blockT+=dt;this.lastHit+=dt;if(this.state!=='block'&&this.lastHit>1.2)this.post=Math.max(0,this.post-dt*22);this.mv.set(0,0,0);const combat=G.combat;this.act=false;
    const can=this.state==='idle'||this.state==='block';
    if(this.state==='dead'){this.move(dt);return}
    if(this.state==='atk'){const a=this.atk;if(this.atkId==='ph'&&I.heavy&&this.at>.27&&this.at<.33){this.at=.28;this.hold=(this.hold||0)+dt;this.body.cur.time=.28;if(this.hold>.45&&!this.full){this.full=true;play('glint',1);G.fx.flare(this.body.tipP,'#bcd8ff',1.5,.3,this.body.tipP)}if(this.hold<1.1){const t=this.aim(I);if(t){this.tgt=t;this.yaw=turn(this.yaw,Math.atan2(t.pos.x-this.pos.x,t.pos.z-this.pos.z),dt*8)}this.move(dt);return}this.at=.34}
      const done=this.swing(dt);if(this.buf==='dodge'&&(this.at>=a.link||this.at<(a.hit[0][0]-.06)))return this.roll(I);if(this.buf==='block'&&this.at>=a.link*.9)return this.guard();if(this.at>=a.link&&(this.buf==='atk'||this.buf==='heavy')){const k=this.buf;this.buf=null;this.go(k,I);return}if(done){this.set('idle')}this.move(dt);return}
    if(this.state==='roll'){const k=this.st/.52;this.body.cur.timeScale=2.1;const v=k<1?7.6*(1-k*.55):0;this.pos.x+=this.rd.x*v*dt;this.pos.z+=this.rd.z*v*dt;if(k>.62&&this.buf==='atk'){this.buf=null;const t=this.aim(I);if(t)this.yaw=Math.atan2(t.pos.x-this.pos.x,t.pos.z-this.pos.z);this.combo=0;this.start('pd',t);return}if(k>1.02){this.set('idle')}this.move(dt);return}
    if(this.state==='stag'||this.state==='down'){if(this.st>this.sd){if(this.state==='down'){this.body.play('LayToIdle',{speed:2.1,from:.1,fade:.1});this.state='stag';this.st=0;this.sd=.55}else this.set('idle')}else if(this.state==='stag'&&this.st>this.sd*.55&&this.buf==='dodge')return this.roll(I);this.move(dt);return}
    if(this.state==='drink'){this.mv.copy(I.mv).multiplyScalar(1.4);if(this.st>.62&&!this.drank){this.drank=true;this.hp=Math.min(this.mhp,this.hp+48);this.flask--;G.fx.flare(this.chest(1.3),'#ffd58a',1.2,.5)}if(this.st>.95)this.set('idle');if(this.buf==='dodge')return this.roll(I);this.move(dt);return}
    if(this.state==='exec'){this.execute(dt);return}
    if(this.state==='sit'){this.move(0.0001);return}
    if(this.state==='ki'){if(this.st>.2&&!this.kd){this.kd=true;G.wave(this)}if(this.st>.75)this.set('idle');this.move(dt);return}
    if(this.buf){const k=this.buf;if(k==='dodge')return this.roll(I);if(k==='ki'){this.buf=null;if(G.lv()>0&&this.ki>=100){this.ki=0;this.kd=false;this.combo=0;const t=this.aim(I);if(t)this.yaw=Math.atan2(t.pos.x-this.pos.x,t.pos.z-this.pos.z);this.set('ki');this.body.play(G.lv()>2?'Sword_Regular_C':'Sword_Attack',{speed:1.25,from:G.lv()>2?.38:.2,fade:.07,loop:false});play('glint');return}}if(k==='atk'||k==='heavy'){this.buf=null;this.combo=this.st<.35?this.combo:0;return this.go(k,I)}if(k==='drink'){this.buf=null;if(this.flask>0&&this.hp<this.mhp){this.set('drink');this.drank=false;this.body.play('Consume',{speed:1.35,fade:.1});play('drink');return}}}
    if(I.block){if(this.state!=='block')this.guard();if(this.st>.05){this.body.play('Sword_Block',{speed:0,from:.24,fade:.07,loop:false,key:'gd'});this.body.cur.time=.24}const t=this.aim(I);if(t)this.yaw=turn(this.yaw,Math.atan2(t.pos.x-this.pos.x,t.pos.z-this.pos.z),dt*12);else if(I.mv.lengthSq()>.04)this.yaw=turn(this.yaw,Math.atan2(I.mv.x,I.mv.z),dt*8);this.mv.copy(I.mv).multiplyScalar(1.5);this.post=Math.max(0,this.post-dt*7);this.move(dt);return}
    if(this.state==='block')this.set('idle');
    const m=Math.min(1,I.mv.length());this.run=m>.75&&!combat?this.run+dt:combat?0:Math.max(0,this.run-dt*3);const top=combat?4.5:this.run>.9||I.sprint?7.1:4.5,want=m<.1?0:m<.55?1.8:top;this.spd=lerp(want,this.spd,Math.pow(.0006,dt));if(this.spd<.05)this.spd=0;if(m>.1)this.yaw=turn(this.yaw,Math.atan2(I.mv.x,I.mv.z),dt*13);const f=this.fwd();this.mv.set(f.x*this.spd,0,f.z*this.spd);this.loco(this.spd,combat,dt);this.move(dt)}
  go(k,I){const G=this.G,t=this.aim(I);if(t&&t.state==='broken'&&Math.hypot(t.pos.x-this.pos.x,t.pos.z-this.pos.z)<3.4)return this.beginExec(t);if(t){const d=Math.hypot(t.pos.x-this.pos.x,t.pos.z-this.pos.z);this.yaw=turn(this.yaw,Math.atan2(t.pos.x-this.pos.x,t.pos.z-this.pos.z),k==='heavy'?2:2.6);if(k==='atk'&&d>3.6&&d<6){this.combo=0;return this.start('pd',t)}}else if(I.mv.lengthSq()>.04)this.yaw=Math.atan2(I.mv.x,I.mv.z);this.hold=0;this.full=false;if(k==='heavy'){this.combo=0;return this.start('ph',t)}this.start(['p1','p2','p3'][this.combo%3],t);this.combo++}
  gain(v){if(this.G.lv()>0){const a=this.ki;this.ki=Math.min(100,this.ki+v);if(a<100&&this.ki>=100){play('glint');this.G.fx.flare(this.body.tipP,'#cfe6ff',1.8,.45,this.body.tipP)}}}
  roll(I){this.buf=null;const m=I.mv.lengthSq()>.04?I.mv.clone().normalize():this.fwd().negate();this.rd=m;this.yaw=Math.atan2(m.x,m.z);this.set('roll');this.combo=0;this.body.play('Roll',{speed:2.1,from:.12,fade:.06});play('roll');this.G.fx.dust(this.pos,env.v,5)}
  guard(){this.buf=null;this.set('block');this.blockT=0}
  beginExec(t){this.set('exec');t.set('exec');this.et=t;this.done=false;const d=new T.Vector3(t.pos.x-this.pos.x,0,t.pos.z-this.pos.z).normalize();this.yaw=Math.atan2(d.x,d.z);t.yaw=this.yaw+Math.PI;this.pos.x=t.pos.x-d.x*(1.75+t.r);this.pos.z=t.pos.z-d.z*(1.75+t.r);this.ed=d;this.body.play('Sword_Dash',{speed:1.15,from:.06,fade:.06});this.trail.color('#e8f0ff',1.8);this.G.cine={t:0,d:1.15,side:Math.random()<.5?1:-1,a:this,b:t}}
  execute(dt){const t=this.et,G=this.G;if(this.st>.13&&this.st<.32){const v=(3.3+t.r*2)/.19;this.pos.x+=this.ed.x*v*dt;this.pos.z+=this.ed.z*v*dt}if(this.st>.24&&!this.done){this.done=true;play('cut',1.2);play('parry',.6);G.slow(.16,.55);G.shake(.35);G.fx.slash(t.chest(1.2),this.ed,env.v,46);G.fx.flare(t.chest(1.2),'#ffffff',1.7,.3);G.fxs.flash=.35;const n=cutGrass(t.pos.x,t.pos.z,2.6);if(n)G.fx.grass(t.pos.x,t.pos.y,t.pos.z,env.v,26);t.executed(this);this.gain(20)}if(this.st>.95){this.set('idle');this.hp=Math.min(this.mhp,this.hp+10)}this.pos.y=height(this.pos.x,this.pos.z);this.body.group.rotation.y=this.yaw}
  hurt(e,a,shot){const G=this.G;if(this.dead||this.state==='exec'||this.state==='sit'||G.over)return 'none';const src=shot||e.pos,dx=src.x-this.pos.x,dz=src.z-this.pos.z,front=Math.abs(wrap(Math.atan2(dx,dz)-this.yaw))<1.7;
    if(this.state==='roll'&&this.st<.4){if(this.st<.2&&!this.evd){G.slow(.35,.28);this.evd=true;setTimeout(()=>this.evd=false,500)}return 'none'}
    const mid=this.chest(1.25).add(new T.Vector3(dx,0,dz).normalize().multiplyScalar(.6)),dir=new T.Vector3(-dx,0,-dz).normalize();
    if(this.state==='block'&&front&&!a.un){this.lastHit=0;if(this.blockT<.21){play('parry');G.fx.sparks(mid,dir,34,1.2);G.fx.flare(mid,'#fff0c8',2.2,.26);G.stop(.085);G.shake(.16);this.post=Math.max(0,this.post-18);this.body.play('Sword_Block',{speed:1.6,from:.1,fade:.03,loop:false,key:'pr'});this.yaw=Math.atan2(dx,dz);if(e)e.parried(a);G.parries++;this.gain(20);return 'parry'}
      play('block');G.fx.sparks(mid,dir,12,.8);this.post+=a.post;this.kb.copy(dir).multiplyScalar(a.big?5:3);G.shake(.08);if(this.post>=this.mpost){this.post=0;play('break');this.set('stag');this.sd=1.15;this.body.play('Idle_Shield_Break',{speed:1.1,fade:.05});G.shake(.3)}return 'block'}
    this.lastHit=0;const dmg=a.dmg*G.diff;this.hp-=dmg;this.flash=1;play('hurt');play('cut',.6);G.fx.slash(mid,dir,env.v,10);G.stop(.06);G.shake(a.big?.35:.2);G.fxs.hurt=1;this.buf=null;this.kb.copy(dir).multiplyScalar(a.big?8:4.5);this.yaw=Math.atan2(dx,dz);
    if(this.hp<=0){this.hp=0;this.dead=true;this.set('dead');this.body.play('Death01',{speed:1,fade:.08});G.died();return 'hit'}
    if(a.big&&a.dmg>=20){this.set('down');this.sd=.72;this.body.play('Hit_Knockback',{speed:1.1,fade:.05})}else{this.set('stag');this.sd=.36;this.body.play(Math.random()<.5?'Hit_Chest':'Hit_Head',{speed:.95,fade:.04})}return 'hit'}
}
/* ---------- 적 ---------- */
export const KIND={
  thug:{look:'thug',hp:52,mpost:50,moves:[['e1',1],['e1,e2',1.1],['e3',.7]],guard:.12,walk:2.0,near:1.9},
  thug2:{look:'thug2',hp:66,mpost:62,moves:[['e1,e2',1.2],['e3',.8],['e2,e1,e3',.7]],guard:.3,walk:2.2,near:1.9},
  spear:{look:'spear',hp:62,mpost:56,moves:[['s1',1.4],['s2',.7],['s2,s1',.7]],guard:.2,walk:2.1,near:3.3},
  knife:{look:'knife',hp:40,mpost:36,moves:[['k1',1],['k1,k1',.5]],guard:0,walk:2.6,near:8,shy:1},
  brute:{look:'brute',hp:150,mpost:110,moves:[['g1',1],['g2,g1',.8],['g3',.8]],guard:0,walk:1.7,near:2.4,heavy:1},
  b1:{look:'b1',name:'꽃 도둑 백연',hp:420,mpost:125,boss:1,moves:[['b1a,b1b',1],['b1a,b1b,b1c',1.1],['b1c,b1a',.6],['b1d',.8,3.5],['b1b,b1d',.6]],guard:.34,walk:2.4,near:2.2,rest:.8},
  b2:{look:'b2',name:'숲을 삼킨 도깨비',hp:600,mpost:170,boss:1,moves:[['g1',1],['g2,g2,g1',1],['g3',1,3.5],['hv',.7]],guard:0,walk:2.1,near:2.8,heavy:1,rest:1.3,quake:'g1'},
  b3:{look:'b3',name:'각시탈 붉은매',hp:560,mpost:150,boss:1,moves:[['b1a,b1b,b1a,b1b',1],['b1d,b1c',.9,3],['hv',.9],['b1b,b1d',.8],['k1,b1d',.7,4]],guard:.36,walk:3.0,near:2.4,rest:.75,quick:1.12,hop:1},
  b4:{look:'b4',name:'사계령의 주인',hp:820,mpost:195,boss:1,moves:[['w1',1],['w2,w2,w1',1.1],['b1d,w2',.9,3.5],['hv',.9]],moves2:[['w2,w1,b1d',1.2],['hv,w1',1],['b1d,b1d,w1',1,3],['w1,w2,w2',1]],guard:.3,walk:2.6,near:3.0,rest:.95,phase:1,moon:'w1',last:1}
};
export class Foe extends Fighter{
  constructor(G,kind,x,z,yaw){const K=KIND[kind];super(G,K.look,{hp:K.hp,mpost:K.mpost});this.K=K;this.kind=kind;this.put(x,z,yaw);this.home={x,z};this.awake=false;this.cd=.6+Math.random()*1.2;this.side=Math.random()<.5?-1:1;this.queue=[];this.idle=Math.random()<.5?'Idle_FoldArms_Loop':'Idle_Loop';if(K.boss)this.idle='Idle_Loop';this.rage=K.quick||1;this.sinceHit=9;this.anger=0;this.combat=false;this.body.play(this.idle,{fade:0});this.body.mixer.update(Math.random()*2)}
  wake(){if(this.awake)return;this.awake=true;this.cd=.5+Math.random()*.9;if(this.K.boss)this.G.bossStart(this)}
  update(dt){const G=this.G,h=G.hero,K=this.K;this.st+=dt;this.sinceHit+=dt;this.act=false;this.mv.set(0,0,0);const dx=h.pos.x-this.pos.x,dz=h.pos.z-this.pos.z,d=Math.hypot(dx,dz),w=Math.atan2(dx,dz);
    if(this.state==='dead'){this.kb.multiplyScalar(.9);this.move(dt);if(this.K.last){if(this.st>7.2&&!this.down){this.down=true;this.body.play('Death01',{speed:.8,fade:.3})}return}if(this.st>5)this.body.group.position.y-=(this.st-5)*.5;if(this.st>7)this.dispose();return}
    if(this.sinceHit>2.2&&this.state!=='broken')this.post=Math.max(0,this.post-dt*(K.boss?7:12));
    if(!this.awake){if(d<(K.boss?13:12.5)&&!h.dead)G.alert(this);this.body.play(this.idle);this.move(dt);return}
    switch(this.state){
      case 'atk':{const done=this.swing(dt);if(done){this.steel=false;if(this.queue.length&&!h.dead&&d<7)this.start(this.queue.shift(),h);else{this.set('idle');this.token=false;this.cd=(K.rest||1.5)*(.7+Math.random()*.8)}}this.move(dt);return}
      case 'stag':if(this.st>this.sd)this.set('idle');this.move(dt);return;
      case 'broken':this.body.play('Idle_Shield_Break',{speed:.42,fade:.1,loop:false,key:'bk'});if(this.st>(K.boss?3.2:2.8)){this.post=0;this.set('idle');this.cd=.6}this.move(dt);return;
      case 'guard':this.body.play('Sword_Block',{speed:0,from:.24,fade:.06,loop:false,key:'gd'});this.body.cur.time=.24;this.yaw=turn(this.yaw,w,dt*8);if(this.st>this.sd){this.set('idle');if(Math.random()<.6)this.cd=Math.min(this.cd,.12)}this.move(dt);return;
      case 'hop':this.pos.x-=Math.sin(this.yaw)*6.5*dt*(1-this.st/.42);this.pos.z-=Math.cos(this.yaw)*6.5*dt*(1-this.st/.42);if(this.st>.42)this.set('idle');this.move(dt);return;
      case 'exec':this.move(dt);return;
      case 'roar':this.yaw=turn(this.yaw,w,dt*4);if(this.st>(this.hold||1.5)){this.hold=0;this.set('idle')}this.move(dt);return}
    if(h.dead){this.loco(0,false,dt);this.move(dt);return}
    this.cd-=dt;this.yaw=turn(this.yaw,w,dt*7);const near=K.near;
    if(this.cd<=0&&G.token(this)){const L=(this.p2&&K.moves2||K.moves).filter(m=>m[2]?d>m[2]&&d<9:d<near+2.2);if(L.length){let t=L.reduce((a,m)=>a+m[1],0)*Math.random(),m=L[0];for(const q of L)if((t-=q[1])<=0){m=q;break}if(d<near+.7||m[2]||K.shy){this.queue=m[0].split(',');this.token=true;this.start(this.queue.shift(),h);return}}}
    // 거리를 재며 옆으로 돈다. 차례가 온 적만 붙는다.
    const wantIn=this.cd<=.25&&G.tokenFree(this),goal=wantIn&&!K.shy?near:near+(K.boss?1.2:2.1),f=this.fwd(),v=K.walk;let go=0;if(d>goal+.35)go=d>goal+4?Math.max(v*1.9,4.4):v*(wantIn?1.7:1);else if(d<goal-.7)go=-v*.7;
    if(Math.random()<dt*.35)this.side*=-1;const st=Math.abs(go)>v?0:v*.42*this.side;this.mv.set(f.x*go+f.z*st,0,f.z*go-f.x*st);const sp=this.mv.length();this.loco(sp,true,dt);if(go<0)this.body.cur.timeScale*=-1;this.move(dt)}
  hurt(p,a){const G=this.G,K=this.K;if(this.dead||this.state==='exec'||this.state==='roar')return;if(!this.awake)G.alert(this);const dx=this.pos.x-p.pos.x,dz=this.pos.z-p.pos.z,dir=new T.Vector3(dx,0,dz).normalize(),mid=this.chest(1.2).addScaledVector(dir,-.3);this.sinceHit=0;if(a!==WAVE)G.hero.gain(5);const full=p.full&&a.smash,mul=full?1.45:1;
    const arm=this.state==='atk'&&(this.atk.armor||K.heavy);
    if((this.state==='guard'||(this.state==='idle'&&a!==WAVE&&Math.random()<K.guard*(a.smash?.4:1)))){play('block');G.fx.sparks(mid,dir.clone().negate(),14);G.stop(.045);this.set('guard');this.sd=.5+Math.random()*.35;this.post+=a.post*mul*(a.smash?1.5:1);this.kb.copy(dir).multiplyScalar(3);if(this.post>=this.mpost)this.broke();return}
    const dmg=a.dmg*mul*(this.state==='broken'?1.3:1);this.hp-=dmg;this.post+=a.post*mul*(arm?.55:.75);this.flash=1;play('cut',a.big?1:.8);G.fx.slash(mid,dir,env.v,a.big?22:13);G.stop(a.big?.085:.05);G.shake(a.big?.17:.07);this.kb.copy(dir).multiplyScalar((a.big?6:2.8)/(K.heavy?2.2:K.boss?1.5:1));
    if(this.hp<=0&&!(K.boss)){return this.die(dir)}
    if(K.boss&&this.hp<=0){this.hp=1;this.post=this.mpost}
    if(K.phase&&!this.p2&&this.hp<this.mhp*.5&&this.state!=='broken'){this.p2=true;this.post=0;this.token=false;this.rage=1.12;this.set('roar');this.body.play('Sword_Block',{speed:.5,fade:.15,loop:false});G.storm(this);return}
    if(this.post>=this.mpost)return this.broke();if(this.state==='broken')return;
    if(K.boss&&!arm&&(this.chain=(this.chain||0)+1)>2){this.chain=0;this.cd=0;if(this.state!=='atk'){this.queue=['b1','b3'].includes(this.kind)?['b1c']:this.kind==='b4'?['w1']:['g2','g1'];this.token=true;this.start(this.queue.shift(),G.hero);this.steel=true;return}}
    if(!arm&&!(K.boss&&(this.steel||Math.random()<.25))){this.token=false;this.queue=[];this.set('stag');this.sd=K.boss?.3:a.big?.62:.4;this.body.play(a.big?'Hit_Head':'Hit_Chest',{speed:a.big?.75:.9,fade:.04});this.cd=Math.max(this.cd,.35)}
    if(K.hop&&this.state!=='atk'&&Math.random()<.35){this.set('hop');this.body.play('NinjaJump_Land',{speed:1.8,fade:.05,from:.1})}}
  broke(){const G=this.G;if(this.state==='broken')return;this.post=this.mpost;this.token=false;this.queue=[];this.set('broken');play('break');G.stop(.12);G.shake(.2);G.fx.sparks(this.chest(1.3),this.fwd(),30);G.fx.flare(this.chest(1.35),'#ffcf7a',2.2,.5)}
  parried(a){this.sinceHit=0;this.post+=this.K.boss?27:34;if(this.post>=this.mpost)return this.broke();if(!this.queue.length||!this.K.boss){this.token=false;this.queue=[];this.set('stag');this.sd=this.K.boss?.55:.85;this.body.play('Hit_Head',{speed:.55,fade:.05});this.cd=Math.max(this.cd,.5);const f=this.fwd();this.kb.set(-f.x*3.5,0,-f.z*3.5)}}
  executed(p){const K=this.K;this.hp-=K.boss?this.mhp*.27:999;this.post=0;const d=p.ed;if(this.hp<=0)return this.die(d,true);this.set('stag');this.sd=1.4;this.kb.copy(d).multiplyScalar(5);this.body.play('Hit_Knockback',{speed:.9,fade:.05});this.cd=1.2;if(K.phase&&!this.p2&&this.hp<this.mhp*.5){this.p2=true;this.rage=1.12;this.G.storm(this)}}
  die(dir,ex){this.hp=0;this.dead=true;this.token=false;this.set('dead');this.kb.copy(dir).multiplyScalar(4);this.K.last?this.body.play('Idle_Shield_Break',{speed:.16,fade:.25,loop:false,from:.35}):this.body.play('Death01',{speed:ex?.9:1.15,fade:.08});this.G.killed(this)}
}
