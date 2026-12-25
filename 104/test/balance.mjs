// 상대마다 네 가지 방식으로 3000판씩: 마구잡이 / 늘 참말 / 상식대로 / 버릇을 아는 사람
import {newDuel,trade,sellable,foeSell,foeJudge,HABITS,caught,maxCall,PENALTY} from '../src/engine.js';import {DUELS} from '../src/duels.js';
const R=Math.random,pick=a=>a[Math.floor(R()*a.length)];
const P={
 random:{sell:s=>{const g=pick(sellable(s,0));return[g,Math.min(maxCall(s),Math.floor(g.v)+Math.floor(R()*3))]},buy:s=>R()<.3&&s.chu[0].length?pick(s.chu[0]):null},
 honest:{sell:s=>{const g=pick(sellable(s,0));return[g,Math.floor(g.v)]},buy:()=>null},
 // 장부만 보고 상식대로: 없는 숫자면 달고, 큰 숫자를 가끔 단다. 한 냥쯤 얹는다.
 casual:{sell:s=>{const g=pick(sellable(s,0));const v=Math.floor(g.v);return[g,v<=3&&R()<.6?v+1:v]},buy:(s,n)=>{const im=!s.goods[1].some(g=>Math.floor(g.v)===n);if(!im&&!(n>=5&&R()<.35))return null;return s.chu[0].find(c=>c.v===n)||s.chu[0].find(c=>c.v===n-1)||null}},
 expert:{sell:s=>{let b,bs=-99;for(const g of sellable(s,0))for(let n=1;n<=maxCall(s);n++){const k=foeJudge(s,n);const d=k?(caught(s,g.w,n,k.w)?-n:n-g.v+PENALTY):n-g.v;const sc=d-(n>g.v&&!k?.0:0)+R()*.01;if(sc>bs){bs=sc;b=[g,n]}}return b},
  buy:(s,n)=>{let c=sellable(s,1).filter(g=>HABITS[s.cfg.habit].call(s,g)===n);if(s.cfg.habit==='duchil')c=[c.reduce((a,b)=>b.v>a.v?b:a)];const ev=k=>c.reduce((a,g)=>a+(k&&caught(s,g.w,n,k.w)?n:-(n-g.v)-(k?PENALTY:0)),0)/c.length;let b=null,bv=ev(null);for(const k of s.chu[0]){const v=ev(k);if(v>bv+.3){bv=v;b=k}}return b}}};
P.noFather={...P.expert,buy:(s,n)=>{const k=P.expert.buy(s,n);return k&&k.v===10?null:k}};
DUELS.forEach((cfg,i)=>{const out=[];for(const p of ['random','honest','casual','expert',...(i===9?['noFather']:[])]){let w=0,m=0;const N=3000;for(let t=0;t<N;t++){const s=newDuel(cfg,Array.from({length:40},()=>R()<.45));while(!s.over){if(s.seller===0){const[g,n]=P[p].sell(s);trade(s,g,n,foeJudge(s,n))}else{const{good,call}=foeSell(s);trade(s,good,call,P[p].buy(s,call))}}w+=s.over==='win';m+=s.money[0]}out.push(p+' '+(100*w/N).toFixed(0)+'% ('+(m/N).toFixed(1)+')')}console.log(i+1,cfg.foe,out.join(' | '))});