import {load} from './load.mjs';const L=load();const {I,RECIPES,judge,finish,payOf,serve,dawn,dusk,newRun,guestOf,capOf,ovenOf,rollMany,rerollCost,mk,matchRecipe,UPGRADES,RENTS,METHODS,MIDS,STARTERS}=L;
const mode=process.argv[2],N=+process.argv[3];const P=a=>a[Math.floor(Math.random()*a.length)];
const HANDV={rand:-1,novice:3,rec:5,plan:6,vet:8}[mode];
function build(rec,pan){const used=[];for(const n of rec.ing){const c=pan.filter(x=>!used.includes(x)&&(x.id===n||(({egg:['phoenixegg'],salt:['volcanosalt'],chili:['firechili'],mushroom:['truffle','moonmushroom'],truffle:['moonmushroom'],tomato:['startomato'],cheese:['snowcheese'],shrimp:['kingprawn'],milk:['cloudmilk'],cream:['cloudmilk'],smallfish:['salmon','goldtuna'],salmon:['goldtuna'],apple:['goldfruit'],peach:['goldfruit'],honey:['maplesyrup']})[n]||[]).includes(x.id)));if(!c.length)return null;c.sort((a,b)=>I[a.id].r-I[b.id].r);used.push(c[0])}const s=used.filter(x=>I[x.id].season);return s.length>1?null:{items:used.filter(x=>!I[x.id].season),season:s[0]||null,method:rec.method}}
function cands(g,v,known,free){const pan=g.pantry,out=[],gu=guestOf(v);for(const id of known){const b=build(L.RID[id],pan);if(b)out.push(b)}
 const mains=pan.filter(x=>!I[x.id].season),ss=[null,...pan.filter(x=>I[x.id].season)];for(let i=0;i<free&&mains.length;i++){const n=Math.min(mains.length,1+Math.floor(Math.random()*4));const it=[...mains].sort(()=>Math.random()-.5).slice(0,n);out.push({items:it,season:P(ss),method:P(MIDS)})}
 return out.filter(b=>b.method!=='oven'||g.ovenUsed<ovenOf(g)).map(b=>{const d=judge(b.items,b.season,b.method,gu,g);const s=finish(d,HANDV);return{...b,d,s,pay:payOf(d,s,gu,g,0)}}).sort((a,b)=>b.pay-a.pay)}
const dayC=Array(11).fill(0),dayN=Array(11).fill(0);let win=0,scores=[],rentFail={},coins=[],best=0,knownN=0,resto=[];const meth={};
for(let n=0;n<N;n++){const g=newRun();const known=new Set(mode==='vet'?RECIPES.map(r=>r.id):STARTERS);let ok=true;
 for(g.day=1;g.day<=10;g.day++){dawn(g);
  let all=[...g.pantry,...g.gift,...g.draw];const val=x=>I[x.id].q+(I[x.id].season?-1.5:0)+(x.life<=1?-.5:0)+Math.random()*(mode==='rand'?6:1);
  const cut=()=>{all.sort((a,b)=>val(b)-val(a));let s=0;const keep=[];for(const x of all){if(keep.length>=capOf(g))break;if(I[x.id].season&&++s>3)continue;keep.push(x)}return keep};
  if(['plan','vet'].includes(mode)){const weak=g.draw.filter(x=>I[x.id].q<=2);while(g.free>0&&weak.length){const nw=rollMany(g,weak.length);weak.forEach((x,i)=>{x.id=nw[i];x.life=I[x.id].shelf});g.free--}all=[...g.pantry,...g.gift,...g.draw]}
  g.pantry=cut();
  const todo=[...g.guests];
  while(todo.length){if(g.pantry.filter(x=>!I[x.id].season).length<2)g.pantry.push(mk('rice',g.day),mk('egg',g.day));
   let v,c;
   if(mode==='rand'){v=todo[0];c=P(cands(g,v,[],6))}
   else if(mode==='novice'){v=todo[0];const k=cands(g,v,known,0);c=k.length&&Math.random()<.7?P(k.slice(0,3)):cands(g,v,[],8)[0]}
   else if(mode==='rec'){v=todo[0];const k=cands(g,v,known,0);c=k[0]||cands(g,v,[],12)[0]}
   else{const cs=todo.map(v=>cands(g,v,known,70).slice(0,10));let bs=-1;const rec=(i,used,sum,pickd)=>{if(i===todo.length){if(sum>bs){bs=sum;c=pickd}return}rec(i+1,used,sum+15,[...pickd,null]);for(const q of cs[i]){const it=[...q.items,...(q.season?[q.season]:[])];if(it.some(x=>used.has(x)))continue;rec(i+1,new Set([...used,...it]),sum+q.pay,[...pickd,q])}};rec(0,new Set(),0,[]);let i=c.findIndex(x=>x);if(i<0){v=todo[0];c=cands(g,v,known,40)[0]}else{v=todo[i];c=c[i]}}
   todo.splice(todo.indexOf(v),1);const it=[...c.items,...(c.season?[c.season]:[])];g.pantry=g.pantry.filter(x=>!it.includes(x));if(c.method==='oven')g.ovenUsed++;
   const hearts=0;serve(g,v,c.d,c.s,hearts);scores.push(c.s);dayC[g.day]+=c.s;dayN[g.day]++;meth[c.method]=(meth[c.method]||0)+1;
   if(c.d.match)known.add(c.d.match.rec.id);if(c.s>=75){const u=RECIPES.filter(r=>!known.has(r.id));if(u.length)known.add(P(u).id)}}
  g.tok++;for(const id of ['shelf1','dial','board','supply','knife','shelf2','sign','rack','fridge','memo','oven','bin'])if(!g.up.includes(id)&&(!UPGRADES[id].need||g.up.includes(UPGRADES[id].need))&&g.tok>=UPGRADES[id].cost){g.tok-=UPGRADES[id].cost;g.up.push(id)}
  dusk(g);if(RENTS[g.day]){if(g.coins<RENTS[g.day]){ok=false;rentFail[g.day]=(rentFail[g.day]||0)+1;break}g.coins-=RENTS[g.day];if(g.day<10)resto.push(g.coins)}}
 if(ok){win++;coins.push(g.coins)}best+=g.stat.master;knownN+=known.size}
const av=a=>(a.reduce((x,y)=>x+y,0)/a.length||0);scores.sort((a,b)=>a-b);
console.log(mode.padEnd(6),`승률 ${(win/N*100).toFixed(0)}% 평균 ${av(scores).toFixed(0)} (10% ${scores[scores.length*.1|0]} 90% ${scores[scores.length*.9|0]} 100점 ${(scores.filter(s=>s>=100).length/scores.length*100).toFixed(0)}%) 날짜별 ${dayC.slice(1).map((s,i)=>(s/dayN[i+1]||0).toFixed(0)).join('/')} 폐업일 ${JSON.stringify(rentFail)} 남은코인 ${av(coins).toFixed(0)} 걸작 ${(best/N).toFixed(1)} 아는요리 ${(knownN/N).toFixed(0)}`,Object.entries(meth).map(([k,v])=>k+Math.round(v/scores.length*100)).join(' '));
