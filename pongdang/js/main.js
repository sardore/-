import { CARDS, COLORS, EMOTES, MAPS, MAXP, MONS, NODE } from './data.js';
import { Adventure } from './adventure.js';
import { Match, cleanName } from './match.js';
import { Host, Guest, quick, newCode, validCode, DEFAULT_RELAY } from './net.js';
import { View } from './view.js';
import { View3 } from './view3.js';
import { cardArt, nodeIcon, monster } from './art.js';
import * as sfx from './sfx.js';

const $ = (s, r = document) => r.querySelector(s), ui = $('#ui'), over = $('#over');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get: k => { try { return localStorage.getItem('pongdang.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('pongdang.' + k, v); } catch {} } };
const Q = new URLSearchParams(location.search), rl = Q.get('relay') || '';
const RELAY = /^ws:\/\/(127\.0\.0\.1|localhost):\d+\/online$/.test(rl) ? rl : DEFAULT_RELAY; // 시험용 로컬 릴레이만 허용
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('');
let ID; try { ID = sessionStorage.getItem('pongdang.id') || uid(); sessionStorage.setItem('pongdang.id', ID); } catch { ID = uid(); }
let NAME = store.get('name') || ['첨벙이', '조약돌', '물방울', '둥실이', '개구리', '송사리'][Math.random() * 6 | 0] + (10 + Math.random() * 90 | 0);
const PID = () => 'pongdang-' + uid(); // 릴레이용 식별자는 연결 묶음마다 새로 만든다

let view; try { view = Q.has('2d') ? new View($('#cv')) : await View3.load($('#cv')); } catch (e) { console.warn('3D 를 쓸 수 없어 간단한 그림으로 엽니다', e); $('#gl')?.remove(); view = new View($('#cv')); }
$('#boot')?.remove();
const paint = (c, id, o, t) => { const g = view.cards3?.[id]; if (!g) return cardArt(c.getContext('2d'), c.width, c.height, id, o, t); const x = c.getContext('2d'), k = Math.min(c.width / g.width, c.height / g.height), b = Math.sin(t * 2.2) * c.height * 0.025; x.clearRect(0, 0, c.width, c.height); x.drawImage(g, (c.width - g.width * k) / 2, (c.height - g.height * k) / 2 + b, g.width * k, g.height * k); };
const faces = view.face?.map(c => c.toDataURL('image/png'));
let ses = null, S = null, me = -1, dl = 0, dlTotal = 1, queue = [], screen = '', emoOpen = false, skipSent = false, kills = [], epoch = 0;
const I = { snd: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/><path class="w" d="M15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/></svg>', mute: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', q: '<svg viewBox="0 0 24 24"><path d="M9 9a3 3 0 116 .5c0 2-3 2.300-3 4.500M12 18v.1"/></svg>', chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11h-9l-4 4v-4H4z"/></svg>' };

function toast(s, ms = 2600) { const t = $('#toast'); t.textContent = s; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms); }
function sndBtn() { return `<button class="icon" data-a="snd" aria-label="소리 켜고 끄기">${sfx.isOn() ? I.snd : I.mute}</button>`; }
const dot = i => faces ? `<span class="dot pic" style="--c:${COLORS[i].c};background-image:url(${faces[i]})"></span>` : `<span class="dot" style="--c:${COLORS[i].c};--l:${COLORS[i].l}"></span>`;

// ── 세션 ────────────────────────────────
const strip = s => JSON.parse(JSON.stringify(s));
const wipe = () => { queue = []; view.playing = false; view.rush = 1; S = null; };
function endSession() { epoch++; const s = ses; ses = null; wipe(); if (!s) return; clearInterval(s.iv); s.host?.close(); s.guest?.close(); }
function mkMatch(s, opt) {
  return { emit: m => {
    const c = m.t ? m : { t: 'S', s: strip({ ...m, host: ID, next: s.next }) }; s.host?.cast(c); if (ses === s) recv(c);
  }, peek: (i, aims) => { const p = s.match?.S.players[i]; if (!p) return; if (p.id === ID) recv({ t: 'peek', aims: strip(aims) }); else s.host?.to(p.id, { t: 'peek', aims }); }, ...opt };
}
function runLocal(s) { s.iv = setInterval(() => s.match.tick(), 50); }
function hostCb(s) {
  const last = {}; return {
    onJoin: (id, name) => { const i = s.match ? s.match.join(id, name) : -1; if (i >= 0 && screen === 'game') toast(cleanName(name) + ' 님이 들어왔어요'); if (i >= 0) s.had = true; return i; },
    onLeave: id => { const p = s.match?.S.players.find(q => q.id === id); if (p) toast(p.name + ' 님이 나갔어요'); s.match?.leave(id); },
    onMsg: (id, m) => {
      const i = s.match.S.players.findIndex(p => p.id === id); if (i < 0) return;
      if (m.t === 'aim') s.match.setAim(i, m.a, !!m.r); else if (m.t === 'pick') s.match.pick(i, m.c); else if (m.t === 'vote') s.match.vote?.(i, m.k);
      else if (m.t === 'em' && EMOTES[m.k] && Date.now() - (last[id] || 0) > 600) { last[id] = Date.now(); emit(s, i, m.k); }
    },
  };
}
const emit = (s, i, k) => { s.host?.cast({ t: 'em', i, k }); recv({ t: 'em', i, k }); };
function act(m) {
  const s = ses; if (!s) return;
  if (s.guest) return s.guest.send(m);
  const i = s.match.S.players.findIndex(p => p.id === ID); if (i < 0) return;
  if (m.t === 'aim') s.match.setAim(i, m.a, !!m.r); if (m.t === 'pick') s.match.pick(i, m.c); if (m.t === 'vote') s.match.vote?.(i, m.k);
  if (m.t === 'em') emit(s, i, m.k);
}
function guestCb(s) { return { onMsg: m => { if (ses === s || !ses || s.pending) recv(m, s); }, onLost: why => lost(s, why) }; }

const Kind = k => k === 'adv' ? Adventure : Match;
function solo(kind) { endSession(); const s = ses = { mode: 'solo' }; s.match = new (Kind(kind))(mkMatch(s, { skill: 0.5, fill: kind === 'adv' ? 3 : 4 })); s.match.join(ID, NAME); s.match.S.solo = 1; s.match.send(); runLocal(s); }
function demo() { endSession(); const s = ses = { mode: 'demo' }; s.match = new Adventure(mkMatch(s, { demo: true, skill: 0.6, fill: 4 })); s.match.start(); runLocal(s); }
function newHost(s, opt) { s.next = newCode(); s.match = opt.S ? Kind(opt.S.mode).restore(opt.S, mkMatch(s, {})) : new (Kind(opt.kind || 'adv'))(mkMatch(s, opt)); return s.match; }
function setKind(kind) { const s = ses, o = s?.match; if (!o || o.S.ph !== 'lobby' || (o.S.mode === 'adv') === (kind === 'adv')) return; const P = o.S.players; newHost(s, { kind, skill: o.S.skill, fill: kind === 'adv' ? 3 : 4 }); s.match.S.players = P; s.match.send(); }

async function makeRoom() {
  busy('방을 여는 중'); const e = ++epoch, code = newCode(), s = { mode: 'host', code }, h = s.host = new Host(RELAY, PID(), hostCb(s)); newHost(s, { quick: false, fill: 3, skill: 0.5 });
  let ok = false; try { ok = await h.start(code); } catch {} if (e !== epoch) return h.close();
  if (!ok) { h.close(); return fail(); } swap(s); s.match.join(ID, NAME); runLocal(s); free();
}
function swap(s) { const p = ses; ses = s; if (p && p !== s) { clearInterval(p.iv); p.host?.close(); p.guest?.close(); } wipe(); }
async function joinRoom(code) {
  busy('방에 들어가는 중'); const e = ++epoch, s = { mode: 'guest', code, pending: true }; s.guest = new Guest(RELAY, PID(), guestCb(s));
  const r = await s.guest.join(code, NAME, ID); if (e !== epoch) return s.guest.close();
  if (r !== 'ok') { free(); toast({ none: `${code} 방이 없어요. 코드를 다시 확인해 주세요`, full: '방이 꽉 찼어요 (최대 6명)', ver: '버전이 달라요. 둘 다 새로고침해 주세요' }[r] || '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요'); if (!ses) home(); return; }
  s.pending = false; swap(s); free(); if (s.first) recv(s.first); s.first = null;
}
async function quickPlay() {
  busy('상대를 찾는 중'); const e = ++epoch, hs = { mode: 'host', quick: true }, gs = { mode: 'guest', pending: true };
  const r = await quick(RELAY, PID(), NAME, ID, () => (gs.guest = new Guest(RELAY, PID(), guestCb(gs))), () => (hs.host = new Host(RELAY, PID(), hostCb(hs)), newHost(hs, { quick: true, fill: 3, skill: 0.5 }), hs.host));
  if (e !== epoch) { r.guest?.close(); r.host?.close(); return; }
  if (r.err) return fail(r.err === 'ver' ? '버전이 달라요. 새로고침해 주세요' : null);
  if (r.guest) { gs.pending = false; gs.code = r.code; gs.quick = true; swap(gs); free(); if (gs.first) recv(gs.first); }
  else { hs.code = r.code; swap(hs); hs.match.join(ID, NAME); runLocal(hs); free(); }
}
function fail(m) { free(); toast(m || '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요'); if (!ses) home(); }

// 방장이 사라지면 남은 사람 중 앞 번호가 이어받고, 나머지는 약속된 다음 코드로 모인다.
async function lost(s, why) {
  if (ses !== s) return; const last = s.lastS, e = ++epoch; busy('다시 연결하는 중'); queue = [];
  if (why === 'closed') {
    for (let k = 0; k < 3; k++) {
      const g = { mode: 'guest', code: s.code, quick: s.quick, pending: true }; g.guest = new Guest(RELAY, PID(), guestCb(g)); const r = await g.guest.join(s.code, NAME, ID); if (e !== epoch) return g.guest.close();
      if (r === 'ok') { g.pending = false; swap(g); free(); recv(g.first); return toast('다시 연결됐어요'); } if (r === 'none') break; await new Promise(q => setTimeout(q, 1500)); if (e !== epoch) return;
    }
  }
  const ids = last ? last.players.filter(p => !p.bot && p.id !== last.host).map(p => p.id) : [], rank = ids.indexOf(ID), code = last?.next;
  if (rank < 0 || !validCode(code || '')) return bail();
  for (let c = 0; c <= Math.min(rank, 2); c++) {
    if (c === rank) {
      const n = { mode: 'host', code, moved: true }, h = n.host = new Host(RELAY, PID(), hostCb(n)); let ok = false; try { ok = await h.start(code); } catch {} if (e !== epoch) return h.close(); if (!ok) { h.close(); break; }
      swap(n); const st = strip(last); st.quick = false; const gone = new Set([last.host, ...ids.slice(0, rank)]);
      for (const p of st.players) if (gone.has(p.id)) { p.bot = 1; p.away = 1; } if (st.ph === 'lobby') st.players = st.players.filter(p => !p.bot);
      newHost(n, { S: st }); runLocal(n); free(); return toast('방장이 나가서 내가 방장이 됐어요');
    }
    const g = { mode: 'guest', code, pending: true }; g.guest = new Guest(RELAY, PID(), guestCb(g)); const r = await g.guest.join(code, NAME, ID, rank - c + 1); if (e !== epoch) return g.guest.close();
    if (r === 'ok') { g.pending = false; swap(g); free(); recv(g.first); return toast('방장이 바뀌었어요. 이어서 합니다'); }
  }
  bail();
}
function bail() { endSession(); free(); home(); toast('연결이 끊겨 방에서 나왔어요'); }
let hidAt = 0; document.addEventListener('visibilitychange', async () => { // 자리를 비운 방장: 그사이 방이 옮겨 갔으면 따라간다
  if (document.hidden) { hidAt = Date.now(); return; } const s = ses; if (!s || s.mode !== 'host' || !s.had || Date.now() - hidAt < 11000) return;
  await new Promise(r => setTimeout(r, 1200)); if (ses !== s || s.match.humans().length > 1) return;
  const e = epoch, g = { mode: 'guest', code: s.next, pending: true }; g.guest = new Guest(RELAY, PID(), guestCb(g)); const r = await g.guest.join(s.next, NAME, ID); if (r !== 'ok' || e !== epoch) return g.guest.close(); g.pending = false; swap(g); recv(g.first); toast('옮겨진 방으로 돌아왔어요');
});

// ── 수신 ────────────────────────────────
function recv(m, s) {
  if (!m) return;
  if (s?.pending) { if (m.t === 'S') s.first = s.lastS2 = m; if (m.t === 'S') s.lastS = m.s; return; }
  if (m.t === 'S') { if (!m.s || !Array.isArray(m.s.players)) return; m.at ??= performance.now(); if (ses) ses.lastS = m.s; if (view.playing) { queue.push(m); view.rush = queue.length > 0 ? 1.8 : 1; return; } show(m); }
  else if (m.t === 'rd' && S?.ph === 'aim' && Array.isArray(m.rd)) { m.rd.forEach((r, i) => { if (S.players[i]) S.players[i].rd = r; }); chips(); dock(); }
  else if (m.t === 'peek') view.peek = m.aims;
  else if (m.t === 'em' && EMOTES[m.k]) { view.emote(m.i, EMOTES[m.k]); sfx.play('tap'); }
}
view.onIdle = () => { view.rush = 1; while (queue.length && !view.playing) show(queue.shift()); if (queue.length) view.rush = 1.8; };
view.onKill = (o, by) => { if (!S || ses?.mode === 'demo') return; const n = i => esc(S.players[i]?.name); kills.push({ t: performance.now(), h: by >= 0 && by !== o ? `${n(by)} → ${n(o)} 퐁당!` : `${n(o)} 혼자 퐁당` }); kills = kills.slice(-3); feed(); };
function feed() { const f = $('#feed'); if (f) f.innerHTML = kills.map(k => `<p>${k.h}</p>`).join(''); }

function show(m) {
  const p = S, n = m.s; S = n; me = n.players.findIndex(q => q.id === ID); dl = n.left ? m.at + n.left : 0; if (!p || p.ph !== n.ph || p.turn !== n.turn) { dlTotal = Math.max(1, n.left); skipSent = false; }
  view.apply(n, me); if (ses?.mode === 'demo') return;
  view.teach = !store.get('taught');
  if (n.ph === 'lobby') { lobby(); if (ses?.mode === 'solo') { if (p && p.ph !== 'lobby') { endSession(); return home(); } ses.match.start(); } return; }
  if (screen !== 'game') game();
  const nw = !p || p.ph !== n.ph || p.turn !== n.turn || p.round !== n.round; chips(); dock();
  if (nw) {
    const b = $('#banner'); if (b) b.remove(); if (n.ph !== 'draft') closeOver('draft'); if (n.ph !== 'final') closeOver('final');
    const adv = n.mode === 'adv'; if (adv && n.ph !== 'event') closeOver('event');
    if (adv && n.ph === 'map' && n.round === 0) banner('안개 바다', '여의주 3개를 모아 해골 왕을 물리치자');
    if (adv && n.ph === 'event') event();
    if (adv && n.ph === 'intro') { banner(n.sea[n.cur].name, goal(n)); sfx.play('round'); meet(n); }
    else if (n.ph === 'intro') { banner(MAPS[n.map].n, MAPS[n.map].d); sfx.play('round'); kills = []; feed(); }
    if (n.ph === 'end') sfx.play((adv ? n.ok > 0 : n.rw === me) ? 'win' : 'round');
    if (!adv && n.ph === 'aim' && n.turn === 3) toast('이번 턴이 끝나면 빨간 가장자리가 무너져요');
    if (n.ph === 'final') final();
  }
  if (n.ph === 'draft') draft(nw);
}
function goal(n) { const t = n.sea[n.cur].t, b = n.stones.find(s => s.boss); return t === 'puzzle' ? '석상을 빛나는 받침에 밀어 넣자' : t === 'chest' ? '보물 상자를 열고 몬스터를 물리치자' : b ? `${MONS[b.t].n}: ${MONS[b.t].d}` : '몬스터를 모두 물리치자'; }
function meet(n) { const seen = (store.get('met') || '').split(','), nw = [...new Set(n.stones.filter(s => s.k === 'e' && !s.boss).map(s => s.t))].find(t => !seen.includes(t)); if (!nw) return; store.set('met', [...seen, nw].filter(Boolean).join(',')); setTimeout(() => toast(`처음 만난 ${MONS[nw].n}: ${MONS[nw].d}`, 4200), 1800); }
function event() { const n = S.sea[S.cur]; sfx.play('win'); sheet('event', `<div class="panel light" style="width:min(340px,100%);text-align:center"><canvas data-node="${S.cur}" style="width:180px;height:130px"></canvas><h2 style="margin:0;font-weight:400">${esc(n.name)}</h2><p style="margin:2px 0 8px;color:var(--dim)">${NODE[n.t].n}</p><p style="margin:0;font-size:19px;line-height:1.45;word-break:keep-all">${esc(S.msg)}</p></div>`); }
view.onVote = k => { if (S?.ph !== 'map') return; act({ t: 'vote', k }); S.players[me].vote = k; S.players[me].rd = 1; sfx.play('lock'); chips(); dock(); };
function banner(a, b) { const d = document.createElement('div'); d.id = 'banner'; d.innerHTML = `${esc(a)}<small>${esc(b)}</small>`; $('#game')?.append(d); setTimeout(() => d.remove(), 2000); }

// ── 화면 ────────────────────────────────
function homeFit() { const a = $('.tag')?.getBoundingClientRect(), b = $('#home .stack')?.getBoundingClientRect(); if (a && b) view.insets(Math.min(a.bottom, b.top - 90) + 4, Math.min(innerHeight - b.top + 6, innerHeight * 0.7)); }
function home() {
  screen = 'home'; S = null; closeOver(); demo();
  const inv = (Q.get('room') || '').toUpperCase();
  const best = +store.get('best') || 0;
  ui.innerHTML = `<div class="corner">${sndBtn()}<button class="icon" data-a="help" aria-label="게임 방법">${I.q}</button></div>
  <div id="home"><div><h1 class="logo" aria-label="퐁당"><span>퐁</span><span>당</span></h1><p class="tag">함께 튕기며 떠나는 안개 바다 탐험</p></div>
  <div class="stack"><div class="field"><label for="nm">이름</label><input id="nm" maxlength="8" autocomplete="off" value="${esc(NAME)}"></div>
  ${validCode(inv) ? `<button class="btn pri" data-a="inv" data-c="${inv}">${inv} 방 들어가기<small>친구가 기다리고 있어요</small></button><button class="btn yel" data-a="quick">모르는 사람과 모험</button>` : `<button class="btn pri" data-a="solo">모험 떠나기<small>${best ? `최고 기록 섬 ${best}곳` : '봇 동료 둘과 함께'}</small></button><button class="btn yel" data-a="quick">온라인 모험<small>최대 6명, 빈자리는 봇</small></button>`}
  <div class="two"><button class="btn" data-a="make">방 만들기</button><button class="btn" data-a="code">코드 입력</button></div><button class="btn" data-a="brawl">난투: 서로 밀어내기</button></div></div>`;
  homeFit();
}
function lobby() {
  if (ses?.mode === 'solo') return; closeOver();
  screen = 'lobby'; const host = ses?.mode === 'host', q = S.quick, P = S.players; view.insets(60, 60);
  ui.innerHTML = `<div class="corner">${sndBtn()}<button class="icon" data-a="exit" aria-label="나가기">${I.x}</button></div><div id="lobby"><div class="panel">
  ${q ? `<p class="note" style="font-size:22px;color:var(--ink)">곧 시작해요 <span id="cd"></span></p>` : `<div><p class="note">방 코드</p><p class="bigcode">${esc(ses?.code)}</p></div><button class="btn yel" data-a="share">초대 링크 보내기</button>`}
  <ul class="seats">${Array.from({ length: MAXP }, (_, i) => P[i] ? `<li>${dot(i)}${esc(P[i].name)}</li>` : `<li class="off">${i < S.fill ? '봇' : '빈자리'}</li>`).join('')}</ul>
  ${host && !q ? `<div class="opt"><span>모드</span><div class="seg">${[['adv', '협동 모험'], ['pvp', '난투']].map(([v, t]) => `<button data-a="kind" data-v="${v}" class="${(S.mode === 'adv') === (v === 'adv') ? 'on' : ''}">${t}</button>`).join('')}</div></div><div class="opt"><span>최소 인원 (봇으로 채움)</span><div class="seg">${(S.mode === 'adv' ? [1, 3, 5] : [2, 4, 6]).map(n => `<button data-a="fill" data-n="${n}" class="${S.fill === n ? 'on' : ''}">${n}</button>`).join('')}</div></div><div class="opt"><span>봇 실력</span><div class="seg">${[['순함', 0.2], ['보통', 0.5], ['매움', 0.95]].map(([t, v]) => `<button data-a="skill" data-n="${v}" class="${S.skill === v ? 'on' : ''}">${t}</button>`).join('')}</div></div><button class="btn pri" data-a="start">시작</button>` : q ? '<p class="note">경기 중에도 다른 사람이 봇 자리로 들어올 수 있어요</p>' : `<p class="note">${S.mode === 'adv' ? '협동 모험' : '난투'} · 방장이 시작하기를 기다리는 중</p>`}</div></div>`;
}
function game() {
  screen = 'game'; closeOver(); ui.innerHTML = `<div id="game"><div><div id="chips"></div><div class="sub"><span id="rt"></span><div>${sndBtn()}<button class="icon" data-a="exit" aria-label="나가기">${I.x}</button></div></div></div><div id="feed"></div>
  <div class="dock"><p class="hint" id="hint"></p><div class="time" id="time"><i></i></div><div class="row"><button class="btn" data-a="rest" id="rest">이번 턴 쉬기</button><button class="btn yel" data-a="emo" aria-label="한마디" style="width:60px;padding:0;display:grid;place-items:center">${I.chat.replace('<svg', '<svg width="26" height="26" fill="none" stroke="#17323a" stroke-width="2.6" stroke-linejoin="round"')}</button></div></div>
  <div id="emo" class="panel" hidden>${EMOTES.map((e, i) => `<button data-a="say" data-n="${i}">${e}</button>`).join('')}</div></div>`; emoOpen = false; fit();
}
function fit() { if (screen !== 'game') return; const land = innerWidth > innerHeight && innerHeight <= 520; view.insets(land ? 56 : ($('#chips')?.offsetHeight || 46) + 46, land ? 14 : ($('.dock')?.offsetHeight || 110) + 16); }
const ic = { heart: '<svg viewBox="0 0 24 24"><path d="M12 20C2 13 4 4 9 5c2 .3 3 2.500 3 2.500S13 5.300 15 5c5-1 7 8-3 15z" fill="#ff4f5e"/></svg>', star: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#f5a81c" stroke="#17363f" stroke-width="2"/><circle cx="12" cy="12" r="5.5" fill="#ffd95a"/></svg>', pearl: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#bdf3ff"/><circle cx="9.500" cy="9.500" r="2.300" fill="#fff" stroke="none"/></svg>', none: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#17323a55"/></svg>' };
function chips() {
  const e = $('#chips'); if (!e) return; const n = S.players.length; e.style.setProperty('--n', n > 4 ? 3 : n); const adv = S.mode === 'adv', live = i => (adv && S.ph !== 'aim' && S.ph !== 'fire') || S.ph === 'draft' || S.ph === 'final' || S.stones.some(s => s.a && s.o === i);
  e.innerHTML = S.players.map((p, i) => `<button class="chip ${i === me ? 'me' : ''} ${live(i) ? '' : 'dead'} ${p.rd && (S.ph === 'aim' || S.ph === 'draft' || S.ph === 'map') ? 'rd' : ''}" data-a="who" data-n="${i}">${dot(i)}<b>${esc(p.name)}</b><i>${+p.score}<small>${adv ? '점' : `/${+S.target}점`}</small></i></button>`).join('');
  if (adv) $('#rt').innerHTML = `<span class="res">${ic.heart}${+S.hearts}<small>/${+S.maxH}</small></span><span class="res">${ic.star}${+S.stars}</span><span class="res">${[0, 1, 2].map(i => i < S.pearls ? ic.pearl : ic.none).join('')}</span>`; else $('#rt').textContent = `${S.round || 1}라운드` + (S.ph === 'aim' || S.ph === 'fire' ? ` · ${S.turn}턴` : ''); fit();
}
function dock() {
  const h = $('#hint'); if (!h) return; const u = view.units(), aim = S.ph === 'aim', rd = S.players[me]?.rd, left = u.filter(s => !view.draft[s.i]).length, duck = !u.length; let t = '';
  const adv = S.mode === 'adv', N = adv && S.sea[S.cur], V = adv && S.sea[S.players[me]?.vote];
  if (me < 0) t = '구경하는 중'; else if (adv && S.ph === 'map') t = V ? `${V.see ? V.name + ' · ' + NODE[V.t].n : '안개 속 섬'}(으)로!` : '어느 섬으로 갈까? 눌러서 고르세요'; else if (adv && S.ph === 'sail') t = '돛을 올려라!'; else if (adv && aim && !rd && !duck && store.get('taught')) t = goal(S).split(':')[0].replace(/^(해골 대장|해골 주술사|해골 장군|해골 왕)$/, '$1 물리치기') + (S.turn >= 11 && !S.stones.some(s => s.boss) ? ` · 밀물까지 ${16 - S.turn}턴` : ''); else if (aim) t = rd ? '준비 끝! 다시 당기면 고칠 수 있어요' : duck ? '뗏목에서 조약돌을 던져 도와주세요' : u.length > 1 ? `알마다 당겼다 놓으세요 (${left}개 남음)` : '화면을 뒤로 당겼다 놓으세요';
  else if (S.ph === 'fire') t = '발사!'; h.textContent = t; $('#rest').style.visibility = adv && !aim ? 'hidden' : '';
  const r = $('#rest'); r.disabled = !aim || !!rd || me < 0; r.textContent = Object.keys(view.draft).length && !rd ? '이대로 준비' : '이번 턴 쉬기';
}
function closeOver(k) { if (!k || over.dataset.k === k) { over.innerHTML = ''; over.dataset.k = ''; arts = []; } }
let arts = [];
function sheet(k, html) { over.dataset.k = k; over.innerHTML = `<div class="scrim">${html}</div>`; arts = [...over.querySelectorAll('canvas[data-id]')].map(c => { c.width = c.clientWidth * 2; c.height = c.clientHeight * 2; return c; }); arts.forEach(c => paint(c, c.dataset.id, +c.dataset.o, 0)); const nd = over.querySelector('canvas[data-node]'); if (nd) { nd.width = 360; nd.height = 260; const x = nd.getContext('2d'); const n = S.sea[+nd.dataset.node], g = view.on3 && view.snap(view.prop({ shrine: 'building_well', tower: 'building_tower_B', shop: 'building_market' }[n.t]), 360, 260); if (g) { x.drawImage(g, 0, 0, 360, 260); view.resize(); } else nodeIcon(x, n, 180, 150, 120, 1); } const mo = over.querySelector('canvas[data-mon]'); if (mo) { mo.width = 360; mo.height = 260; if (view.on3) { const k = view.mon('drake'); view.anim(k, S.win ? 'Lie_Pose' : 'Idle', { force: 1 }); k.mx.update(0.5); mo.getContext('2d').drawImage(view.snap(k, 360, 260), 0, 0, 360, 260); view.resize(); } else monster(mo.getContext('2d'), 'drake', 180, 160, 80, 1); } }
function busy(t) { sheet('busy', `<div class="panel light" style="width:260px;text-align:center"><div class="spin"></div><p style="margin:0 0 14px;font-size:20px">${t}</p><button class="btn" data-a="cancel">취소</button></div>`); }
function free() { closeOver('busy'); }
function draft(fresh) {
  const p = S.players[me], of = S.offers?.[me], pick = p && of && !p.rd, key = pick ? 'pick' : 'wait'; if (over.dataset.k === 'draft' && !fresh && over.firstChild?.dataset.m === key) { const w = $('#wl'); if (w) w.textContent = waitTxt(); return; }
  if (pick) sheet('draft', `<div class="sheet"><h2>카드 한 장 고르기</h2><p>${S.mode === 'adv' ? '남은 모험 내내 효과가 이어져요' : S.round ? `1등 ${esc(S.players[S.skip]?.name)} 님은 이번에 못 골라요` : '경기 내내 효과가 이어져요'} · <span id="cd"></span></p><div>${of.map(id => CARDS[id] ? `<button class="card" data-a="pick" data-c="${id}"><canvas data-id="${id}" data-o="${me}"></canvas><div><b>${CARDS[id].n}${p.cards.includes(id) ? '<em>겹치기</em>' : ''}</b><span>${CARDS[id].d}</span></div></button>` : '').join('')}</div></div>`);
  else sheet('draft', `<div class="sheet"><h2>${S.skip === me ? '라운드 승리!' : '골랐어요'}</h2><p>${S.skip === me ? '이긴 사람은 카드를 고르지 않아요' : '새 능력을 얻었어요'}</p><p id="wl">${waitTxt()}</p></div>`);
  over.firstChild.dataset.m = key;
}
const waitTxt = () => { const w = S.players.filter(p => !p.rd).map(p => p.name); return w.length ? w.join(', ') + ' 고르는 중' : '곧 시작해요'; };
function finalAdv() {
  const b = +store.get('best') || 0, nb = S.found > b; if (nb) store.set('best', S.found); const host = ses?.mode !== 'guest', r = S.players.map((p, i) => ({ ...p, i })).sort((a, b) => b.score - a.score); if (S.win) sfx.play('win');
  sheet('final', `<div class="panel light" style="width:min(400px,100%);max-height:100%;overflow:auto;text-align:center"><canvas data-mon="1" style="width:150px;height:108px;margin-bottom:-6px;"></canvas><h2 style="margin:0;font-weight:400">${S.win ? '해골 왕을 물리쳤다!' : '모험은 여기까지'}</h2><p style="margin:4px 0 0;font-size:18px">섬 ${+S.found}/${S.sea.length}곳 탐험 · 여의주 ${+S.pearls}개${nb ? ' · 새 기록!' : ''}</p><ol class="rank" style="text-align:left">${r.map((p, k) => `<li class="${k ? '' : 'w'}">${dot(p.i)}<span>${esc(p.name)}</span><small>${+p.kills}마리</small>${+p.score}점</li>`).join('')}</ol><div class="stack">${host && !S.quick ? '<button class="btn pri" data-a="again">새 바다로</button>' : `<p class="note">${S.quick ? '잠시 뒤 새 모험이 시작돼요' : '방장이 다시 시작할 수 있어요'} <span id="cd"></span></p>`}<button class="btn" data-a="exit">나가기</button></div></div>`);
}
function final() {
  if (S.mode === 'adv') return finalAdv();
  const r = S.players.map((p, i) => ({ ...p, i })).sort((a, b) => (b.i === S.winner) - (a.i === S.winner) || b.score - a.score), w = S.players[S.winner], host = ses?.mode !== 'guest'; sfx.play('win');
  sheet('final', `<div class="panel light" style="width:min(400px,100%)"><h2 style="margin:0;text-align:center;font-weight:400">${S.winner === me ? '내가 이겼다!' : esc(w?.name) + ' 승리!'}</h2><ol class="rank" style="padding:0">${r.map(p => `<li class="${p.i === S.winner ? 'w' : ''}">${dot(p.i)}<span>${esc(p.name)}</span><small>${+p.kills}번 빠뜨림</small>${+p.score}점</li>`).join('')}</ol><div class="stack">${host && !S.quick ? '<button class="btn pri" data-a="again">한 판 더</button>' : `<p class="note">${S.quick ? '잠시 뒤 새 판이 시작돼요' : '방장이 다시 시작할 수 있어요'} <span id="cd"></span></p>`}<button class="btn" data-a="exit">나가기</button></div></div>`);
}
function who(i) { const p = S.players[i]; if (!p) return; const n = {}; p.cards.forEach(c => { if (CARDS[c]) n[c] = (n[c] || 0) + 1; }); sheet('who', `<div class="panel light" style="width:min(360px,100%);max-height:100%;overflow:auto"><h2 style="margin:0 0 6px;font-weight:400">${esc(p.name)}${p.bot ? ' (봇)' : ''}</h2>${Object.keys(n).map(c => `<div class="mini"><canvas data-id="${c}" data-o="${i}"></canvas><div><b>${CARDS[c].n}${n[c] > 1 ? ' ×' + n[c] : ''}</b>${CARDS[c].d}</div></div>`).join('') || '<p>아직 카드가 없어요</p>'}<button class="btn" data-a="close" style="margin-top:12px">닫기</button></div>`); }
function help() { sheet('help', `<div class="panel light" style="width:min(400px,100%);max-height:100%;overflow:auto"><h2 style="margin:0;font-weight:400">게임 방법</h2><ol><li>안개 낀 바다에서 갈 섬을 고르고, 여의주 3개를 모아 해골 왕을 물리치면 이겨요.</li><li>화면을 뒤로 당겼다 놓으면 조준 끝. 세게 당길수록 멀리 가요.</li><li>모두 조준하면 몬스터까지 <b>동시에</b> 움직여요. 빨간 화살표가 몬스터의 다음 행동이에요.</li><li>몬스터는 세게 부딪치거나 물에 빠뜨리면 쓰러져요. 우리가 빠지면 함께 쓰는 하트가 줄어요.</li><li>보물 섬과 석상 섬에서는 카드를 얻고, 샘물 섬에서는 하트를 채워요. 등대는 안개를 걷어 줘요.</li><li><b>난투</b>는 서로 밀어내는 대결이에요. 조준은 비밀이고, 빠지면 뗏목에서 조약돌로 복수해요. 10점을 먼저 넘긴 1등이 이겨요.</li></ol><button class="btn" data-a="close">닫기</button></div>`); }
function codeBox() { sheet('code', `<div class="panel light" style="width:min(340px,100%)"><h2 style="margin:0 0 12px;font-weight:400">방 코드 입력</h2><div class="stack"><div class="field"><input id="rc" class="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="방 코드 네 글자" placeholder="ABCD"></div><button class="btn pri" data-a="join">들어가기</button><button class="btn" data-a="close">취소</button></div></div>`); $('#rc').focus(); }
async function share() { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('room', ses.code); if (RELAY !== DEFAULT_RELAY) u.searchParams.set('relay', RELAY); const d = { title: '퐁당', text: `퐁당 한 판 하자! 방 코드 ${ses.code}`, url: u.href }; if (navigator.share) { try { await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(u.href); toast('초대 링크를 복사했어요'); } catch { toast('방 코드 ' + ses.code + ' 를 알려주세요'); } }
function saveName() { const i = $('#nm'); if (i) { NAME = cleanName(i.value); store.set('name', NAME); } }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) { if (e.target.classList?.contains('scrim') && ['who', 'help', 'code'].includes(over.dataset.k)) reopen(); return; }
  sfx.unlock(); sfx.play('tap'); const a = b.dataset.a, m = ses?.match, n = +b.dataset.n; saveName();
  ({
    snd: () => { sfx.toggle(); document.querySelectorAll('[data-a=snd]').forEach(x => { x.innerHTML = sfx.isOn() ? I.snd : I.mute; }); }, help, quick: quickPlay, make: makeRoom, code: codeBox, solo: () => solo('adv'), brawl: () => solo('pvp'), kind: () => setKind(b.dataset.v), close: reopen,
    inv: () => joinRoom(b.dataset.c), join: () => { const c = $('#rc').value.trim().toUpperCase(); validCode(c) ? joinRoom(c) : toast('영문 네 글자를 입력해 주세요 (I, O 제외)'); },
    cancel: () => { epoch++; if (ses?.mode === 'demo') free(); else { endSession(); home(); } }, exit: () => { endSession(); home(); }, share,
    fill: () => m?.setOpt('fill', n), skill: () => m?.setOpt('skill', n), start: () => m?.start(), again: () => m?.start(),
    pick: () => { act({ t: 'pick', c: b.dataset.c }); sfx.play('lock'); }, who: () => who(n),
    rest: () => { if (S?.ph !== 'aim') return; act({ t: 'aim', a: { ...view.draft }, r: 1 }); if (S.players[me]) S.players[me].rd = 1; dock(); chips(); sfx.play('lock'); },
    emo: () => { emoOpen = !emoOpen; $('#emo').hidden = !emoOpen; }, say: () => { act({ t: 'em', k: n }); emoOpen = false; $('#emo').hidden = true; },
  })[a]?.();
});
function reopen() { closeOver(); if (screen === 'game' && S?.ph === 'draft') draft(true); if (screen === 'game' && S?.ph === 'final') final(); }
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rc') $('[data-a=join]').click(); if (e.key === 'Escape' && ['who', 'help', 'code'].includes(over.dataset.k)) reopen(); });
const cv = view.cv; let pid = null;
cv.addEventListener('pointerdown', e => { sfx.unlock(); if (emoOpen) { emoOpen = false; $('#emo').hidden = true; } if (screen !== 'game' || pid !== null || !view.down(e.clientX, e.clientY)) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch {} });
cv.addEventListener('pointermove', e => { if (e.pointerId === pid) view.move(e.clientX, e.clientY); });
const up = c => e => { if (e.pointerId !== pid) return; pid = null; const a = view.up(c); if (!a || S?.ph !== 'aim') return; const u = view.units(), r = !u.length || u.every(s => a[s.i]); act({ t: 'aim', a, r: r ? 1 : 0 }); if (r && S.players[me]) S.players[me].rd = 1; store.set('taught', '1'); view.teach = false; sfx.play('lock'); chips(); dock(); };
cv.addEventListener('pointerup', up(false)); cv.addEventListener('pointercancel', up(true)); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', () => { if (screen === 'home') homeFit(); fit(); });

let prev = performance.now(), ls = -1;
function loop(t) {
  const dt = (t - prev) / 1000; prev = t; view.frame(dt);
  if (S && ses?.mode !== 'demo') {
    const left = dl ? Math.max(0, dl - t) : 0, sec = Math.ceil(left / 1000), i = $('#time i'); if (i) { i.style.transform = `scaleX(${S.ph === 'aim' || S.ph === 'map' ? Math.min(1, left / dlTotal) : 0})`; $('#time').classList.toggle('hot', left < 3000); }
    if (sec !== ls) { ls = sec; document.querySelectorAll('#cd').forEach(c => { c.textContent = dl ? sec + '초' : ''; }); if (S.ph === 'aim' && sec <= 3 && sec > 0 && !S.players[me]?.rd) sfx.play('tick'); }
    // 시간이 다 됐는데 당기는 중이면 그대로 쏜다
    if (S.ph === 'aim' && left < 120 && !skipSent && me >= 0) { skipSent = true; if (view.drag?.a) { const a = view.up(); pid = null; if (a) { act({ t: 'aim', a, r: 1 }); } } }
  }
  if (kills.length && t - kills[0].t > 3200) { kills.shift(); feed(); }
  if (arts.length) arts.forEach(c => paint(c, c.dataset.id, +c.dataset.o, t / 1000));
  requestAnimationFrame(loop);
}
home(); requestAnimationFrame(loop); addEventListener('pagehide', () => { ses?.host?.close(); ses?.guest?.close(); });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__pd = { get S() { return S; }, get me() { return me; }, get ses() { return ses; }, view }; // 브라우저 시험용
