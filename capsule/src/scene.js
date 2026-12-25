// ─── 창밖 풍경: 항구 언덕 마을. time 0 아침 · 1 낮 · 2 노을 · 3 밤 ───
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const seeded=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
const SKY=[
 {top:'#6fb7d8',mid:'#bfe0df',low:'#ffe3c2',sea1:'#a9d3d6',sea2:'#4d97a8',sun:'#fff3d0',light:'#fff1dc',haze:'#e6e2d2',cloud:'#ffffff',shade:'#d9cdd6',isle:'#8fb3bd',lamp:.05,sx:-.62,sy:.24,glow:.5},
 {top:'#3f9fdc',mid:'#8fd0ee',low:'#dcf3f1',sea1:'#7cc9dc',sea2:'#2a83a6',sun:'#ffffff',light:'#ffffff',haze:'#cfe9ec',cloud:'#ffffff',shade:'#c6dbea',isle:'#76a9b8',lamp:0,sx:.1,sy:-.1,glow:.35},
 {top:'#5b4f94',mid:'#e8806a',low:'#ffd08a',sea1:'#f6ac79',sea2:'#6d4f86',sun:'#ffe3a0',light:'#ffb98a',haze:'#f0a284',cloud:'#ffc9a0',shade:'#a8608a',isle:'#8a5f8c',lamp:.75,sx:.42,sy:.36,glow:1},
 {top:'#0f1b3f',mid:'#26386e',low:'#4d5f96',sea1:'#3a4f86',sea2:'#13224a',sun:'#f6f0d0',light:'#6377b4',haze:'#3b4a80',cloud:'#5a6aa2',shade:'#2f3d70',isle:'#2a3866',lamp:1,sx:-.34,sy:.225,glow:.4}
];
for(const s of SKY)for(const k of ['top','mid','low','sea1','sea2','sun','light','haze','cloud','shade','isle'])s[k]=rgb(s[k]);
function skyAt(t){const i=Math.floor(t)%4,j=(i+1)%4,f=ease(t-Math.floor(t)),A=SKY[i],B=SKY[j],o={i,j,f};for(const k in A)o[k]=Array.isArray(A[k])?mix(A[k],B[k],f):lerp(A[k],B[k],f);return o}
const WALLS=['#f3e2c6','#7fb8b4','#e58f72','#f0bf62','#93b6d6','#f7f0e2','#d98a8f','#a8c39a','#cfc4e0'],ROOFS=['#c9563f','#3f7f86','#8a4a3f','#d98b3f','#4a5f86','#b5493d'];
const Scene={
 W:0,H:0,town:[],stars:null,clouds:null,
 size(w,h,dpr){if(w===this.W&&h===this.H&&dpr===this.dpr)return;this.W=w;this.H=h;this.dpr=dpr;this.town=[];const r=seeded(77);
  this.clouds=Array.from({length:7},(_,i)=>({x:r(),y:.04+r()*.26,s:.55+r()*.9,v:.004+r()*.006,k:Array.from({length:6},(_,j)=>[(j-2.5)*.42+r()*.12,-.12-Math.sin((j+.5)/6*Math.PI)*(.25+r()*.3),.24+Math.sin((j+.5)/6*Math.PI)*(.18+r()*.14)])}));
  this.stars=Array.from({length:70},()=>[r(),r()*.42,.4+r()*1.1,r()*6]);
  this.boats=Array.from({length:4},(_,i)=>({x:r(),z:.15+i*.22,v:(i%2?1:-1)*(.002+r()*.003)}))},
 // 마을은 시간대마다 한 번만 그려 두고 겹쳐서 바꿔요
 townAt(i){if(this.town[i])return this.town[i];const c=document.createElement('canvas');c.width=this.W*this.dpr;c.height=this.H*this.dpr;const x=c.getContext('2d');x.scale(this.dpr,this.dpr);this.drawTown(x,SKY[i]);return this.town[i]=c},
 drawTown(c,K){
  const W=this.W,H=this.H,U=H/100,HZ=H*.44,r=seeded(4242),li=K.light.map(v=>v/255);
  const tone=(hex,dist=0,k=1)=>{const b=typeof hex==='string'?rgb(hex):hex;return css(mix(b.map((v,n)=>v*li[n]*k),K.haze,dist))};
  const poly=(p,f)=>{c.beginPath();p.forEach((q,n)=>n?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fillStyle=f;c.fill()};
  // 섬과 먼 산
  const ridge=(y,amp,seed,col,x0,x1)=>{const q=seeded(seed),n=9,pts=Array.from({length:n+1},(_,k)=>[x0+(x1-x0)*k/n,y-(k===0||k===n?0:Math.sin(k/n*Math.PI)*amp*(.55+q()*.6))]);c.beginPath();c.moveTo(pts[0][0],y);for(let k=0;k<n;k++){const a=pts[k],b=pts[k+1];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}c.lineTo(pts[n][0],y);c.closePath();const g=c.createLinearGradient(0,y-amp,0,y);g.addColorStop(0,css(col));g.addColorStop(1,css(mix(col,K.haze,.6)));c.fillStyle=g;c.fill()};
  ridge(HZ+.4*U,16*U,11,mix(K.isle,K.haze,.55),-W*.1,W*.62);ridge(HZ+.4*U,12*U,23,mix(K.isle,K.haze,.45),W*.5,W*1.15);ridge(HZ+.8*U,8*U,37,mix(K.isle,K.haze,.15),W*.58,W*.98);
  // 방파제와 등대
  const lx=W*.8,ly=HZ+7*U;poly([[W*.62,ly+.6*U],[W*1.05,ly-1.4*U],[W*1.05,ly+1.4*U],[W*.62,ly+1.5*U]],tone('#a39a90',.25));poly([[W*.62,ly+.6*U],[W*1.05,ly-1.4*U],[W*1.05,ly-.6*U],[W*.62,ly+.9*U]],tone('#d5ccbf',.2));
  poly([[lx-1.5*U,ly],[lx+1.5*U,ly],[lx+1*U,ly-9*U],[lx-1*U,ly-9*U]],tone('#fbf6ee',.1));poly([[lx+.2*U,ly],[lx+1.5*U,ly],[lx+1*U,ly-9*U],[lx+.2*U,ly-9*U]],tone('#c9bcc4',.1));
  poly([[lx-1.32*U,ly-3*U],[lx+1.32*U,ly-3*U],[lx+1.2*U,ly-5.2*U],[lx-1.2*U,ly-5.2*U]],tone('#d8553c',.1));poly([[lx-1.6*U,ly-9*U],[lx+1.6*U,ly-9*U],[lx+1.6*U,ly-9.6*U],[lx-1.6*U,ly-9.6*U]],tone('#d8553c',.05));
  c.fillStyle=K.lamp>.3?'#fff2b8':tone('#9fd0da',.1);c.fillRect(lx-.8*U,ly-11.4*U,1.6*U,1.8*U);poly([[lx-1.3*U,ly-11.4*U],[lx+1.3*U,ly-11.4*U],[lx,ly-13.2*U]],tone('#d8553c',.05));
  // 언덕 마을: 먼 줄부터 가까운 줄까지
  const tree=(x,y,s,d)=>{c.fillStyle=tone('#6b4a38',d);c.fillRect(x-.08*s,y-.5*s,.16*s,.5*s);[[0,-.9,.52],[-.3,-.62,.36],[.32,-.66,.36]].forEach(([a,b,q],n)=>{c.fillStyle=tone(n?'#4f8a58':'#68a562',d,.95);c.beginPath();c.arc(x+a*s,y+b*s,q*s,0,7);c.fill()});c.fillStyle=tone('#9ccb7a',d);c.beginPath();c.arc(x-.14*s,y-1.08*s,.24*s,0,7);c.fill()};
  const house=(x,y,s,d)=>{
   const w=(1.25+r()*.7)*s,h=(.9+r()*.75)*s,dir=x<W/2?1:-1,dx=dir*.42*s,dy=-.26*s,wall=pickR(WALLS),roof=pickR(ROOFS),kind=r(),L=x-w/2,R=x+w/2,sx=dir>0?R:L,top=y-h;
   poly([[sx,y],[sx+dx,y+dy],[sx+dx,top+dy],[sx,top]],tone(wall,d,.66));
   const g=c.createLinearGradient(0,top,0,y);g.addColorStop(0,tone(wall,d,1.03));g.addColorStop(1,tone(wall,d,.84));c.fillStyle=g;c.fillRect(L,top,w,h);
   if(kind<.42){ // 옥상
    poly([[L,top],[R,top],[R+dx,top+dy],[L+dx,top+dy]],tone('#8fae9a',d,.9));c.fillStyle=tone(wall,d,1.08);c.fillRect(L-.03*s,top-.12*s,w+.06*s,.13*s);
    if(kind<.24){const tx=lerp(L,R,.3+r()*.4)+dx*.5,ty=top+dy*.5;c.fillStyle=tone('#2f86c4',d);c.beginPath();c.ellipse(tx,ty,.24*s,.09*s,0,0,7);c.fill();c.fillRect(tx-.24*s,ty-.34*s,.48*s,.34*s);c.fillStyle=tone('#63b0e0',d);c.beginPath();c.ellipse(tx,ty-.34*s,.24*s,.09*s,0,0,7);c.fill();c.fillStyle=tone('#1f6496',d,.9);c.fillRect(tx+.08*s,ty-.32*s,.16*s,.3*s)}
    else{const a=L+.15*s+dx*.5,b=R-.15*s+dx*.5,ty=top+dy*.6;c.strokeStyle=tone('#5a4a4a',d);c.lineWidth=.03*s;c.beginPath();c.moveTo(a,ty);c.lineTo(a,ty-.5*s);c.moveTo(b,ty);c.lineTo(b,ty-.5*s);c.moveTo(a,ty-.46*s);c.quadraticCurveTo((a+b)/2,ty-.36*s,b,ty-.46*s);c.stroke();for(let k=1;k<5;k++){const q=lerp(a,b,k/5);c.fillStyle=tone(pickR(['#ffffff','#f3a08a','#8fc3dc','#f5d06a']),d);c.fillRect(q-.08*s,ty-.41*s,.16*s,.25*s)}}
   }else{const rh=.5*s,ov=.1*s; // 박공지붕
    poly([[L-ov,top],[R+ov,top],[x,top-rh]].map(p=>p),tone(wall,d,.96));
    const near=dir>0?[[x,top-rh-.04*s],[R+ov,top+.05*s],[R+ov+dx,top+dy+.05*s],[x+dx,top-rh+dy-.04*s]]:[[x,top-rh-.04*s],[L-ov,top+.05*s],[L-ov+dx,top+dy+.05*s],[x+dx,top-rh+dy-.04*s]];poly(near,tone(roof,d,.78));
    c.strokeStyle=tone(roof,d,1.05);c.lineWidth=.13*s;c.lineJoin='round';c.beginPath();c.moveTo(L-ov,top+.03*s);c.lineTo(x,top-rh);c.lineTo(R+ov,top+.03*s);c.stroke();
    if(r()<.4){c.fillStyle=tone('#a3705a',d);const q=x+dx*.6+dir*.18*s;c.fillRect(q,top-rh+dy*.2-.2*s,.17*s,.4*s);this.tmpSmoke.push([q+.08*s,top-rh+dy*.2-.2*s,s])}}
   const n=w>1.55*s?3:2,fl=h>1.3*s?2:1;for(let a=0;a<fl;a++)for(let b=0;b<n;b++){const wx=L+w*(b+.5)/n-.14*s,wy=top+.2*s+a*.62*s,on=r()<.72;if(a===fl-1&&b===0){c.fillStyle=tone('#7a4f3c',d);c.fillRect(wx,y-.52*s,.3*s,.52*s);continue}
    c.fillStyle=tone('#fffaf0',d,1);c.fillRect(wx-.04*s,wy-.04*s,.36*s,.42*s);
    if(on&&K.lamp>.3){const q=c.createLinearGradient(0,wy,0,wy+.34*s);q.addColorStop(0,'#fff0b0');q.addColorStop(1,'#ffb851');c.fillStyle=q;c.globalAlpha=.55+.45*K.lamp;c.fillRect(wx,wy,.28*s,.34*s);c.globalAlpha=1;c.save();c.globalCompositeOperation='lighter';const gl=c.createRadialGradient(wx+.14*s,wy+.17*s,0,wx+.14*s,wy+.17*s,.8*s);gl.addColorStop(0,`rgba(255,170,80,${.22*K.lamp})`);gl.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=gl;c.fillRect(wx-.7*s,wy-.7*s,1.7*s,1.7*s);c.restore()}
    else{c.fillStyle=tone('#7fb2c4',d*.8,.9);c.fillRect(wx,wy,.28*s,.34*s);poly([[wx,wy+.2*s],[wx+.18*s,wy],[wx+.26*s,wy],[wx,wy+.3*s]],css([255,255,255],.35*(1-K.lamp)))}
    c.fillStyle=tone('#fffaf0',d,.95);c.fillRect(wx+.12*s,wy,.04*s,.34*s)}
   c.fillStyle=css([40,16,46],.14);c.fillRect(L,top,w,.06*s)};
  const pickR=a=>a[Math.floor(r()*a.length)];this.tmpSmoke=[];
  const rows=[[.565,3.6,.46],[.615,4.8,.34],[.68,6.6,.22],[.765,9,.11],[.88,12.5,.03]];
  rows.forEach(([yy,s,d],n)=>{const S1=s*U,y0=H*yy,arc=x=>y0+Math.pow(Math.abs(x/W-.5)*2,2)*-U*(4+n*2.2);
   c.fillStyle=tone(n<2?'#7ba487':'#6c9a72',d,.9);c.beginPath();c.moveTo(-9,H);for(let k=0;k<=20;k++){const x=W*k/20;c.lineTo(x,arc(x)-.3*S1)}c.lineTo(W+9,H);c.closePath();c.fill();
   let x=-r()*S1;const all=[];while(x<W+S1){all.push(x);x+=S1*(1.7+r()*.9)}
   all.sort((a,b)=>Math.abs(b-W/2)-Math.abs(a-W/2)).forEach(x=>{const y=arc(x)+(r()-.5)*S1*.2;if(r()<.2)tree(x,y,S1*1.05,d);else house(x,y,S1,d);if(r()<.4)tree(x+S1*(.95+r()*.2),y+S1*.12,S1*.62,d)})});
  if(K===SKY[0]||!this.smoke)this.smoke=this.tmpSmoke.filter((_,k)=>k%2===0).slice(0,7);
  // 난간과 화분 (가게 바로 앞)
  const by=H*.965;c.fillStyle=tone('#5b4640',0);c.fillRect(0,by-7*U,W,.9*U);c.fillRect(0,by-1.5*U,W,.7*U);for(let x=2*U;x<W;x+=4.6*U)c.fillRect(x,by-7*U,.6*U,8*U);
  for(let x=5*U;x<W;x+=17*U){poly([[x,by-6.4*U],[x+9*U,by-6.4*U],[x+8.2*U,by-3*U],[x+.8*U,by-3*U]],tone('#c96f48',0));c.fillStyle=tone('#dd8a5c',0);c.fillRect(x-.3*U,by-7*U,9.6*U,1*U);for(let k=0;k<9;k++){const fx=x+U*(.6+k),fy=by-(7.8+((k*7)%5)*.45)*U;c.fillStyle=tone('#5a9358',0);c.beginPath();c.arc(fx,fy+.6*U,1.05*U,0,7);c.fill();c.fillStyle=tone(['#ff8f7a','#ffd96b','#fff3ea','#f58aa8'][(k+Math.round(x))%4],0);c.beginPath();c.arc(fx+.2*U,fy-.3*U,.62*U,0,7);c.fill()}}
 },
 draw(c,time,now,o={}){
  const W=this.W,H=o.h||this.H,U=this.H/100,HZ=this.H*.44,K=skyAt(time);
  let g=c.createLinearGradient(0,0,0,HZ);g.addColorStop(0,css(K.top));g.addColorStop(.58,css(K.mid));g.addColorStop(1,css(K.low));c.fillStyle=g;c.fillRect(0,0,W,HZ+2);
  const q4=time%4,night=q4<=2?0:q4<=3?ease(q4-2):1-ease(q4-3);
  if(night>.02)for(const [x,y,s,p] of this.stars){c.globalAlpha=night*(.45+.55*Math.abs(Math.sin(now*.0009+p)));c.fillStyle='#fffbe8';c.beginPath();c.arc(x*W,y*this.H,s,0,7);c.fill()}c.globalAlpha=1;
  // 해와 달
  const sx=W*(.5+K.sx*.62),sy=this.H*K.sy,R=(night>.5?4.2:4.8)*U;
  g=c.createRadialGradient(sx,sy,0,sx,sy,46*U);g.addColorStop(0,css(K.sun,.75*K.glow+.1));g.addColorStop(.3,css(K.sun,.25*K.glow));g.addColorStop(1,css(K.sun,0));c.fillStyle=g;c.fillRect(0,0,W,HZ);
  c.save();c.beginPath();c.rect(0,0,W,HZ);c.clip();c.fillStyle=css(K.sun);c.beginPath();c.arc(sx,sy,R,0,7);c.fill();if(night>.3){c.globalAlpha=night*.35;c.fillStyle='#c8c4b4';[[-.3,-.2,.24],[.28,.1,.16],[-.05,.38,.2]].forEach(([a,b,q])=>{c.beginPath();c.arc(sx+a*R,sy+b*R,q*R,0,7);c.fill()});c.globalAlpha=1}c.restore();
  if(o.sky==='meteor'&&night>.2)for(let k=0;k<3;k++){const p=((now*.00022+k*.37)%1);if(p<.25){const q=p/.25,x=W*(.2+k*.3)+q*W*.3,y=this.H*(.04+k*.05)+q*this.H*.16;g=c.createLinearGradient(x,y,x-14*U,y-7.5*U);g.addColorStop(0,`rgba(255,250,220,${Math.sin(q*Math.PI)*night})`);g.addColorStop(1,'rgba(255,250,220,0)');c.strokeStyle=g;c.lineWidth=.5*U;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x-14*U,y-7.5*U);c.stroke()}}
  // 구름
  for(const q of this.clouds){const s=q.s*11*U,x=((q.x+now*.000001*q.v*1000)%1.3-.15)*W,y=q.y*this.H+6*U,a=.92-night*.5;c.save();c.beginPath();c.rect(x-3*s,y-3*s,6*s,3*s+.02*s);c.clip();
   const blob=(dx,dy,m,col)=>{c.fillStyle=css(col);c.beginPath();for(const [a1,b,r1] of q.k){const X=x+a1*s+dx*s,Y=y+b*s*.5+dy*s,R=r1*s*m;c.moveTo(X+R,Y);c.arc(X,Y,R,0,7)}c.fill()};
   c.globalAlpha=a;blob(0,0,1,K.shade);blob((K.sx<0?-1:1)*.05,-.09,.9,K.cloud);c.restore()}
  // 바다
  g=c.createLinearGradient(0,HZ,0,this.H*.7);g.addColorStop(0,css(K.sea1));g.addColorStop(1,css(K.sea2));c.fillStyle=g;c.fillRect(0,HZ,W,this.H*.3);
  c.lineCap='round';for(let k=0;k<26;k++){const z=k/26,y=HZ+Math.pow(z,1.7)*this.H*.2+.6*U,w=(1.2+z*6)*U,p=now*.0005+k*2.4,x=((k*.618+now*.000006*(1+z))%1)*W;c.globalAlpha=.16+.2*Math.abs(Math.sin(p));c.strokeStyle=css(mix(K.sea1,[255,255,255],.55));c.lineWidth=(.18+z*.3)*U;c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.stroke()}
  for(let k=0;k<16;k++){const z=k/16,y=HZ+Math.pow(z,1.5)*this.H*.17+.5*U,w=(1.4+z*5.5)*U*(.6+.4*Math.sin(now*.0021+k*1.7));c.globalAlpha=(.75-z*.5)*Math.min(1,K.glow+.15);c.strokeStyle=css(K.sun);c.lineWidth=(.3+z*.4)*U;c.beginPath();c.moveTo(sx-w+Math.sin(k*2.6+now*.001)*U,y);c.lineTo(sx+w+Math.sin(k*2.6+now*.001)*U,y);c.stroke()}c.globalAlpha=1;
  for(const b of this.boats){const x=((b.x+now*.000001*b.v*1000+9)%1.2-.1)*W,z=b.z,y=HZ+(1.5+z*9)*U,s=(1.1+z*2)*U,d=Math.sign(b.v),l=K.light.map(v=>v/255),t=h=>css(mix(rgb(h).map((v,n)=>v*l[n]),K.haze,.3-z*.25));
   c.save();c.translate(x,y+Math.sin(now*.0015+z*9)*.12*s);c.scale(d,1);c.fillStyle=css(K.sea2,.35);c.beginPath();c.ellipse(0,.35*s,2.2*s,.28*s,0,0,7);c.fill();c.fillStyle=t('#f6f1e6');c.beginPath();c.moveTo(-1.9*s,-.6*s);c.lineTo(2.3*s,-.9*s);c.quadraticCurveTo(1.8*s,.3*s,1.2*s,.35*s);c.lineTo(-1.5*s,.35*s);c.closePath();c.fill();c.fillStyle=t('#d8553c');c.beginPath();c.moveTo(-1.7*s,-.05*s);c.lineTo(1.85*s,-.15*s);c.lineTo(1.2*s,.35*s);c.lineTo(-1.5*s,.35*s);c.closePath();c.fill();c.fillStyle=t('#5aa0b8');c.fillRect(-1*s,-1.7*s,1.3*s,1.05*s);c.fillStyle=K.lamp>.4?'#ffe9a0':t('#dff0f2');c.fillRect(-.75*s,-1.45*s,.8*s,.42*s);c.strokeStyle=t('#5a4640');c.lineWidth=.12*s;c.beginPath();c.moveTo(.8*s,-.8*s);c.lineTo(.8*s,-2.7*s);c.stroke();
   if(K.lamp>.2){c.globalCompositeOperation='lighter';g=c.createRadialGradient(.8*s,-2.7*s,0,.8*s,-2.7*s,2.6*s);g.addColorStop(0,`rgba(255,226,150,${.8*K.lamp})`);g.addColorStop(1,'rgba(255,200,110,0)');c.fillStyle=g;c.fillRect(-3*s,-6*s,8*s,8*s)}c.restore()}
  c.drawImage(this.townAt(K.i),0,0,W,this.H);if(K.f>.003){c.globalAlpha=K.f;c.drawImage(this.townAt(K.j),0,0,W,this.H);c.globalAlpha=1}
  // 등대 불빛
  if(K.lamp>.3){const lx=W*.8,ly=HZ-3.5*U,a=now*.0006,k=Math.cos(a);c.save();c.globalCompositeOperation='lighter';for(const q of [1,-1]){const dx=Math.sin(a)*q*60*U,al=(.05+.16*Math.abs(Math.sin(a)))*K.lamp*night;g=c.createLinearGradient(lx,ly,lx+dx,ly-2*U);g.addColorStop(0,`rgba(255,244,190,${al*2})`);g.addColorStop(1,'rgba(255,244,190,0)');c.fillStyle=g;c.beginPath();c.moveTo(lx,ly);c.lineTo(lx+dx,ly-7*U);c.lineTo(lx+dx,ly+3*U);c.closePath();c.fill()}g=c.createRadialGradient(lx,ly,0,lx,ly,(5+4*Math.max(0,k*q0(a)))*U);g.addColorStop(0,`rgba(255,248,210,${.8*K.lamp})`);g.addColorStop(1,'rgba(255,230,150,0)');c.fillStyle=g;c.fillRect(lx-12*U,ly-12*U,24*U,24*U);c.restore()}
  // 굴뚝 연기
  for(const [x,y,s] of this.smoke||[])for(let k=0;k<4;k++){const p=(now*.00012+k/4+x*.01)%1;c.globalAlpha=Math.sin(p*Math.PI)*.3;c.fillStyle=css(mix(K.haze,[255,255,255],.5*(1-night)));c.beginPath();c.arc(x+Math.sin(p*5+x)*.2*s+p*.5*s,y-p*1.3*s,(.08+p*.24)*s,0,7);c.fill()}c.globalAlpha=1;
  // 갈매기
  if(night<.6)for(let k=0;k<4;k++){const p=(now*.000022+k*.27)%1,x=(p*1.3-.15)*W,y=this.H*(.12+k*.045)+Math.sin(now*.0007+k*2)*2*U,f=Math.sin(now*.007+k*1.9)*.9,s=(1.3+k*.25)*U;c.globalAlpha=1-night;c.strokeStyle=css(mix(K.isle,[255,255,255],.35));c.lineWidth=.38*U;c.lineCap='round';c.beginPath();c.moveTo(x-s*1.3,y-f*s*.6);c.quadraticCurveTo(x-s*.5,y-s*.35-f*s*.2,x,y);c.quadraticCurveTo(x+s*.5,y-s*.35-f*s*.2,x+s*1.3,y-f*s*.6);c.stroke()}c.globalAlpha=1;
  if(o.sky==='snow'||o.sky==='petal'){const n=46;for(let k=0;k<n;k++){const z=.4+(k%5)/5,p=(now*.00005*z+k*.137)%1,x=((k*.377+Math.sin(now*.0004+k)*.03+p*.12)%1)*W,y=p*this.H;c.globalAlpha=.85*z;if(o.sky==='snow'){c.fillStyle='#fff';c.beginPath();c.arc(x,y,z*.62*U,0,7);c.fill()}else{c.save();c.translate(x,y);c.rotate(now*.002*z+k);c.fillStyle='#ffc4cf';c.beginPath();c.ellipse(0,0,z*1*U,z*.55*U,0,0,7);c.fill();c.restore()}}c.globalAlpha=1}
  return K;
 }
};
const q0=a=>Math.sign(Math.cos(a))||1;
// 가게 안쪽: 들보, 포렴, 등, 기둥, 계산대. cy = 계산대 뒤쪽 가장자리
function drawShop(c,W,H,cy,K,now,o={}){
 const u=Math.min(W,H*1.1)/100,top=o.top||0,l=K.light.map(v=>lerp(v/255,1,.35+K.lamp*.25)),t=(h,k=1)=>css(rgb(h).map((v,n)=>Math.min(255,v*l[n]*k)));let g;
 // 기둥
 for(const s of [0,1]){const w=3.6*u,x=s?W-w:0;g=c.createLinearGradient(x,0,x+w,0);g.addColorStop(s?1:0,t('#5a3527',.8));g.addColorStop(s?0:1,t('#8a5638',s?1.05:.9));c.fillStyle=g;c.fillRect(x,top,w,cy-top);c.fillStyle=t('#b9794c',.9);c.fillRect(s?x:x+w-.5*u,top,.5*u,cy-top)}
 // 들보와 포렴
 const bh=2.6*u;g=c.createLinearGradient(0,top,0,top+bh);g.addColorStop(0,t('#8a5638'));g.addColorStop(1,t('#5f3828'));c.fillStyle=g;c.fillRect(0,top,W,bh);c.fillStyle=css([20,8,20],.3);c.fillRect(0,top+bh,W,.6*u);
 const n=Math.max(4,Math.round(W/(17*u))),pw=(W-7.2*u)/n,ph=8.5*u;for(let k=0;k<n;k++){const x=3.6*u+k*pw,sw=a=>Math.sin(now*.0013+k*.8+a)*.9*u;c.beginPath();c.moveTo(x+.25*u,top+bh);c.lineTo(x+pw-.25*u,top+bh);c.quadraticCurveTo(x+pw-.25*u,top+bh+ph*.6,x+pw-.4*u+sw(.5),top+bh+ph);c.quadraticCurveTo(x+pw/2+sw(.2),top+bh+ph+Math.sin(now*.0017+k)*.7*u,x+.4*u+sw(0),top+bh+ph);c.quadraticCurveTo(x+.25*u,top+bh+ph*.6,x+.25*u,top+bh);c.closePath();
  g=c.createLinearGradient(x,0,x+pw,0);g.addColorStop(0,t('#24506b',.92));g.addColorStop(.35+.1*Math.sin(now*.0013+k),t('#33708f',1.05));g.addColorStop(1,t('#1f4760',.9));c.fillStyle=g;c.fill();
  c.save();c.translate(x+pw/2+sw(.3)*.6,top+bh+ph*.52);c.rotate(sw(.3)/u*.03);const r=2*u,ink=t(k%2?'#f4d9a0':'#f6ead2');c.fillStyle=ink;c.beginPath();c.arc(0,.1*u,r,0,Math.PI);c.closePath();c.fill();c.fillRect(-.9*u,1.9*u,1.8*u,.6*u);c.strokeStyle=ink;c.lineWidth=.42*u;c.lineCap='round';for(const q of [-.9,0,.9]){c.beginPath();c.moveTo(q*u,-.7*u);c.quadraticCurveTo((q+.5)*u,-1.3*u,q*u,-1.9*u);c.quadraticCurveTo((q-.4)*u,-2.3*u,q*u,-2.8*u);c.stroke()}c.restore()}
 // 등
 for(const s of [0,1]){const x=s?W-9.5*u:9.5*u,sw=Math.sin(now*.0011+s*2)*.05,y=top+bh;c.save();c.translate(x,y);c.rotate(sw);c.strokeStyle=t('#3a2420');c.lineWidth=.35*u;c.beginPath();c.moveTo(0,0);c.lineTo(0,9.5*u);c.stroke();c.translate(0,14*u);
  if(K.lamp>.05){c.save();c.globalCompositeOperation='lighter';g=c.createRadialGradient(0,0,0,0,0,20*u);g.addColorStop(0,`rgba(255,168,80,${.55*K.lamp})`);g.addColorStop(1,'rgba(255,140,60,0)');c.fillStyle=g;c.fillRect(-20*u,-20*u,40*u,40*u);c.restore()}
  g=c.createRadialGradient(-1*u,-.5*u,0,0,0,6*u);g.addColorStop(0,css(mix(rgb('#ff8a5a').map((v,n)=>v*l[n]),rgb('#fff0b8'),K.lamp)));g.addColorStop(1,css(mix(rgb('#c43f2c').map((v,n)=>v*l[n]),rgb('#f0642e'),K.lamp)));c.fillStyle=g;c.beginPath();c.ellipse(0,0,4.6*u,5*u,0,0,7);c.fill();c.strokeStyle=css([90,20,20],.28);c.lineWidth=.25*u;for(let k=-3;k<=3;k++){const yy=k*1.25*u,ww=4.6*u*Math.sqrt(1-(yy*yy)/(25*u*u));c.beginPath();c.ellipse(0,yy,ww,.5*u,0,0,Math.PI);c.stroke()}
  c.fillStyle=t('#3a2420');c.fillRect(-2*u,-5.5*u,4*u,1*u);c.fillRect(-2*u,4.5*u,4*u,1*u);c.strokeStyle=t('#efb23c');c.lineWidth=.3*u;for(const q of [-.6,0,.6]){c.beginPath();c.moveTo(q*u,5.5*u);c.lineTo(q*u,8*u+Math.sin(now*.002+q*3)*.2*u);c.stroke()}c.restore()}
 // 계산대: 뒤로 갈수록 좁아지는 나무판
 const dh=H-cy;g=c.createLinearGradient(0,cy,0,H);g.addColorStop(0,t('#c98d58',.92));g.addColorStop(.12,t('#dba36c',1.05));g.addColorStop(1,t('#b06f42'));c.fillStyle=g;c.fillRect(0,cy,W,dh);
 const vx=W/2,vy=cy-dh*2.4;c.save();c.beginPath();c.rect(0,cy,W,dh);c.clip();for(let k=-9;k<=9;k++){const xb=vx+k*W*.145,f=(cy-vy)/(H-vy),xt=vx+(xb-vx)*f;c.strokeStyle=t('#7d4a2e',.8);c.globalAlpha=.5;c.lineWidth=.35*u;c.beginPath();c.moveTo(xt,cy);c.lineTo(xb,H);c.stroke();c.globalAlpha=.16;c.strokeStyle=t('#6b3c24');c.lineWidth=.3*u;for(let q=1;q<4;q++){const xb2=xb+q*W*.036,xt2=vx+(xb2-vx)*f,wv=Math.sin(k*3+q)*1.6*u;c.beginPath();c.moveTo(xt2,cy);c.quadraticCurveTo((xt2+xb2)/2+wv,(cy+H)/2,xb2,H);c.stroke()}}c.globalAlpha=1;
 g=c.createRadialGradient(W/2,cy+dh*.3,0,W/2,cy+dh*.3,W*.5);g.addColorStop(0,`rgba(255,226,170,${.28+.2*K.lamp})`);g.addColorStop(1,'rgba(255,210,150,0)');c.fillStyle=g;c.fillRect(0,cy,W,dh);c.restore();
 c.fillStyle=t('#f0c08a');c.fillRect(0,cy,W,.55*u);c.fillStyle=css([40,14,30],.28);c.fillRect(0,cy-.9*u,W,.9*u);
}
