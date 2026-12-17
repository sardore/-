/* 독수리 성운 보스(NGC 6611 · 창조의 기둥)의 패턴: 존 구성(boss-zones.js uniqueZones 가 부른다).
 * 모두 맵 왼쪽 절반과 오른쪽 절반에 따로 놓고, 두 절반의 자리를 일부러 엇갈리게 한다. 쌍둥이 기체(twin.js)는 거울로 움직이므로
 * 오른쪽 절반의 공격은 왼쪽 기체에게 "거울에 비춘 자리"의 공격과 같다 — 한쪽 절반에 위험이 두 배로 생기고, 양쪽을 다 봐야 한다.
 * 기체가 하나일 때(보스전)도 좌우가 엇갈린 공격이라 그대로 쓴다 */
import { G } from './state.js';
import { rnd, clamp, pickOf, shuffle } from './util.js';
import { twinBlocked } from './twin.js';

/** 왼쪽 절반 · 오른쪽 절반에서 하나씩, 두 행성의 key(쪽 'L'|'R') 값이 gap 넘게 떨어지게 고른다 */
function offPair(L, R, gap, key) {
  for (let n = 0; n < 30; n++) {
    const a = pickOf(L), b = pickOf(R);
    if (Math.abs(key(a, 'L') - key(b, 'R')) > gap) return [a, b];
  }
  return [pickOf(L), pickOf(R)];
}
/** 지금 화면(아레나)에 보이는 행성을 절반으로 나눈다. 기체가 서 있는 행성(또는 그 거울 짝)이 앞에 오게 섞는다 */
function halves(pl, K) {
  const vis = pl.filter(p => p.y > G.arenaTop + 70 * K && p.y < G.arenaBot - 30 * K);
  return split(vis.length >= 2 ? vis : pl);
}
const mx = x => G.w - x;
function split(list) { const m = G.w / 2, L = list.filter(p => p.x < m), R = list.filter(p => p.x > m); return { L: L.length ? L : list, R: R.length ? R : list }; }
/** 가는 길(미리 나온 보스)에서는 공격이 두 번 내려앉은 뒤에 터지므로, 지나온 행성이 아니라 기체가 앞으로 내려앉을 행성(바로 위 몇 줄)을 노린다 */
function ahead(K) {
  const s = G.ship, sy = s.mode === 'orb' && s.p ? s.p.y : s.y;
  const up = G.planets.filter(p => !p.dead && p.y < sy - 20 * K && !twinBlocked(p)).sort((p, q) => q.y - p.y);
  return up.slice(0, G.twin ? 6 : 4);
}
/** 보스 자리에서 뻗는 광선 길이: 필드 가장자리(좌우 벽·화면 아래)까지 가서 중간에 뚝 끊기지 않는다 */
function reach(b, a) {
  const c = Math.cos(a), s = Math.sin(a), ls = [(G.arenaBot + 60 - b.y) / s];
  if (c > 1e-3) ls.push((G.w - b.x) / c); else if (c < -1e-3) ls.push(-b.x / c);
  return Math.max(0, Math.min(...ls));
}
/** 한쪽 절반에 놓는 수. 둘로 나뉘었으면 반대쪽 절반의 공격이 거울로 비쳐 한쪽 절반의 위험이 두 배가 되므로 적게 놓는다.
 *  사람이 피할 수 있는지는 debug.js 의 봇(BOT.rt: 반응 시간)으로 잰다 */
const per = (b, twin, solo) => (G.twin ? twin : solo) + (b.phase > 0 ? 1 : 0);

export function eagleZones(k, b, pl, tg, fk, K) {
  if (b.pre) { const up = ahead(K); if (up.length >= 2) { pl = up; tg = pickOf(up.slice(0, 2)); } }
  const zs = [], m = G.w / 2, { L, R } = b.pre ? split(pl) : halves(pl, K);
  switch (k) {
    case 'evap': { // 광증발(NGC 6611): 젊은 별의 빛이 행성 둘레 가스를 태워 날린다. 양쪽 절반에서 엇갈린 행성들이 차례로 터진다
      const n = per(b, 1, 2), ls = shuffle(L.slice()).slice(0, n), rs = shuffle(R.filter(q => !ls.some(p => p === q.mir))).slice(0, n);
      if (tg && !ls.includes(tg) && !rs.includes(tg)) (tg.x < m ? ls : rs)[0] = tg;   // 기체가 노리는 행성 하나는 꼭 넣는다
      const all = []; for (let i = 0; i < n; i++) { if (ls[i]) all.push(ls[i]); if (rs[i]) all.push(rs[i]); }
      all.forEach((p, i) => zs.push({ shape: 'c', x: p.x, y: p.y, r: p.R + 50 * fk, delay: i * .22, fuse: .9, blast: .35 }));
      break;
    }
    case 'crossfire': { // 교차 광선(NGC 6611): 보스가 있던 자리에서 왼쪽 행성 하나·오른쪽 행성 하나로 광선. 오른쪽 과녁은 왼쪽 과녁의 거울 자리가 아니다
      const [a, c] = offPair(L, R, 70 * fk, (p, s) => s === 'L' ? p.x : mx(p.x)), rest = shuffle(L.concat(R).filter(p => p !== a && p !== c));
      const ts = [a, c].concat(rest.slice(0, per(b, 0, 1)));   // 가는 광선(멀어져도 넓어지지 않게 각을 좁게)
      ts.forEach((p, i) => { const a = clamp(Math.atan2(p.y - b.y, p.x - b.x), .3, Math.PI - .3); zs.push({ shape: 'w', x: b.x, y: b.y, a, half: .05, len: reach(b, a), delay: i * .3, fuse: 1.0, blast: .7 }); });   // 예고한 자리에 그대로 박힌다(보스를 따라 쓸지 않는다) · 필드 끝까지
      break;
    }
    case 'veil': { // 가스 장막: 왼쪽 절반과 오른쪽 절반을 서로 다른 높이에서 가로로 막는 가스 띠
      const hh = 17 * fk, w = m / 2, ys = [];   // 모든 띠의 높이가 서로 엇갈린다(거울로 비친 띠와도)
      for (const [side, list] of [[0, L], [1, R]]) for (let i = 0, n = per(b, 1, 2), tr = 0; i < n && tr < 40; tr++) {
        const y = pickOf(list).y + rnd(-24, 24) * K;
        if (ys.every(o => Math.abs(o.y - y) > 120 * K)) { ys.push({ y, side }); i++; }
      }
      ys.forEach((o, i) => zs.push({ shape: 'b', x: o.side ? m + w : w, y: o.y, w, hh, delay: i * .15, fuse: 1.0, blast: 1.2 }));
      break;
    }
    case 'gasfall': { // 기둥 붕락(창조의 기둥): 기둥에서 떨어진 가스가 행성을 세로로 덮쳐 쏟아진다. 왼쪽·오른쪽 기둥은 거울 자리를 비껴 선다
      const cw = 24 * fk, hh = 150 * K, [a, c] = offPair(L, R, cw * 3.2, (p, s) => s === 'L' ? p.x : mx(p.x));   // 행성 둘레 높이만 덮는다(위로 빠져나갈 길이 남게)
      const ps = [a, c]; if (tg && !ps.includes(tg)) ps[tg.x < m ? 0 : 1] = tg;
      for (let n = 0, more = per(b, 0, 1); n < 40 && more > 0; n++) {   // 기둥을 더 세우되, 이미 선 기둥 · 그 거울 자리와 겹치지 않게
        const q = pickOf(L.concat(R));
        if (ps.every(o => Math.abs(o.x - q.x) > cw * 3 && Math.abs(mx(o.x) - q.x) > cw * 3)) { ps.push(q); more--; }
      }
      ps.forEach((q, i) => zs.push({ shape: 'b', x: clamp(q.x, cw, G.w - cw), y: q.y + 40 * K, w: cw, hh, delay: i * .25, fuse: 1.05, blast: .9 }));
      break;
    }
    case 'eggs': { // 증발 가스 구상체(EGG): 기둥 끝에서 떨어져 나온 작은 알들이 양쪽 절반에 따로따로 흩어져 터진다
      const r = 30 * fk, n = per(b, 3, 4), zsL = [], zsR = [];
      const ys = pl.map(p => p.y), y0 = b.pre ? Math.min(...ys) - 60 * K : G.arenaTop + 150 * K, y1 = b.pre ? Math.max(...ys) + 40 * K : G.arenaBot - 90 * K;   // 가는 길: 앞으로 내려앉을 줄들 사이에
      const drop = (arr, lo, hi, other) => {
        for (let tr = 0; arr.length < n && tr < 80; tr++) {
          const x = rnd(lo + r, hi - r), y = rnd(y0, y1);
          if (arr.every(z => Math.hypot(z.x - x, z.y - y) > r * 2.4) && other.every(z => Math.hypot(mx(z.x) - x, z.y - y) > r * 1.6)) arr.push({ x, y });
        }
      };
      drop(zsL, 0, m, []); drop(zsR, m, G.w, zsL);
      zsL.concat(zsR).sort((p, q) => q.y - p.y).forEach((z, i) => zs.push({ shape: 'c', x: z.x, y: z.y, r, delay: i * .12, fuse: .8, blast: .25, fade: .6 }));
      break;
    }
    default: return null;
  }
  return zs;
}
