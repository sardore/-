/* 고유 패턴이 쓰는 범용 존: 패턴별 존 구성(uniqueZones), 정의(z)를 지금 보스 위치에 맞춰 놓고(place), 존 안의 임의의 점을 뽑는다.
 * 모양: c 원(x,y,r) · w 부채꼴(x,y,a,half,len) · b 띠(x,y,w,hh: 가로·세로 반폭) · o 도넛(x,y,r1,r2) · a 고리 조각(x,y,r,th,a,half: 끝이 둥근 호) */
import { G } from './state.js';
import { PI, TAU, rnd, clamp, pickOf, shuffle } from './util.js';
import { arenaH } from './camera.js';
import { capOf, shipR } from './stats.js';
import { opsZones } from './ops-zones.js';
import { eagleZones } from './eagle-zones.js';

/** rel 이면 좌표가 보스 기준(보스와 함께 올라감), vert 이면 아레나 전체 높이를 덮는 세로 띠 */
export function place(z, b) {
  const o = Object.assign({}, z);
  if (z.rel) { o.x = b.x + z.x; o.y = b.y + z.y; }
  if (z.vert) { o.y = (G.arenaTop + G.arenaBot) / 2; o.hh = arenaH() * .7; }
  return o;
}

/** 존 안의 임의의 점 (파티클·불꽃 위치용) */
export function randIn(h) {
  if (h.shape === 'b') return { x: clamp(h.x + rnd(-h.w, h.w), 0, G.w), y: clamp(h.y + rnd(-h.hh, h.hh), G.arenaTop, G.arenaBot) };
  if (h.shape === 'o') { const a = rnd(0, TAU), r = rnd(h.r1, h.r2); return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r }; }
  if (h.shape === 'a') { const a = h.a + rnd(-h.half, h.half), r = h.r + rnd(-h.th, h.th); return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r }; }
  const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * (h.r || 0); return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r };
}

/** 흐르는 아레나에 맞춰 예고하는 동안 자리를 계속 다시 정하는 고유 패턴(boss-attacks.js refitZones). 예고에 그린 자리가 곧 터지는 자리다.
 *  무작위로 고른 것(과녁 행성·방향)은 mem 에 남겨 두고 모양만 다시 짜므로 예고가 흔들리지 않는다 */
export const REFIT = new Set(['sidebeam', 'lattice', 'dogbeam', 'sirpulse']);
/** 보스마다 하나씩 가진 고유 패턴의 존 구성 (좌표는 예고 때 정해지고, rel/vert 인 것만 보스·아레나를 따라간다). mem: REFIT 패턴의 고른 것 기억 */
export function uniqueZones(k, b, al, fk, K, ymin, ymax, mem) {
  const pl = al.length ? al : G.planets, tg = G.ship.mode === 'orb' && Math.random() < .5 && !G.ship.p.dead ? G.ship.p : pickOf(pl);
  const zs = [];
  switch (k) {
    case 'cross': // 십자 섬광: 한 행성의 높이를 가로로, 그 x 를 세로로 가른다
      zs.push({ shape: 'b', x: G.w / 2, y: tg.y, w: G.w, hh: 21 * fk, fuse: 1.0, blast: .5 }, { shape: 'b', x: tg.x, vert: true, w: 21 * fk, fuse: 1.0, blast: .5 }); break;
    case 'sidebeam': { // 북극광 장벽(북극성): 아레나 왼쪽·오른쪽 가장자리를 세로로 길게 태운다. 분노하면 가운데 통로가 더 좁아진다.
      // 피할 자리를 늘 남긴다: 가운데 통로에 포획 범위(궤도)가 통째로 드는 행성이 적어도 하나 있도록, 그 행성에 걸리는 쪽 기둥을 깎는다
      const want = G.w * (b.phase ? .34 : .26), pad = shipR() * .6 + 8 * fk;
      const room = p => [p.x - capOf(p) - pad, G.w - p.x - capOf(p) - pad];
      const cut = p => room(p).reduce((a, r) => a + Math.max(0, want - r), 0);
      const inA = pl.filter(p => !p.dead && p.y > G.arenaTop && p.y < G.arenaBot);
      const sp = (inA.length ? inA : pl).reduce((u, v) => (cut(v) < cut(u) ? v : u));
      const [l, r] = room(sp).map(v => clamp(v, 0, want));
      for (const cw of [l, -r]) if (cw) zs.push({ shape: 'b', vert: true, x: cw > 0 ? cw / 2 : G.w + cw / 2, w: Math.abs(cw) / 2, fuse: 1.35, blast: b.phase ? 3.2 : 2.6, fade: .5 });
      break;
    }
    case 'spokes': { // 방사 광선: 보스에서 60° 간격 6줄기
      const a0 = rnd(0, TAU);
      for (let i = 0; i < 6; i++) zs.push({ shape: 'w', rel: true, x: 0, y: 0, a: a0 + i * PI / 3, half: .12, len: 950 * K, fuse: 1.15, blast: .9 }); break;
    }
    case 'hexburst': { // 육각 폭발(리겔): 기체가 있는 행성 한가운데에서 베가의 방사 광선 여섯 줄기가 터지며 행성이 부서진다.
      const p = G.ship.mode === 'orb' && !G.ship.p.dead && pl.includes(G.ship.p) ? G.ship.p : tg, a0 = rnd(0, TAU);
      for (let i = 0; i < 6; i++) zs.push({ shape: 'w', x: p.x, y: p.y, a: a0 + i * PI / 3, half: .12, len: 950 * K, r0: p.R, p: i ? null : p, delay: 0, fuse: 1.25, blast: .85 });
      break;
    }
    case 'spiral': { // 나선 폭발: 보스 둘레로 나선을 그리며 차례로 터진다
      const sg = Math.random() < .5 ? -1 : 1, r = 32 * fk;
      for (let i = 0; i < 7; i++) {
        const an = PI / 2 + sg * (i / 6 - .5) * PI * 1.25, d = (100 + i * 30) * K;
        zs.push({ shape: 'c', rel: true, x: clamp(b.x + Math.cos(an) * d, r, G.w - r) - b.x, y: Math.sin(an) * d, r, delay: i * .2, fuse: .7, blast: .25, fade: .6 });
      } break;
    }
    case 'pool': { // 독 웅덩이: 행성 세 곳에 오래 남는 독
      const ps = pl.slice().sort(() => Math.random() - .5).slice(0, 3);
      for (const p of ps) zs.push({ shape: 'c', x: p.x, y: p.y, r: 48 * fk, fuse: .9, blast: 3.6, fade: 1.2 }); break;
    }
    case 'pulse': // 맥동파: 보스에서 바깥으로 세 겹의 고리가 차례로
      for (let i = 0; i < 3; i++) zs.push({ shape: 'o', rel: true, x: 0, y: 0, r1: (130 + i * 125) * K, r2: (190 + i * 125) * K, delay: i * .45, fuse: 1.0, blast: .4 });
      break;
    case 'hex': { // 육각 결정: 노린 행성과 가장 가까운 세 행성의 궤도를 여섯 결정씩 덮는다 (궤도 위 결정 사이 틈이 안전)
      const r = 38 * fk, d = 84 * fk, ps = [tg, ...pl.filter(p => p !== tg).sort((p, q) => Math.hypot(p.x - tg.x, p.y - tg.y) - Math.hypot(q.x - tg.x, q.y - tg.y)).slice(0, 3)];
      ps.forEach((p, k) => { const a0 = rnd(0, PI / 3); for (let i = 0; i < 6; i++) { const an = a0 + i * PI / 3; zs.push({ shape: 'c', x: clamp(p.x + Math.cos(an) * d, r, G.w - r), y: p.y + Math.sin(an) * d, r, delay: k * .25 + i * .07, fuse: .95, blast: .3 }); } });
      break;
    }
    case 'nova': // 초신성: 보스 주위 거대한 폭발 — 아래쪽 멀리가 안전하다
      zs.push({ shape: 'c', rel: true, x: 0, y: 0, r: 310 * K, fuse: 2.2, blast: .55, fade: 1 }, { shape: 'o', rel: true, x: 0, y: 0, r1: 310 * K, r2: 400 * K, delay: .8, fuse: 2.2, blast: .4 }); break;   // 뒤따르는 충격파가 바깥으로 달아난 자리를 덮친다
    case 'rain': { // 별똥비 (무한 모드 전용): 세로 기둥이 x 좌표가 가까운 것끼리 두세 묶음이 되어, 묶음마다 1.5초 간격으로 한꺼번에 내리꽂힌다(다음 묶음이 오기 전에 다른 구역으로 피해야 한다)
      const n = Math.max(5, Math.round(G.w / 70)), groups = n >= 8 ? 3 : 2, order = shuffle([...Array(groups).keys()]);
      for (let i = 0; i < n; i++) zs.push({ shape: 'b', vert: true, x: (i + .5) / n * G.w + rnd(-8, 8) * fk, w: 16 * fk, delay: order[Math.floor(i * groups / n)] * 1.5, fuse: .8, blast: .35 });
      break;
    }
    case 'ripple': // 공명파 (전용): 보스에서 퍼지는 세 겹의 고리가 차례로 터진다
      for (let i = 0; i < 3; i++) zs.push({ shape: 'o', rel: true, x: 0, y: 0, r1: (105 + i * 115) * K, r2: (160 + i * 115) * K, delay: i * .45, fuse: .9, blast: .35 });
      break;
    case 'grid': { // 격자망 (전용): 두 행성의 높이를 가로로, 다른 두 행성의 x 를 세로로 가른다
      const ps = pl.slice().sort(() => Math.random() - .5), hs = [], vs = [];
      for (const p of ps) { if (hs.length < 2 && hs.every(q => Math.abs(q.y - p.y) > 80 * K)) hs.push(p); else if (vs.length < 2 && vs.every(q => Math.abs(q.x - p.x) > 80 * fk)) vs.push(p); }
      for (const p of hs) zs.push({ shape: 'b', x: G.w / 2, y: p.y, w: G.w, hh: 19 * fk, fuse: 1.1, blast: .5 });
      for (const p of vs) zs.push({ shape: 'b', vert: true, x: p.x, w: 19 * fk, fuse: 1.1, blast: .5 });
      break;
    }
    case 'sweep': { // 소탕선 (전용): 보스 아래쪽 부채꼴이 한쪽에서 반대쪽으로 쓸고 지나간다
      const sg = Math.random() < .5 ? -1 : 1;
      for (let i = 0; i < 7; i++) zs.push({ shape: 'w', rel: true, x: 0, y: 0, a: PI / 2 + sg * (i / 6 - .5) * 2.2, half: .13, len: 950 * K, delay: i * .17, fuse: .6, blast: .3 });
      break;
    }
    case 'snare': { // 올가미 (전용): 두 행성의 궤도 고리가 터진다 — 행성 표면 바로 위(안쪽)만 안전하다
      const ps = pl.slice().sort(() => Math.random() - .5);
      for (const p of ps.slice(0, 2)) zs.push({ shape: 'o', x: p.x, y: p.y, r1: p.R + 24 * fk, r2: p.R + 110 * fk, fuse: 1.0, blast: .5 });
      break;
    }
    case 'lobes': // 쌍엽 분출: 보스 양옆으로 세로 기둥 두 줄
      zs.push({ shape: 'b', rel: true, vert: true, x: -92 * fk, w: 30 * fk, fuse: 1.1, blast: .9 }, { shape: 'b', rel: true, vert: true, x: 92 * fk, w: 30 * fk, delay: .3, fuse: 1.1, blast: .9 }); break;
    case 'flicker': { // 연속 플레어: 노린 행성과 가까운 두 행성이 차례로 짧게 터진다
      const ps = [tg, ...pl.filter(p => p !== tg).sort((p, q) => Math.hypot(p.x - tg.x, p.y - tg.y) - Math.hypot(q.x - tg.x, q.y - tg.y)).slice(0, 3)];
      ps.forEach((p, i) => zs.push({ shape: 'c', x: p.x, y: p.y, r: 50 * fk, delay: i * .4, fuse: .8, blast: .25 })); break;
    }
    default: return eagleZones(k, b, pl, tg, fk, K, mem) || opsZones(k, b, pl, tg, fk, K, ymin, ymax);   // 독수리 성운 보스(eagle-zones.js) · 블랙쉽 모드의 적 함선 전용 패턴
  }
  return zs;
}
