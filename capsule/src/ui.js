// ─── 화면과 진행 ───
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const SK='capsuleKitchen_save_v2',MK='capsuleKitchen_meta_v2',OLD='capsuleKitchen_meta_v1';
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// 예전 버전에서 찾아 둔 레시피와 재료는 그대로 이어받아요
const fromOld=()=>{const o=get(OLD),m={};if(!o)return m;m.known={};for(const id in o.recipes||{})if(RID[id])m.known[id]={best:o.recipes[id].score||0,n:1};m.seen={...o.ingredients};m.wins=o.wins||0;return m};
let M={known:{},memo:[...STARTERS],seen:{},bond:{},best:0,wins:0,runs:0,tier:1,maxTier:1,tips:{},vol:.6,auto:false,calm:false,...(get(MK)||fromOld())};
const saveM=()=>put(MK,M),knows=id=>!!M.known[id]||M.memo.includes(id);
let G=null,mode='title',sel={items:[],season:null,method:null},act=0,beat=null,last=null,busy=false,sheet=null,Sun={cur:.15,goal:.15};
const save=()=>{if(G)put(SK,G)};
const rentOf=d=>Math.round(RENTS[d]*(1+.2*(G.tier-1))/10)*10,dueDay=d=>[3,6,10].find(x=>x>=d);
let calmMax=60;const wait=ms=>new Promise(r=>setTimeout(r,M.calm?Math.min(ms,calmMax):ms));
const ICO={
 t0:'<svg viewBox="0 0 20 20"><path d="M1 6l4 3v2l-4 3zM19 6l-4 3v2l4 3z" fill="#f7a3bf"/><circle cx="10" cy="10" r="5.6" fill="#ec6f9a"/><path d="M6.5 12Q10 6 13.5 8" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>',
 t1:'<svg viewBox="0 0 20 20"><path d="M10 1l7 6-3 11H6L3 7z" fill="#5fa3e0"/><path d="M10 1l7 6-7 2zM3 7l7 2-4 9z" fill="#a9d2f7"/><path d="M10 9l7-2-3 11z" fill="#3a78ba"/></svg>',
 t2:'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.5" fill="#e6c200"/><circle cx="10" cy="10" r="6.8" fill="#fffbd2"/><path d="M10 10V4M10 10l5.2 3M10 10l-5.2 3M10 10l5.2-3M10 10L4.8 7M10 10v6" stroke="#e6c200" stroke-width="1.7"/></svg>',
 t3:'<svg viewBox="0 0 20 20"><path d="M10 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-4 1-8z" fill="#e2402a"/><path d="M10 18a3.5 3.5 0 0 1-3.4-4c.5-2 2.4-2.5 3-5 2 2 4 3 4 5.5A3.5 3.5 0 0 1 10 18z" fill="#ffc04a"/></svg>',
 t4:'<svg viewBox="0 0 20 20"><path d="M7.5 10h5l1 8h-7z" fill="#f1dfc2"/><path d="M1.5 10.5C1.5 5 5.5 2 10 2s8.5 3 8.5 8.5Q10 13 1.5 10.5z" fill="#a8713d"/><circle cx="7" cy="6.5" r="1.4" fill="#e5c394"/><circle cx="12.5" cy="7.5" r="1.2" fill="#e5c394"/></svg>',
 no:'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5" fill="none" stroke="#ff8a72" stroke-width="3"/><path d="M5 5l10 10" stroke="#ff8a72" stroke-width="3"/></svg>',
 heart:'<svg viewBox="0 0 20 20"><path d="M10 18C2 12 1 8 2.5 5 4.5 1.5 9 2.5 10 6c1-3.5 5.5-4.5 7.5-1 1.5 3 .5 7-7.5 13z" fill="currentColor"/></svg>',
 ok:'<svg viewBox="0 0 12 12"><path d="M2 6.5l2.7 2.7L10 3.5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 xx:'<svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
 star:'<svg width="17" height="17" viewBox="0 0 20 20"><path d="M10 1l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L10 15l-5.6 3.2 1.3-6.3L1 7.6l6.3-.7z" fill="#ffd34d"/></svg>',
 menu:'<svg viewBox="0 0 20 20"><path d="M3 5h14M3 10h14M3 15h14" stroke="#fff6e4" stroke-width="2.4" stroke-linecap="round"/></svg>',
 book:'<svg width="19" height="19" viewBox="0 0 20 20"><path d="M10 4C7 2 4 2 1.5 3v13C4 15 7 15 10 17c3-2 6-2 8.5-1V3C16 2 13 2 10 4z" fill="#c4431f"/><path d="M10 5.5C7.5 4 5 3.8 3 4.3v10C5 13.8 7.5 14 10 15.5zM10 5.5c2.5-1.5 5-1.7 7-1.2v10c-2-.5-4.5-.3-7 1.2z" fill="#fff8ec"/></svg>',
 tok:'<svg width="16" height="16" viewBox="0 0 20 20" style="vertical-align:-3px"><path d="M13 1.5a5 5 0 0 0-4.5 7L1.8 15.2a2 2 0 0 0 3 3L11.5 11.5a5 5 0 0 0 6.5-6l-3 3-3-1-1-3 3-3z" fill="#7f97a3"/></svg>'
};
const TC=['var(--sweet)','var(--salty)','var(--sour)','var(--hot)','var(--umami)'];
const pips=t=>`<span class="pips">${t.map((n,i)=>`<i style="background:${TC[i]}"></i>`.repeat(n)).join('')}</span>`;
const headOf=id=>folk(id).replace('class="folk" viewBox="0 -24 200 246"','class="hdonly" viewBox="4 -22 192 176"');
const tasteTag=(i,no)=>`<span class="tag ${no?'no':''}">${ICO['t'+i]}${TASTE[i]}${no?' 싫어요':''}</span>`;
const wants=g=>`${g.like.map(i=>tasteTag(i)).join('')}${tasteTag(g.hate,1)}<span class="tag tx">${TEX[g.tex]} 식감</span>${g.fav.map(c=>`<span class="tag ct">${c}</span>`).join('')}${g.ban.map(c=>`<span class="tag no">${ICO.no}${c} 못 먹어요</span>`).join('')}${(g.wants||[]).map(w=>w.v>0?`<span class="tag ct">${sayCond(w.when)}</span>`:'').join('')}`;
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-44032;return w+(c>=0&&c%28?a:b)};

// ─── 배치 ───
const back=()=>$('#back'),fx=()=>$('#fx');let V={W:1,H:1,cy:1,dpr:1,top:48};
function layout(){
 const w=innerWidth,h=innerHeight,app=$('#app');app.classList.toggle('wide',w>h*1.05);app.classList.toggle('full',mode==='title');for(const k of ['cook','review'])app.classList.toggle(k,mode===k);const low=h<460&&w>h;for(const k of ['serve','night'])app.classList.toggle(k,mode===k);app.classList.toggle('big',mode==='cook'||mode==='review'&&!low);app.classList.toggle('calm',M.calm);
 const r=$('.scene').getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);V.W=r.width;V.H=r.height;V.slip=V.H<470&&(mode==='serve'||mode==='review');app.classList.toggle('slip',V.slip);V.dpr=dpr;V.x=r.left;V.y=r.top;
 for(const c of [back(),fx()]){c.width=Math.round(V.W*dpr);c.height=Math.round(V.H*dpr)}
 V.dh=mode==='title'?clamp(V.H*.24,100,230):mode==='night'?clamp(V.H*.2,30,150):clamp(V.H*.235,74,168);V.cy=V.H-V.dh;Scene.size(Math.round(V.W),Math.round(V.cy),dpr);V.top=$('.hud')?$('.hud').offsetHeight:0;
 V.sl=clamp(Math.min(V.W/7.2,V.dh*.68),42,84);$('.scene').style.setProperty('--sl',V.sl+'px');
 const s=$('.slots');if(s){s.style.top=V.cy+V.dh*.14+'px';s.style.height=V.dh*.72+'px'}
 V.R=Math.min(V.dh*.74,V.W*.2);V.base=V.cy+V.dh*.6;V.G=Math.min((V.base-V.top-10)/3.45,V.W*.215,126);V.mx=V.W*.27;
 const k=$('.crank');if(k){k.style.cssText=`left:${V.mx-V.G*.5}px;top:${V.base-V.G*1.28}px;width:${V.G}px;height:${V.G}px`}
 const t=$('.today');if(t)t.style.top=V.top+9+'px';const o=$('.order');if(o)o.style.top=V.top+8+'px';seats();
}
function seats(){
 const el=$$('.seat');if(!el.length)return;const {W,cy,top}=V,ord=$('.order'),oh=ord?ord.offsetHeight+14:0,left=G.guests.map((v,i)=>i).filter(i=>!G.guests[i].done||i===act);
 const full=cy-top-8,room=full-oh,rest=left.filter(i=>i!==act);let big,small,X;
 if(V.slip){big=Math.min(W*.46,full/1.06);small=Math.min(W*.255,Math.max(56,(room+6)/1.06));const x0=big*.98,w0=W-x0;X=[x0+w0*.3,x0+w0*.76]}
 else{big=Math.min(W*.46,room/1.06,V.H>760?360:290);small=Math.min(W*.31,big*.84);const side=clamp(.5-(big*.5+small*.42)/W,.155,.32);X=[W*side,W*(1-side)]}
 el.forEach((e,i)=>{const on=i===act,gone=!left.includes(i),w=on?big:small,cx=on?(V.slip?big*.5+2:W/2):X[rest.indexOf(i)];e.classList.toggle('on',on);e.classList.toggle('gone',gone);e.style.width=w+'px';e.style.left=(gone?W*1.2:cx)-w/2+'px';e.style.top=cy-w*(228/200)+'px'});
}
function mood(i,m){const e=$$('.seat')[i];if(!e)return;e.classList.remove('eat','joy','bad');if(m==='eat')e.classList.add('eat');if(m==='joy'||m==='wow')e.classList.add('joy');if(m==='bad')e.classList.add('bad');e.querySelector('.face').innerHTML=face(G.guests[i].id,m)}

// ─── 매 프레임 ───
let pt=0,fr=0,K=SKY[0];
function frame(now){
 const dt=Math.min(.05,(now-pt)/1000||.016);pt=now;fr++;
 if(mode==='title')Sun.cur=Sun.goal=Sun.cur+dt*(M.calm?0:.035);else if(Sun.cur<Sun.goal)Sun.cur=Math.min(Sun.goal,Sun.cur+dt*Math.max(.12,(Sun.goal-Sun.cur)*.9));if(Sun.cur>=4){Sun.cur-=4;Sun.goal-=4}
 if(fr%2===0||mode==='draw'){const c=back().getContext('2d');c.setTransform(V.dpr,0,0,V.dpr,0,0);const t=M.calm?1:now;K=Scene.draw(c,Sun.cur,t,{h:V.cy,sky:G?EID[G.event].sky:''});drawShop(c,V.W,V.H,V.cy,K,t,{top:mode==='title'?0:V.top});if(mode==='draw')Machine.draw(c,V.mx,V.base,V.G,dt,K)}
 const c=fx().getContext('2d');c.setTransform(V.dpr,0,0,V.dpr,0,0);
 if(mode==='cook'||mode==='review'||fx().dirty){c.clearRect(0,0,V.W,V.H);fx().dirty=mode==='cook'||mode==='review'}
 if(mode==='cook'){Stage.draw(c,now,dt);tickBeat(now)}
 if(mode==='review'&&last){const p=Math.min(1,(now-last.t0)/320),k=M.calm?1:p<1?1+.25*Math.sin(p*Math.PI)*(1-p)-.5*(1-p):1,y=V.cy+V.dh*.4;dishArt(c,last,V.W/2,y,V.R*.96*k);for(let i=0;i<5;i++){const q=(now*.0003+i/5)%1;c.globalAlpha=Math.sin(q*Math.PI)*.5;puffAt(c,V.W/2+((i*.618)%1-.5)*V.R*1.1+Math.sin(q*5+i)*8,y-V.R*.25-q*V.R*1.5,V.R*(.18+q*.32))}c.globalAlpha=1}
 requestAnimationFrame(frame);
}

// ─── 공통 조각 ───
function hud(){
 if(mode==='title'){$('.hud')?.remove();return}
 let h=$('.hud');if(!h){h=document.createElement('div');h.className='hud';$('.scene').append(h)}
 const D=dueDay(G.day),rent=rentOf(D),left=D-G.day,paid=mode==='night'&&left===0;
 const target=paid&&G.day<10?rentOf(dueDay(G.day+1)):rent,when=paid&&G.day<10?dueDay(G.day+1)-G.day:left;
 h.innerHTML=`<span class="d">${G.day}일째</span><div class="m" title="다음 임대료까지"><i class="${G.coins>=target?'ok':''}" style="width:${h.w||0}%"></i><span>${G.coins.toLocaleString()}코인</span><span class="r">임대료 ${target.toLocaleString()} · ${when?when+'일 뒤':'오늘 밤'}</span></div><span class="s">${ICO.star}${G.rep}</span><button class="ico" data-a="menu" aria-label="메뉴">${ICO.menu}</button>`;
 h.w=clamp(G.coins/target*100,0,100);requestAnimationFrame(()=>{const i=h.querySelector('i');if(i)i.style.width=h.w+'%'});
}
function cell(x,o={}){
 const d=I[x.id],g=o.guest,fresh=freshOf(x,G.day),love=g&&g.fav.includes(d.cat),ban=g&&g.ban.includes(d.cat);
 const fit=o.method&&!d.season?(d.methods.includes(o.method)?`<span class="fit y">${ICO.ok}</span>`:`<span class="fit x">${ICO.xx}</span>`):'';
 return `<button class="cell r${d.r} ${o.sel?'sel':''} ${o.off?'off':''} ${o.cls||''}" data-a="${o.a||'pick'}" data-u="${x.u}" aria-label="${d.name}">${food(x.id)}${fit}${ban?`<span class="mk ban">✕</span>`:love?`<span class="mk love">${ICO.heart}</span>`:''}${fresh<0?'<span class="old">오늘까지</span>':''}${o.kept?`<span class="in">${ICO.ok}</span>`:''}<span class="n ${d.name.length>5?'lg':''}">${d.name}</span>${pips(d.taste)}</button>`;
}
// 줄이 덜 찬 선반과 빈 선반을 채워서 진짜 냉장고처럼 보여요
function shelves(scr){
 const f=$('.fridge'),g=f?.firstElementChild;if(!g)return;g.querySelectorAll('.cell.no').forEach(e=>e.remove());const n=getComputedStyle(g).gridTemplateColumns.split(' ').length,E=k=>'<i class="cell no"></i>'.repeat(k);let c=0;
 for(const e of [...g.children])if(e.classList.contains('sub')){if(c%n)e.insertAdjacentHTML('beforebegin',E(n-c%n));c=0}else c++;
 if(c%n)g.insertAdjacentHTML('beforeend',E(n-c%n));const h=g.lastElementChild.offsetHeight+9,left=f.clientHeight-13-g.offsetHeight;if(left>h)g.insertAdjacentHTML('beforeend',E(n*Math.floor(left/h)));if(scr!=null)f.scrollTop=scr;
}
function go(m){mode=m;busy=false;const s=$('.scene');s.querySelectorAll('.today,.crank,.order,.slots,.title').forEach(e=>e.remove());if(!['serve','cook','review'].includes(m))s.querySelectorAll('.seat').forEach(e=>e.remove());fx().dirty=true;hud()}
const P$=h=>{$('.panel').innerHTML=h};

// ─── 첫 화면 ───
function title(){
 Snd.hush();go('title');const s=get(SK);
 $('.scene').insertAdjacentHTML('beforeend',`<div class="title"><div><h1>캡슐 키친</h1><p class="t2">오늘 뽑힌 재료로 골목 손님 셋을 먹여요</p></div><div class="menu">${s?`<button class="btn go w" data-a="resume">이어서 하기 · ${s.day}일째</button><button class="btn w" data-a="new">새로 열기</button>`:`<button class="btn go w" data-a="new">가게 열기</button>`}${M.maxTier>1?`<button class="btn w sm" data-a="tier">임대료 ${M.tier}단계 (×${(1+.2*(M.tier-1)).toFixed(1)})</button>`:''}<button class="btn" data-a="book">${ICO.book}수첩</button><button class="btn" data-a="menu">설정</button></div></div>`);
 layout();
}
function begin(){G=newRun();G.tier=M.tier;G.best0=Object.keys(M.known).length;M.runs++;dawn(G);Sun.goal=Sun.cur%4<.3?.3:4.15;saveM();draw()}
function resume(){G=get(SK);if(!G){title();return}UID=Math.max(UID,...[...G.pantry,...(G.gift||[]),...G.draw].map(x=>x.u),0);Sun.cur=Sun.goal=G.phase==='draw'?.2:G.phase==='night'?3:1;if(G.phase==='draw')draw();else if(G.phase==='night')night();else if(G.guests.every(v=>v.done))night();else serveNext(true)}

// ─── 아침: 캡슐 뽑기 ───
const cands=()=>[...G.draw.filter(x=>x.open),...G.gift,...G.pantry];
function autoKeep(){const val=x=>I[x.id].q-(I[x.id].season?1.2:0)-(x.life<=1&&ageOf(x,G.day)>0?.6:0);G.keep=cands().sort((a,b)=>val(b)-val(a)).slice(0,capOf(G)).map(x=>x.u)}
function draw(){
 go('draw');if(!G.keep)G.keep=[];
 $('.scene').insertAdjacentHTML('beforeend',`<div class="today">${G.guests.map(v=>{const g=guestOf(v);return `<div class="tg">${headOf(v.id)}<div><b>${g.name}</b><div class="mini">${g.like.map(i=>ICO['t'+i]).join('')}<span>${TEX[g.tex]}</span>${g.fav.slice(0,2).map(c=>`<span style="background:#fbe0b0;color:#5a3a10">${c}</span>`).join('')}${g.ban.map(c=>`<span class="bn">${c} ✕</span>`).join('')}</div></div></div>`}).join('')}</div>${G.drawn?'':'<button class="crank" data-a="crank" aria-label="손잡이 돌리기"></button>'}`);
 layout();drawPanel();
}
function drawPanel(){
 const ev=EID[G.event],all=G.draw.every(x=>x.open),n=G.keep.length,cap=capOf(G),un=G.draw.filter(x=>!G.keep.includes(x.u)),cost=rerollCost(G,un.length),scr=$('.fridge')?.scrollTop||0;
 const c1=G.draw.map(x=>x.open?cell(x,{a:'keep',off:all&&!G.keep.includes(x.u),kept:all&&G.keep.includes(x.u)}):`<button class="cap ${G.drawn&&!x.fly?'':'wait'}" data-a="open" data-u="${x.u}" aria-label="캡슐 열기">${capSVG(x.u)}</button>`).join('');
 const rest=[...G.gift,...G.pantry];
 P$(`<div class="news"><b>${ev.name}</b> ${ev.desc}<br><b>오늘의 목표</b> ${GOALS[G.goal].text}</div><div class="fridge"><div class="grid">${G.drawn?`<div class="sub"><span>오늘 캡슐</span>${all?`<span>눌러서 담거나 빼요</span>`:''}</div>${c1}`:''}<div class="sub"><span>냉장고 · 아침 배달</span></div>${rest.map(x=>cell(x,{a:'keep',off:all&&!G.keep.includes(x.u),kept:all&&G.keep.includes(x.u)})).join('')}</div></div>
 <div class="row">${!G.drawn?`<button class="btn go grow" data-a="crank">손잡이 돌리기</button>`:!all?`<button class="btn go grow" data-a="openall" ${G.draw.some(x=>x.fly)?'disabled':''}>모두 열기</button>`:`<button class="btn grow" data-a="reroll" ${!un.length||cost>G.coins?'disabled':''}><span>${un.length?`뺀 ${un.length}개 다시 뽑기`:'뺄 재료를 누르세요'}<small>${G.free>0?`공짜 ${G.free}번 남음`:un.length?cost+'코인':'빼면 다시 뽑아요'}</small></span></button><button class="btn go grow" data-a="opendoor" ${n>cap||!n?'disabled':''}><span>가게 열기<small>담음 ${n} / ${cap}</small></span></button>`}</div>`);
 shelves(scr);
}
function flyTo(html,a,b,ms,cls='half'){const e=document.createElement('div');e.className=cls;e.innerHTML=html;e.style.left=a.x-27+'px';e.style.top=a.y-27+'px';document.body.append(e);const dx=b.x-a.x,dy=b.y-a.y;const an=e.animate([{transform:'translate(0,0) scale(.5)'},{transform:`translate(${dx*.45}px,${Math.min(dy*.3,-30)}px) rotate(200deg) scale(1)`,offset:.45},{transform:`translate(${dx}px,${dy}px) rotate(360deg) scale(1)`}],{duration:M.calm?30:ms,easing:'cubic-bezier(.4,.1,.6,1)'});return an.finished.then(()=>e.remove(),()=>e.remove())}
const mid=e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
async function eject(list){
 Machine.kick();Snd.crank();list.forEach(x=>x.fly=true);drawPanel();$('.crank')?.remove();const f=$('.fridge');if(f)f.scrollTop=0;await wait(520);const at={x:V.x+V.mx,y:V.y+V.base-V.G*.26};
 await Promise.all(list.map(async(x,i)=>{await wait(i*95);Snd.roll();const e=$(`.cap[data-u="${x.u}"]`);if(!e)return;await flyTo(capSVG(x.u),at,mid(e),430);x.fly=false;e.classList.remove('wait')}));
}
async function crank(){if(busy||G.drawn)return;busy=true;G.drawn=true;await eject(G.draw);busy=false;save();drawPanel()}
function openOne(u,q=0){const x=G.draw.find(y=>y.u===u);if(!x||x.open||x.fly)return;const e=$(`.cap[data-u="${u}"]`),r=I[x.id].r;x.open=true;M.seen[x.id]=true;
 if(e){const p=mid(e);if(!M.calm){for(const s of ['up','dn']){const h=document.createElement('div');h.className='half';h.innerHTML=capSVG(u,s);h.style.left=p.x-27+'px';h.style.top=p.y-27+'px';document.body.append(h);const d=s==='up'?-1:1;h.animate([{transform:'none',opacity:1},{transform:`translate(${d*34}px,${d<0?-64:30}px) rotate(${d*110}deg)`,opacity:0}],{duration:460,easing:'cubic-bezier(.1,.6,.4,1)'}).finished.then(()=>h.remove(),()=>h.remove())}
  if(r){const a=document.createElement('div');a.className='ray';a.style.cssText=`left:${p.x}px;top:${p.y}px;background:radial-gradient(circle,#fff 0,${['','#9fd8ff','#c9a8ff','#ffd35a'][r]}cc 28%,#fff0 70%)`;document.body.append(a);a.animate([{transform:'scale(.2)',opacity:1},{transform:`scale(${.7+r*.45})`,opacity:0}],{duration:420+r*190,easing:'ease-out'}).finished.then(()=>a.remove(),()=>a.remove())}}
  e.outerHTML=cell(x,{a:'keep',cls:'new'})}
 Snd.pop(r);if(G.draw.every(y=>y.open)){autoKeep();setTimeout(()=>{if(mode==='draw'){drawPanel()}},M.calm?0:420);saveM();save()}}
async function openAll(){if(busy)return;busy=true;for(const x of G.draw.filter(x=>!x.open).sort((a,b)=>I[a.id].r-I[b.id].r)){if(mode!=='draw')break;openOne(x.u);await wait(I[x.id].r>1?330:130)}busy=false}
async function reroll(){const un=G.draw.filter(x=>!G.keep.includes(x.u)),cost=rerollCost(G,un.length);if(busy||!un.length||cost>G.coins)return;busy=true;const kept=[...G.keep];if(G.free>0)G.free--;else G.coins-=cost;const ids=rollMany(G,un.length);un.forEach((x,i)=>{x.id=ids[i];x.life=I[ids[i]].shelf;x.open=false;x.u=++UID});hud();await eject(un);for(const x of un){openOne(x.u);await wait(I[x.id].r>1?330:140)}
 G.keep=kept;for(const x of [...un].sort((a,b)=>I[b.id].q-I[a.id].q))if(G.keep.length<capOf(G))G.keep.push(x.u);busy=false;save();setTimeout(()=>{if(mode==='draw')drawPanel()},430)}
function openDoor(){if(G.keep.length>capOf(G))return;const all=cands(),lost=G.draw.filter(x=>!G.keep.includes(x.u)).length;G.pantry=all.filter(x=>G.keep.includes(x.u)).map(({u,id,life,day})=>({u,id,life,day}));G.coins+=lost*perk(G.up,'scrap');G.draw=[];G.gift=[];G.keep=null;G.drawn=false;G.phase='serve';Sun.goal=1;save();serveNext(true)}

// ─── 장사 ───
function serveNext(fresh){
 go('serve');sel={items:[],season:null,method:null};last=null;const s=$('.scene');
 if(!$('.seat'))s.insertAdjacentHTML('beforeend',G.guests.map((v,i)=>`<button class="seat come" style="animation-delay:${i*.14}s" data-a="who" data-i="${i}" aria-label="${guestOf(v).name}"><span class="wait">${guestOf(v).like.map(t=>ICO['t'+t]).join('')}</span>${folk(v.id,'calm',v.final)}</button>`).join(''));
 act=G.guests.findIndex(v=>!v.done);if(fresh)Snd.bell();const n=G.guests.filter(v=>v.done).length;Sun.goal=Math.max(Sun.goal,1+n);
 s.insertAdjacentHTML('beforeend','<div class="slots"></div>');order();layout();servePanel(true);
}
function order(text){$('.order')?.remove();const v=G.guests[act],g=guestOf(v),h=M.bond[v.id]||0;$('.scene').insertAdjacentHTML('beforeend',`<div class="order"><div class="who">${g.name} · ${v.final?'마지막 손님':g.job}${h?`<span class="hearts">${'♥'.repeat(h)}</span>`:''}</div><p>${text||g.say}</p>${text?'':`<div class="want">${wants(g)}</div>`}</div>`);$('.order').style.top=V.top+8+'px'}
const inst=u=>G.pantry.find(x=>x.u===u);
function current(){const items=sel.items.map(inst).filter(Boolean),season=sel.season?inst(sel.season):null;return{items,season,d:items.length&&sel.method?judge(items,season,sel.method,guestOf(G.guests[act]),G):null}}
const whyList=parts=>{const m=new Map();for(const p of parts)m.set(p.why,(m.get(p.why)||0)+p.v);return [...m].filter(x=>x[1])};
const makeable=()=>{const ids=G.pantry.map(x=>x.id);return RECIPES.filter(r=>knows(r.id)&&buildFrom(r)&&(r.method!=='oven'||G.ovenUsed<ovenOf(G)))};
function buildFrom(r){const used=[];for(const n of r.ing){const c=G.pantry.filter(x=>!used.includes(x)&&sub(n,x.id)>=0).sort((a,b)=>sub(n,a.id)-sub(n,b.id)||a.life-b.life)[0];if(!c)return null;used.push(c)}return used}
function outBar(){
 const {items,season,d}=current(),ids=[...items,...(season?[season]:[])].map(x=>x.id);let a='',w='',ok=false;
 if(!items.length){a='<div class="nm">재료 1~4개와 조리법을 골라요</div>';if(G.guests.filter(v=>!v.done).length>1)w='<div class="why"><span class="t">다른 손님을 누르면 그 손님부터 대접해요</span></div>'}
 else if(!d){w='<div class="why"></div>';const r=recipesWith(ids),k=r.find(x=>knows(x.id));a=`<div class="nm">${k?`${josa(k.name,'은','는')} ${METHODS[k.method].name}예요`:r.length?'이 재료로 되는 요리가 있어요':'조리법을 골라요'}</div>`}
 else{const lo=M.auto?finish(d,5):finish(d,-5),hi=M.auto?lo:finish(d,HAND),kn=d.match&&knows(d.match.rec.id),ov=sel.method==='oven'&&G.ovenUsed>=ovenOf(G);ok=!ov;
  a=`<div><div class="nm">${d.match&&!kn?'처음 보는 냄새예요<em class="q">새 요리</em>':d.name+(d.match?'<em>레시피</em>':'')}</div><div class="meter"><i style="width:${lo}%"></i><u style="left:${lo}%;width:${hi-lo}%"></u>${[40,60,75,90].map(x=>`<s style="left:${x}%"></s>`).join('')}</div></div>`;
  w=`<div class="why">${whyList(d.parts).sort((x,y)=>(x[1]>0)-(y[1]>0)||Math.abs(y[1])-Math.abs(x[1])).map(([t,v])=>`<span class="${v>0?'y':'x'}">${v>0?'+':''}${v} ${t}</span>`).join('')}</div>`;a+=`<div class="sc">${lo===hi?lo:lo+'~'+hi}<small>점</small></div>`}
 return `<div class="out">${a}${w}</div><div class="row"><button class="btn sm" data-a="clear" ${sel.items.length||sel.season||sel.method?'':'disabled'}>비우기</button><button class="btn sm" data-a="book">${ICO.book}수첩 ${makeable().length}</button><button class="btn go grow" data-a="cook" ${ok?'':'disabled'}>요리하기</button></div>`;
}
function servePanel(first){
 const g=guestOf(G.guests[act]),mains=G.pantry.filter(x=>!I[x.id].season),ses=G.pantry.filter(x=>I[x.id].season),key=(a,b)=>CATS.indexOf(I[a.id].cat)-CATS.indexOf(I[b.id].cat)||I[b.id].r-I[a.id].r||a.u-b.u;mains.sort(key);ses.sort(key);
 const scr=$('.fridge')?.scrollTop||0;
 P$(`<div class="hob">${MIDS.map(m=>`<button class="${sel.method===m?'on':''}" data-a="method" data-m="${m}" ${m==='oven'&&G.ovenUsed>=ovenOf(G)?'disabled':''}><canvas width="126" height="102" data-w="${m}"></canvas>${METHODS[m].name}${m==='oven'?`<small>${ovenOf(G)-G.ovenUsed}</small>`:''}</button>`).join('')}</div>
 <div class="fridge"><div class="grid"><div class="sub"><span>냉장고 ${G.pantry.length}</span><span class="goal ${G.goalDone?'ok':''}">${G.goalDone?'목표 달성! 개조권 +1':'목표 · '+GOALS[G.goal].text}</span></div>${mains.length<2?'<button class="btn sm" style="grid-column:1/-1" data-a="borrow">옆집에서 쌀과 달걀 빌리기</button>':''}${mains.map(x=>cell(x,{sel:sel.items.includes(x.u),guest:g,method:sel.method})).join('')}${ses.length?`<div class="sub"><span>양념 (하나만)</span></div>${ses.map(x=>cell(x,{sel:sel.season===x.u,guest:g})).join('')}`:''}</div></div>${outBar()}`);
 shelves(first?0:scr);$$('.hob canvas').forEach(c=>{const x=c.getContext('2d'),m=c.dataset.w;x.translate(63,m==='mix'||m==='boil'?40:46);WARE[m](x,42,'back',{broth:[236,170,90]});WARE[m](x,42,'front',{})});
 slots();
}
function slots(){const e=$('.slots');if(!e)return;const h=[0,1,2,3].map(i=>{const x=sel.items[i]&&inst(sel.items[i]);return `<button class="slot" data-a="pick" data-u="${x?x.u:''}" aria-label="접시 ${i+1}">${x?food(x.id):''}</button>`}).join('')+`<button class="slot se" data-a="pick" data-u="${sel.season||''}" aria-label="양념 자리">${sel.season?food(inst(sel.season).id):'<em>양념</em>'}</button>`;if(e.dataset.h!==h){const old=[...e.querySelectorAll('.slot')].map(x=>x.dataset.u);e.dataset.h=h;e.innerHTML=h;[...e.querySelectorAll('.slot')].forEach((x,i)=>{if(old[i]===x.dataset.u){const s=x.querySelector('svg');if(s)s.style.animation='none'}})}}
function pickIt(u){const x=inst(u);if(!x)return;if(I[x.id].season)sel.season=sel.season===u?null:u;else{const i=sel.items.indexOf(u);if(i>=0)sel.items.splice(i,1);else if(sel.items.length<4)sel.items.push(u);else return}Snd.tap();servePanel()}
function useRecipe(id){const r=RID[id],b=buildFrom(r);if(!b)return;const s=b.find(x=>I[x.id].season);sel={items:b.filter(x=>!I[x.id].season).map(x=>x.u),season:s?s.u:null,method:r.method};closeSheet();servePanel()}

// ─── 조리 ───
function cook(){
 const {items,season,d}=current();if(!d||busy)return;const ids=d.ids,b=beats(ids,d.method),lead=.9;go('cook');
 Stage.start(d.method,ids,V.W/2,V.cy+V.dh*.3,V.R);Snd.sizzle(d.method);
 beat={d,uids:[...items,...(season?[season]:[])].map(x=>x.u),marks:b.marks.map(m=>({...m,at:m.at+lead,q:null})),t0:performance.now(),rs:[],ease:perk(G.up,'ease')};
 P$(`<div class="head"><b>${d.match&&!knows(d.match.rec.id)?'새 요리':d.name}</b><span class="goal">${M.auto?'알아서 넣는 중':'고리에 들어올 때 톡!'}</span></div><button class="beat" data-a="" aria-label="재료 넣기"><span class="rail"></span><span class="ring"></span>${beat.marks.map((m,i)=>`<span class="note ${m.id?'':'end'}" data-n="${i}">${m.id?food(m.id):'불 끄기'}</span>`).join('')}</button>`);
 layout();Object.assign(Stage,{x:V.W/2,y:V.cy+V.dh*.3,R:V.R});beat.notes=$$('.note');beat.w=$('.beat').offsetWidth;G.guests.forEach((v,i)=>{if(!v.done)mood(i,'calm')});seats();
}
function tickBeat(now){
 if(!beat)return;const t=(now-beat.t0)/1000,sp=Math.max(170,beat.w*.32);
 beat.marks.forEach((m,i)=>{const e=beat.notes[i];if(m.q===null)e.style.transform=`translateX(${(m.at-t)*sp}px)`;if(m.q===null&&(M.auto?t>=m.at:t>m.at+WIN[1]*(1+beat.ease)+.03))strike(m,i,M.auto?1:0)});
}
function tapBeat(){if(!beat||M.auto)return;const t=(performance.now()-beat.t0)/1000,i=beat.marks.findIndex(m=>m.q===null),m=beat.marks[i];if(!m||m.at-t>.42)return;strike(m,i,rate(t-m.at,beat.ease),t-m.at)}
function strike(m,i,q,dt=1){
 m.q=q;beat.rs.push(q);const e=beat.notes[i],r=$('.ring');r.classList.remove('hit');void r.offsetWidth;r.classList.add('hit');
 e.animate(m.id?[{opacity:1},{transform:'translate(0,-190px) scale(.4)',opacity:0}]:[{transform:'scale(1)'},{transform:'scale(1.4)',opacity:0}],{duration:M.calm?10:230,fill:'forwards'});
 Stage.say(q===2?'딱 좋아!':q===1?'좋아':dt<0?'일러요':'늦었어요',q);Snd.hit(q);if(navigator.vibrate&&q&&!M.calm)navigator.vibrate(q===2?18:8);
 if(m.id)Stage.drop(m.id,q);else Stage.puff(q);if(beat.marks.every(x=>x.q!==null)){const b=beat;beat=null;setTimeout(()=>plate(b),M.calm?20:430)}
}
function plate(b){
 Snd.hush();const v=G.guests[act],hand=handOf(b.rs),score=finish(b.d,hand),h0=M.bond[v.id]||0,rec=b.d.match?.rec.id,isNew=rec&&!M.known[rec],r=serve(G,v,b.d,score,h0);
 G.pantry=G.pantry.filter(x=>!b.uids.includes(x.u));if(b.d.method==='oven')G.ovenUsed++;
 if(rec){const k=M.known[rec]||{best:0,n:0};M.known[rec]={best:Math.max(k.best,score),n:k.n+1};if(isNew)G.stat.fresh.push(rec)}
 let memo=null;if(score>=75){M.bond[v.id]=Math.min(5,h0+1);const g=guestOf(v),un=RECIPES.filter(x=>!knows(x.id)&&!x.ing.some(i=>g.ban.includes(I[i].cat))),fit=un.filter(x=>x.ing.some(i=>g.fav.includes(I[i].cat)));memo=pick(fit.length?fit:un)||null;if(memo)M.memo.push(memo.id)}
 M.best=Math.max(M.best,score);saveM();save();
 last={ids:b.d.ids,method:b.d.method,form:b.d.match?.rec.form||'',name:b.d.name,score,hand,r,memo,isNew,parts:b.d.parts,t0:performance.now(),up:score>=75&&h0<5,best:b.rs.filter(q=>q===2).length};review();
}
const LINES=[
 [['이 골목에 이런 집이 있었네요…!','눈물 날 것 같아요. 최고예요.'],['딱 제 입맛이에요. 또 올게요!','와, 바로 이 맛이에요.'],['맛있어요. 잘 먹었습니다.','든든하네요, 좋아요.'],['음… 나쁘지 않아요.','뭔가 하나 빠진 느낌이에요.'],['저… 물 한 잔만 주세요.','오늘은 좀 힘드셨나 봐요.']],
 [['이거 뭐야, 미쳤다!','말 시키지 마. 먹는 중이야.'],['캬, 이거지!','한 그릇 더 되나?'],['오, 괜찮은데?','응, 맛있어.'],['흠. 그냥 그래.','배는 차네.'],['…이거 먹어도 되는 거 맞지?','다음엔 다른 걸로 부탁해.']],
 [['허허, 오래 살고 볼 일이군!','이 접시는 기억해 두겠네.'],['내 취향을 정확히 읽었군.','훌륭하네. 균형이 살아 있어.'],['잘 먹었네. 무난하고 좋아.','괜찮은 솜씨야.'],['맛의 중심이 흐릿하군.','조금 더 고민해 보게.'],['이건… 할 말을 잃었네.','재료가 아깝군.']]
];
const TONE={raccoon:0,rabbit:0,penguin:0,goat:0,squirrel:0,tortoise:2,owl:2};
async function review(){
 go('review');const v=G.guests[act],L=last,tier=L.score>=90?0:L.score>=75?1:L.score>=60?2:L.score>=40?3:4,done=G.guests.every(x=>x.done);
 order('…');layout();mood(act,'eat');
 P$(`<div class="card rate"><div class="big"><div class="num">0</div><div class="grow"><h2>${L.name}</h2><span>${L.isNew?'<b style="color:#6a45b8">새 레시피를 찾았어요!</b>':'먹어 보는 중…'}</span></div></div><div class="list"></div><div class="gain"></div></div><div class="row"><button class="btn go grow" data-a="next" disabled>${done?'가게 닫기':'다음 손님'}</button></div>`);
 for(let i=0;i<3;i++){await wait(420);if(mode!=='review'||last!==L)return;Snd.noise(.05,2400,2,.12)}
 const why=[...whyList(L.parts),['손맛',L.hand]].filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),num=$('.num'),box=$('.list');let sum=0;
 for(const [t,x] of why){if(last!==L||mode!=='review')return;sum+=x;num.textContent=clamp(sum,0,100);box.insertAdjacentHTML('beforeend',`<span class="${x>0?'y':'x'}">${x>0?'+':''}${x} ${t}</span>`);Snd.tick();await wait(130)}
 if(last!==L||mode!=='review')return;num.textContent=L.score;if(L.score>=90)num.classList.add('top');Snd.good(L.score);mood(act,['wow','joy','joy','meh','bad'][tier]);order(pick(LINES[TONE[v.id]??1][tier]));$('.rate .big span').innerHTML=`<b>${gradeOf(L.score)}</b>${L.isNew?' · <b style="color:#6a45b8">새 레시피!</b>':''}`;
 $('.gain').innerHTML=`<span>받은 돈<b>+${L.r.pay}코인</b></span><span>명성<b>${L.r.rep>=0?'+':''}${L.r.rep}</b></span>${L.r.goal?'<span>목표 달성<b>개조권 +1</b></span>':''}${L.up?`<span>단골<b style="color:#e4477a">${'♥'.repeat(M.bond[v.id])}</b></span>`:''}`;
 if(L.memo){$('.order').insertAdjacentHTML('beforeend','<div class="memo"></div>');const m=$('.memo');m.append(dishCanvas(recDish(L.memo),58));m.insertAdjacentHTML('beforeend',`<span><b>${L.memo.name}</b><br>${L.memo.ing.map(i=>I[i].name).join(', ')} · ${METHODS[L.memo.method].name}</span>`)}
 coins(Math.min(10,Math.ceil(L.r.pay/14)));setTimeout(hud,420);$('[data-a=next]').disabled=false;
}
function coins(n){if(M.calm)return;const h=$('.hud .m').getBoundingClientRect();for(let i=0;i<n;i++){const e=document.createElement('i');e.className='coin';e.style.left=V.x+V.W/2-11+'px';e.style.top=V.y+V.cy-30+'px';document.body.append(e);const dx=h.left+40-(V.x+V.W/2),dy=h.top+16-(V.y+V.cy-30),sx=(Math.random()-.5)*150,sy=-40-Math.random()*70;e.animate([{transform:'translate(0,0) scale(.4)'},{transform:`translate(${sx}px,${sy}px) scale(1.1)`,offset:.35},{transform:`translate(${dx}px,${dy}px) scale(.6)`}],{duration:620+i*45,delay:i*30,easing:'cubic-bezier(.4,0,.7,1)',fill:'backwards'}).finished.then(()=>{e.remove();if(i%2===0)Snd.coin()},()=>e.remove())}}

// ─── 밤 ───
function night(){
 go('night');Sun.goal=3;
 if(G.nightOf!==G.day){G.nightOf=G.day;G.phase='night';G.tok++;dusk(G);G.rent=RENTS[G.day]?rentOf(G.day):0;G.short=G.rent>G.coins;if(!G.short)G.coins-=G.rent;save();hud();if(G.rent)Snd.coin()}
 if(G.short||G.day>=10){layout();nightPanel();result(!G.short);return}
 nightPanel();layout();
}
function nightPanel(){
 const nx=EID[G.nextEvent]||EVENTS[0],scr=$('.eve')?.scrollTop||0;
 P$(`<div class="eve"><div class="card"><div class="row"><h2 class="grow" style="font:400 22px/1.1 Dohyeon">${G.day}일째 장사 끝</h2><b>+${G.log.reduce((a,l)=>a+l.pay,0)}코인</b></div><div class="three" style="margin-top:8px">${G.log.map((l,i)=>`<div data-d="${i}"><b>${l.score}점</b><br>${l.name}</div>`).join('')}</div>${G.rent&&!G.short?`<p style="margin-top:8px;font-weight:700">임대료 ${G.rent}코인을 냈어요. 남은 돈 ${G.coins}코인.</p>`:''}${G.spoiled?.length?`<p style="margin-top:6px;font-size:13px;color:var(--bad)">상해서 버렸어요: ${G.spoiled.map(x=>I[x.id].name).join(', ')}</p>`:''}</div>
 ${G.day<10?`<div class="news"><b>내일 · ${nx.name}</b> ${nx.desc}${perk(G.up,'memo')?`<br><b>예약 손님</b> ${G.next.map(v=>GUESTS[v.id].name).join(', ')}`:''}</div>
 <div class="head"><b>가게 고치기</b><span class="goal">개조권 ${ICO.tok} ${G.tok}장</span></div><div class="ups">${Object.entries(UPGRADES).filter(([id,u])=>!G.up.includes(id)&&(!u.need||G.up.includes(u.need))).sort((a,b)=>a[1].cost-b[1].cost).map(([id,u])=>`<button class="up" data-a="up" data-id="${id}" ${G.tok<u.cost?'disabled':''}><b>${u.name}</b><i>${ICO.tok+u.cost}</i><p>${u.desc}</p></button>`).join('')}</div>`:''}</div>${G.day<10&&!G.short?`<div class="row"><button class="btn go grow" data-a="morrow">다음 날</button></div>`:''}`);
 $$('[data-d]').forEach(e=>e.prepend(dishCanvas(G.log[+e.dataset.d],104)));const n=$('.eve');if(n)n.scrollTop=scr;
}
function morrow(){if(G.day>=10)return;G.day++;dawn(G);Sun.goal=Sun.cur>2?4.2:.2;save();draw()}
function result(win){
 const c=G.coins,g=win?(c>=1300?'S':c>=800?'A':c>=350?'B':'C'):'',st=G.stat;if(!G.over){G.over=true;if(win){M.wins++;if(M.tier===M.maxTier&&M.maxTier<5)M.maxTier++}saveM();try{localStorage.removeItem(SK)}catch(e){}}
 win?Snd.win():Snd.lose();
 open_(`<div class="res">${win?`<div class="g">${g}</div><h2>가게를 지켰어요</h2><p>임대료를 다 내고 ${c.toLocaleString()}코인이 남았어요.</p>`:`<h2 style="margin:10px 0">${G.day}일째, 문을 닫았어요</h2><p>임대료 ${G.rent}코인 중 ${G.rent-c}코인이 모자랐어요.<br>찾은 레시피와 단골은 그대로 남아요.</p>`}<div class="gain" style="margin:14px 0;text-align:left"><span>낸 요리<b>${st.dishes}접시</b></span><span>최고 점수<b>${st.best}점</b></span><span>걸작<b>${st.master}개</b></span><span>새 레시피<b>${st.fresh.length}개</b></span></div>${win&&M.maxTier>G.tier?`<p style="margin-bottom:12px"><b>임대료 ${G.tier+1}단계</b>가 열렸어요.</p>`:''}<div class="row"><button class="btn grow" data-a="home">처음 화면</button><button class="btn go grow" data-a="again">다시 열기</button></div></div>`,'fit',true);
}

// ─── 수첩과 설정 ───
function open_(html,cls='',lock=false){closeSheet();const v=document.createElement('div');v.className='veil';v.dataset.lock=lock?1:'';v.innerHTML=`<div class="sheet ${cls}">${html}</div>`;$('#app').append(v);sheet=v}
function closeSheet(){sheet?.remove();sheet=null}
let tab='rec',filt='';
function book(t){
 if(t)tab=t;else tab=mode==='serve'?'now':tab==='now'?'rec':tab;const nk=RECIPES.filter(r=>knows(r.id)).length;
 open_(`<div class="top"><h2>수첩</h2><button class="btn sm" data-a="close">닫기</button></div><div class="tabs">${mode==='serve'?`<button class="${tab==='now'?'on':''}" data-a="tab" data-t="now">지금 되는 요리 ${makeable().length}</button>`:''}<button class="${tab==='rec'?'on':''}" data-a="tab" data-t="rec">레시피 ${nk}/${RECIPES.length}</button><button class="${tab==='ing'?'on':''}" data-a="tab" data-t="ing">재료 ${Object.keys(M.seen).filter(i=>I[i]).length}/${Object.keys(I).length}</button><button class="${tab==='folk'?'on':''}" data-a="tab" data-t="folk">단골</button></div>${tab==='rec'?`<div class="tabs"><button class="${filt?'':'on'}" data-a="filt" data-m="">전체</button>${MIDS.map(m=>`<button class="${filt===m?'on':''}" data-a="filt" data-m="${m}">${METHODS[m].name}</button>`).join('')}</div>`:''}<div class="scroll"></div>`);
 const box=$('.sheet .scroll');
 if(tab==='now'||tab==='rec'){const list=tab==='now'?makeable():RECIPES.filter(r=>!filt||r.method===filt).sort((a,b)=>knows(b.id)-knows(a.id)),have=new Set((G?.pantry||[]).map(x=>x.id));
  box.innerHTML=list.length?`<div class="recs">${list.map(r=>{const k=knows(r.id),m=M.known[r.id];return k?`<${tab==='now'?'button data-a="use"':'div'} class="rec" data-r="${r.id}"><b>${r.name}</b><span class="ig">${r.ing.map(i=>food(i)).join('')}</span><span>${METHODS[r.method].name}</span><span class="st">${m?`최고 ${m.best}점`:'아직 안 해 봤어요'}</span></${tab==='now'?'button':'div'}>`:`<div class="rec un" data-r="${r.id}"><b>???</b><span>${METHODS[r.method].name}, 재료 ${r.ing.length}개</span></div>`}).join('')}</div>`:'<p style="padding:20px 8px">지금 재료로 되는 아는 요리가 없어요. 재료를 직접 섞어 보면 새 요리를 찾을 수 있어요.</p>';
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);e.target.prepend(dishCanvas(recDish(RID[e.target.dataset.r]),112))}}),{root:box,rootMargin:'200px'});box.querySelectorAll('[data-r]').forEach(e=>io.observe(e));
 }else if(tab==='ing')box.innerHTML=`<div class="ings">${Object.values(I).sort((a,b)=>CATS.indexOf(a.cat)-CATS.indexOf(b.cat)||a.r-b.r).map(d=>M.seen[d.id]||STAPLES.flat().includes(d.id)?`<div class="ing">${food(d.id)}<b>${d.name}</b>${pips(d.taste)}${d.cat}${d.season?' (양념)':''} · ${RARE[d.r]}<br>${d.tex.map(t=>TEX[t]).join(', ')||'식감 없음'}<br>${d.methods.length===7?'모든 조리법':d.methods.map(m=>METHODS[m].name).join('·')}<br>${d.shelf}일 보관${d.traits.map(t=>`<br><span class="tr">${sayCond(t.when)} ${t.v?(t.v>0?'+':'')+t.v+'점':'+'+t.coin+'코인'}</span>`).join('')}</div>`:`<div class="ing un">${food(d.id)}<b>???</b>${d.cat}</div>`).join('')}</div>`;
 else box.innerHTML=`<div class="folks">${Object.entries(GUESTS).map(([id,g])=>`<div class="fk">${headOf(id)}<div><b>${g.name}</b> <span class="hearts">${'♥'.repeat(M.bond[id]||0)}</span><br>${g.job}${g.rep?`<br>명성 ${g.rep}부터 와요`:''}</div><div class="want" style="grid-column:1/-1">${wants(g)}</div></div>`).join('')}</div>`;
}
function menu(){open_(`<div class="top"><h2>설정</h2><button class="btn sm" data-a="close">닫기</button></div><label class="set"><span>소리</span><input type="range" min="0" max="1" step=".05" value="${M.vol}" id="vol" aria-label="소리 크기"></label><div class="set"><span>알아서 조리하기<small>타이밍을 안 맞춰도 손맛 +5를 받아요.</small></span><button class="sw ${M.auto?'on':''}" data-a="sw" data-k="auto" aria-label="알아서 조리하기" aria-pressed="${M.auto}"></button></div><div class="set"><span>움직임 줄이기</span><button class="sw ${M.calm?'on':''}" data-a="sw" data-k="calm" aria-label="움직임 줄이기" aria-pressed="${M.calm}"></button></div><div class="row" style="margin-top:6px"><button class="btn sm grow" data-a="wipe">기록 지우기</button>${mode!=='title'?`<button class="btn sm go grow" data-a="home">저장하고 나가기</button>`:''}</div>`,'fit');$('#vol').oninput=e=>{M.vol=+e.target.value;saveM();Snd.tap()}}

// ─── 누르기 ───
const ACT={
 new(){try{localStorage.removeItem(SK)}catch(e){}begin()},again(){closeSheet();begin()},resume,home(){closeSheet();if(beat){beat=null}title()},tier(){M.tier=M.tier%M.maxTier+1;saveM();title()},
 crank,open:e=>{if(!busy)openOne(+e.dataset.u)},openall:openAll,reroll,opendoor:openDoor,
 keep(e){const u=+e.dataset.u;if(!G.draw.every(x=>x.open)||busy)return;const i=G.keep.indexOf(u);if(i>=0)G.keep.splice(i,1);else if(G.keep.length>=capOf(G)){$('[data-a=opendoor] small')?.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:90,iterations:3});return}else G.keep.push(u);Snd.tap();save();drawPanel()},
 who(e){const i=+e.dataset.i;if(mode!=='serve'||G.guests[i].done||i===act)return;act=i;Snd.tap();order();layout();servePanel()},
 pick(e){if(mode==='serve'&&e.dataset.u)pickIt(+e.dataset.u)},method(e){sel.method=sel.method===e.dataset.m?null:e.dataset.m;Snd.tap();servePanel()},clear(){sel={items:[],season:null,method:null};servePanel()},cook,
 borrow(){for(const id of ['rice','egg'])G.pantry.push(mk(id,G.day));Snd.plop();save();servePanel()},
 next(){if(mode!=='review')return;G.guests.every(v=>v.done)?night():serveNext()},
 up(e){const id=e.dataset.id,u=UPGRADES[id];if(G.up.includes(id)||G.tok<u.cost)return;G.tok-=u.cost;G.up.push(id);if(u.reroll)G.free+=0;Snd.coin();save();nightPanel()},morrow,
 book(){book()},tab(e){book(e.dataset.t)},filt(e){filt=e.dataset.m;book('rec')},use(e){useRecipe(e.dataset.r)},menu,close(){closeSheet()},
 sw(e){const k=e.dataset.k;M[k]=!M[k];e.classList.toggle('on',M[k]);e.setAttribute('aria-pressed',M[k]);saveM();layout()},
 wipe(e){if(!e.dataset.y){e.dataset.y=1;e.textContent='한 번 더 누르면 다 지워요';return}try{for(const k of [SK,MK,OLD])localStorage.removeItem(k)}catch(x){}location.reload()}
};
addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){if(!b.disabled&&b.dataset.a)ACT[b.dataset.a]?.(b)}else if(e.target.classList.contains('veil')&&!e.target.dataset.lock)closeSheet()});
addEventListener('pointerdown',e=>{Snd.on();if(mode==='cook'&&!e.target.closest('.hud,.veil')){e.preventDefault();tapBeat()}});
addEventListener('keydown',e=>{if(mode==='cook'&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();if(!e.repeat)tapBeat()}else if(e.key==='Escape')sheet?(sheet.dataset.lock||closeSheet()):mode!=='title'&&menu()});
addEventListener('resize',()=>{layout();shelves();if(beat){beat.w=$('.beat').offsetWidth;Object.assign(Stage,{x:V.W/2,y:V.cy+V.dh*.3,R:V.R})}});
let hid=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=performance.now();Snd.hush()}else if(beat){beat.t0+=performance.now()-hid;Snd.sizzle(beat.d.method)}});
document.body.insertAdjacentHTML('afterbegin',DEFS);
Machine.init();title();requestAnimationFrame(frame);
document.fonts?.ready.then(layout);
window.CK={get G(){return G},get M(){return M},get mode(){return mode},get beat(){return beat},Sun,ACT,judge,finish,RECIPES,I,GUESTS,saveM,tapBeat};
