import {chromium} from 'playwright';import fs from 'fs';fs.mkdirSync('out',{recursive:true});
const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('request',r=>/^https?:/.test(r.url())&&console.log('바깥 요청',r.url()));
await p.addInitScript(()=>{if(!localStorage.getItem('t')){localStorage.setItem('t',1);localStorage.setItem('capsuleKitchen_meta_v1',JSON.stringify({recipes:{[1]:{},egg_rice:{score:88}},ingredients:{beef:true},wins:3}));localStorage.setItem('capsuleKitchen_save_v2','{깨진')}});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(300);
console.log('예전 기록',await p.evaluate(()=>JSON.stringify([CK.M.known,CK.M.seen,CK.M.wins,mode])),'레시피 id 예',await p.evaluate(()=>RECIPES.slice(0,3).map(r=>r.id).join()));
await p.evaluate(()=>{CK.M.calm=true;CK.ACT.new();CK.G.day=3;CK.G.coins=30;CK.G.pantry=[];CK.G.gift=[];night()});await p.waitForTimeout(200);await p.screenshot({path:'out/fail.png'});console.log('폐업',await p.evaluate(()=>document.querySelector('.res h2').textContent+' / 저장 '+localStorage.getItem('capsuleKitchen_save_v2')));
await p.click('[data-a=again]');await p.waitForTimeout(150);console.log('다시',await p.evaluate(()=>[mode,CK.G.day,CK.G.coins]));
// 재료가 바닥났을 때
await p.evaluate(()=>{CK.G.draw=[];CK.G.gift=[];CK.G.keep=null;CK.G.pantry=[];CK.G.phase='serve';serveNext(true)});await p.waitForTimeout(100);await p.click('[data-a=borrow]');console.log('빌리기',await p.evaluate(()=>CK.G.pantry.length));
// 알아서 조리하기, 조리 중 나갔다 오기
await p.evaluate(()=>{CK.M.auto=true;pickIt(CK.G.pantry[0].u);ACT.method({dataset:{m:'grill'}});ACT.cook()});await p.waitForFunction(()=>mode==='review'&&!document.querySelector('[data-a=next]').disabled,{timeout:9000});console.log('자동 손맛',await p.evaluate(()=>last.hand));
await p.click('[data-a=next]');await p.evaluate(()=>{pickIt(CK.G.pantry[0].u);ACT.method({dataset:{m:'boil'}});ACT.cook();ACT.home()});await p.waitForTimeout(900);await p.click('[data-a=resume]');await p.waitForTimeout(200);console.log('조리 중 나갔다 이어하기',await p.evaluate(()=>[mode,CK.G.guests.filter(v=>v.done).length,CK.G.pantry.length]));
await b.close();
