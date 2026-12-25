import { portrait, NAMES } from './cast.js';
import { Scene, PLACES, HOURS } from './scene.js';
import { newDuel, trade, sellable, maxCall, foeSell, foeJudge, streakStats, tilt, PENALTY } from './engine.js';
import { DUELS } from './duels.js';
import { STORY, TITLES } from './story.js';
import { bundle, weight, stone, Balance, sound } from './things.js';

const KEY = 'baekne-geun', app = document.getElementById('app'), veil = document.getElementById('veil');
const save = Object.assign({ at: 0, open: 0, history: [], fs: 18, mute: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })());
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 저장이 막힌 브라우저 */ } };
sound.on = !save.mute;
const scene = new Scene(document.getElementById('bg')), quick = new URLSearchParams(location.search).has('quick');
let live = null, run = 0, prev = performance.now();
const wait = ms => new Promise(r => setTimeout(r, quick ? ms * .04 : ms));
function loop(now) { const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!app.querySelector('.read')) scene.frame(dt); live?.step(dt); requestAnimationFrame(loop); }
addEventListener('resize', () => scene.resize()); addEventListener('pointerdown', () => sound.wake(), { once: true });
const $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const on = (s, f, r = app) => $$(s, r).forEach(e => e.addEventListener('click', ev => { sound.tap(); f(e, ev); }));
const shade = v => veil.style.background = v || 'none';
const HOUR_NOW = () => { const h = new Date().getHours(); return h < 5 || h >= 21 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'noon' : 'dusk'; };

function title() {
  run++; live = null; scene.set('dike', HOUR_NOW()); shade();
  const more = save.at > 0 || save.open > 0;
  app.innerHTML = `<section class="title"><h1>백네 근</h1><nav><button class="btn red" data-go>${more ? (save.at >= 10 ? '처음 판부터' : `이어 하기`) : '시작'}</button>${more ? '<button class="btn light" data-toc>책</button>' : ''}</nav></section>`;
  on('[data-go]', () => { if (save.at >= 10) save.at = 0; story(save.at, 'before'); }); on('[data-toc]', () => toc());
}

/* ── 장면 ── */
function story(ch, part) {
  const id = ++run, lines = STORY[ch][part]; let i = -1; live = null; shade();
  scene.set(PLACES[ch], HOURS[ch]);
  app.innerHTML = `<section class="scene"><div class="chap"><small>${ch + 1}장</small>${TITLES[ch]}</div><button class="btn light corner" data-skip>건너뛰기</button><div class="stand l"></div><div class="stand r"></div><button class="paper say"></button></section>`;
  const L = $('.stand.l'), R = $('.stand.r'), say = $('.say'); let right = '';
  const end = () => { if (id !== run) return; run++; if (part === 'before') duel(ch); else { save.at = ch + 1; save.open = Math.max(save.open, ch + 1); keep(); chapterEnd(ch); } };
  const next = () => {
    if (++i >= lines.length) return end();
    const [who, text] = lines[i].split('|'), [name, mood] = who.split(':');
    say.className = 'paper say' + (name ? '' : ' nar'); say.innerHTML = (name ? `<b>${NAMES[name]}</b>` : '') + text;
    if (name === 'dalgeum') L.innerHTML = portrait(name, mood, true); else if (name) { R.innerHTML = portrait(name, mood); right = name; }
    for (const [el, talk] of [[L, name === 'dalgeum'], [R, !!name && name !== 'dalgeum']]) { el.classList.remove('talk'); void el.offsetWidth; el.classList.toggle('talk', talk && text.length > 2); el.style.setProperty('--n', Math.min(9, Math.ceil(text.length / 5))); }
    L.classList.toggle('off', !!name && name !== 'dalgeum'); R.classList.toggle('off', !!name && name === 'dalgeum');
  };
  if (lines.some(l => l.startsWith('dalgeum'))) L.innerHTML = portrait('dalgeum', 'calm', true);
  say.addEventListener('click', () => { sound.tap(); next(); }); $('[data-skip]').addEventListener('click', e => { e.stopPropagation(); end(); }); next();
}

async function chapterEnd(ch) {
  const id = ++run, r = await sheet(`<h2>${ch + 1}장 ${TITLES[ch]}</h2><p>이 장의 소설이 책에 꽂혔어요.</p>`, [ch === 9 ? '마지막으로' : '다음 장', '책으로 읽기', '처음 화면']); if (id !== run) return;
  if (r === 1) read(ch); else if (r === 2) title(); else if (ch === 9) ending(); else story(ch + 1, 'before');
}

/* ── 저울판 ── */
const RULES = `<h2>저울판</h2><p>양쪽에 보자기가 여섯 개씩 있어요. 번갈아 하나씩 팔아요.</p><p><b>파는 쪽</b>은 보자기를 올리고 숫자만 불러요. 참말이든 거짓말이든 돼요.</p><p><b>사는 쪽</b>은 부른 값에 그냥 사거나, 추를 하나 올려 달아 봐요. 추는 한 번 쓰면 없어져요.</p><p>저울이 부른 숫자와 <b>어긋나게</b> 기울면 거짓말이 들킨 거라, 판 쪽이 부른 만큼 물어요. 어긋나지 않으면 의심한 쪽이 벌금 ${PENALTY}냥을 내고 부른 값에 사야 해요.</p><p>부른 숫자와 같은 추나 하나 작은 추를 쓰면 부풀린 값을 잡을 수 있어요.</p><p>열두 번이 끝났을 때 돈이 더 많으면 이겨요. 사람마다 거짓말하는 버릇이 있으니 장부를 보세요.</p>`;
const NOTE = { dark: '<p>이 판은 어두워요. 기울면 쿵 소리가 나고, 수평이면 조용해요. 어느 쪽인지는 몰라요.</p>' };
function sheet(html, acts) { return new Promise(res => { const d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = `<div class="paper">${html}<div class="act">${acts.map((a, i) => `<button class="btn ${i ? 'light' : 'red'}" data-i="${i}">${a}</button>`).join('')}</div></div>`; app.append(d); on('[data-i]', e => { d.remove(); res(+e.dataset.i); }, d); }); }

async function duel(ch) {
  const id = ++run, cfg = DUELS[ch], foe = cfg.foe, s = newDuel(cfg, save.history), color = new Map(); s.goods.flat().forEach((g, i) => color.set(g, (i * 5 + 1) % 6));
  // 보자기 색은 무게와 상관없이 섞는다
  const mix = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5); s.goods[1].forEach((g, i) => color.set(g, mix[i])); s.goods[0].forEach((g, i) => color.set(g, i));
  scene.set(PLACES[ch], HOURS[ch]); shade(cfg.dark ? '#0a0f2488' : '');
  app.innerHTML = `<section class="duel ${cfg.dark ? 'dark' : ''}"><div class="sides"><div class="side paper"></div><div class="side paper"></div></div><div class="stage"><div class="p l"></div><div class="p r"></div><svg class="scale"></svg><div class="call"></div></div><div class="panel paper"></div></section>`;
  const bal = live = new Balance($('.scale')), call = $('.call'), panel = $('.panel'), P = [$('.stage .p.l'), $('.stage .p.r')]; bal.onHit = () => sound.thud();
  const face = (k, mood) => { P[k].innerHTML = portrait(k ? foe : 'dalgeum', mood, !k); P[k].getAnimations().forEach(a => a.cancel()); if (mood === 'shock') P[k].animate([{ translate: '0' }, { translate: `${k ? 16 : -16}px -10px` }, { translate: `${k ? -5 : 5}px 0` }, { translate: '0' }], { duration: 420, easing: 'ease-out' }); else if (mood === 'smile') P[k].animate([{ translate: '0' }, { translate: '0 -9px' }, { translate: '0' }], { duration: 360, easing: 'ease-in-out' }); };
  const speak = k => { P[k].classList.add('talk'); setTimeout(() => P[k].classList.remove('talk'), 620); };
  const G = (g, x) => `<i class="${x ? 'x' : ''}">${g.mark || g.v}</i>`;
  const status = () => $$('.side').forEach((el, k) => {
    const all = [...s.goods[k], ...s.sold[k]].sort((a, b) => a.v - b.v), ks = (k ? cfg.theirChu : cfg.myChu) || [2, 4, 6];
    el.innerHTML = `<div class="who"><span>${NAMES[k ? foe : 'dalgeum']}</span><span class="coin">${Math.max(0, s.money[k])}냥</span></div><div class="row">${all.map(g => G(g, s.sold[k].includes(g))).join('')}</div><div class="row">${ks.map(c => { const o = typeof c === 'object', v = o ? c.v : c; return `<i class="k ${o ? 'f' : ''} ${s.chu[k].some(q => q.v === v) ? '' : 'x'}">${v}</i>`; }).join('')}</div><div class="led">${s.log.filter(e => e.side === k).map(e => `<span class="${e.call !== e.v ? 'lie' : ''} ${e.res === 'caught' ? 'cut' : ''}">${e.call}→${e.name && e.w % 1 ? (e.w === 9.6 ? '9.6' : '10.4') : e.v}</span>`).join('')}</div>`;
  });
  const say = (n, small = '') => { call.innerHTML = n === '' ? '' : `${typeof n === 'number' ? n + '냥' : n}${small ? `<small>${small}</small>` : ''}`; call.classList.remove('pop'); void call.offsetWidth; call.classList.add('pop'); };
  const tell = t => { panel.className = 'panel paper'; panel.innerHTML = `<div class="tell">${t}</div>`; };
  const alive = () => id === run;
  face(0); face(1); status();
  if (!save.seen) { await sheet(RULES, ['판 벌이기']); save.seen = 1; keep(); } else if (cfg.dark && !save['n' + ch]) { await sheet('<h2>소리로 하는 저울판</h2>' + NOTE.dark, ['판 벌이기']); save['n' + ch] = 1; keep(); }
  while (alive() && !s.over) {
    const me = s.seller === 0; bal.clear(); say(''); let good, n, chu;
    if (me) {
      ({ good, n } = await askSell()); if (!alive()) return;
      bal.put(0, bundle(color.get(good))); bal.to = cfg.dark ? 0 : -13; sound.wood(); say(n, '달금'); speak(0); face(1); tell(`${NAMES[foe]}${josa(NAMES[foe])} 듣고 있다`); await wait(1050); if (!alive()) return;
      chu = foeJudge(s, n);
    } else {
      const f = foeSell(s); good = f.good; n = f.call; face(0); bal.put(1, bundle(color.get(good))); bal.to = cfg.dark ? 0 : 13; sound.wood(); say(n, NAMES[foe]); face(1); speak(1);
      chu = await askBuy(n, good); if (!alive()) return;
    }
    const b = me ? 1 : 0;
    if (chu) {
      bal.put(b, weight(chu.v, 1, !!chu.mark)); const t = tilt({ ...s, dark: false }, good.w, chu.w); bal.v = me ? 60 : -60; bal.to = cfg.dark ? 0 : t * (me ? -13 : 13); sound.wood(); tell(cfg.dark ? '귀를 기울인다…' : '저울이 흔들린다…'); await wait(2300); if (!alive()) return;
      if (cfg.dark) { say(t ? '쿵' : '……', t ? '기울었다' : '조용하다'); if (t) sound.thud(); }
      if (cfg.dark) await wait(900);
    } else await wait(me ? 150 : 100);
    if (!alive()) return;
    const e = trade(s, good, n, chu); if (me) save.history = [...save.history, e.call > e.v].slice(-160);
    bal.put(1 - b, stone(good.v, color.get(good), good.name));
    const lie = e.call !== e.v, seller = me ? 0 : 1; face(seller, e.res === 'caught' ? 'shock' : e.res === 'penalty' ? 'sly' : lie && e.call > e.v ? 'sly' : 'calm'); face(1 - seller, e.res === 'caught' ? 'smile' : e.res === 'penalty' ? 'down' : lie && e.call > e.v ? 'angry' : 'calm');
    const real = good.w % 1 ? (good.w === 9.6 ? '아홉 냥 여섯 전' : '열 냥 넉 전') : `${good.v}냥`;
    tell(e.res === 'caught' ? `들켰다! <em>${real}</em>짜리를 ${n}냥이라고 했다. ${n}냥을 문다` : e.res === 'penalty' ? `저울이 부른 대로 기울었다. 물건은 <em>${real}</em>, 의심한 벌금 ${PENALTY}냥` : `풀어 보니 <em>${real}</em>`);
    coins(e.d > 0 ? 1 - seller : seller, Math.abs(e.d)); status(); await wait(chu ? 2300 : 1650);
  }
  if (!alive()) return; keep(); say('');
  const win = s.over === 'win'; win ? sound.win() : sound.lose(); face(0, win ? 'smile' : 'down'); face(1, win ? 'down' : 'sly');
  const say2 = win ? `<h2>이겼다</h2><p>달금 ${s.money[0]}냥, ${NAMES[foe]} ${s.money[1]}냥.</p>` : `<h2>졌다</h2><p>달금 ${Math.max(0, s.money[0])}냥, ${NAMES[foe]} ${s.money[1]}냥.</p><p>${STORY[ch].hint}</p>`;
  await wait(500); const r = await sheet(say2, win ? ['계속', '한 판 더'] : ['다시 하기', '처음 화면']); if (!alive()) return;
  if (win) r ? duel(ch) : story(ch, 'after'); else r ? title() : duel(ch);

  function askSell() {
    return new Promise(res => {
      const list = sellable(s, 0); let g = list[0], n = Math.floor(g.v), top = maxCall(s); const tell0 = cfg.habit === 'hwangbo' ? habitLine() : '';
      const draw = () => {
        panel.className = 'panel paper sell';
        panel.innerHTML = `<div class="goods">${s.goods[0].map((x, i) => `<button data-g="${i}" class="${x === g ? 'on' : ''}" ${list.includes(x) ? '' : 'disabled style="opacity:.4"'}><svg viewBox="-48 -72 96 80">${bundle(color.get(x))}</svg>${x.mark ? '아버지 추' : x.v + '냥'}</button>`).join('')}</div><div class="nums">${Array.from({ length: top }, (_, i) => `<button data-n="${i + 1}" class="${i + 1 === n ? 'on' : ''}">${i + 1}</button>`).join('')}</div>${tell0 ? `<div class="tell">${tell0}</div>` : ''}<div class="act"><button class="btn red" data-ok>${n}냥이라고 부른다</button><button class="btn light" data-rule>규칙</button></div>`;
        on('[data-g]', e => { g = s.goods[0][+e.dataset.g]; n = Math.floor(g.v); draw(); }, panel); on('[data-n]', e => { n = +e.dataset.n; draw(); }, panel); on('[data-ok]', () => res({ good: g, n }), panel); on('[data-rule]', () => rules(), panel);
      }; draw();
    });
  }
  function askBuy(n) {
    return new Promise(res => {
      panel.className = 'panel paper'; panel.innerHTML = `<div class="tell">${NAMES[foe]}${josa(NAMES[foe])} <em>${n}냥</em>이라고 불렀다</div><div class="weights"><button class="buy" data-buy>그냥 산다</button>${((cfg.myChu) || [2, 4, 6]).map(c => { const o = typeof c === 'object', v = o ? c.v : c, have = s.chu[0].some(q => q.v === v); return `<button data-k="${v}" class="${have ? '' : 'na'}" ${have ? '' : 'disabled'}><svg viewBox="-38 -78 76 84">${weight(v, 1, o)}</svg>${v}냥 추</button>`; }).join('')}</div>`;
      on('[data-buy]', () => res(null), panel); on('[data-k]', e => res(s.chu[0].find(q => q.v === +e.dataset.k)), panel);
    });
  }
  function habitLine() { const st = streakStats([...save.history]), k = st.reduce((a, x, i) => x.n > 3 && x.p > st[a].p ? i : a, 0); return st[k].n > 3 ? `영감님이 아는 내 버릇: ${['거짓말 바로 다음에', '참말 한 번 뒤에', '참말을 두 번 넘게 하면'][k]} ${Math.round(st[k].p * 100)}%는 거짓말` : ''; }
  function rules() { sheet(RULES + (cfg.dark ? NOTE.dark : ''), ['닫기', '처음 화면']).then(r => { if (r) title(); }); }
}
const josa = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가';
function coins(from, n) { const a = $$('.side .coin').map(e => e.getBoundingClientRect()); if (a.length < 2 || !n) return; const p = a[from], q = a[1 - from]; for (let i = 0; i < Math.min(n, 10); i++) { const d = document.createElement('div'); d.className = 'fly'; document.body.append(d); d.animate([{ transform: `translate(${p.x + 10}px,${p.y}px) scale(.6)` }, { transform: `translate(${(p.x + q.x) / 2}px,${Math.max(p.y, q.y) + 70 + i * 7}px) rotate(200deg) scale(1.15)`, offset: .5 }, { transform: `translate(${q.x + 10}px,${q.y}px) rotate(400deg) scale(.6)` }], { duration: quick ? 20 : 620, delay: quick ? 0 : i * 60, easing: 'ease-in-out', fill: 'both' }).onfinish = () => d.remove(); sound.coin(i); } }

/* ── 책 ── */
function toc() {
  run++; live = null; scene.set('dike', HOUR_NOW()); shade('#1a102466');
  app.innerHTML = `<section class="toc"><div class="paper"><h2>백네 근</h2><ul>${TITLES.map((t, i) => `<li class="${i < save.open ? '' : 'no'}"><span>${i + 1}. ${i < save.open || i === save.open ? t : '아직 못 읽은 장'}</span>${i < save.open ? `<button class="btn light" data-r="${i}">읽기</button>` : ''}${i <= save.open ? `<button class="btn" data-d="${i}">저울판</button>` : ''}</li>`).join('')}</ul><div class="act" style="margin-top:20px"><button class="btn light" data-back>처음 화면</button><button class="btn light" data-mute>소리 ${save.mute ? '켜기' : '끄기'}</button></div></div></section>`;
  on('[data-r]', e => read(+e.dataset.r)); on('[data-d]', e => story(+e.dataset.d, 'before')); on('[data-back]', () => title()); on('[data-mute]', () => { save.mute = !save.mute; sound.on = !save.mute; keep(); toc(); });
}
async function read(i) {
  const id = ++run; let text; try { const r = await fetch(`novel/${String(i + 1).padStart(2, '0')}.txt`); if (!r.ok) throw 0; text = await r.text(); } catch { text = '책장을 넘기지 못했어요.\n\n연결을 확인하고 다시 열어 주세요.'; } if (id !== run) return;
  const [head, ...ps] = text.trim().split(/\n\s*\n/), esc = x => x.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\n/g, '<br>');
  app.innerHTML = `<section class="read" style="--fs:${save.fs}px"><header><button class="btn light" data-back>차례</button><span class="sp"></span><button class="btn light" data-f="-1">작게</button><button class="btn light" data-f="1">크게</button></header><article tabindex="0"><h1>${i + 1}. ${esc(head)}</h1>${ps.map(p => p.startsWith('사이 · ') ? `<h2>${esc(p)}</h2>` : `<p>${esc(p)}</p>`).join('')}<div class="act">${i + 1 < save.open ? '<button class="btn red" data-next>다음 장</button>' : ''}</div></article></section>`;
  on('[data-back]', () => toc()); on('[data-next]', () => read(i + 1)); on('[data-f]', e => { save.fs = Math.max(15, Math.min(26, save.fs + 1.5 * e.dataset.f)); keep(); $('.read').style.setProperty('--fs', save.fs + 'px'); });
}
function ending() { run++; live = null; scene.set('dike', 'dawn'); shade(); app.innerHTML = `<section class="title"><h1>백네 근</h1><nav><button class="btn red" data-r>책으로 읽기</button><button class="btn light" data-t>처음 화면</button></nav></section>`; on('[data-r]', () => toc()); on('[data-t]', () => title()); }
window.__game = { save, title, story, duel, read, toc };
title(); requestAnimationFrame(loop);
