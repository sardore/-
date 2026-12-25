// ─── 캡슐 기계 ───
const CAPC=[['#e95d34','#ffe9cf'],['#2f8a94','#e7f6f4'],['#e3a83e','#fff6dc'],['#d9698a','#ffeef2'],['#5a8fcf','#eaf3ff'],['#6fa553','#f1f9e4']];
const capSVG=(k,part='')=>{const [a,b]=CAPC[k%6],up='M6 32A26 26 0 0 1 58 32Z',dn='M6 32A26 26 0 0 0 58 32Z';return `<svg viewBox="0 0 64 64">${part!=='dn'?`<path d="${up}" fill="${a}"/>`:''}${part!=='up'?`<path d="${dn}" fill="${b}"/>`:''}<path d="${part==='up'?up:part==='dn'?dn:'M6 32A26 26 0 1 1 58 32A26 26 0 1 1 6 32Z'}" fill="url(#ball)"/>${part?'':'<path d="M5.5 29.5H58.5V34.5H5.5Z" fill="#5b3a30" opacity=".55"/><path d="M5.5 29.5H58.5V31H5.5Z" fill="#fff" opacity=".35"/>'}${part!=='dn'?H(21,17,7,3.6,-35,.75):''}</svg>`};
const Machine={b:null,a:0,va:0,out:0,
 init(){const r=seeded(9);this.b=Array.from({length:19},(_,i)=>({x:(r()-.5)*1.2,y:(r()-.5)*1.2,px:0,py:0,k:i%6,a:r()*6}));this.b.forEach(b=>{b.px=b.x;b.py=b.y});for(let i=0;i<120;i++)this.step(.016)},
 step(dt){const R=.2;for(const b of this.b){const vx=(b.x-b.px)*.985,vy=(b.y-b.py)*.985;b.px=b.x;b.py=b.y;b.x+=vx;b.y+=vy+dt*dt*5;b.a+=vx*4}
  for(let q=0;q<4;q++){for(let i=0;i<this.b.length;i++)for(let j=i+1;j<this.b.length;j++){const a=this.b[i],b=this.b[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01;if(d<R*2){const m=(R*2-d)/d/2;a.x-=dx*m;a.y-=dy*m;b.x+=dx*m;b.y+=dy*m}}
   for(const b of this.b){const d=Math.hypot(b.x,b.y);if(d>1-R){b.x*=(1-R)/d;b.y*=(1-R)/d}if(b.y>.62){b.y=.62}}}},
 kick(){this.va=9;for(const b of this.b){b.px-=(Math.random()-.5)*.09;b.py+=Math.random()*.09}},
 draw(c,x,y,G,dt,K){ // y = 바닥, G = 유리구 반지름
  this.a+=this.va*dt;this.va*=Math.pow(.09,dt);if(Math.abs(this.va)>.5&&Math.random()<.5)for(const b of this.b){b.px-=(Math.random()-.5)*.025;b.py+=Math.random()*.03}
  for(let i=0;i<2;i++)this.step(.016);
  const l=K.light.map(v=>lerp(v/255,1,.55)),t=(h,k=1)=>css(rgb(h).map((v,n)=>Math.min(255,v*l[n]*k))),gx=(w,a,b)=>{const g=c.createLinearGradient(-w,0,w,0);g.addColorStop(0,t(a,.92));g.addColorStop(.28,t(a,1.14));g.addColorStop(1,t(b));return g};
  c.save();c.translate(x,y);c.fillStyle='rgba(40,14,24,.3)';ell(c,0,0,G*1.06,G*.2);c.fill();
  const gy=-G*2.12;
  c.fillStyle=gx(G,'#e95d34','#9c3212');c.beginPath();c.moveTo(-G*.98,-G*.04);c.ellipse(0,-G*.04,G*.98,G*.17,0,Math.PI,0,true);c.lineTo(G*.72,-G*1.3);c.ellipse(0,-G*1.3,G*.72,G*.14,0,0,Math.PI,false);c.closePath();c.fill();
  c.fillStyle=gx(G,'#f3c35c','#a06a1a');for(const [yy,w] of [[-.08,.985],[-1.24,.76]]){c.beginPath();c.moveTo(-G*w,G*yy);c.ellipse(0,G*yy,G*w,G*.16,0,Math.PI,0,true);c.lineTo(G*w,G*(yy-.09));c.ellipse(0,G*(yy-.09),G*w,G*.16,0,0,Math.PI,false);c.closePath();c.fill()}
  // 나오는 구멍과 손잡이
  c.fillStyle=t('#3a1a12');c.beginPath();c.roundRect(-G*.3,-G*.44,G*.6,G*.36,G*.14);c.fill();c.strokeStyle=t('#f3c35c');c.lineWidth=G*.05;c.stroke();
  c.save();c.translate(0,-G*.78);c.fillStyle=t('#8a5a18');ell(c,G*.02,G*.03,G*.27,G*.27);c.fill();let g=c.createRadialGradient(-G*.08,-G*.1,0,0,0,G*.28);g.addColorStop(0,t('#fff0b8'));g.addColorStop(1,t('#d99a2c'));c.fillStyle=g;ell(c,0,0,G*.26,G*.26);c.fill();c.rotate(this.a);c.fillStyle=t('#fff8ec');c.beginPath();c.roundRect(-G*.24,-G*.06,G*.48,G*.12,G*.06);c.fill();c.fillStyle=t('#c4431f');ell(c,0,0,G*.075,G*.075);c.fill();c.restore();
  // 유리구
  c.save();c.translate(0,gy);g=c.createRadialGradient(0,0,G*.2,0,0,G);g.addColorStop(0,'rgba(220,244,246,.45)');g.addColorStop(1,'rgba(150,200,210,.62)');c.fillStyle=g;ell(c,0,0,G,G);c.fill();
  c.save();ell(c,0,0,G*.985,G*.985);c.clip();for(const b of this.b){const r=G*.2,[a,q]=CAPC[b.k];c.save();c.translate(b.x*G,b.y*G);c.rotate(b.a);c.fillStyle=t(q);c.beginPath();c.arc(0,0,r,0,Math.PI);c.fill();c.fillStyle=t(a);c.beginPath();c.arc(0,0,r,Math.PI,0);c.fill();c.fillStyle='rgba(80,40,36,.5)';c.fillRect(-r,-r*.08,r*2,r*.16);c.restore();const s=c.createRadialGradient(b.x*G-r*.35,b.y*G-r*.45,0,b.x*G,b.y*G,r);s.addColorStop(0,'rgba(255,255,255,.65)');s.addColorStop(.4,'rgba(255,255,255,0)');s.addColorStop(1,'rgba(60,16,46,.35)');c.fillStyle=s;c.beginPath();c.arc(b.x*G,b.y*G,r,0,7);c.fill()}c.restore();
  g=c.createLinearGradient(-G,-G,G,G);g.addColorStop(0,'rgba(255,255,255,.6)');g.addColorStop(.35,'rgba(255,255,255,.04)');g.addColorStop(1,'rgba(20,60,70,.26)');c.fillStyle=g;ell(c,0,0,G,G);c.fill();c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=G*.07;c.lineCap='round';c.beginPath();c.arc(0,0,G*.83,3.5,4.3);c.stroke();c.beginPath();c.arc(0,0,G*.83,4.45,4.56);c.stroke();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=G*.025;ell(c,0,0,G*.99,G*.99);c.stroke();c.restore();
  c.save();c.translate(0,gy-G*.93);c.fillStyle=gx(G*.5,'#e95d34','#9c3212');c.beginPath();c.moveTo(-G*.46,G*.06);c.quadraticCurveTo(-G*.4,-G*.24,0,-G*.26);c.quadraticCurveTo(G*.4,-G*.24,G*.46,G*.06);c.quadraticCurveTo(0,G*.18,-G*.46,G*.06);c.fill();c.fillStyle=gx(G*.12,'#f3c35c','#a06a1a');ell(c,0,-G*.29,G*.1,G*.09);c.fill();c.restore();c.restore();
 }
};
