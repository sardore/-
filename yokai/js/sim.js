// 규칙. 화면을 모른다. 일어난 일은 fx(이름, …) 로 알린다.
import { FW, WALL, HX0, HX1, HERO, MOB, BOSS, WAVES, CARD, SKILL, ALLY, SLOT, UP, ALV, FIX, hpScale } from './data.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Sim {
  constructor(fx = () => {}, seed = Math.random() * 2 ** 31, save) {
    this.fx = fx; this.s = seed >>> 0; this.t = 0; this.wave = 0; this.coin = 0; this.hp = this.max = HERO.hp; this.lv = {}; for (const k in CARD) this.lv[k] = 0; this.ally = [null, null, null, null]; this.kills = 0; this.phase = 'prep'; this.cards = null; this.x = this.tx = FW / 2; this.cd = 0; this.stun = 0; this.inv = 0; this.shots = 0; this.skcd = [0, 0, 0]; this.clear();
    if (save) { for (const k of ['s', 'wave', 'coin', 'hp', 'max', 'kills', 'cards']) this[k] = save[k]; Object.assign(this.lv, save.lv); this.ally = save.ally.map(a => a && { ...a, cd: 0 }); }
  }
  save() { const { s, wave, coin, hp, max, kills, cards, lv } = this; return { v: 1, s, wave, coin, hp, max, kills, cards, lv, ally: this.ally.map(a => a && { k: a.k, lv: a.lv }) }; }
  R() { let t = this.s = this.s + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  clear() { this.mobs = []; this.shot = []; this.eshot = []; this.queue = []; this.zones = []; this.boss = null; this.freeze = 0; }

  // ── 정비
  roll() { const pool = Object.keys(CARD).filter(k => this.lv[k] < CARD[k].max && (k !== 'ally' || this.ally.some(Boolean)) && (k !== 'wall' || this.wave > 1)), out = []; while (out.length < 3 && pool.length) out.push(pool.splice(this.R() * pool.length | 0, 1)[0]); this.cards = out; }
  pick(k) { if (!this.cards?.includes(k)) return false; this.lv[k]++; if (k === 'wall') { this.max += 25; this.hp = Math.min(this.max, this.hp + 40); } this.cards = null; return true; }
  price(i, k) { const a = this.ally[i]; return a ? (a.lv < 3 ? UP[a.lv] : null) : ALLY[k].cost + 25 * this.ally.filter(Boolean).length; }
  buy(i, k) { const c = this.price(i, k); if (c === null || c > this.coin) return false; this.coin -= c; if (this.ally[i]) this.ally[i].lv++; else this.ally[i] = { k, lv: 1, cd: 0 }; return true; }
  fix() { if (this.coin < FIX.cost || this.hp >= this.max) return false; this.coin -= FIX.cost; this.hp = Math.min(this.max, this.hp + FIX.hp); return true; }
  go() { // 다음 웨이브
    this.wave++; this.phase = 'fight'; this.clear(); this.wt = 0; this.stun = 0; let w = WAVES[this.wave - 1];
    if (!w) { const n = this.wave - 20; w = n % 5 === 0 ? [['BOSS', ['frog', 'tanuki', 'tengu', 'dragon'][(n / 5 - 1) % 4]]] : null; if (!w) { const ks = Object.keys(MOB); w = []; for (let t = 0; t < 26; t += 3.2) { const k = ks[this.R() * ks.length | 0], n = Math.max(1, Math.round((k === 'mouse' ? 16 : k === 'beast' ? 2 : 6) * (1 + this.R() * 0.5))); w.push([k, n, k === 'mouse' ? 0.2 : 0.8, t, k === 'mouse' ? 'c' : k === 'bat' ? 'v' : 'r']); } } }
    for (const [k, n, gap, at, f] of w) { if (k === 'BOSS') { this.queue.push({ t: 2.2, boss: n }); continue; } const cx = 30 + this.R() * (FW - 60); for (let i = 0; i < n; i++) { let x = 20 + this.R() * (FW - 40), t = at + i * gap, y = -14; if (f === 'c') x = cx + (i % 2 ? 5 : -5); if (f === 'l') x = (i + 0.5) * FW / n; if (f === 'v') { const m = i - (n - 1) / 2; x = clamp(cx, 60, FW - 60) + m * 15; y -= Math.abs(m) * 11; } this.queue.push({ t, k, x, y }); } }
    this.queue.sort((a, b) => a.t - b.t); this.total = this.queue.length; this.fx('wave', this.wave, !!this.queue[0]?.boss);
  }
  spawn(k, x, y = -14, o = {}) { const d = MOB[k], hp = Math.round(d.hp * hpScale(this.wave)); const m = { k, x, y, hp, mx: hp, r: d.r || 8, spd: d.spd * (0.92 + this.R() * 0.16), ph: this.R() * TAU, slow: 0, slowT: 0, frz: 0, flash: 0, atk: 0, t: 0, id: this.nid = (this.nid || 0) + 1, x0: x, ...o }; if (k === 'mole') m.under = true; if (k === 'flam') m.stop = 60 + this.R() * 75; if (k === 'owl') m.stop = 50 + this.R() * 50; this.mobs.push(m); return m; }

  update(dt) {
    this.t += dt; if (this.phase !== 'fight') return; this.wt += dt;
    // 닌자
    const dx = this.tx - this.x, st = HERO.speed * dt; this.mv = Math.abs(dx) > 0.5 ? Math.sign(dx) : 0; if (this.stun > 0) { this.stun -= dt; this.mv = 0; } else { this.x = clamp(this.x + clamp(dx, -st, st), HX0, HX1); this.cd -= dt; if (this.cd <= 0) this.fire(); } this.inv -= dt;
    for (let i = 0; i < 3; i++) this.skcd[i] = Math.max(0, this.skcd[i] - dt);
    while (this.queue.length && this.queue[0].t <= this.wt) { const q = this.queue.shift(); if (q.boss) this.bossIn(q.boss); else this.spawn(q.k, q.x, q.y); }
    if (this.freeze > 0) this.freeze -= dt;
    for (const m of this.mobs) if (!m.dead) this.think(m, dt);
    this.allies(dt); this.bullets(dt);
    for (const z of this.zones) { z.t -= dt; if (z.t <= 0) { z.done = true; this.blast(z.x, z.y, z.r, z.d, z.src); this.fx(z.fx, z.x, z.y, z.r); } } this.zones = this.zones.filter(z => !z.done);
    this.mobs = this.mobs.filter(m => !m.dead);
    if (this.hp <= 0) { this.hp = 0; this.phase = 'dead'; this.fx('dead'); return; }
    if (!this.queue.length && !this.mobs.length && !this.boss) { this.phase = 'clear'; const bonus = 14 + this.wave * 2; this.gain(bonus); this.eshot = []; this.roll(); this.fx('clear', bonus); if (this.wave === 20) this.fx('win'); }
  }
  gain(n) { n = Math.round(n * (1 + 0.2 * this.lv.gold)); this.coin += n; return n; }
  hurt(n, x) { if (this.phase !== 'fight') return; this.hp -= n; this.fx('wall', n, x); }
  get power() { return HERO.dmg * (1 + 0.3 * this.lv.dmg); }
  fire() {
    const L = this.lv, n = L.multi + 1, d = this.power * [1, 0.85, 0.75, 0.68, 0.62][L.multi]; this.cd = HERO.rate / (1 + 0.2 * L.rate); this.shots++; const bomb = L.boom && this.shots % [7, 5, 4][L.boom - 1] === 0;
    for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; this.shot.push({ k: bomb && i === (n - 1) >> 1 ? 'bomb' : 'kunai', x: this.x + o * 7, y: HERO.y - 14, vx: o * 13, vy: -HERO.bullet, d, p: L.pierce, hit: [], me: 1, r: 5 }); } this.fx('shot', this.x);
  }
  skill(i) { const s = SKILL[i]; if (this.phase !== 'fight' || this.wave < s.from || this.skcd[i] > 0) return false; const L = this.lv.scroll, p = (1 + 0.25 * L) * hpScale(this.wave) ** 0.85; this.skcd[i] = s.cd * (1 - 0.15 * L);
    if (s.id === 'fire') for (let k = 0; k < 7; k++) this.zones.push({ x: this.x, y: WALL - 22 - k * 36, r: 27, d: 34 * p, t: 0.06 + k * 0.07, fx: 'boom', src: 'skill' });
    if (s.id === 'ice') { this.freeze = 3; for (const m of [...this.mobs]) if (!m.under && !m.dead) this.damage(m, 8 * p, 'skill'); }
    if (s.id === 'bolt') { const L = this.targets().sort((a, b) => b.hp - a.hp).slice(0, 8); L.forEach((m, i) => this.zones.push({ x: m.x, y: m.y - 6, r: 12, d: 52 * p, t: 0.05 + i * 0.08, fx: 'bolt', src: 'skill' })); }
    this.fx('skill', s.id); return true; }
  targets() { return this.mobs.filter(m => !m.dead && !m.under && m.y > 4 && !m.gone); }

  damage(m, d, src, x = m.x, y = m.y - 8) {
    if (m.dead || m.under || m.gone) return 0; const a = MOB[m.k]?.armor; if (a && src !== 'skill' && src !== 'boom') { d = Math.max(d * 0.35, d - a * Math.sqrt(hpScale(this.wave))); if (d < 3 * Math.sqrt(hpScale(this.wave)) && src === 'me') this.fx('tink', x, y); }
    let c = false; if (src === 'me' && this.R() < 0.1 * this.lv.crit) { d *= 2.5; c = true; } if (m.part) { d *= 0.45; m = m.part; } m.hp -= d; m.flash = 0.08; if (m.guard !== undefined) m.guard -= d; this.fx('hit', x, y, d, c, src); if (m.hp <= 0) this.kill(m); return d;
  }
  kill(m) {
    if (m.dead) return; m.dead = true; this.kills++;
    if (m.boss) { this.boss = null; this.gain(BOSS[m.k].coin); this.eshot = []; for (const o of this.mobs) if (o !== m && !o.dead) { o.dead = true; if (!o.seg) this.fx('die', o); } this.fx('bossdie', m); return; }
    const d = MOB[m.k], g = this.gain(d.coin * (m.kid ? 0.5 : 1)); this.fx('die', m, g);
    if (m.k === 'lantern') this.zones.push({ x: m.x, y: m.y - 6, r: 34, d: 26 * hpScale(this.wave), t: 0.12, fx: 'boom', src: 'boom' });
    if (m.k === 'slimeL') for (const o of [-15, 0, 15]) this.spawn('slime', clamp(m.x + o, 14, FW - 14), m.y + (o ? -4 : 4), { kid: 1 });
  }
  blast(x, y, r, d, src) { for (const m of [...this.mobs]) if (!m.dead && Math.hypot(m.x - x, m.y - 7 - y) < r + m.r * 0.6) this.damage(m, d, src); if (src !== 'ally') for (const e of this.eshot) if (Math.hypot(e.x - x, e.y - y) < r) e.dead = true; }

  think(m, dt) {
    m.t += dt; m.flash -= dt; if (m.boss) return this['b_' + m.k](m, this.freeze > 0 ? dt * 0.25 : dt); if (m.seg) return;
    if (this.freeze > 0 && !m.under) { m.still = true; return; } m.still = false; m.slowT -= dt; const sp = m.spd * (m.slowT > 0 ? 1 - m.slow : 1);
    if (m.at) { m.atk -= dt; if (m.atk <= 0) { m.atk = 1.15; m.bite = 0.2; this.hurt(MOB[m.k].dmg, m.x); } m.bite -= dt; return; }
    let v = sp; const wob = (a, f) => { m.x = clamp(m.x0 + Math.sin(m.t * f + m.ph) * a, 10, FW - 10); };
    switch (m.k) {
      case 'slime': v = sp * (0.35 + 1.3 * Math.max(0, Math.sin(m.t * 4 + m.ph))); break;
      case 'slimeL': v = sp * (0.35 + 1.3 * Math.max(0, Math.sin(m.t * 3 + m.ph))); break;
      case 'mouse': wob(9, 5); break; case 'bat': wob(20, 2.6); break;
      case 'flam': if (m.y > m.stop) { v = 0; wob(12, 1.3); m.cd = (m.cd ?? 1.2) - dt; if (m.cd <= 0) { m.cd = 3.1; m.cast = 0.25; this.enemyShot(m.x, m.y - 6, this.x, 78, 'fire', 5); } m.cast -= dt; if (m.t > 26) m.stop = 999; } break;
      case 'owl': if (!m.dive) { if (m.y > m.stop) { v = 0; wob(34, 1.5); if ((m.hold = (m.hold || 0) + dt) > 3.2) { m.dive = 1; this.fx('dive', m.x, m.y); } } } else v = sp * 5.2; break;
      case 'mole': if (m.under && m.y > 178) { m.under = false; m.up = 0.35; this.fx('dig', m.x, m.y); } if (m.up > 0) { m.up -= dt; v = 0; } break;
      case 'mush': m.cd = (m.cd ?? 2) - dt; if (m.cd <= 0) { m.cd = 2.6; let any = 0; for (const o of this.mobs) if (o !== m && !o.boss && !o.seg && !o.under && o.hp < o.mx && Math.hypot(o.x - m.x, o.y - m.y) < 46) { o.hp = Math.min(o.mx, o.hp + o.mx * 0.22); any = 1; this.fx('mend', o.x, o.y); } if (any) this.fx('spore', m.x, m.y); } break;
    }
    m.y += v * dt; if (m.y >= WALL) { m.y = WALL; if (m.k === 'lantern') { m.dead = true; this.hurt(MOB.lantern.dmg, m.x); this.fx('boom', m.x, m.y - 4, 26); } else if (m.k === 'owl' && m.dive) { m.at = true; m.atk = 0; } else { m.at = true; m.atk = 0.5; } }
  }
  enemyShot(x, y, tx, v, k, d, hp = 1, spread = 0) { const a = Math.atan2(HERO.y - 6 - y, tx - x) + spread; this.eshot.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k, d, hp, r: k === 'rock' ? 7 : 5, t: 0 }); this.fx('eshot', x, y); }

  bullets(dt) {
    for (const b of this.shot) {
      if (this.lv.home && b.me) { let t = null, bd = 46; for (const m of this.mobs) if (!m.dead && !m.under && !m.gone && m.y < b.y - 6 && !b.hit.includes(m)) { const d = Math.abs(m.x - b.x); if (d < bd && b.y - m.y < 130) { bd = d; t = m; } } if (t) b.vx += clamp((t.x - b.x) * 9, -260, 260) * this.lv.home * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < -12 || b.x < -20 || b.x > FW + 20 || b.y > 330) { b.dead = true; continue; }
      if (b.lob) { b.lt -= dt; if (b.lt <= 0) { b.dead = true; this.blast(b.tx, b.ty, 25, b.d, 'ally'); this.fx('boom', b.tx, b.ty, 25); } continue; }
      if (b.me) for (const e of this.eshot) if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 5) { e.hp--; b.dead = true; if (e.hp <= 0) { e.dead = true; this.fx('pop', e.x, e.y); } else this.fx('tink', e.x, e.y); break; }
      if (b.dead) continue;
      for (const m of this.mobs) {
        if (m.dead || m.under || m.gone || b.hit.includes(m) || Math.abs(m.x - b.x) > m.r + b.r * 0.6 || b.y > m.y + 3 || b.y < m.y - m.r * 2) continue; if (b.hit.length && m.part && b.hit.some(o => o.part === m.part || o === m.part)) continue; b.hit.push(m);
        this.damage(m, b.d, b.me ? 'me' : 'ally', b.x, b.y); const L = this.lv;
        if (b.k === 'bomb') { this.blast(b.x, b.y, 26, b.d * 1.6, 'boom'); this.fx('boom', b.x, b.y, 22); } if (b.me && L.frost && !m.boss) { m.slow = [0.2, 0.32, 0.44][L.frost - 1]; m.slowT = 1.6; } if (b.slow && !m.boss) { m.slow = b.slow; m.slowT = 2; }
        if (b.me && L.chain && !b.kid) { let from = m; const seen = [m]; for (let i = 0; i < L.chain; i++) { let t = null, bd = 48; for (const o of this.mobs) { if (o.dead || o.under || o.gone || seen.includes(o)) continue; const q = Math.hypot(o.x - from.x, o.y - from.y); if (q < bd) { bd = q; t = o; } } if (!t) break; seen.push(t); this.fx('link', from.x, from.y - 7, t.x, t.y - 7, 'star'); this.damage(t, b.d * 0.5, 'chain'); from = t; } }
        if (b.p-- <= 0) { b.dead = true; break; }
      }
    }
    this.shot = this.shot.filter(b => !b.dead);
    for (const e of this.eshot) { if (e.dead) continue; e.t += dt; const k = this.freeze > 0 ? 0.35 : 1; e.x += e.vx * dt * k; e.y += e.vy * dt * k; if (this.inv <= 0 && Math.abs(e.x - this.x) < e.r + 5 && Math.abs(e.y - (HERO.y - 7)) < e.r + 7) { e.dead = true; this.stun = 1; this.inv = 2; this.fx('stun', this.x); } else if (e.y > HERO.y + 4) { e.dead = true; this.hurt(e.d, e.x); } else if (e.x < -20 || e.x > FW + 20) e.dead = true; }
    this.eshot = this.eshot.filter(e => !e.dead);
  }
  allies(dt) {
    this.ally.forEach((a, i) => { if (!a) return; a.cd -= dt; a.an = (a.an || 0) - dt; if (a.cd > 0) return; const T = this.targets(); if (!T.length) { a.cd = 0.15; return; } const A = ALLY[a.k], x = SLOT[i], y = HERO.y - 14, d = A.dmg * ALV[a.lv - 1] * (1 + 0.3 * this.lv.ally); a.cd = A.rate; a.an = 0.22;
      const near = T.reduce((b, m) => (m.y - Math.abs(m.x - x) * 0.4 > b.y - Math.abs(b.x - x) * 0.4 ? m : b));
      const aim = (k, v, o) => { const ty = near.y - 8 + (near.at || near.still ? 0 : near.spd ? near.spd * 0.4 : 0), g = Math.atan2(ty - y, near.x - x); this.shot.push({ k, x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, d, p: 0, hit: [], r: 5, ...o }); };
      if (a.k === 'archer') aim('arrow', 300, {}); if (a.k === 'ice') aim('ice', 210, { p: 3, slow: 0.4 });
      if (a.k === 'bomber') { let b = near, bs = 0; for (const m of T) { const s = T.filter(o => Math.hypot(o.x - m.x, o.y - m.y) < 26).length + m.y / 400; if (s > bs) { bs = s; b = m; } } const lt = 0.7, ty = b.y - 6 + (b.at ? 0 : (b.spd || 0) * lt * 0.8); this.shot.push({ k: 'lob', lob: 1, x, y, vx: (b.x - x) / lt, vy: (ty - y) / lt, lt, l0: lt, tx: b.x, ty, d, hit: [], r: 0 }); }
      if (a.k === 'bolt') { let f = { x, y }, t = near; const seen = []; for (let k = 0; k < 2 + a.lv && t; k++) { this.fx('link', f.x, f.y - (k ? 7 : 0), t.x, t.y - 7, 'bolt'); this.damage(t, d, 'ally'); seen.push(t); f = t; t = null; let bd = 60; for (const o of T) if (!o.dead && !seen.includes(o)) { const q = Math.hypot(o.x - f.x, o.y - f.y); if (q < bd) { bd = q; t = o; } } } }
      this.fx('ally', a.k, x); });
  }

  // ── 보스
  bossIn(k) { const B = BOSS[k], n = this.wave > 20 ? hpScale(this.wave) / hpScale(20) * (k === 'dragon' ? 1.2 : k === 'tengu' ? 2.6 : k === 'tanuki' ? 6 : 30) : 1; const m = this.boss = { k, boss: 1, x: FW / 2, y: -30, hp: B.hp * n, mx: B.hp * n, r: B.r, t: 0, st: 'in', c: 0, flash: 0, n: 0, an: 'Idle', at0: 0, id: -1 }; this.mobs.push(m); if (k === 'dragon') { m.trail = []; m.y = -20; m.segs = []; for (let i = 0; i < 9; i++) { const s = { k: 'seg', seg: i + 1, part: m, x: FW / 2, y: -40, r: i === 8 ? 8 : 12, hp: 1, mx: 1, t: 0, flash: 0 }; m.segs.push(s); this.mobs.push(s); } } this.fx('boss', k); }
  set(m, st, an) { m.st = st; m.c = 0; m.an = an || m.an; m.at0 = m.t; }
  b_frog(m, dt) { m.c += dt; const low = m.hp < m.mx * 0.5;
    if (m.st === 'in') { m.y += 50 * dt; m.an = 'Jump'; if (m.y > 62) this.set(m, 'idle', 'Idle'); }
    else if (m.st === 'idle') { if (m.c > (low ? 0.6 : 0.95)) { m.n++; if (m.n % 3 === 0) this.set(m, 'spit', 'Charge'); else { m.fx0 = m.x; m.fy0 = m.y; const back = m.y > 205; m.tx = clamp(m.x + (this.R() - 0.5) * 120, 24, FW - 24); m.ty = back ? WALL - 2 : Math.min(WALL - 2, m.y + 46 + this.R() * 14); if (m.y >= WALL - 6) { m.ty = 60 + this.R() * 20; m.tx = FW / 2 + (this.R() - 0.5) * 60; } m.gone = false; this.set(m, 'hop', 'Jump'); this.fx('hop', m.x, m.y); } } }
    else if (m.st === 'hop') { const k = Math.min(1, m.c / 0.62); m.x = m.fx0 + (m.tx - m.fx0) * k; m.y = m.fy0 + (m.ty - m.fy0) * k; m.lift = Math.sin(k * Math.PI) * 26; if (k >= 1) { m.lift = 0; this.fx('land', m.x, m.y); if (m.y >= WALL - 6) this.hurt(11, m.x); if (low || m.n % 2) for (const o of [-20, 20]) if (this.mobs.length < 16) this.spawn('slime', clamp(m.x + o, 14, FW - 14), m.y - 4, { kid: 1 }); this.set(m, 'idle', 'Idle'); } }
    else if (m.st === 'spit') { if (m.c > 0.7 && !m.did) { m.did = 1; m.an = 'Attack'; m.at0 = m.t; for (const s of low ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.25, 0, 0.25]) this.enemyShot(m.x, m.y - 12, this.x, 82, 'ball', 5, 1, s); } if (m.c > 1.1) { m.did = 0; this.set(m, 'idle', 'Idle'); } } }
  b_tanuki(m, dt) { m.c += dt; const low = m.hp < m.mx * 0.5;
    if (m.st === 'in') { m.y += 40 * dt; if (m.y > 90) this.set(m, 'walk', 'Idle'); }
    else if (m.st === 'walk') { m.x += Math.sin(m.t * 0.9) * 42 * dt; m.x = clamp(m.x, 28, FW - 28); if (m.c > (low ? 1.5 : 2.2)) { m.n++; if (m.n % 3 === 0) { m.guard = m.mx * 0.055; m.g0 = m.guard; this.set(m, 'wind', 'Jump'); this.fx('warn', '돌진 준비! 집중해서 쏘면 멈춘다'); } else this.set(m, 'throw', 'Charge'); } }
    else if (m.st === 'throw') { if (m.c > 0.55 && !m.did) { m.did = 1; m.an = 'Attack'; m.at0 = m.t; for (const s of low ? [-0.42, -0.14, 0.14, 0.42] : [-0.3, 0, 0.3]) this.enemyShot(m.x, m.y - 24, this.x, 66, 'rock', 8, 3, s); if (this.mobs.length < 14) for (let i = 0; i < 5; i++) this.spawn('mouse', clamp(m.x + (i - 2) * 9, 12, FW - 12), m.y - 12 - i * 5, { kid: 1 }); } if (m.c > 1.1) { m.did = 0; this.set(m, 'walk', 'Idle'); } }
    else if (m.st === 'wind') { m.x += clamp(this.x - m.x, -30, 30) * dt; if (m.guard <= 0) { m.guard = undefined; this.fx('break', m.x, m.y); this.set(m, 'dizzy', 'Jump'); } else if (m.c > 2.6) { m.guard = undefined; this.set(m, 'rush', 'Attack'); this.fx('hop', m.x, m.y); } }
    else if (m.st === 'rush') { m.y += 260 * dt; if (m.y >= WALL) { m.y = WALL; this.hurt(24, m.x); this.fx('land', m.x, m.y); this.set(m, 'back', 'Idle'); } }
    else if (m.st === 'dizzy') { if (m.c > 2.4) this.set(m, 'walk', 'Idle'); } else if (m.st === 'back') { m.y -= 60 * dt; if (m.y < 92) this.set(m, 'walk', 'Idle'); } }
  b_tengu(m, dt) { m.c += dt; const low = m.hp < m.mx * 0.5;
    if (m.st === 'in') { m.y += 45 * dt; if (m.y > 100) this.set(m, 'fly', 'Idle'); }
    else if (m.st === 'fly') { m.x = clamp(m.x + Math.cos(m.t * 1.3) * 58 * dt, 30, FW - 30); m.y += Math.sin(m.t * 2.1) * 12 * dt; if (m.c > (low ? 1.3 : 1.9)) { m.n++; const k = m.n % 4; if (k === 1 || k === 3) this.set(m, 'fan', 'Attack'); else if (k === 2) { m.gone = true; this.fx('smoke', m.x, m.y); this.set(m, 'blink', 'Idle'); } else { for (let i = -3; i <= 3; i++) if (this.mobs.length < 16) this.spawn('bat', clamp(m.x + i * 15, 14, FW - 14), m.y - 20 - Math.abs(i) * 8, { kid: 1 }); this.fx('hop', m.x, m.y); this.set(m, 'fly', 'Walk'); } } }
    else if (m.st === 'fan') { const vol = low ? 4 : 3; m.did ??= 0; if (m.c > 0.5 + m.did * 0.42 && m.did < vol) { m.did++; const n = low ? 6 : 5, off = m.did % 2 ? 0 : 0.11; for (let i = 0; i < n; i++) this.enemyShot(m.x, m.y - 20, m.x, 84, 'ball', 5, 1, (i - (n - 1) / 2) * 0.24 + off); } if (m.c > 2.2) { m.did = 0; this.set(m, 'fly', 'Idle'); } }
    else if (m.st === 'blink') { if (m.c > 0.6) { m.gone = false; m.x = clamp(this.x, 30, FW - 30); m.y = 132; this.fx('smoke', m.x, m.y); m.guard = m.mx * 0.04; m.g0 = m.guard; this.set(m, 'dive', 'Walk'); this.fx('warn', '내리꽂는다! 쏴서 떨어뜨려라'); } }
    else if (m.st === 'dive') { if (m.guard <= 0) { m.guard = undefined; this.fx('break', m.x, m.y); this.set(m, 'dizzy', 'Hit'); } else if (m.c > 1.5) { m.y += 230 * dt; if (m.y >= WALL) { m.guard = undefined; this.hurt(26, m.x); this.fx('land', m.x, WALL); this.set(m, 'back', 'Walk'); } } }
    else if (m.st === 'dizzy') { if (m.c > 2) this.set(m, 'back', 'Walk'); } else if (m.st === 'back') { m.y -= 75 * dt; if (m.y < 102) this.set(m, 'fly', 'Idle'); } }
  b_dragon(m, dt) { m.c += dt; const low = m.hp < m.mx * 0.45, v = low ? 1.25 : 1; m.w = (m.w || 0) + dt * v;
    const px = m.x, py = m.y; if (m.st === 'in' || m.st === 'fly') { const tx = FW / 2 + Math.sin(m.w * 0.95) * 66, ty = 92 + Math.sin(m.w * 1.7) * 44; m.x += (tx - m.x) * Math.min(1, dt * 2.6); m.y += (ty - m.y) * Math.min(1, dt * 2.6); if (m.st === 'in' && m.c > 2) this.set(m, 'fly'); }
    if (m.st === 'fly' && m.c > (low ? 2 : 2.8)) { m.n++; const k = m.n % 4; if (k === 0) { m.guard = m.mx * 0.035; m.g0 = m.guard; this.set(m, 'wind'); this.fx('warn', '용이 숨을 들이켠다! 머리를 쏴라'); } else if (k === 2) { this.set(m, 'fly'); const ks = ['flam', 'owl', 'bat']; const s = ks[this.R() * 3 | 0]; if (this.mobs.length < 24) for (let i = 0; i < 4; i++) this.spawn(s, 25 + i * 42, -10 - (i % 2) * 12, { kid: 1 }); } else this.set(m, 'spray'); }
    if (m.st === 'spray') { m.x += Math.sin(m.t * 2) * 30 * dt; m.did ??= 0; if (m.c > 0.4 + m.did * 0.2 && m.did < (low ? 12 : 9)) { m.did++; this.enemyShot(m.x, m.y - 4, m.x, 88, 'fire', 5, 1, Math.sin(m.did * 0.9) * 0.75); } if (m.c > 3) { m.did = 0; this.set(m, 'fly'); } }
    if (m.st === 'wind') { m.x += clamp(FW / 2 - m.x, -1, 1) * 40 * dt; if (m.guard <= 0) { m.guard = undefined; this.fx('break', m.x, m.y); this.set(m, 'dizzy'); } else if (m.c > 3) { m.guard = undefined; m.tx = this.x; this.set(m, 'breath'); this.fx('breath', m.x, m.y); } }
    if (m.st === 'breath') { m.did ??= 0; if (m.c > m.did * 0.16 && m.did < 9) { m.did++; const x = clamp(m.tx + (m.did - 5) * 17, 6, FW - 6); this.hurt(4, x); this.fx('boom', x, WALL - 4, 20); if (Math.abs(x - this.x) < 14 && this.inv <= 0) { this.stun = 1; this.inv = 2; this.fx('stun', this.x); } } if (m.c > 1.9) { m.did = 0; this.set(m, 'fly'); } }
    if (m.st === 'dizzy') { m.y += Math.sin(m.t * 9) * 8 * dt; if (m.c > 2.4) this.set(m, 'fly'); }
    const last = m.trail[0]; if (!last || Math.hypot(last[0] - m.x, last[1] - m.y) > 1.5) m.trail.unshift([m.x, m.y]); if (m.trail.length > 160) m.trail.length = 160; let acc = 0, j = 0, p = [m.x, m.y]; m.segs.forEach((s, i) => { const want = 21 + i * 15; while (j < m.trail.length && acc < want) { acc += Math.hypot(m.trail[j][0] - p[0], m.trail[j][1] - p[1]); p = m.trail[j++]; } if (acc >= want - 1) { s.x = p[0]; s.y = p[1]; } else { s.x = p[0]; s.y = p[1] - (want - acc); } if (m.dead) s.dead = true; }); }
}
