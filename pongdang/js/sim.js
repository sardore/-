// 결정론 물리. 모든 참가자가 같은 입력으로 같은 결과를 계산한다.
// 그래서 엔진마다 결과가 다를 수 있는 sin/cos/hypot/pow 는 쓰지 않는다(사칙연산과 sqrt만).
import { MAPS as PV, BIOMES } from './data.js';
// 모험 섬은 map 문자열이 'T' + 지형 번호 + 11×11 칸('1'=땅)이다. 난투 맵은 이름.
export const TILE = 60, GRID = 11;
export const mapOf = m => m[0] === 'T' ? BIOMES[+m[1]] : PV[m];
const MAPS = new Proxy({}, { get: (_, m) => mapOf(m) });
export const FOE = 6, ROCK = 7; // 특수 주인 번호: 몬스터, 석상

export const HZ = 120, DT = 1 / HZ;
export const R0 = 31, MU = 900, VMAX = 1080, VCAP = 2100, REST = 0.72;
export const LAUNCH = 30, MAXTICK = HZ * 7, HALF = 300;
const COIN_R = 20, URCHIN_R = 20, DRUM_R = 36;
const len = (x, y) => Math.sqrt(x * x + y * y);

export const scaleAt = lv => lv >= 8 ? 0 : 1 - lv * 0.105;

export const CORNER = 27; // 바깥 모서리는 둥글게 깎는다
export const landAt = (map, i, j) => i >= 0 && j >= 0 && i < GRID && j < GRID && map[2 + j * GRID + i] === '1';
export function inside(map, s, x, y) {
  if (s <= 0) return false;
  if (map[0] === 'T') { const i = Math.floor(x / TILE + GRID / 2), j = Math.floor(y / TILE + GRID / 2); if (!landAt(map, i, j)) return false; const u = x - (i + 0.5 - GRID / 2) * TILE, v = y - (j + 0.5 - GRID / 2) * TILE, a = Math.abs(u) - TILE / 2 + CORNER, b = Math.abs(v) - TILE / 2 + CORNER; return !(a > 0 && b > 0 && a * a + b * b > CORNER * CORNER && !landAt(map, i + (u > 0 ? 1 : -1), j) && !landAt(map, i, j + (v > 0 ? 1 : -1))); }
  const h = MAPS[map].hole;
  if (h && x * x + y * y < h * h) return false;
  const X = Math.abs(x) / s, Y = Math.abs(y) / s;
  if (map === 'round' || map === 'hole' || map === 'swirl') return X * X + Y * Y <= 325 * 325;
  if (map === 'cross') return (X <= 135 && Y <= 325) || (Y <= 135 && X <= 325);
  return X <= HALF && Y <= HALF;
}
export const drumsOf = (map, s) => (MAPS[map].drums || []).filter(d => inside(map, s, d[0] * 1.2, d[1] * 1.2));

const cnt = (cards, id) => { let n = 0; for (const c of cards) if (c === id) n++; return n; };
export function statsOf(cards) {
  const c = id => cnt(cards, id), up = (b, n) => { let v = 1; while (n-- > 0) v *= b; return v; };
  return {
    r: R0 * up(1.3, c('big')) * up(0.76, c('tiny')),
    m: up(1.5, c('heavy')) * up(1.3, c('big')) * up(0.88, c('tiny')),
    pow: up(1.18, c('power')) * up(1.12, c('tiny')),
    punch: up(1.3, c('punch')), grip: up(0.75, c('grip')),
    boom: c('boom'), homing: c('homing'), clone: c('clone'), rocket: c('rocket'), anchor: c('anchor'),
    tube: c('tube'), oil: c('oil'), drown: c('drown'), eater: c('eater'), urchin: c('urchin'),
    slam: c('slam'), psychic: c('psychic'), pierce: c('pierce'), first: c('first'), flock: c('flock'),
  };
}

export function makeStone(id, o, x, y, st, mini = false) {
  return { i: id, o, k: mini ? 'm' : 's', x, y, vx: 0, vy: 0, r: st.r * (mini ? 0.62 : 1), m: st.m * (mini ? 0.45 : 1), a: 1, by: -1, tb: mini ? 0 : st.tube };
}
export const duckPos = o => ({ x: [-210, 0, 210][o % 3], y: o < 3 ? 405 : -405 });

export function cloneWorld(w) {
  return { ...w, stones: w.stones.map(s => ({ ...s })), urchins: w.urchins.map(u => ({ ...u })), coin: w.coin && { ...w.coin }, plates: (w.plates || []).map(p => p.slice()), items: (w.items || []).map(u => ({ ...u })), ev: [], got: [], outs: [], loot: [], dmg: {}, kills: [] };
}

// w: {map, lv, stones, urchins, coin, cards:[[id..]..]}  aims: {owner:{stoneId|'d':[dx,dy]}} (길이 1000 = 최대)
export function beginTurn(w, aims) {
  w.st = w.cards.map(statsOf); if (w.coop) { w.st[FOE] = statsOf([]); w.st[ROCK] = statsOf([]); }
  w.items ||= []; w.loot = []; w.dmg = {}; w.kills = []; w.s = scaleAt(w.lv); w.tick = 0; w.ev = []; w.got = []; w.outs = []; w.done = false;
  w.drums = drumsOf(w.map, w.s);
  w.mu = MU * (MAPS[w.map].mu || 1); w.swirl = MAPS[w.map].swirl || 0;
  let nid = 1; for (const s of w.stones) if (s.i >= nid) nid = s.i + 1;
  for (const s of w.stones) {
    if (!s.a) continue;
    const mine = aims[s.o] || {}, a = mine[s.i] || (s.k === 'm' ? mine[Object.keys(mine).find(k => w.stones.some(q => q.i == k && q.a && q.k === 's'))] : null);
    prep(w, s, a);
  }
  for (const q of aims[FOE]?.shots || []) { // 문어의 먹물 방울
    const e = w.stones.find(s => s.i === q[0] && s.a), l = len(q[1], q[2]); if (!e || !l) continue;
    const s = { i: nid++, o: FOE, k: 'p', x: e.x + q[1] / l * (e.r + 15), y: e.y + q[2] / l * (e.r + 15), vx: 0, vy: 0, r: 13, m: 0.5, a: 1, by: -1, tb: 0, in: 0 };
    w.stones.push(s); prep(w, s, [q[1], q[2]]);
  }
  for (const o in aims) {
    if (+o >= FOE) continue; const a = aims[o].d; if (!a || w.stones.some(s => s.a && s.o == o)) continue;
    const p = duckPos(+o), n = w.st[o].flock ? 3 : 1;
    for (let k = 0; k < n; k++) {
      const t = n === 1 ? 0 : (k - 1) * 0.2;
      const s = { i: nid++, o: +o, k: 'p', x: p.x + (k ? (k === 1 ? 0 : 28) : (n > 1 ? -28 : 0)), y: p.y, vx: 0, vy: 0, r: 13, m: 0.42, a: 1, by: -1, tb: 0, in: 0 };
      w.stones.push(s); prep(w, s, [a[0] - a[1] * t, a[1] + a[0] * t]);
    }
  }
}
function prep(w, s, a) {
  const st = w.st[s.o];
  s.by = -1; s.src = s.o; s.vx = s.vy = 0; s.oil = 0; s.bm = 0; s.pc = 0; s.go = -1; s.rk = 0; s.sl = 0;
  s.w = s.m;
  const l = a ? len(a[0], a[1]) : 0;
  if (l < 40) { if (st.anchor && s.k !== 'p') { s.w = s.m * 4; s.an = 1; } else s.an = 0; return; }
  s.an = 0;
  const pw = VMAX * (s.k === 'p' ? 1.15 : st.pow) * Math.min(1, l / 1000);
  s.pw = Math.min(1, l / 1000); s.lx = a[0] / l * pw; s.ly = a[1] / l * pw; s.go = st.first && s.k !== 'p' ? 0 : LAUNCH;
}

const allied = (w, a, b) => a === b || (w.coop && a < FOE && b < FOE); // 모험에서는 모두 한편
function hurt(w, s, n, by) { // 체력이 있는 몬스터만
  if (s.hp === undefined || !s.a || (s.hc && w.tick - s.hc < 24)) return;
  s.hc = w.tick || 1; s.hp -= n; if (by >= 0 && by < FOE) w.dmg[by] = (w.dmg[by] || 0) + n;
  w.ev.push({ e: 'dmg', x: s.x, y: s.y, n, i: s.i });
  if (s.hp > 0) return;
  s.a = 0; w.kills.push({ i: s.i, by }); w.ev.push({ e: 'die', i: s.i, t: s.t, x: s.x, y: s.y, r: s.r });
  if (s.t === 'puff') { w.ev.push({ e: 'boom', x: s.x, y: s.y, r: 150 }); blast(w, s.x, s.y, 150, 430, -9, false, by); }
}
function push(w, s, dx, dy, imp, by) { // 충격파: 가벼울수록 더 밀린다
  const v = imp / s.w * (s.k === 'p' ? 0.5 : w.st[s.o].grip);
  s.vx += dx * v; s.vy += dy * v;
  if (by !== s.o) { s.by = by; s.src = by; }
}
function blast(w, x, y, rad, imp, by, pull, src = by) {
  for (const s of w.stones) {
    if (!s.a || allied(w, s.o, by)) continue;
    const dx = s.x - x, dy = s.y - y, d = len(dx, dy);
    if (d > rad + s.r || d < 1e-6) continue;
    push(w, s, pull ? -dx / d : dx / d, pull ? -dy / d : dy / d, imp * (1 - 0.45 * d / (rad + s.r)), by);
    if (!pull && s.o === FOE && by !== FOE) hurt(w, s, 1, src);
  }
}
function onHit(w, A, B, nx, ny) { // A가 B(적)를 맞혔을 때 A의 카드 효과
  if (A.k === 'p') return;
  const st = w.st[A.o];
  if (st.oil) B.oil = 1;
  if (st.boom && !A.bm) {
    A.bm = 1; w.ev.push({ e: 'boom', x: B.x, y: B.y, r: 135 });
    blast(w, B.x - nx * 6, B.y - ny * 6, 135, 300 * (st.boom > 1 ? 1.5 : 1), A.o);
  }
}
function collide(w, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return;
  const d = Math.sqrt(d2) || 1e-6, nx = d2 ? dx / d : 1, ny = d2 ? dy / d : 0;
  const tot = a.w + b.w, ov = rr - d;
  a.x -= nx * ov * b.w / tot; a.y -= ny * ov * b.w / tot;
  b.x += nx * ov * a.w / tot; b.y += ny * ov * a.w / tot;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= 0) return;
  const sa = len(a.vx, a.vy), sb = len(b.vx, b.vy), foe = !allied(w, a.o, b.o);
  const J = -(1 + REST) * vn / (1 / a.w + 1 / b.w);
  const A = w.st[a.o], B = w.st[b.o];
  let ka = 1, kb = 1;
  if (foe) {
    if (b.k !== 'p') ka *= B.punch; if (a.k !== 'p') kb *= A.punch;
    if (a.k !== 'p') ka *= A.grip; if (b.k !== 'p') kb *= B.grip;
    if (A.pierce && !a.pc && a.k !== 'p' && sa > sb && sa > 150) { a.pc = 1; ka = 0; kb *= 0.9; }
    else if (B.pierce && !b.pc && b.k !== 'p' && sb > sa && sb > 150) { b.pc = 1; kb = 0; ka *= 0.9; }
  }
  a.vx -= nx * J / a.w * ka; a.vy -= ny * J / a.w * ka;
  b.vx += nx * J / b.w * kb; b.vy += ny * J / b.w * kb;
  w.ev.push({ e: 'hit', x: a.x + nx * a.r, y: a.y + ny * a.r, p: Math.min(1, -vn / 1100), a: a.i, b: b.i });
  if (!foe) { if (sa > sb) b.src = a.src; else a.src = b.src; return; }
  if (w.coop) {
    for (const [p, q] of [[a, b], [b, a]]) if (q.o === FOE && p.o !== FOE) {
      if (-vn > 230) hurt(w, q, (-vn > 720 ? 2 : 1) + (p.k !== 'p' && p.o < FOE && w.st[p.o].punch > 1 ? 1 : 0), p.o < FOE ? p.o : p.src);
      if (q.t === 'jelly' && p.o < FOE && q.a) { const sg = q === b ? -1 : 1; p.vx += nx * sg * 330; p.vy += ny * sg * 330; w.ev.push({ e: 'zap', x: q.x, y: q.y }); }
    }
    if (a.o === ROCK || b.o === ROCK) return;
  }
  const ca = a.src, cb = b.src;
  a.by = cb !== a.o ? cb : b.o; b.by = ca !== b.o ? ca : a.o;
  if (sa < 40) a.src = a.by; if (sb < 40) b.src = b.by;
  if (sa >= sb) { onHit(w, a, b, nx, ny); if (sb > 120) onHit(w, b, a, -nx, -ny); }
  else { onHit(w, b, a, -nx, -ny); if (sa > 120) onHit(w, a, b, nx, ny); }
}

export function step(w) {
  if (w.done) return;
  const S = w.stones, t = w.tick++;
  let busy = false;
  for (const s of S) {
    if (!s.a) continue;
    const st = w.st[s.o];
    if (s.go >= 0) {
      busy = true;
      if (t >= s.go) {
        s.go = -1; s.vx += s.lx; s.vy += s.ly; s.src = s.o; s.sl = 1; s.rk = st.rocket && s.k !== 'p' ? 42 : 0;
        w.ev.push({ e: 'go', i: s.i, x: s.x, y: s.y });
        if (st.urchin && s.k === 's') { w.urchins.push({ o: s.o, x: s.x, y: s.y }); if (w.urchins.length > 14) w.urchins.shift(); }
      }
    }
    let v = len(s.vx, s.vy);
    if (v > 0) {
      if (s.rk && --s.rk === 0 && v > 50) {
        const nv = v + 300 * st.rocket * s.pw; s.vx *= nv / v; s.vy *= nv / v; v = nv;
        w.ev.push({ e: 'rocket', i: s.i, x: s.x, y: s.y });
      }
      if (w.swirl && s.k !== 'p') {
        const d = len(s.x, s.y); if (d > 1) { s.vx += -s.y / d * w.swirl * DT; s.vy += s.x / d * w.swirl * DT; }
      }
      if (st.homing && s.k !== 'p' && s.sl && v > 120) {
        let best = null, bd = 270;
        for (const q of S) if (q.a && !allied(w, q.o, s.o) && q.o !== ROCK && q.k !== 'p') {
          const d = len(q.x - s.x, q.y - s.y);
          if (d < bd && (q.x - s.x) * s.vx + (q.y - s.y) * s.vy > 0) { bd = d; best = q; }
        }
        if (best) { // 속력은 그대로 두고 방향만 튼다
          s.vx += (best.x - s.x) / bd * 1500 * DT; s.vy += (best.y - s.y) / bd * 1500 * DT;
          const k = v / len(s.vx, s.vy); s.vx *= k; s.vy *= k;
        }
      }
      v = len(s.vx, s.vy);
      if (v > VCAP) { s.vx *= VCAP / v; s.vy *= VCAP / v; v = VCAP; }
      const dec = w.mu * (s.oil ? 0.5 : 1) * (s.k === 'p' && !s.in ? 0 : 1) * (s.o === ROCK ? 1.25 : 1) * DT;
      if (v <= dec) {
        s.vx = s.vy = 0;
        if (s.sl) {
          s.sl = 0;
          if (st.slam && s.k !== 'p') { w.ev.push({ e: 'slam', x: s.x, y: s.y, r: 125 }); blast(w, s.x, s.y, 125, 290 * (st.slam > 1 ? 1.45 : 1), s.o); }
        }
      } else { s.vx *= (v - dec) / v; s.vy *= (v - dec) / v; busy = true; }
      s.x += s.vx * DT; s.y += s.vy * DT;
    }
  }
  for (let i = 0; i < S.length; i++) if (S[i].a) for (let j = i + 1; j < S.length; j++) if (S[j].a && S[i].a) collide(w, S[i], S[j]);
  for (const s of S) {
    if (!s.a) continue;
    for (const d of w.drums) {
      const dx = s.x - d[0], dy = s.y - d[1], l = len(dx, dy) || 1e-6, rr = s.r + DRUM_R;
      if (l >= rr) continue;
      const nx = dx / l, ny = dy / l, vn = s.vx * nx + s.vy * ny;
      s.x = d[0] + nx * rr; s.y = d[1] + ny * rr;
      if (vn < 0) { const o = Math.max(-vn * 1.2, 160); s.vx += nx * (o - vn); s.vy += ny * (o - vn); w.ev.push({ e: 'drum', x: d[0], y: d[1], p: Math.min(1, -vn / 900) }); }
    }
    for (let k = w.urchins.length - 1; k >= 0; k--) {
      const u = w.urchins[k]; if (allied(w, u.o, s.o) || s.o === ROCK) continue;
      const dx = s.x - u.x, dy = s.y - u.y, l = len(dx, dy);
      if (l >= s.r + URCHIN_R) continue;
      const n = l || 1e-6; w.urchins.splice(k, 1);
      s.vx *= 0.3; s.vy *= 0.3; push(w, s, l ? dx / n : 1, l ? dy / n : 0, 640, u.o);
      w.ev.push({ e: 'urchin', x: u.x, y: u.y });
    }
    for (const d of w.rocks || []) { // 바위와 나무
      const dx = s.x - d[0], dy = s.y - d[1], l = len(dx, dy) || 1e-6, rr = s.r + d[2]; if (l >= rr) continue;
      const nx = dx / l, ny = dy / l, vn = s.vx * nx + s.vy * ny; s.x = d[0] + nx * rr; s.y = d[1] + ny * rr;
      if (vn < 0) { s.vx -= nx * vn * 1.65; s.vy -= ny * vn * 1.65; if (vn < -60) w.ev.push({ e: 'rock', x: d[0], y: d[1], p: Math.min(1, -vn / 1000) }); }
    }
    if (s.o < FOE && s.k !== 'p') for (let k = w.items.length - 1; k >= 0; k--) {
      const u = w.items[k]; if (len(s.x - u.x, s.y - u.y) >= s.r + 24) continue;
      w.items.splice(k, 1); w.loot.push({ k: u.k, o: s.o }); w.ev.push({ e: 'loot', k: u.k, x: u.x, y: u.y, o: s.o });
    }
    if (s.o === ROCK) for (const p of w.plates || []) { // 석상이 받침에 천천히 들어오면 쏙 끼워진다
      if (!p[2] && len(s.x - p[0], s.y - p[1]) < 40 && len(s.vx, s.vy) < 620) { p[2] = 1; s.a = 0; s.lk = 1; w.ev.push({ e: 'seal', x: p[0], y: p[1] }); break; }
    }
    if (!s.a) continue;
    if (w.coin && s.k !== 'p' && len(s.x - w.coin.x, s.y - w.coin.y) < s.r + COIN_R) {
      w.ev.push({ e: 'coin', x: w.coin.x, y: w.coin.y, o: s.o }); w.got.push(s.o); w.coin = null;
    }
    edge(w, s);
  }
  for (const s of S) if (s.a && (s.vx || s.vy)) busy = true;
  if (!busy || w.tick >= MAXTICK) finish(w);
}

function edge(w, s) {
  if (inside(w.map, w.s, s.x, s.y)) { s.in = 1; return; }
  if (s.k === 'p') {
    if (s.in || len(s.x, s.y) > 560) { s.a = 0; w.ev.push({ e: 'plop', x: s.x, y: s.y, vx: s.vx, vy: s.vy }); }
    return;
  }
  if (s.tb > 0 && w.s > 0) {
    s.tb--; const l = len(s.x, s.y) || 1, sg = MAPS[w.map].hole && l < MAPS[w.map].hole ? 1 : -1;
    let nx = l > 1e-3 ? s.x / l * sg : 1, ny = l > 1e-3 ? s.y / l * sg : 0;
    for (let g = 0; g < 60 && !inside(w.map, w.s, s.x, s.y); g++) { s.x += nx * 8; s.y += ny * 8; }
    s.vx = nx * 430; s.vy = ny * 430; s.src = s.o; s.rk = 0;
    w.ev.push({ e: 'tube', i: s.i, x: s.x, y: s.y }); return;
  }
  if (s.boss) { // 우두머리는 빠져도 가운데로 기어 올라온다
    s.hc = 0; hurt(w, s, 3, s.by); s.src = s.o; s.vx = s.vy = 0; if (s.a) { w.ev.push({ e: 'tube', i: s.i, x: s.x, y: s.y }); s.x = 0; s.y = 0; } return;
  }
  s.a = 0; s.ot = w.tick; if (s.o === FOE) w.kills.push({ i: s.i, by: s.by });
  w.outs.push({ i: s.i, o: s.o, by: s.by, k: s.k, t: w.tick, d: len(s.x, s.y) });
  w.ev.push({ e: 'out', i: s.i, o: s.o, by: s.by, x: s.x, y: s.y, vx: s.vx, vy: s.vy, r: s.r, k: s.k, tp: s.t });
  if (w.st[s.o].drown) { w.ev.push({ e: 'drown', x: s.x, y: s.y, r: 230 }); blast(w, s.x, s.y, 230, 520, s.o, true); }
  if (s.by >= 0 && s.by < FOE && s.by !== s.o && w.st[s.by].eater) for (const q of w.stones) if (q.a && q.o === s.by && q.k !== 'p' && q.r < 62) { q.r *= 1.16; q.m *= 1.3; q.w *= 1.3; w.ev.push({ e: 'eat', i: q.i, x: q.x, y: q.y }); }
}
function finish(w) {
  w.done = true;
  for (const s of w.stones) { s.vx = s.vy = 0; if (s.k === 'p' && s.a) { s.a = 0; w.ev.push({ e: 'plop', x: s.x, y: s.y, vx: 0, vy: 0 }); } }
  w.stones = w.stones.filter(s => s.k !== 'p');
}
export function runTurn(w, aims) { beginTurn(w, aims); while (!w.done) step(w); return w; }

// 판이 줄어든 뒤 발밑이 사라진 알을 빠뜨린다. 튜브가 있으면 안쪽으로 들어온다.
export function crumble(w) {
  w.s = scaleAt(w.lv); w.ev = []; w.outs = []; w.st = w.cards.map(statsOf);
  for (const s of w.stones) if (s.a && !inside(w.map, w.s, s.x, s.y)) {
    if (s.tb > 0 && w.s > 0) { s.tb--; const l = len(s.x, s.y) || 1; for (let g = 0; g < 80 && !inside(w.map, w.s, s.x, s.y); g++) { s.x -= s.x / l * 8; s.y -= s.y / l * 8; } continue; }
    s.a = 0; w.outs.push({ i: s.i, o: s.o, by: -1, k: s.k, t: 1e6, d: len(s.x, s.y) });
  }
  w.urchins = w.urchins.filter(u => inside(w.map, w.s, u.x, u.y));
  if (w.coin && !inside(w.map, w.s, w.coin.x, w.coin.y)) w.coin = null;
}

// 조준 미리보기: 다른 알은 가만히 있다고 치고 첫 충돌까지의 길
export function preview(w0, o, id, a) {
  const w = cloneWorld(w0); if (w.coop) w.stones = w.stones.map(s => s.boss || s.hp === undefined ? s : { ...s, hp: 99 }); beginTurn(w, { [o]: { [id]: a } });
  const s = id === 'd' ? w.stones.filter(q => q.k === 'p')[w.st[o].flock ? 1 : 0] : w.stones.find(q => q.i === id);
  const pts = []; if (!s) return { pts };
  let hit = null, out = false, g = 0;
  while (!w.done && !hit && !out) {
    const n = w.ev.length; step(w);
    for (let k = n; k < w.ev.length; k++) { const e = w.ev[k]; if (e.e === 'hit' && (e.a === s.i || e.b === s.i)) hit = { x: s.x, y: s.y, id: e.a === s.i ? e.b : e.a }; if (e.e === 'out' && e.i === s.i) out = true; }
    if (s.k === 'p' && !s.a) break;
    if (g++ % 5 === 0) pts.push([s.x, s.y]);
  }
  pts.push([s.x, s.y]);
  let kick = null;
  if (hit) { const q = w.stones.find(z => z.i === hit.id); if (q) { const v = len(q.vx, q.vy) || 1; kick = { x: q.x, y: q.y, dx: q.vx / v, dy: q.vy / v, l: Math.min(150, v / 6) }; } }
  return { pts, hit, out, r: s.r, kick };
}
