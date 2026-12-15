/* 회귀 검사: 같은 시드로 같은 장면을 돌려 게임 상태와 화면 픽셀의 해시를 적고, 기준 파일과 비교한다.
 * 동작을 바꾸지 않아야 하는 작업(구조 정리·성능 개선)의 앞뒤를 비교할 때 쓴다.
 *   기준 만들기: git stash 등으로 바꾸기 전 코드에서  node swingby/tools/regress.mjs base.json
 *   비교하기:    바꾼 뒤                           node swingby/tools/regress.mjs after.json base.json
 * Playwright(Chromium)가 필요하다(npm i -D playwright 또는 전역 설치). 장면 수 ~50, 몇 분 걸린다.
 * 결정성: Math.random 시드 고정, 시간(performance.now·Date.now)·타이머·오디오·rAF 를 막고, 폰트 로딩을 기다리고,
 * 창이 가려질 때의 자동 일시정지를 막는다. 같은 코드로 두 번 돌리면 결과가 같아야 한다(다르면 새 비결정 요소가 생긴 것).
 * 화면 구석의 빌드 번호(stamp.mjs)도 픽셀에 들어가므로, 비교는 stamp 하기 전 상태끼리 한다. */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [OUT, BASE] = process.argv.slice(2);
if (!OUT) { console.log('usage: node swingby/tools/regress.mjs OUT.json [BASE.json]'); process.exit(1); }
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = await import('playwright')); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(ok => server.listen(0, ok));
const URL0 = 'http://localhost:' + server.address().port + '/index.html';

function init(seed) {
  let a = seed >>> 0;
  Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.requestAnimationFrame = () => 0; performance.now = () => 0; Date.now = () => 0;
  window.setTimeout = () => 0; window.setInterval = () => 0; window.AudioContext = window.webkitAudioContext = undefined;
  const add = EventTarget.prototype.addEventListener;   // 자동 일시정지(blur·visibilitychange)를 막는다
  EventTarget.prototype.addEventListener = function (t, ...r) { if (t === 'blur' || t === 'visibilitychange') return; return add.call(this, t, ...r); };
  localStorage.clear(); localStorage.setItem('swingby_tuto', '3');
  window.__H = () => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 7) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  window.__S = () => { const G = window.__dbg.G, s = G.ship; return [G.st, G.score, G.hops, G.kills, Math.round(s.x), Math.round(s.y), G.boss ? G.boss.d.n + ':' + Math.round(G.boss.hp) + ':' + G.boss.state : '-', G.planets.length, G.haz.length].join('|'); };
}

const b = await chromium.launch();
// 장면 목록: 성도의 모든 스테이지 · 모든 보스(패턴 전부 강제) · 북극성 3회전 · 탈출 · 블랙쉽 · 지대 · 타이틀
const probe = await b.newPage(); await probe.goto(URL0); await probe.waitForFunction(() => window.__dbg);
const { ids, nb } = await probe.evaluate(async () => ({ ids: (await import('./js/data.js')).MAP.map(n => n.id), nb: window.__dbg.BOSSES.length }));
await probe.close();
const scenes = [];
for (const id of ids) scenes.push({ name: 'stage-' + id, url: '?stage=' + id, steps: [['sim', 30], ['h'], ['sim', 30], ['h'], ['sim', 30], ['h']] });
for (let bi = 0; bi < nb; bi++) scenes.push({ name: 'boss-' + bi, url: '?debug&boss=' + bi, steps: [['sim', 4], ['h'], ['pats'], ['sim', 6], ['h'], ['hp', .45], ['sim', 6], ['h'], ['sim', 6], ['h']] });
if (ids.includes('9')) scenes.push({ name: 'polaris', url: '?stage=9', steps: [['shield'], ['until', "G.boss&&G.boss.state==='fight'", 120], ['h'], ['hp', .5], ['until', '!G.boss', 60], ['sim', 5], ['h'], ['until', "G.boss&&G.boss.state==='fight'", 120], ['hp', .5], ['until', '!G.boss', 60], ['sim', 6], ['h'], ['sim', 6], ['h'], ['until', "G.boss&&G.boss.state==='fight'", 120], ['sim', 4], ['h']] });
scenes.push({ name: 'escape', url: '?escape', steps: [['sim', 8], ['h'], ['sim', 10], ['h']] });
scenes.push({ name: 'ops', url: '?ops', steps: [['sim', 20], ['h'], ['sim', 20], ['h'], ['sim', 20], ['h']] });
scenes.push({ name: 'zones', url: '?debug&zone=dune', steps: [['sim', 20], ['h']] });
scenes.push({ name: 'title', url: '', steps: [['h'], ['tap'], ['h']] });

const res = {};
for (const [i, sc] of scenes.entries()) {
  const p = await b.newPage({ viewport: { width: 360, height: 640 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(init, 1234 + i);
  await p.goto(URL0 + sc.url); await p.waitForFunction(() => window.__dbg); await p.evaluate(() => document.fonts.ready);
  const out = [];
  try {
    await p.evaluate(() => { const d = window.__dbg; for (let i = 0; i < 6 && d.G.st !== 'play'; i++) d.sim(.5, { draw: 5 }); });
    for (const st of sc.steps) {
      const r = await p.evaluate(st => {
        const d = window.__dbg, G = d.G;
        switch (st[0]) {
          case 'sim': d.sim(st[1], { draw: 6 }); return null;
          case 'h': d.draw(); return window.__S() + '#' + window.__H();
          case 'shield': d.set({ shield: 80 }); return null;
          case 'hp': if (G.boss) G.boss.hp = Math.ceil(G.boss.max * st[1]) + 1; return null;
          case 'pats': if (G.boss && G.boss.state === 'fight') { for (const k of G.boss.d.pat) d.atk(k, 1); d.turn(); d.sim(.5, { draw: 3 }); d.draw(); return window.__S() + '#' + window.__H(); } return 'nofight';
          case 'tap': d.tapDown(); d.tapUp(); d.sim(1, { nobot: true, draw: 5 }); return null;
          case 'until': { const f = new Function('G', 'return ' + st[1]); let t = 0; while (t < st[2] && !f(G)) { d.sim(.25, { draw: 6 }); t += .25; } return 't' + t; }
        }
      }, st);
      if (r != null) out.push(r);
    }
  } catch (e) { errs.push('EVAL ' + e.message.split('\n')[0]); }
  res[sc.name] = { out, errs: errs.slice(0, 5) };
  await p.close();
  process.stdout.write('\r' + (i + 1) + '/' + scenes.length + ' ' + sc.name.padEnd(12));
}
await b.close(); server.close();
fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
const bad = Object.entries(res).filter(([, v]) => v.errs.length);
console.log('\nscenes', scenes.length, 'errors', bad.length, bad.map(([k, v]) => '\n  ' + k + ': ' + v.errs[0]).join(''));
if (BASE) {
  const base = JSON.parse(fs.readFileSync(BASE, 'utf8')), diff = [];
  for (const k of new Set([...Object.keys(base), ...Object.keys(res)])) {
    const x = (base[k] || {}).out || [], y = (res[k] || {}).out || [];
    x.forEach((v, j) => { if (v !== y[j]) diff.push(k + '#' + j + (v.split('#')[0] === (y[j] || '').split('#')[0] ? ' (픽셀만)' : ' (상태)')); });
    if (y.length !== x.length) diff.push(k + ' 길이 ' + x.length + '→' + y.length);
  }
  console.log(diff.length ? '다름 ' + diff.length + ':\n  ' + diff.join('\n  ') : '기준과 같음');
  process.exitCode = diff.length || bad.length ? 1 : 0;
} else process.exitCode = bad.length ? 1 : 0;
