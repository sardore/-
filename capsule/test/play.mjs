// 처음부터 끝까지 실제 버튼으로 해 보기: node test/play.mjs <폭> <높이> <이름> [공짜돈]
import {chromium} from 'playwright';import fs from 'fs';fs.mkdirSync('out',{recursive:true});
const [w,h,n,gift]=[+process.argv[2],+process.argv[3],process.argv[4],+process.argv[5]||0];
const b=await chromium.launch(),p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(5000);let errs=0;p.on('pageerror',e=>{errs++;console.log(n,'ERR',e.message,(e.stack||'').split('\n')[1])});p.on('console',m=>m.type()==='error'&&console.log(n,'con',m.text()));
await p.addInitScript(()=>{for(const k of ['removeItem','clear']){const f=Storage.prototype[k];Storage.prototype[k]=function(...a){console.log('지움',k,a[0]);return f.apply(this,a)}}});p.on('console',m=>m.text().startsWith('지움')&&console.log(n,m.text()));
await p.goto((process.env.U||'file://'+process.cwd()+'/index.html'));await p.waitForTimeout(400);await p.evaluate(()=>{CK.M.calm=true;calmMax=2});
const S=k=>p.screenshot({path:`out/${n}_${k}.png`});const click=async s=>{await p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.disabled)throw Error('못 누름 '+s);e.click()},s)};
await S('title');await click('[data-a=new]');const log=[];
for(let d=1;d<=10;d++){
 await click('.btn[data-a=crank]');await p.waitForSelector('[data-a=openall]:not(:disabled)');await click('[data-a=openall]');await p.waitForSelector('[data-a=opendoor]');
 if(d%2&&await p.$('[data-a=reroll]:not(:disabled)')){await click('[data-a=reroll]');await p.waitForFunction(()=>!document.querySelector('.cap')&&document.querySelector('[data-a=opendoor]'));await p.waitForTimeout(60)}
 if(d===4||d===8)await S('draw'+d);
 await click('[data-a=opendoor]');
 for(let g=0;g<3;g++){
  if(await p.$('[data-a=borrow]'))await click('[data-a=borrow]');
  const pick=await p.evaluate(()=>{const G=CK.G,v=G.guests.find(x=>!x.done),gu=GUESTS[v.id],m=G.pantry.filter(x=>!CK.I[x.id].season),s=[null,...G.pantry.filter(x=>CK.I[x.id].season)];let best=null;const cs=[];for(let i=0;i<m.length;i++){cs.push([m[i]]);for(let j=i+1;j<m.length;j++){cs.push([m[i],m[j]]);for(let k=j+1;k<m.length;k++)cs.push([m[i],m[j],m[k]])}}for(const c of cs)for(const q of s)for(const me of MIDS){if(me==='oven'&&G.ovenUsed>=ovenOf(G))continue;const x=CK.finish(CK.judge(c,q,me,guestOf(v),G),5)-c.length*2-(q?2:0);if(!best||x>best.x)best={x,c:c.map(a=>a.u),q:q&&q.u,me}}return best});
  for(const u of pick.c)await click(`.cell[data-u="${u}"]`);if(pick.q)await click(`.cell[data-u="${pick.q}"]`);await click(`[data-m=${pick.me}]`);if((d===1&&g<1)||d===5||(d===10&&g===2))await S(`serve${d}${g}`);
  await click('[data-a=cook]');await p.waitForTimeout(80);
  for(let i=0;i<9;i++){const left=await p.evaluate(()=>{const b=CK.beat;if(!b)return 0;const m=b.marks.find(m=>m.q===null);if(!m)return 0;b.t0=performance.now()-m.at*1000;CK.tapBeat();return 1});if(!left)break;if(d===2&&i===2){await p.waitForTimeout(160);await S('cook'+g)}}
  await p.waitForSelector('[data-a=next]:not(:disabled)');if(d===3||(d===5&&g===0)){await p.waitForTimeout(500);await S(`rev${d}${g}`)}
  log.push(await p.evaluate(()=>+document.querySelector('.num').textContent));await click('[data-a=next]');await p.waitForTimeout(20);
 }
 await p.waitForTimeout(60);if(d===3||d===5){await p.waitForTimeout(900);await S('night'+d)}
 if(gift)await p.evaluate(g=>{CK.G.coins+=g},gift);
 if(d<10){for(let q=0;q<3;q++){const u=await p.$('.up:not(:disabled)');if(u)await u.click()}if(d===6){const st=await p.evaluate(()=>JSON.stringify([CK.mode,CK.G.coins,CK.G.rent,CK.G.short,Object.keys(localStorage)]));console.log(n,'6일',st);if(JSON.parse(st)[3])break;await p.reload();await p.waitForTimeout(200);await S('resume');console.log(n,'다시 연 뒤',await p.evaluate(()=>JSON.stringify([location.href.slice(0,20),Object.keys(localStorage)])));if(process.env.ONLY){await b.close();process.exit()}await p.evaluate(()=>{CK.M.calm=true;calmMax=2});await click('[data-a=resume]')}if(!(await p.$('[data-a=morrow]')))break;await click('[data-a=morrow]')}
}
await p.waitForTimeout(800);await S('end');const end=await p.evaluate(()=>({day:CK.G.day,coins:CK.G.coins,rep:CK.G.rep,up:CK.G.up.length,known:Object.keys(CK.M.known).length,memo:CK.M.memo.length}));
await click('[data-a=home]');for(const [t,k] of [['rec','book1'],['ing','book2'],['folk','book3']]){await click('[data-a=book]');await click(`[data-t=${t}]`);await p.waitForTimeout(250);await S(k);await click('[data-a=close]')}await click('.title [data-a=menu]');await S('menu');
console.log(n,JSON.stringify(end),'평균',Math.round(log.reduce((a,b)=>a+b)/log.length),'최저',Math.min(...log),'오류',errs);await b.close();
