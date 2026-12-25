import { Sim } from './sim.js';
import { CARD, SKILL, ALLY, BOSS, MOB, LAND, WAVES, SLOT, FIX, FW, WALL, HERO } from './data.js';
import { View, loadArt, icon, heroFrame, word } from './view.js';
import { play, unlock, toggle, isOn, music } from './sfx.js';
const $ = i => document.getElementById(i), V = new View($('c')), SAVE = 'yokai.run', BEST = 'yokai.best';
let G = null, paused = false, art = false, last = 0, slow = 0, slot = -1, seen = new Set(JSON.parse(localStorage.getItem('yokai.seen') || '[]')), ic = {}; const I = (n, w, h) => ic[n] ||= icon(n, w, h), H = (s, n = 2, d = 2) => { const c = word(s, n, '#fff2dc', d); return `<img class="w" src="${c.toDataURL()}" alt="${s}">`; };
const landOf = w => Math.floor((Math.max(1, w) - 1) / 5) % 4, best = () => +localStorage.getItem(BEST) || 0;

function fx(k, a, b, c, d, e) {
  switch (k) {
    case 'shot': play('shot'); break;
    case 'hit': if (d) { V.text(Math.round(c), a + (Math.random() - 0.5) * 22, b - 4 - Math.random() * 8, '#ffd23f', 1); V.burst(a, b, 5, ['#ffd23f', '#fff']); play('crit'); } else { V.burst(a, b, 2, ['#fff', '#ffe9b0'], 40); if (e === 'me') play('hit'); } break;
    case 'tink': V.burst(a, b, 2, '#bcd0d0', 45); play('armor'); break;
    case 'die': V.leave(a); V.play('fx_smoke', 32, a.x, a.y - 8, 18); if (b) V.coins(a.x, a.y, b); play('die'); if (b) play('coin'); break;
    case 'boom': V.play('fx_boom', 40, a, b - 4, 18); if (c > 24) V.many('fx_boom', 40, a, b - 4, c > 30 ? 5 : 2, c * 0.55, 18); V.shake = Math.max(V.shake, 3); play('boom'); break;
    case 'bolt': V.line(a + 6, V.oy, a, b, 'bolt'); V.line(a - 4, V.oy, a, b, 'bolt'); V.play('fx_bolt', 20, a, b - 6, 16); V.shake = Math.max(V.shake, 3); play('bolt'); break;
    case 'link': V.line(a, b, c, d, e); if (e === 'bolt') play('bolt'); break;
    case 'wall': V.shake = Math.max(V.shake, a > 10 ? 8 : 4); V.text('-' + a, b, WALL + 6, '#ff8b7a', a > 10 ? 2 : 1); V.burst(b, WALL + 6, a > 10 ? 14 : 6, ['#eccf9c', '#c79a72', '#8a5a48']); play('wall'); $('hud').classList.remove('hurt'); void $('hud').offsetWidth; $('hud').classList.add('hurt'); if (a > 10) navigator.vibrate?.(50); break;
    case 'eshot': play('eshot'); break; case 'pop': V.burst(a, b, 6, ['#ffb060', '#fff']); play('die'); break;
    case 'stun': V.text('기절!', a, HERO.y - 22, '#ffd23f', 2); V.shake = 6; play('stun'); navigator.vibrate?.(90); break;
    case 'dig': V.burst(a, b, 10, ['#a5765a', '#c79a72']); play('dig'); break; case 'dive': V.text('!', a, b - 18, '#ff8b7a', 2); play('jump'); break;
    case 'mend': V.text('+', a, b - 14, '#a5e887'); break; case 'spore': V.play('fx_ring', 32, a, b - 8, 12); V.many('fx_spark', 30, a, b - 8, 5, 26, 12); play('heal'); break;
    case 'hop': play('jump'); break; case 'land': V.shake = Math.max(V.shake, 5); V.play('fx_smoke', 32, a - 14, b - 4, 18); V.play('fx_smoke', 32, a + 14, b - 4, 18); play('wall'); break; case 'smoke': V.many('fx_smoke', 32, a, b - 22, 6, 16, 14); play('dig'); break;
    case 'break': V.text('기세를 꺾었다!', a, b - 40, '#ffd23f', 2); V.many('fx_spark', 30, a, b - 22, 7, 24, 12); play('crit'); play('power'); break;
    case 'breath': play('fire'); play('bigboom'); break; case 'warn': say(a); play('warn'); break;
    case 'skill': play({ fire: 'fire', ice: 'ice', bolt: 'power' }[a]); if (a === 'ice') for (const m of G.mobs) V.play('fx_snow', 32, m.x, m.y - 8, 12); break;
    case 'boss': banner(BOSS[a].n, '우두머리가 나타났다'); music('m_boss'); play('warn'); break;
    case 'bossdie': V.leave(a); V.shake = 14; V.coins(a.x, a.y, 10); play('bigboom'); break;
    case 'clear': play('clear'); music('m_home'); store(); setTimeout(() => G && G.phase === 'clear' && G.wave !== 20 && prep(a), 1100); if (G.wave !== 20) banner('막아 냈다', `보너스 금화 +${a}`); break;
    case 'win': banner('성문을 지켰다!'); play('win'); setTimeout(() => ending(true), 1900); break;
    case 'dead': V.shake = 16; for (let i = 0; i < 9; i++) setTimeout(() => { V.many('fx_boom', 40, 12 + i * 19, WALL + 18, 3, 14, 14); play('boom'); }, i * 90); music(null); play('lose'); localStorage.removeItem(SAVE); setTimeout(() => ending(false), 1500); break;
  }
}
const store = () => { localStorage.setItem(SAVE, JSON.stringify(G.save())); if (G.wave > best()) localStorage.setItem(BEST, G.wave); };
let bt, st; function banner(s, d = '') { const b = $('banner'); b.innerHTML = H(s); if (d) { const e = document.createElement('small'); e.textContent = d; b.append(e); } b.classList.add('on'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('on'), 1700); }
function say(s) { $('say').textContent = s; $('say').classList.add('on'); clearTimeout(st); st = setTimeout(() => $('say').classList.remove('on'), 2600); }

// ── 웨이브 시작
function fight() {
  $('prep').hidden = true; V.txt = []; G.go(); const w = G.wave, boss = !!G.queue[0]?.boss; $('hud').hidden = false; skills(); G.tx = G.x; if (!boss) { music(landOf(w) === 3 || landOf(w) === 2 ? 'm_night' : 'm_day'); banner(w % 5 === 1 && w <= 20 ? LAND[landOf(w)] : `${w}웨이브`, w % 5 === 1 && w <= 20 ? `${w}웨이브` : ''); }
  const sk = SKILL.find(s => s.from === w && w > 1); if (sk) say(`${sk.n} 두루마리를 얻었다. ${sk.t}`); else if (w === 1) say(matchMedia('(pointer:fine)').matches ? '마우스로 움직이세요. 표창은 저절로 나갑니다' : '화면을 좌우로 끌면 닌자가 움직입니다');
  else { const n = G.queue.map(q => q.k).find(k => k && MOB[k].t && !seen.has(k)); if (n) { seen.add(n); localStorage.setItem('yokai.seen', JSON.stringify([...seen])); say(`${MOB[n].n}: ${MOB[n].t}`); } }
}
// ── 정비 화면
function prep(bonus) {
  if (!G) return; slot = -1; $('hud').hidden = false; $('prep').hidden = false; drawPrep();
}
function drawPrep() {
  const g = G, el = $('prep'), top = el.firstElementChild?.scrollTop || 0; const nx = g.wave + 1, bn = WAVES[g.wave]?.[0]?.[0] === 'BOSS' ? BOSS[WAVES[g.wave][0][1]].n : '';
  el.innerHTML = `<div class="box"><div class="ttl"><h2>${g.wave ? g.wave + '웨이브를 막았다' : '전투 준비'}</h2><span class="gold"><i></i>${g.coin}</span></div>${g.cards ? `<p>강화를 하나 고르세요</p><div class="cards">${g.cards.map(k => { const C = CARD[k], l = g.lv[k]; return `<button class="card" data-k="${k}"><i style="background-image:url(${I(C.ic)})"></i><b>${C.n}</b><em>${C.max > 20 ? '' : '<s class="f"></s>'.repeat(l + 1) + '<s></s>'.repeat(C.max - l - 1)}</em><span>${C.d(l + 1)}</span></button>`; }).join('')}</div>` : `<p>성벽 동료</p><div class="slots">${g.ally.map((a, i) => `<button class="slot${slot === i ? ' sel' : ''}" data-s="${i}" aria-label="${i + 1}번 자리">${a ? `<img src="${I('f_' + a.k)}" alt=""><b>${ALLY[a.k].n}</b><em>${'<s></s>'.repeat(a.lv)}</em>` : '<b class="plus"></b><b>빈자리</b>'}</button>`).join('')}</div><div class="shop">${slot < 0 ? '<p class="dim">자리를 누르면 동료를 부르거나 키울 수 있어요</p>' : g.ally[slot] ? (g.price(slot) === null ? '<p class="dim">다 키운 동료입니다</p>' : `<button class="buy" data-b="up" ${g.price(slot) > g.coin ? 'disabled' : ''}><span>${ALLY[g.ally[slot].k].n} 키우기<small>공격력 ${g.ally[slot].lv === 1 ? '1.9배' : '1.7배'}</small></span><u>${g.price(slot)}</u></button>`) : Object.keys(ALLY).map(k => `<button class="buy" data-b="${k}" ${g.price(slot, k) > g.coin ? 'disabled' : ''}><i style="background-image:url(${I(k, 16, 16)})"></i><span>${ALLY[k].n}<small>${ALLY[k].t}</small></span><u>${g.price(slot, k)}</u></button>`).join('')}</div>
  <div class="row"><button class="b" id="fix" ${g.hp >= g.max || g.coin < FIX.cost ? 'disabled' : ''}>성벽 수리 +${FIX.hp}<u>${FIX.cost}</u></button><button class="b p" id="go">${bn ? `${nx}웨이브<small>${bn}</small>` : `${nx}웨이브 시작`}</button></div>`}</div>`;
  el.firstElementChild.scrollTop = top;
}
$('prep').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; unlock(); const D = b.dataset; if (D.k) { G.pick(D.k); play('power'); } else if (D.s) { slot = slot === +D.s ? -1 : +D.s; play('move'); } else if (D.b) { play(G.buy(slot, D.b) ? 'ok' : 'no'); } else if (b.id === 'fix') { G.fix(); play('heal'); } else if (b.id === 'go') { play('ok'); store(); return fight(); } store(); drawPrep(); hud(); });

function skills() { $('skills').innerHTML = SKILL.map((s, i) => `<button class="sk" data-i="${i}" ${G.wave < s.from ? 'hidden' : ''} aria-label="${s.n}"><i style="background-image:url(${I(s.ic)})"></i><span>${s.n}</span></button>`).join(''); }
$('skills').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); cast(+b.dataset.i); } });
const cast = i => { if (G && !paused && !G.skill(i) && G.phase === 'fight') play('no'); };
function ending(win) { if (!G) return; const b = Math.max(best(), G.wave); $('end').innerHTML = `<div class="box"><h1>${H(win ? '승리' : '성문이 뚫렸다', win ? 3 : 2, 3)}</h1><p>${win ? '용까지 물리치고 마을을 지켜 냈습니다' : `${G.wave}웨이브까지 버텼습니다`}</p><p>물리친 요괴 ${G.kills}</p><p>최고 기록 ${b}웨이브</p>${win ? '<button class="b p" id="more">끝없이 막기</button>' : '<button class="b p" id="again">다시 하기</button>'}<button class="b" id="home">처음으로</button></div>`; $('end').hidden = false; $('home').onclick = home; if ($('more')) $('more').onclick = () => { $('end').hidden = true; prep(); }; if ($('again')) $('again').onclick = start; }
function start() { unlock(); play('ok'); G = new Sim(fx); $('menu').hidden = $('end').hidden = true; localStorage.removeItem(SAVE); fight(); }
function resume() { unlock(); play('ok'); let s; try { s = JSON.parse(localStorage.getItem(SAVE)); G = new Sim(fx, 0, s); } catch { return start(); } $('menu').hidden = true; music('m_home'); G.phase = 'clear'; hud(); prep(); }
function home() { G = null; paused = false; $('hud').hidden = $('prep').hidden = $('end').hidden = $('pause').hidden = true; $('menu').hidden = false; music('m_home'); menu(); }
function menu() { $('cont').hidden = !localStorage.getItem(SAVE); $('best').textContent = best() ? `최고 기록 ${best()}웨이브` : '웨이브 20개, 우두머리 넷'; if (!$('cont').hidden) { try { $('cont').textContent = `이어 하기 (${JSON.parse(localStorage.getItem(SAVE)).wave + 1}웨이브)`; } catch { $('cont').hidden = true; } } }
const pause = v => { if (!G || G.phase !== 'fight') return; paused = v; $('pause').hidden = !v; };
$('new').onclick = start; $('cont').onclick = resume; $('pb').onclick = () => pause(true); $('res').onclick = () => pause(false); $('pq').onclick = home; const snd = () => { for (const b of document.querySelectorAll('.snd')) b.textContent = isOn() ? '소리 켬' : '소리 끔'; }; for (const b of document.querySelectorAll('.snd')) b.onclick = () => { toggle(); snd(); }; snd();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

// ── 조작: 끌기(손가락 이동량만큼), 마우스 위치, 글쇠
const keys = new Set(); let drag = null; $('c').addEventListener('pointerdown', e => { unlock(); if (e.pointerType === 'mouse') return; drag = { id: e.pointerId, x: e.clientX, x0: G?.x || 0 }; });
addEventListener('pointermove', e => { if (!G || paused) return; if (e.pointerType === 'mouse') { G.tx = V.toX(e.clientX); return; } if (drag?.id === e.pointerId) { G.tx = drag.x0 + (e.clientX - drag.x) * V.dpr / V.k * 1.25; const c = Math.max(8, Math.min(FW - 8, G.tx)); if (c !== G.tx) { drag.x = e.clientX; drag.x0 = c; G.tx = c; } } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (drag?.id === e.pointerId) drag = null; });
addEventListener('keydown', e => { if (e.repeat) return; keys.add(e.code); const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (n >= 0) cast(n); if (e.code === 'Escape' || e.code === 'KeyP') pause(!paused); if (e.code === 'KeyM') { toggle(); snd(); } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); addEventListener('contextmenu', e => e.preventDefault());

let hs = ''; function hud() { const g = G; if (!g) return; const total = g.total || 1, left = g.queue.length + g.mobs.filter(m => !m.boss && !m.seg).length, B = g.boss; const s = [g.wave, Math.ceil(g.hp), g.max, g.coin, left, B ? Math.ceil(B.hp / B.mx * 200) : 0, B?.k].join(); if (s !== hs) { hs = s; $('wv').textContent = g.phase === 'fight' ? `${g.wave}웨이브` : LAND[landOf(g.wave)]; $('lf').textContent = g.phase === 'fight' && !B ? `남은 ${left}` : ''; $('gd').textContent = g.coin; $('hpb').style.width = Math.max(0, g.hp / g.max * 100) + '%'; $('hpb').className = g.hp / g.max < 0.35 ? 'low' : ''; $('hpt').textContent = `성벽 ${Math.max(0, Math.ceil(g.hp))}/${g.max}`; $('boss').hidden = !B; if (B) { $('bn').textContent = BOSS[B.k].n; $('bb').style.width = Math.max(0, B.hp / B.mx * 100) + '%'; } } if (g.phase === 'fight') for (const b of $('skills').children) { const i = +b.dataset.i, c = g.skcd[i]; b.style.setProperty('--c', c / (SKILL[i].cd * (1 - 0.15 * g.lv.scroll))); b.classList.toggle('rdy', c <= 0); } $('skills').hidden = g.phase !== 'fight'; }
let ht = 0; function loop(n) { requestAnimationFrame(loop); const dt = Math.min(0.05, (n - last) / 1000 || 0); last = n; if (!art) return; if (G && !paused) { const k = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0); if (k) G.tx = G.x + k * 14; else if (keys.last) G.tx = G.x; keys.last = k; if (keys.has('Space')) cast(0); for (let l = dt; l > 1e-4; l -= 1 / 60) G.update(Math.min(l, 1 / 60)); if (!G) return; } V.draw(G, landOf(G ? (G.phase === 'clear' && !$('prep').hidden ? G.wave + 1 : G.wave) : 1 + Math.floor(V.t / 9) % 4 * 5), paused ? 0 : dt); hud(); if (!G) { ht += dt; const c = $('hc').getContext('2d'); c.clearRect(0, 0, 100, 24);['archer', 'ice', 'hero', 'bomber', 'bolt'].forEach((h, i) => heroFrame(c, h, 0, h === 'hero' ? Math.floor(ht * 8) % 4 : 0, 10 + i * 20, 20)); } }
requestAnimationFrame(loop);
loadArt().then(async () => { document.documentElement.style.setProperty('--coin', `url(${icon('coin', 10, 10)})`); await document.fonts.load('12px Galmuri').catch(() => {}); art = true; $('new').disabled = false; $('new').textContent = '새로 시작'; $('logo').innerHTML = H('요괴 성문', 3, 3); $('ph').innerHTML = H('멈춤'); menu(); music('m_home'); }).catch(e => { console.error(e); $('new').textContent = '시작하지 못했어요. 새로고침해 주세요'; });
window.__y = { get G() { return G; }, V, prep, fight, set paused(v) { paused = v; } };
