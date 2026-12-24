// cp32-online-relay 클라이언트. 서버는 고치지 않는다.
// 릴레이의 방은 1:1 이므로, 방장이 자리(2~6)마다 방을 하나씩 연다. 방 코드 = 머리글자 + 네 글자 + 자리 번호.
import { MAXP, VER } from './data.js';
const PROTO = 'cp32-online-relay-v1', MODE = 'PVP', GAME = 'pongdang';
export const DEFAULT_RELAY = 'wss://cp32-online-relay.onrender.com/online';
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => AB[b % AB.length]).join('');
export const validCode = c => /^[A-HJ-NP-Z]{4}$/.test(c);
const QUICK = ['MA', 'MB', 'MC', 'MD', 'ME', 'MF'];
const roomOf = (code, seat) => (code.length === 2 ? 'Z' + code + 'ZZ' : 'P' + code) + seat;
const wait = ms => new Promise(r => setTimeout(r, ms));

class Link { // 릴레이 연결 하나 = 상대 한 명
  constructor(url, pid) { this.url = url; this.pid = pid; this.token = null; this.waiters = []; this.onMsg = this.onEnd = this.onPeer = this.onCommit = () => {}; }
  open(ms = 9000) {
    return new Promise((ok, no) => {
      let ws; try { ws = this.ws = new WebSocket(this.url); } catch (e) { return no(e); }
      const t = setTimeout(() => { this.close(); no(new Error('timeout')); }, ms);
      ws.onopen = () => this.raw({ type: 'relay.hello' });
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        this.seen = Date.now();
        if (m.type === 'relay.ready') { clearTimeout(t); this.hb = setInterval(() => this.raw({ type: 'heartbeat', at: Date.now() }), 9000); return ok(this); }
        if (m.type === 'session.commit') { this.token = m.sessionToken; this.onCommit(); }
        if (m.type === 'relay.message' && m.sessionToken === this.token) return this.onMsg(m.payload);
        if (m.type === 'session.peer-disconnected') this.onPeer(false);
        if (m.type === 'session.ended') { this.token = null; this.onEnd('ended'); }
        const w = this.waiters.shift(); if (w) { if (w.types.includes(m.type)) w.ok(m); else this.waiters.unshift(w); }
      };
      ws.onclose = () => { clearTimeout(t); clearInterval(this.hb); no(new Error('closed')); for (const w of this.waiters.splice(0)) w.ok({ type: 'closed' }); if (!this.dead) { this.dead = true; this.token = null; this.onEnd('closed'); } };
      ws.onerror = () => {};
    });
  }
  raw(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ protocol: PROTO, playerId: this.pid, ...o })); }
  ask(o, types, ms = 6000) {
    return new Promise(ok => { const w = { types, ok }; this.waiters.push(w); this.raw(o); setTimeout(() => { const i = this.waiters.indexOf(w); if (i >= 0) { this.waiters.splice(i, 1); ok({ type: 'timeout' }); } }, ms); });
  }
  create(code, seat) { return this.ask({ type: 'room.create', mode: MODE, roomCode: roomOf(code, seat) }, ['room.hosting', 'session.commit', 'session.failed']); }
  join(code, seat) { return this.ask({ type: 'room.join', mode: MODE, roomCode: roomOf(code, seat) }, ['room.waiting', 'session.commit', 'session.failed']); }
  send(p) { if (this.token) this.raw({ type: 'relay.message', sessionToken: this.token, payload: { g: GAME, ...p } }); }
  leave() { this.token = null; this.raw({ type: 'session.leave', reason: 'left' }); }
  close() { this.dead = true; clearInterval(this.hb); try { this.leave(); this.ws?.close(); } catch {} }
}

export class Host { // onJoin(id,name)->idx, onLeave(id), onMsg(idx는 호출자가 id로 찾음)
  constructor(url, pid, cb) { this.url = url; this.pid = pid; this.cb = cb; this.seats = []; this.alive = true; }
  async start(code) {
    this.code = code;
    const first = await this.seat(2); if (!first) { this.close(); return false; }
    for (let s = 3; s <= MAXP; s++) this.seat(s).catch(() => {});
    this.beat = setInterval(() => this.cast({ t: 'hb' }), 3000);
    return true;
  }
  async seat(n) {
    const L = new Link(this.url, this.pid), q = { n, L, id: null }; this.seats[n] = q;
    const drop = () => { if (q.id) { const id = q.id; q.id = null; this.cb.onLeave(id); } };
    const reopen = async () => {
      drop(); clearTimeout(q.tm); if (!this.alive || q.re) return; q.re = true;
      if (L.token) L.leave();
      if (L.dead || L.ws?.readyState !== 1) { L.close(); await wait(1500); if (this.alive) { if (!await this.seat(n).catch(() => false) && this.alive) { await wait(4000); if (this.alive && !this.seats[n].L.token) this.seat(n).catch(() => {}); } } return; }
      const r = await L.create(this.code, n); q.re = false;
      if (r.type === 'closed' || r.type === 'session.failed' || r.type === 'timeout') { L.close(); await wait(3000); if (this.alive) this.seat(n).catch(() => {}); }
    };
    L.onEnd = reopen;
    L.onPeer = () => { clearTimeout(q.tm); q.tm = setTimeout(reopen, 2500); };
    L.onCommit = () => { clearTimeout(q.tm); q.tm = setTimeout(() => { if (!q.id) reopen(); }, 8000); }; // 인사가 없으면 비운다
    L.onMsg = m => {
      if (!m || m.g !== GAME) return;
      if (m.t === 'hi') {
        if (m.v !== VER) { L.send({ t: 'no', why: 'ver' }); return; }
        const id = String(m.id || '').slice(0, 40); if (!id || (q.id && q.id !== id)) return;
        for (const o of this.seats) if (o && o !== q && o.id === id) { o.id = null; o.L.leave(); o.L.onEnd('dup'); }
        q.id = id; const i = this.cb.onJoin(id, m.name); if (i < 0) { q.id = null; L.send({ t: 'no', why: 'full' }); return; }
        clearTimeout(q.tm); return;
      }
      if (q.id) this.cb.onMsg(q.id, m);
    };
    await L.open();
    if (!this.alive) { L.close(); return false; }
    const r = await L.create(this.code, n);
    if (r.type === 'room.hosting' || r.type === 'session.commit') return true;
    L.onEnd = () => {}; L.close(); return false;
  }
  cast(m) { for (const q of this.seats) if (q?.id) q.L.send(m); }
  to(id, m) { for (const q of this.seats) if (q?.id === id) q.L.send(m); }
  close() { this.alive = false; clearInterval(this.beat); for (const q of this.seats) if (q) { clearTimeout(q.tm); q.L.close(); } }
}

export class Guest { // cb: onMsg(m), onLost()
  constructor(url, pid, cb) { this.url = url; this.pid = pid; this.cb = cb; }
  // seat 를 주면 그 자리만(방장 교체 때), 아니면 빈자리를 차례로 찾는다. 결과: ok | none | full | error
  async join(code, name, id, seat = 0) {
    const L = this.L = new Link(this.url, this.pid);
    try { await L.open(); } catch { return 'error'; }
    let ok = false;
    for (let s = seat || 2; s <= (seat || MAXP) && !ok; s++) {
      const r = await L.join(code, s);
      if (r.type === 'session.commit') ok = true;
      else if (r.type === 'room.waiting') {
        if (seat) { const t = Date.now(); while (!L.token && !L.dead && Date.now() - t < 14000) await wait(100); ok = !!L.token; }
        else if (s === 2) { L.close(); return 'none'; }
      } else if (r.type === 'closed' || r.type === 'timeout') { L.close(); return 'error'; }
    }
    if (!ok) { L.close(); return seat ? 'none' : 'full'; }
    return new Promise(done => {
      let settled = false; const end = v => { if (!settled) { settled = true; clearTimeout(tm); if (v !== 'ok') { L.close(); clearInterval(this.watch); } done(v); } };
      const tm = setTimeout(() => end('error'), 6000);
      const lost = why => { if (!settled) return end('error'); if (this.gone) return; this.close(); this.cb.onLost(why); };
      this.last = Date.now();
      L.onEnd = lost;
      let pt; L.onPeer = () => { clearTimeout(pt); pt = setTimeout(() => lost('host'), 4000); };
      L.onMsg = m => {
        if (!m || m.g !== GAME) return; this.last = Date.now();
        if (m.t === 'no') return end(m.why === 'ver' ? 'ver' : 'full');
        if (this.gone) return; this.cb.onMsg(m); if (m.t === 'S') end('ok');
      };
      let tickAt = Date.now();
      this.watch = setInterval(() => { const n = Date.now(); if (n - tickAt > 3000) this.last = n; tickAt = n; if (settled && n - this.last > 12000) lost('host'); }, 1000); // 화면이 꺼졌다 켜진 경우는 다시 센다
      L.send({ t: 'hi', v: VER, id, name });
    });
  }
  send(m) { this.L?.send(m); }
  close() { this.gone = true; clearInterval(this.watch); this.L?.close(); }
}

// 바로 대전: 공개 방을 차례로 두드려 보고, 비어 있으면 직접 연다.
export async function quick(url, pid, name, id, mkGuest, mkHost) {
  for (const code of QUICK) {
    for (let k = 0; k < 2; k++) {
      const g = mkGuest(), r = await g.join(code, name, id);
      if (r === 'ok') return { guest: g, code };
      if (r === 'ver') return { err: 'ver' };
      if (r === 'full') break;
      if (r === 'error') { if (k) break; continue; }
      const h = mkHost(); let ok = false; try { ok = await h.start(code); } catch { h.close(); }
      if (ok) return { host: h, code };
      await wait(400 + Math.random() * 600);
    }
  }
  return { err: 'error' };
}
