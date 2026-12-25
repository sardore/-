// ─── 규칙: 화면 없이 도는 순수 계산 ───
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
const sub=(need,got)=>need===got?0:(UPGRADE[need]||[]).indexOf(got)+1||-1;
const PAIRS=[[0,2,'새콤달콤'],[0,1,'단짠'],[3,4,'얼큰함'],[1,4,'깊은 맛']];
const perk=(up,k)=>up.reduce((a,id)=>a+(UPGRADES[id][k]||0),0);

// 재료 묶음이 레시피와 맞는지. 양념만 남는 건 괜찮아요.
function matchRecipe(rec,ids){
 let best=null;const used=ids.map(()=>false);
 (function walk(i,power,swaps){
  if(best&&power>=best.power)return;
  if(i===rec.ing.length){if(ids.every((id,k)=>used[k]||I[id].season))best={rec,power,swaps:[...swaps]};return}
  ids.forEach((id,k)=>{if(used[k])return;const l=sub(rec.ing[i],id);if(l<0)return;used[k]=true;swaps.push([rec.ing[i],id]);walk(i+1,power+l,swaps);swaps.pop();used[k]=false});
 })(0,0,[]);return best;
}
const findRecipe=(ids,method)=>RECIPES.filter(r=>r.method===method&&r.ing.length<=ids.length).map(r=>matchRecipe(r,ids)).filter(Boolean).sort((a,b)=>b.rec.ing.length-a.rec.ing.length||a.power-b.power)[0]||null;
const recipesWith=ids=>RECIPES.filter(r=>r.ing.length<=ids.length&&matchRecipe(r,ids));
function recipeName(m){let n=m.rec.name;const pre=[];for(const [a,b] of m.swaps)if(a!==b)n.includes(I[a].name)?n=n.replace(I[a].name,I[b].name):pre.push(I[b].name);return [...pre,n].join(' ')}
const SUFFIX={grill:'구이',fry:'튀김',boil:'탕',stir:'볶음',steam:'찜',mix:'무침',oven:'오븐구이'};
function freeName(ids,method,taste){const m=ids.filter(id=>!I[id].season).sort((a,b)=>I[b].q-I[a].q||I[b].sec-I[a].sec);const adj=['달콤한','짭짤한','새콤한','매콤한','진한'][taste.indexOf(Math.max(...taste))];return `${adj} ${[...new Set(m)].slice(0,2).map(i=>I[i].name).join(' ')} ${SUFFIX[method]}`}

const ageOf=(x,day)=>day-x.day;
const freshOf=(x,day)=>x.life<=1&&ageOf(x,day)>0?-1:ageOf(x,day)===0?1:0; // 1 갓 들어옴, 0 보통, -1 오늘까지

/* 한 접시의 점수. parts는 화면에 그대로 보여 주는 이유 목록이에요. (손맛은 조리 타이밍으로 따로 더해요) */
function judge(items,season,method,guest,g){
 const all=season?[...items,season]:items,ids=all.map(x=>x.id),defs=ids.map(id=>I[id]),M=METHODS[method];
 const taste=[0,1,2,3,4].map(i=>defs.reduce((a,d)=>a+d.taste[i],M.taste[i]));
 const tex=[...new Set([...defs.flatMap(d=>d.tex),...M.tex])],cats=[...new Set(defs.map(d=>d.cat))];
 const m=findRecipe(ids,method),ctx={method,cats,taste,tex,n:items.length,recipe:!!m,maxRarity:Math.max(...defs.map(d=>d.r)),guest};
 const parts=[],add=(k,v,why)=>{v=Math.round(v);if(v)parts.push({k,v,why})};
 const main=items.map(x=>I[x.id]);
 add('재료',main.reduce((a,d)=>a+d.q,0)/main.length*3+Math.min(6,defs.reduce((a,d)=>a+d.r,0)),'재료 품질');
 const fr=items.reduce((a,x)=>a+freshOf(x,g.day),0);add('신선',fr*2,fr>0?'갓 들어온 재료':'시든 재료');
 const ok=main.filter(d=>d.methods.includes(method)).length,no=main.length-ok;
 add('조리',ok*4,`${M.name}에 맞는 재료`);add('조리',no*-5,`${M.name}에 안 맞는 재료`);
 if(m)add('레시피',12+perk(g.up,'recipe'),'레시피대로');
 for(const t of guest.like)add('맛',Math.min(7,taste[t])*2,TASTE[t]);
 add('맛',taste[guest.hate]*-2,`${TASTE[guest.hate]} 싫어해요`);
 const pair=PAIRS.find(([a,b])=>taste[a]>=3&&taste[b]>=(b===2?2:3));if(pair)add('맛',5,pair[2]);
 const strong=taste.findIndex(v=>v>=11);if(strong>=0)add('맛',-8,`${TASTE[strong]}이 너무 강해요`);
 add('식감',tex.includes(guest.tex)?9:-3,tex.includes(guest.tex)?TEX[guest.tex]+' 식감':`${TEX[guest.tex]} 식감이 없어요`);
 const favs=defs.filter(d=>guest.fav.includes(d.cat));add('취향',Math.min(3,favs.length)*4,[...new Set(favs.map(d=>d.cat))].join('·')+' 좋아해요');
 const bad=guest.ban.filter(c=>cats.includes(c));if(bad.length)add('취향',-40,bad.join('·')+' 못 먹어요');
 for(const w of guest.wants||[])if(fits(w.when,ctx))add('취향',w.v,sayCond(w.when));
 for(const d of defs)for(const t of d.traits)if(t.v&&fits(t.when,{...ctx,self:d}))add('특성',t.v,d.name);
 const ev=EID[g.event];if(ev.bonus&&fits(ev.bonus.when,ctx))add('사건',ev.bonus.v,ev.name);
 const base=parts.reduce((a,p)=>a+p.v,0);
 return{parts,base,ctx,taste,tex,match:m,name:m?recipeName(m):freeName(ids,method,taste),method,ids};
}
const finish=(d,hand)=>clamp(d.base+hand,0,100);
const HAND=10; // 손맛 최고 점수
const handOf=rs=>Math.round(rs.reduce((a,r)=>a+(r===2?1:r===1?.5:-.5),0)/rs.length*HAND);

function payOf(d,score,guest,g,hearts=0){
 let c=score<20?0:score<40?8:22+(score-40)*1.5+Math.max(0,score-60)*.9;
 c=(c+g.rep*.18)*guest.pay;const x={...d.ctx,score},ev=EID[g.event];
 if(ev.pay&&fits(ev.pay.when,x))c*=ev.pay.x;
 if(score>=40)c+=perk(g.up,'tip')+hearts*3;
 for(const id of d.ids)for(const t of I[id].traits)if(t.coin&&fits(t.when,{...x,self:I[id]}))c+=t.coin;
 return Math.round(c);
}
const repOf=s=>s<20?-6:s<40?-3:s<60?0:s<75?2:s<90?4:7;
const capOf=g=>10+perk(g.up,'cap'),ovenOf=g=>2+perk(g.up,'oven');
const gradeOf=s=>GRADES.find(x=>s>=x[0])[1];

let UID=0;const mk=(id,day)=>({u:++UID,id,life:I[id].shelf,day});
function rollOne(g){
 const ev=EID[g.event],r=Math.random(),L=.03+(g.dry>=4?Math.min(.12,(g.dry-3)*.04):0)+(ev.legend||0),R=.13+g.rep/1000,U=.28+g.rep/1200;
 const q=r<L?3:r<L+R?2:r<L+R+U?1:0;let pool=Object.values(I).filter(x=>x.r===q);
 if(ev.odds&&Math.random()<.45){const p=pool.filter(x=>ev.odds.includes(x.cat));if(p.length)pool=p}
 return pick(pool).id;
}
function rollMany(g,n){
 const out=Array.from({length:n},()=>rollOne(g)),max=Math.max(1,Math.round(n*.23)),S=out.map((id,i)=>I[id].season?i:-1).filter(i=>i>=0);
 for(const i of S.slice(max))out[i]=pick(pick(STAPLES).filter(x=>!I[x].season));
 g.dry=out.some(id=>I[id].r===3)?0:g.dry+(n>=9?1:0);return out;
}
const rerollCost=(g,n)=>g.free>0?0:Math.ceil(n*6*(EID[g.event].cheap?.5:1));
function guestsFor(day,g){
 const reg=Object.keys(GUESTS).filter(id=>!GUESTS[id].rep||g.rep>=GUESTS[id].rep),ev=EID[g.nextEvent||g.event],out=[];
 while(out.length<3){let id=ev.guests&&Math.random()<.7?pick(ev.guests):pick(reg);if(!out.includes(id))out.push(id)}
 return out.map(id=>({id,done:false}));
}
function finaleFor(g){
 const u=g.stat.method,top=MIDS.reduce((a,b)=>(u[b]||0)>(u[a]||0)?b:a);
 const f=(top==='fry'||top==='grill')?FINALES[0]:!(u.oven||0)&&!(u.mix||0)?FINALES[1]:g.stat.fancy/Math.max(1,g.stat.used)>.45?FINALES[2]:FINALES[3];
 return{id:'owl',done:false,final:f.id};
}
const guestOf=v=>v.final?{...GUESTS.owl,name:'부엉이 평론가',fav:[],pay:1.9,...FINALES.find(f=>f.id===v.final)}:GUESTS[v.id];

function newRun(){return{v:2,day:1,coins:40,rep:20,tok:1,up:[],pantry:[],dry:0,event:'calm',nextEvent:null,free:1,guests:[],next:null,goal:null,goalDone:false,ovenUsed:0,log:[],phase:'draw',draw:[],stat:{method:{},used:0,fancy:0,dishes:0,best:0,master:0,goals:0,earned:0,fresh:[]}}}
function dawn(g){
 g.phase='draw';g.ovenUsed=0;g.log=[];g.goalDone=false;g.free=1+perk(g.up,'reroll');g.spoiled=[];
 g.event=g.nextEvent||'calm';g.nextEvent=g.day<9?pick(EVENTS.slice(1)).id:'calm';
 g.goal=g.day===1?1:(()=>{let i;do i=Math.floor(Math.random()*GOALS.length);while(i===g.goal);return i})();
 g.guests=g.next||(()=>{const e=g.nextEvent;g.nextEvent=null;const r=guestsFor(g.day,g);g.nextEvent=e;return r})();
 if(g.day===10)g.guests=[...g.guests.slice(0,2),finaleFor(g)];
 g.next=g.day<10?guestsFor(g.day+1,g):null;
 const st=[...STAPLES[(g.day-1)%STAPLES.length]];for(let i=0;i<perk(g.up,'staple')+(EID[g.event].staple||0);i++)st.push(pick(['rice','egg','noodles','tofu','onion','potato']));
 if(perk(g.up,'season'))st.push(pick(Object.values(I).filter(x=>x.season&&x.r<2)).id);
 g.gift=st.map(id=>mk(id,g.day));
 g.draw=rollMany(g,9).map(id=>({...mk(id,g.day),open:false}));
}
function dusk(g){ // 밤: 재료가 하루 늙어요
 const ev=EID[g.event],cold=perk(g.up,'cold')&&g.day%2===0;
 for(const x of g.pantry){if(!cold)x.life--;if(ev.age&&ev.age.includes(I[x.id].cat))x.life--}
 g.spoiled=g.pantry.filter(x=>x.life<=0);g.pantry=g.pantry.filter(x=>x.life>0);
}
function serve(g,v,dish,score,hearts){ // 접시를 낸 결과를 장부에 적어요
 const guest=guestOf(v),pay=payOf(dish,score,guest,g,hearts),rep=repOf(score),s=g.stat;
 g.coins+=pay;g.rep=clamp(g.rep+rep,0,100);v.done=true;v.score=score;v.pay=pay;
 const goal=!g.goalDone&&fits(GOALS[g.goal].when,{...dish.ctx,score});if(goal){g.goalDone=true;s.goals++;g.tok++}
 s.method[dish.method]=(s.method[dish.method]||0)+1;s.dishes++;s.used+=dish.ids.length;s.fancy+=dish.ids.filter(id=>I[id].r>0).length;s.best=Math.max(s.best,score);s.earned+=pay;if(score>=90)s.master++;
 g.log.push({id:v.id,name:dish.name,ids:dish.ids,method:dish.method,form:dish.match?.rec.form||'',score,pay});
 return{pay,rep,goal};
}
// 조리 박자: 오래 익는 것부터 넣고, 마지막에 불을 꺼요.
function beats(ids,method){
 const sp=METHODS[method].speed,b=ids.map((id,i)=>({i,id,t:I[id].sec*sp})).sort((a,b)=>b.t-a.t);
 let last=0;for(let k=b.length-1;k>=0;k--){b[k].t=Math.max(b[k].t*.82,last+.55);last=b[k].t}
 const total=b[0].t+1;return{total,marks:[...b.map(x=>({i:x.i,id:x.id,at:total-x.t})),{i:-1,id:null,at:total}]};
}
const WIN=[.1,.22];
const rate=(dt,ease=0)=>Math.abs(dt)<=WIN[0]*(1+ease)?2:Math.abs(dt)<=WIN[1]*(1+ease)?1:0;
