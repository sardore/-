import { Game, HERO, MOB, ITEM, FLOORS } from './game.js';
import { View, loadArt, frame, COL } from './render.js';
import { ROOM } from './dungeon.js';
import { Host, Guest, newCode, validCode, DEFAULT_RELAY } from './net.js';
import { play, unlock, toggle, isOn } from './sfx.js';
const $ = i => document.getElementById(i), q = new URLSearchParams(location.search), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const relay = (() => { const r = q.get('relay'); return r && /^ws:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(r) ? r : DEFAULT_RELAY; })();
const view = new View($('c')); let G = null, net = null, code = '', hero = localStorage.getItem('keep.hero') || 'knight', T = 0, last = 0, art = false, wasIn = null, kills = 0, t0 = 0;
if (!HERO[hero]) hero = 'knight'; $('nm').value = localStorage.getItem('keep.name') || ''; const uid = () => Math.random().toString(36).slice(2, 12);

// ── 게임에서 일어난 일 → 그림과 소리
function fx(k, a, b) {
  const v = view, near = o => o && v.see(o.vx ?? o.x, o.vy ?? o.y), C = { knight: '#e9f3ff', barbarian: '#ffd9a0', mage: '#8dffb0', ranger: '#ffe08a' };
  switch (k) {
    case 'step': play('step'); break; case 'dash': play('dash'); v.burst(a.vx + 0.5, a.vy + 0.8, 7, '#bdb2a4', 2); break;
    case 'swing': { const h = HERO[a.hero], x = a.x + 0.5, y = a.y + 0.4, ang = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][a.d]; if (h.line) { const e = b.at(-1) || [a.x, a.y]; v.fxShape({ k: 'bolt', x, y, x1: e[0] + 0.5, y1: e[1] + 0.4, c: C[a.hero], w: a.hero === 'mage' ? 0.2 : 0.1, l: 0.08 + b.length * 0.035 }); } else v.fxShape({ k: 'arc', x, y, r: 1.05, a0: a.hero === 'barbarian' ? ang : ang - 1.25, a1: a.hero === 'barbarian' ? ang + 6.2 : ang + 1.25, c: C[a.hero], l: 0.24 }); play(h.line ? 'bolt' : 'swing'); break; }
    case 'tick': v.burst(a.vx + 0.5, a.vy + 0.3, 5, ['#fff', '#ffe9b0'], 3.5, 0.05); play('hit'); break;
    case 'hit': if (near(a)) v.text(b, a.vx + 0.5, a.vy - 0.3, '#fff3d6'); break;
    case 'die': if (near(a)) { v.burst(a.vx + 0.5, a.vy + 0.4, a.k === 'boss' ? 50 : 14, ['#efe2c8', '#c9b79a', '#8c7c66'], 4); (v.dead ||= []).push({ f: MOB[a.k].f, s: MOB[a.k].s, d: a.d, vx: a.vx, vy: a.vy, dt: T }); play('die'); if (a.k === 'boss') v.shake = 0.5; } kills++; break;
    case 'boom': { const [x, y] = a.cells[0] || [0, 0]; if (!v.see(x, y)) break; if (a.kind === 'bolt') { const e = a.cells.at(-1), m = G.mobs.get(a.id); v.fxShape({ k: 'bolt', x: (m?.x ?? x) + 0.5, y: (m?.y ?? y) + 0.4, x1: e[0] + 0.5, y1: e[1] + 0.4, c: '#c86bff', w: 0.26, l: 0.26 }); play('bolt'); } else { v.fxShape({ k: 'cells', cells: a.cells, c: 'rgba(255,170,120,.7)', l: 0.2 }); play(a.kind ? 'boom' : 'swing'); if (a.kind) { v.shake = 0.18; for (const [i, j] of a.cells) if (Math.random() < 0.4) v.burst(i + 0.5, j + 0.6, 2, '#a59a8a', 2); } } break; }
    case 'hurt': v.shake = 0.28; v.text('-' + b, a.vx + 0.5, a.vy - 0.4, '#ff7a6b', 1); v.burst(a.vx + 0.5, a.vy + 0.4, 10, '#e8455a'); play('hurt'); navigator.vibrate?.(60); break;
    case 'down': play('down'); say(a.i === G.me ? (G.players.size > 1 ? '쓰러졌다. 동료가 옆에서 4초 버티면 살아난다' : '쓰러졌다') : a.name + ' 쓰러짐! 옆에 붙어서 살리자'); break;
    case 'rev': play('rev'); v.burst(a.x + 0.5, a.y + 0.4, 16, '#8df0a0', 3); break;
    case 'door': if (a.kind === 'gate') { banner('왕좌의 방이 열렸다'); v.shake = 0.3; } if (a.kind === 'crack') { say('숨은 방을 찾았다!'); v.burst(a.x + 0.5, a.y + 1.5, 26, ['#6f7274', '#4d5052'], 4, 0.1); v.shake = 0.3; play('boom'); } play('door'); break;
    case 'crack': v.burst(a.x + 0.5, a.y + 1.5, 9, ['#6f7274', '#4d5052']); play('crack'); break; case 'chest': play('chest'); v.burst(a.x + 0.5, a.y + 0.3, 12, '#ffd23f'); break;
    case 'got': play('got'); if (b) { v.text(ITEM[a.k], b.vx + 0.5, b.vy - 0.5, a.k === 'heart' ? '#9df0a8' : '#ffd23f'); if (a.k === 'key') banner('열쇠를 얻었다', '대회랑 끝의 철문을 열자'); } break;
    case 'wake': if (near(a)) { v.text('!', a.vx + 0.5, a.vy - 0.6, '#ff6b5b', 1); play('wake'); } break;
    case 'pit': banner('아래로 가는 계단이 열렸다', G.players.size > 1 ? '모두 모이면 내려간다' : ''); play('win'); break;
    case 'floor': wasIn = null; view.sig = ''; banner(`지하 ${G.floor + 1}층`); if (G.self?.fresh) { G.self.fresh = 0; say('동료는 돌아오지 못했다. 새 모험가로 합류한다'); } break;
    case 'over': setTimeout(() => ending(b === undefined ? a : b), a ? 1400 : 700); break; case 'join': say(a.name + ' 합류'); play('rev'); break; case 'say': say(a); break;
  }
}
let bt, st; function banner(s, d = '') { $('banner').innerHTML = esc(s) + (d ? `<small>${esc(d)}</small>` : ''); $('banner').classList.add('on'); clearTimeout(bt); bt = setTimeout(() => $('banner').classList.remove('on'), 2000); }
function say(s) { $('say').textContent = s; $('say').classList.add('on'); clearTimeout(st); st = setTimeout(() => $('say').classList.remove('on'), 2600); }

if (matchMedia('(hover:hover) and (pointer:fine)').matches) $('keys').hidden = false;
// ── 시작
const err = s => { $('err').textContent = s || ''; }, busy = b => { for (const i of ['solo', 'make', 'join']) $(i).disabled = b; };
const myName = () => { const n = $('nm').value.trim().slice(0, 8) || '모험가'; localStorage.setItem('keep.name', $('nm').value.trim()); localStorage.setItem('keep.hero', hero); return n; };
function begin() { $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; view.sig = ''; kills = 0; t0 = Date.now(); wasIn = null; $('code').hidden = !code; $('code').textContent = '초대 ' + code; hudSig = ''; }
function hostGame() { G = new Game(fx); G.host = true; G.me = 0; G.players.set(0, G.newPlayer(0, myName(), hero)); G.start((q.has('seed') ? +q.get('seed') : Math.random() * 2 ** 31) >>> 0, Math.min(FLOORS - 1, +q.get('floor') || 0)); }
function solo() { unlock(); code = ''; hostGame(); begin(); banner('지하 1층', '열쇠를 찾아 왕좌의 방으로'); }
async function make() {
  unlock(); busy(true); err('방을 여는 중. 서버가 자고 있으면 1분쯤 걸려요'); hostGame(); const ids = new Map(), g = G;
  const h = new Host(relay, 'keep-' + uid(), {
    onJoin(id, nm) { let i = ids.get(id); if (i === undefined) { i = [1, 2, 3].find(n => !g.players.has(n)); if (i === undefined) return -1; ids.set(id, i); const [he, ...r] = String(nm).split('|'), p = g.newPlayer(i, r.join('|'), he), a = [...g.players.values()].find(p => p.st === 'ok') || g.self; let s = [a.x, a.y]; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g.floorAt(a.x + x, a.y + y) && !g.mobAt(a.x + x, a.y + y)) { s = [a.x + x, a.y + y]; break; } g.place(p, ...s); g.players.set(i, p); g.emit({ k: 'join', p: { ...p } }); } h.to(id, g.state(i)); return i; },
    onLeave(id) { const i = ids.get(id); if (i === undefined) return; ids.delete(id); say((g.players.get(i)?.name || '동료') + ' 나감'); g.emit({ k: 'leave', i }); }, onMsg(id, m) { const i = ids.get(id); if (i !== undefined) g.hostAct(i, m); },
  });
  net = h; g.cast = m => h.cast(m); let ok = false; for (let n = 0; n < 5 && !ok; n++) { code = newCode(); ok = await h.start(code).catch(() => false); if (!ok) { h.alive = true; await new Promise(r => setTimeout(r, 1500 * (n + 1))); } if (net !== h) return; }
  busy(false); if (!ok) { h.close(); net = null; G = null; code = ''; return err('서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요'); } err(); begin(); banner('지하 1층', '초대 코드 ' + code);
}
async function join(c) {
  c = c.toUpperCase().trim(); if (!validCode(c)) return err('방 코드 네 글자를 적어 주세요'); unlock(); busy(true); err('접속하는 중'); const g = new Game(fx);
  const n = new Guest(relay, 'keep-' + uid(), { onMsg(m) { if (m.t === 'S') g.restore(m); else if (!g.m) return; else if (m.t === 's') g.merge(m); else if (m.t === 'e') g.apply(m.e); }, onLost() { if (net === n && !g.over) { quit(); err('방장과 연결이 끊겼어요'); } } });
  net = n; g.up = m => n.send(m); let r = await n.join(c, hero + '|' + myName(), uid()); if (r === 'error') r = await n.join(c, hero + '|' + myName(), uid()); busy(false); if (r !== 'ok') { net = null; return err({ none: '그런 방이 없어요', full: '방이 꽉 찼어요', ver: '버전이 달라요. 새로고침해 주세요' }[r] || '연결하지 못했어요. 다시 해 주세요'); } G = g; code = c; err(); begin(); banner(`지하 ${G.floor + 1}층`, '동료와 합류했다');
}
function quit() { net?.close(); net = null; G = null; code = ''; $('hud').hidden = $('end').hidden = $('big').hidden = true; $('menu').hidden = false; view.mapSeed = null; }
function ending(win) { if (!G) return; if (win) play('win'); const s = Math.round((Date.now() - t0) / 1000); $('end').innerHTML = `<div class="box"><h1>${win ? '성채 정복' : '전멸'}</h1><p>${win ? '가장 깊은 곳까지 내려갔다' : `지하 ${G.floor + 1}층에서 모험이 끝났다`}</p><p>쓰러뜨린 적 ${kills} · ${Math.floor(s / 60)}분 ${s % 60}초</p>${G.host ? '<button class="b p" id="again">새 성채로</button>' : '<p>방장이 다시 시작하면 이어집니다</p>'}<button class="b" id="home">나가기</button></div>`; $('end').hidden = false; $('home').onclick = quit; if ($('again')) $('again').onclick = () => { G.emit({ k: 'floor', seed: Math.random() * 2 ** 31 >>> 0, floor: 0, reset: 1 }); }; }

// ── 입력
const KEY = { ArrowDown: 0, KeyS: 0, ArrowRight: 1, KeyD: 1, ArrowUp: 2, KeyW: 2, ArrowLeft: 3, KeyA: 3 }, held = []; let stick = null, atkP = false, atkK = false;
const dirs = () => { if (G) G.in.d = stick?.d >= 0 ? stick.d : held.length ? held.at(-1) : -1; };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') (e.target.id === 'rc' ? join($('rc').value) : solo()); return; } if (e.code in KEY) { const d = KEY[e.code]; if (!held.includes(d)) held.push(d); dirs(); e.preventDefault(); } if (!G) return; if (e.code === 'Space' || e.code === 'KeyJ') { atkK = true; e.preventDefault(); } if ((e.code === 'ShiftLeft' || e.code === 'KeyK') && !e.repeat) G.in.dash = true; if (e.code === 'KeyM' || e.code === 'Tab') { bigMap(); e.preventDefault(); } });
addEventListener('keyup', e => { if (e.code in KEY) { const i = held.indexOf(KEY[e.code]); if (i >= 0) held.splice(i, 1); dirs(); } if (e.code === 'Space' || e.code === 'KeyJ') atkK = false; }); addEventListener('blur', () => { held.length = 0; atkK = atkP = false; stick = null; $('stick').hidden = true; dirs(); });
$('c').addEventListener('pointerdown', e => { if (!G || stick) return; unlock(); if (e.pointerType === 'mouse') { atkP = true; return; } stick = { id: e.pointerId, x: e.clientX, y: e.clientY, d: -1 }; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstChild.style.transform = ''; });
addEventListener('pointermove', e => { if (stick?.id !== e.pointerId) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy); if (l > 46) { stick.x += dx * (1 - 46 / l); stick.y += dy * (1 - 46 / l); $('stick').style.left = stick.x + 'px'; $('stick').style.top = stick.y + 'px'; dx *= 46 / l; dy *= 46 / l; } const ax = Math.abs(dx), ay = Math.abs(dy), keep = stick.d >= 0 && (stick.d & 1 ? ax * 1.25 > ay : ay * 1.25 > ax); stick.d = l < 12 ? -1 : (keep ? stick.d & 1 : ax > ay) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2; $('stick').firstChild.style.transform = `translate(${dx}px,${dy}px)`; dirs(); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'mouse') atkP = false; if (stick?.id === e.pointerId) { stick = null; $('stick').hidden = true; dirs(); } if (e.pointerId === atkId) { atkP = false; atkId = null; } });
let atkId = null; $('atk').addEventListener('pointerdown', e => { atkP = true; atkId = e.pointerId; e.preventDefault(); }); $('dash').addEventListener('pointerdown', e => { if (G) G.in.dash = true; e.preventDefault(); }); addEventListener('contextmenu', e => e.preventDefault());
function bigMap() { const b = $('big'); b.hidden = !b.hidden; if (!b.hidden) { view.mm = null; view.minimap(b.firstChild, G, true); view.mm = null; } } $('mini').onclick = bigMap; $('big').onclick = bigMap;
$('quit').onclick = quit; const snd = () => { $('snd').textContent = isOn() ? '소리 켬' : '소리 끔'; }; snd(); $('snd').onclick = () => { toggle(); snd(); };
$('code').onclick = async () => { const u = new URL(location.href); u.search = ''; u.searchParams.set('room', code); if (q.has('relay')) u.searchParams.set('relay', q.get('relay')); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: '깊은 성채', text: '같이 내려가자. 코드 ' + code, url: u.href }); else { await navigator.clipboard.writeText(u.href); say('초대 링크를 복사했다'); } } catch { say('방 코드 ' + code); } };
$('solo').onclick = solo; $('make').onclick = make; $('join').onclick = () => { if ($('rc').hidden) { $('rc').hidden = false; $('rc').focus(); } else join($('rc').value); };

// ── 첫 화면 영웅 고르기
const cards = Object.keys(HERO).map(k => { const b = document.createElement('button'); b.innerHTML = `<canvas width="150" height="150"></canvas>${HERO[k].n}`; b.onclick = () => { hero = k; pickHero(); }; $('heroes').append(b); return { k, b, c: b.firstChild.getContext('2d') }; });
const pickHero = () => { for (const c of cards) { c.b.classList.toggle('sel', c.k === hero); c.b.setAttribute('aria-pressed', c.k === hero); } $('hd').textContent = `${HERO[hero].d} · 체력 ${HERO[hero].hp}`; }; pickHero();
let hudSig = ''; const faces = {}; const face = h => faces[h] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 172; frame(c.getContext('2d'), h, 0, 'idle', 0, 0, 0, 0); const x = c.getContext('2d'); x.scale(100, 100); frame(x, h, 0, 'idle', 0, 0.86, 1.75, 1); return c.toDataURL(); })();
function hud() {
  const sig = [...G.players.values()].map(p => [p.i, p.name, p.hp, p.mx, p.st, p.i === G.me ? p.atk : 0].join()).join(';') + G.hasKey; if (sig !== hudSig) { hudSig = sig; $('party').innerHTML = [...G.players.values()].sort((a, b) => (b.i === G.me) - (a.i === G.me) || a.i - b.i).map(p => `<div class="pl ${p.st === 'ok' ? '' : 'down'}" style="--c:${COL[p.i]}"><div class="f" style="background-image:url(${face(p.hero)});background-position:50% 46%"></div><div><b>${esc(p.name)}${p.i === G.me && p.atk ? ` <small>공격 +${p.atk}</small>` : ''}${p.i === G.me && G.hasKey ? ' <small>열쇠</small>' : ''}</b><div class="h">${Array.from({ length: p.mx }, (_, i) => `<i class="${i < p.hp ? '' : 'e'}"></i>`).join('')}</div></div></div>`).join(''); }
  const p = G.self, r = p && G.room(p.x, p.y); if (r && r !== wasIn) { const first = !r.been; r.been = true; wasIn = r; $('where').innerHTML = `${ROOM[r.type].n}<span>지하 ${G.floor + 1}층</span>`; if (first && r.type !== 'entry' && r.type !== 'side') banner(ROOM[r.type].n, r.type === 'throne' ? '성주의 망령이 깨어난다' : ''); }
  const b = [...G.mobs.values()].find(m => m.k === 'boss' && (m.hp < m.mx || r?.type === 'throne')); $('boss').hidden = !b; if (b) $('boss').innerHTML = `${MOB.boss.n}<div><i style="width:${Math.max(0, b.hp / b.mx * 100)}%"></i></div>`;
  if (p) $('dash').style.setProperty('--cd', Math.max(0, Math.min(100, ((p.dashCd || 0) - G.t) / 2 * 100)) + '%'); view.minimap($('mini'), G, false);
}
// ── 반복
let sent = 0, simAt = performance.now(), demo = null;
function sim() { const n = performance.now(), dt = Math.min(0.25, (n - simAt) / 1000); simAt = n; if (!G) return; G.in.atk = atkP || atkK; for (let l = dt; l > 0.0005; l -= 0.034) { G.update(Math.min(l, 0.034)); if (!G) return; } T = G.t; if (G.host && net && n - sent > 80) { sent = n; net.cast(G.snap()); } }
setInterval(() => { if (document.hidden || performance.now() - simAt > 200) sim(); }, 100); let slow = 0;
function loop(n) {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (n - last) / 1000 || 0); last = n; if (!art) return;
  if (G) { if (!$('end').hidden && !G.over) { $('end').hidden = true; kills = 0; t0 = Date.now(); hudSig = ''; } sim(); if (!G) return; view.draw(G, dt, G.t); hud(); if (dt > 0.03) slow++; else slow = Math.max(0, slow - 0.5); if (slow > 90 && !view.low) { view.low = 0.62; view.size(); } }
  else { if (!demo) { demo = new Game(() => {}); demo.load(20261225, 0); demo.camOn = { vx: 0, vy: 0 }; } demo.t += dt; const m = demo.m, R = m.rooms.filter(r => ['dining', 'library', 'hall', 'throne', 'barracks', 'kitchen'].includes(r.type)), i = Math.floor(demo.t / 7) % R.length, r = R[i]; if (demo.r !== r) { demo.r = r; const x = r.x0 + (r.w >> 1), y = r.type === 'hall' ? r.y1 - 6 : r.y0 + (r.h >> 1); demo.camOn = { vx: x, vy: y - 1 }; demo.players.clear(); if (view.mapSeed !== m) view.prepare(demo); view.sig = ''; view.look({ ...demo, ver: 'd' + i, m, los: demo.los.bind(demo), clear: demo.clear.bind(demo), players: new Map([[0, { x, y }]]) }); view.sig = null; demo.ver = 'd' + i; } demo.camOn.vy += dt * 0.12; view.look = () => {}; view.draw(demo, dt, demo.t); delete view.look; for (const c of cards) { c.c.setTransform(1, 0, 0, 1, 0, 0); c.c.clearRect(0, 0, 150, 150); c.c.scale(88, 88); frame(c.c, c.k, 0, c.k === hero ? 'run' : 'idle', demo.t, 0.85, 1.52, 1); } }
}
requestAnimationFrame(loop);
loadArt(p => { $('solo').textContent = `불러오는 중 ${Math.round(p * 100)}%`; }).then(async () => { await document.fonts.load('16px Jua').catch(() => {}); art = true; $('solo').textContent = '혼자 내려가기'; busy(false); const r = q.get('room'); if (r && validCode(r.toUpperCase())) { $('rc').hidden = false; $('rc').value = r.toUpperCase(); $('join').textContent = '초대받은 방으로'; $('join').classList.add('p'); $('solo').classList.remove('p'); } }).catch(() => err('그림을 불러오지 못했어요. 새로고침해 주세요'));
window.__k = { get G() { return G; }, view, get code() { return code; }, bigMap };
