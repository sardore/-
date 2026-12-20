/* 가는 길(미리 나온 보스)의 공격 자리: 모든 패턴이 같은 규칙을 따른다.
 *  - 자리는 착지할 때마다 그때 선 행성 기준으로 다시 정해 예고에 그리고, 마지막으로 그린 자리 그대로 터진다(boss-attacks.js prePlace)
 *  - 지금 선 행성(나뉘었으면 그 거울 짝도)과 다음 줄의 행성 하나의 궤도는 절대 치지 않는다: 서서 기다리거나 그 행성으로 가면 산다
 *  - 판 전체를 가르는 패턴(십자 섬광 · 부채꼴 광선)은 가는 길 가운데에 행성(허브)이 있을 때만 쓰고, 그 허브의 궤도는 비워 둔다.
 *    좌우로 나뉜 길에서 이런 패턴은 양쪽 길을 한꺼번에 막아 피할 수 없는 길목이 된다 */
import { G } from './state.js';
import { PI, rnd, clamp, pickOf, shuffle } from './util.js';
import { twinBlocked } from './twin.js';
import { capOf, fs, arenaK } from './stats.js';
import { place, uniqueZones } from './boss-zones.js';
import { inZone } from './boss-attacks.js';

/** 판 전체를 가르는 패턴: 가운데 허브가 있어야 쓴다 */
const WIDE = new Set(['cross', 'beam']);
/** 이 파일이 자리를 정하는 패턴(나머지는 각자 존 구성에서 아래 frame 을 쓴다) */
const OWN = new Set(['cross', 'beam', 'comet', 'meteor']);
export const preOwns = k => OWN.has(k);

/** 기체 위쪽 행성을 높이가 같은 것끼리(나뉘었으면 거울 짝이 한 줄) 가까운 줄부터 */
export function rows(K) {
  const s = G.ship, sy = s.mode === 'orb' && s.p ? s.p.y : s.y, out = [];
  const up = G.planets.filter(p => !p.dead && p.y < sy - 20 * K && p.y > G.arenaTop && !twinBlocked(p)).sort((p, q) => q.y - p.y);
  for (const p of up) { const r = out[out.length - 1]; if (r && Math.abs(r[0].y - p.y) < 2) r.push(p); else out.push([p]); }
  return out;
}
/** 존 z 가 행성 p 를 도는 기체(궤도 어디든)를 맞히는가 */
export function orbitHit(z, p, b) {
  const h = place(z, b), ro = capOf(p);
  if (inZone(h, p)) return true;
  for (let i = 0; i < 16; i++) if (inZone(h, { x: p.x + Math.cos(i * PI / 8) * ro, y: p.y + Math.sin(i * PI / 8) * ro })) return true;
  return false;
}
/** 가는 길 가운데의 허브: 지금 선 행성 또는 앞 두 줄 가운데, 줄에 혼자 있고 필드 한가운데에 선 행성 */
function hubOf(rs, fk) {
  const mid = p => Math.abs(p.x - G.w / 2) < 40 * fk, s = G.ship;
  if (s.mode === 'orb' && s.p && !s.p.dead && (!s.p.mir || s.p.mir === s.p) && mid(s.p)) return s.p;
  for (const r of rs.slice(0, 2)) if (r.length === 1 && mid(r[0])) return r[0];
  return null;
}
/** 지금 자리 판단: 비워 둘 궤도(선 행성과 거울 짝, 허브) · 노릴 앞 두 줄 · 허브 */
export function frame(b, K, fk) {
  const s = G.ship, rs = rows(K), hub = hubOf(rs, fk), safe = [];
  if (s.mode === 'orb' && s.p) { safe.push(s.p); if (s.p.mir && s.p.mir !== s.p) safe.push(s.p.mir); }
  if (hub && !safe.includes(hub)) safe.push(hub);
  // 다음 줄에 내려앉을 행성 하나(나뉘었으면 그 짝도)는 늘 비워 둔다: 자리는 착지할 때 미리 그려 두므로, 앞 줄이 다 덮이면 내릴 곳이 없다
  const land = rs[0] && rs[0].find(p => safe.includes(p)) ? null : rs[0] && pickOf(rs[0]);
  if (land) { safe.push(land); if (land.mir && land.mir !== land && !safe.includes(land.mir)) safe.push(land.mir); }
  return { rs, hub, safe, near: rs.slice(0, 2).flat(), ok: z => safe.every(p => !orbitHit(z, p, b)) };
}
/** 이 패턴을 지금 예고해도 되는가(queueAttack 이 고를 때) */
export function preCan(k) { return !WIDE.has(k) || !!hubOf(rows(arenaK()), fs()); }

/** 터질 때 정하는 자리. 이 파일 몫이 아니면 각 보스의 존 구성(그 안에서 frame 을 쓴다)에 맡기고, 끝에 한 번 더 걸러 낸다 */
export function preZones(k, b, al, fk, K, ymin, ymax) {
  const f = frame(b, K, fk);
  if (!OWN.has(k)) return uniqueZones(k, b, al, fk, K, ymin, ymax).filter(f.ok);
  const zs = [], pl = f.near.length ? f.near : al, side = pl.filter(p => p !== f.hub);
  switch (k) {
    case 'cross': { // 십자 섬광: 앞 줄 하나를 가로로, 그 줄의 한 행성 x 를 세로로. 선 궤도·허브에 걸리는 줄은 고르지 않는다
      if (!f.hub) break;
      const hh = 21 * fk, bands = [];
      for (const r of shuffle(f.rs.slice(0, 2))) { const z = { shape: 'b', x: G.w / 2, y: r[0].y, w: G.w, hh }; if (f.ok(z)) { bands.push(z); break; } }
      for (const p of shuffle(side.slice())) { const z = { shape: 'b', x: p.x, vert: true, w: hh }; if (f.ok(z)) { bands.push(z); break; } }
      bands.forEach(z => zs.push(Object.assign(z, { fuse: 1.0, blast: .5 })));
      break;
    }
    case 'beam': { // 부채꼴 광선: 보스에서 옆길 행성 하나로. 선 궤도·허브에 걸리면 부채를 좁히고, 그래도 걸리면 다른 과녁
      if (!f.hub) break;
      for (const p of shuffle(side.slice())) {
        const a = clamp(Math.atan2(p.y - b.y, p.x - b.x) + rnd(-.06, .06), .55, PI - .55);
        const z = [.3, .22, .15].map(half => ({ shape: 'w', rel: true, x: 0, y: 0, a, half, len: 950 * K })).find(f.ok);
        if (z) { zs.push(Object.assign(z, { fuse: 1.05, blast: .9 })); break; }
      }
      break;
    }
    case 'comet': { // 혜성우: 작은 원 여럿이 왼쪽부터 차례로
      const n = 5 + (b.phase > 0 ? 2 : 0), r = 34 * fk;
      for (let tr = 0; zs.length < n && tr < 160; tr++) {
        const z = { shape: 'c', x: rnd(36 * fk, G.w - 36 * fk), y: rnd(ymin, ymax), r };
        if (zs.every(q => Math.hypot(q.x - z.x, q.y - z.y) > r * 2.1) && f.ok(z)) zs.push(z);
      }
      zs.sort((u, v) => u.x - v.x).forEach((z, i) => Object.assign(z, { delay: i * .15, fuse: .62, blast: .22, fade: .6 }));
      break;
    }
    case 'meteor': { // 유성 낙하: 앞 줄 행성 둘레에 큰 원
      const n = 2 + (b.phase > 0 ? 1 : 0), r = (58 + (b.phase > 0 ? 6 : 0)) * fk;
      for (let tr = 0; zs.length < n && tr < 80; tr++) {
        const p = side.length && Math.random() < .65 ? pickOf(side) : null;
        const z = { shape: 'c', x: clamp(p ? p.x + rnd(-24, 24) * fk : rnd(50 * fk, G.w - 50 * fk), r * .6, G.w - r * .6), y: clamp(p ? p.y + rnd(-24, 24) * fk : rnd(ymin, ymax), ymin, ymax), r };
        if (zs.every(q => Math.hypot(q.x - z.x, q.y - z.y) > r * 1.5) && f.ok(z)) zs.push(z);
      }
      zs.forEach((z, i) => Object.assign(z, { delay: i * .2, fuse: .95, blast: .3 }));
      break;
    }
  }
  return zs;
}
