// 중계 서버는 두 명씩만 이어 준다. 그래서 방장이 자리(2·3·4번)마다 방을 하나씩 열고, 손님은 빈자리를 차례로 두드린다.
const PROTO = 'cp32-online-relay-v1', AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ', TAG = 'sseolmul1';
export const DEFAULT_URL = 'wss://cp32-online-relay.onrender.com/online';
export const newCode = () => Array.from({ length: 5 }, () => AB[Math.random() * AB.length | 0]).join('');
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 10);
class Link {   // 1:1 연결 하나. 끊기면 같은 자리로 다시 붙는다.
  constructor(url, pid, on) { Object.assign(this, { url, pid, on, token: null, dead: false, tries: 0, open: false, ready: false }); }
  start(first) { this.first = first; this.dial(); return this; }
  dial() {
    if (this.dead) return; let ws; try { ws = new WebSocket(this.url); } catch { return this.on('fail', 'URL'); } this.ws = ws;
    ws.onopen = () => { this.raw({ type: 'relay.hello' }); if (this.token) this.raw({ type: 'session.resume', sessionToken: this.token }); else this.raw(this.first); clearInterval(this.hb); this.hb = setInterval(() => this.raw({ type: 'heartbeat', at: Date.now() }), 9000); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } this.recv(m); };
    ws.onclose = () => { clearInterval(this.hb); if (this.ws !== ws || this.dead) return; this.ready = false; this.on('drop'); if (++this.tries > 14) return this.on('fail', 'LOST'); setTimeout(() => this.dial(), Math.min(4000, 300 * this.tries)); };
  }
  recv(m) {
    if (m.type === 'session.commit') { this.token = m.sessionToken; this.ready = true; this.tries = 0; this.on('ready', m); }
    else if (m.type === 'relay.message') { if (m.payload?.g === TAG) this.on('msg', m.payload); }
    else if (m.type === 'room.hosting') { this.tries = 0; this.on('hosting'); }
    else if (m.type === 'session.failed') { if (m.code === 'SESSION_EXPIRED') this.token = null; this.on('fail', m.code); }
    else if (m.type === 'session.ended') { this.token = null; this.ready = false; this.on('ended'); }
    else if (m.type === 'session.peer-disconnected') this.on('away'); else if (m.type === 'session.peer-reconnected') this.on('back');
  }
  raw(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ protocol: PROTO, playerId: this.pid, ...o })); }
  send(p) { if (this.ready && this.ws.bufferedAmount < 60000) this.raw({ type: 'relay.message', sessionToken: this.token, payload: { g: TAG, ...p } }); }
  close(leave) { if (leave && this.token) this.raw({ type: 'session.leave', reason: 'left' }); this.dead = true; clearInterval(this.hb); try { this.ws?.close(); } catch { } }
}
// on: status(text) / join(pid) / leave(pid) / msg(from, payload) / host-lost / full / none
export class Net {
  constructor(url, on) { this.url = url; this.on = on; this.id = newId(); this.role = 'solo'; this.code = ''; this.links = new Map(); this.up = null; this.gen = 0; }
  host(code) { this.leave(); this.role = 'host'; this.code = code; for (const s of '234') this.slot(s); }
  slot(s, wait = 0) {
    if (this.role !== 'host') return; const gen = this.gen; const slot = { s, pid: null, link: null };
    const again = ms => { if (gen !== this.gen) return; slot.link.close(false); this.links.delete(s); if (slot.pid) { const p = slot.pid; slot.pid = null; this.on('leave', p); } setTimeout(() => { if (gen === this.gen) this.slot(s); }, ms); };
    slot.link = new Link(this.url, `sm-${this.id}-${s}`, (e, d) => { if (gen !== this.gen) return;
      if (e === 'hosting') this.on('hosting', this.code); else if (e === 'msg') { if (d.k === 'hi' && slot.pid !== d.id) { slot.pid = d.id; this.on('join', d.id, d); } else if (slot.pid) this.on('msg', slot.pid, d); }
      else if (e === 'ended') again(300); else if (e === 'away') { clearTimeout(slot.tm); slot.tm = setTimeout(() => { slot.link.raw({ type: 'session.leave' }); again(400); }, 25000); this.on('away', slot.pid); } else if (e === 'back') clearTimeout(slot.tm);
      else if (e === 'fail') { if (d === 'ROOM_CODE_CONFLICT' || d === 'SESSION_EXPIRED') again(1500); else if (d === 'LOST' || d === 'URL') this.on('offline'); } });
    this.links.set(s, slot); setTimeout(() => { if (gen === this.gen) slot.link.start({ type: 'room.create', mode: 'PVP', roomCode: this.code + s }); }, wait);
  }
  join(code, hello, order = '234') {
    this.leave(); this.role = 'guest'; this.code = code; const gen = this.gen; let i = 0, full = 0;
    const next = () => { if (gen !== this.gen) return; this.up?.close(false); if (i >= order.length) { this.role = 'solo'; return this.on(full ? 'full' : 'none'); } const s = order[i++]; let done = false;
      const tm = setTimeout(() => { if (!done) { this.role = 'solo'; this.up.close(false); this.on('none'); } }, 9000);
      this.up = new Link(this.url, `sm-${this.id}`, (e, d) => { if (gen !== this.gen) return;
        if (e === 'ready') { done = true; clearTimeout(tm); this.up.send({ k: 'hi', id: this.id, ...hello() }); if (d.resumed) this.on('back'); else this.on('joined'); } else if (e === 'msg') this.on('msg', 'host', d); else if (e === 'drop') this.on('drop');
        else if (e === 'ended') { clearTimeout(this.awayT); this.on('host-lost'); } else if (e === 'away') { this.on('host-away'); clearTimeout(this.awayT); this.awayT = setTimeout(() => { if (gen !== this.gen) return; this.up.raw({ type: 'session.leave' }); this.on('host-lost'); }, 10000); } else if (e === 'back') { clearTimeout(this.awayT); this.on('back'); } else if (e === 'fail') { if (!done && (d === 'ROOM_FULL' || d === 'SELF_MATCH_REJECTED')) { full++; clearTimeout(tm); next(); } else if (d === 'SESSION_EXPIRED') this.on('host-lost'); else if (d === 'LOST' || d === 'URL') { clearTimeout(tm); this.on('offline'); } else if (!done) { clearTimeout(tm); this.role = 'solo'; this.on('none'); } } });
      this.up.start({ type: 'room.join', mode: 'PVP', roomCode: code + s }); };
    next();
  }
  toHost(p) { this.up?.send(p); }
  toAll(p, not) { for (const s of this.links.values()) if (s.pid && s.pid !== not) s.link.send(p); }
  to(pid, p) { for (const s of this.links.values()) if (s.pid === pid) s.link.send(p); }
  leave() { this.gen++; for (const s of this.links.values()) s.link.close(true); this.links.clear(); this.up?.close(true); this.up = null; this.role = 'solo'; }
}
