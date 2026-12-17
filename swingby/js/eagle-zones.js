/* 독수리 성운 보스(NGC 6611 · 창조의 기둥)의 패턴: 존 구성(boss-zones.js uniqueZones 가 부른다).
 * 모두 맵 왼쪽 절반과 오른쪽 절반에 따로 놓고, 두 절반의 자리를 일부러 엇갈리게 한다. 쌍둥이 기체(twin.js)는 거울로 움직이므로
 * 오른쪽 절반의 공격은 왼쪽 기체에게 "거울에 비춘 자리"의 공격과 같다 — 한쪽 절반에 위험이 두 배로 생기고, 양쪽을 다 봐야 한다.
 * 기체가 하나일 때(보스전)도 좌우가 엇갈린 공격이라 그대로 쓴다 */
import { G } from './state.js';
import { rnd, clamp, pickOf, shuffle } from './util.js';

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
  const m = G.w / 2, vis = pl.filter(p => p.y > G.arenaTop + 70 * K && p.y < G.arenaBot - 30 * K), list = vis.length >= 2 ? vis : pl;
  const L = list.filter(p => p.x < m), R = list.filter(p => p.x > m);
  return { L: L.length ? L : list, R: R.length ? R : list };
}
const mx = x => G.w - x;

export function eagleZones(k, b, pl, tg, fk, K) {
  const zs = [], m = G.w / 2, { L, R } = halves(pl, K), rage = b.phase > 0;
  switch (k) {
    case 'evap': { // 광증발(NGC 6611): 젊은 별의 빛이 행성 둘레 가스를 태워 날린다. 양쪽 절반에서 엇갈린 행성들이 차례로 터진다
      const n = rage ? 4 : 3, ls = shuffle(L.slice()).slice(0, n), rs = shuffle(R.filter(q => !ls.some(p => p === q.mir))).slice(0, n);
      if (tg && !ls.includes(tg) && !rs.includes(tg)) (tg.x < m ? ls : rs)[0] = tg;   // 기체가 노리는 행성 하나는 꼭 넣는다
      const all = []; for (let i = 0; i < n; i++) { if (ls[i]) all.push(ls[i]); if (rs[i]) all.push(rs[i]); }
      all.forEach((p, i) => zs.push({ shape: 'c', x: p.x, y: p.y, r: p.R + 50 * fk, delay: i * .22, fuse: .9, blast: .35 }));
      break;
    }
    case 'crossfire': { // 교차 광선(NGC 6611): 보스에서 왼쪽 행성 하나·오른쪽 행성 하나로 광선. 오른쪽 과녁은 왼쪽 과녁의 거울 자리가 아니다
      const [a, c] = offPair(L, R, 70 * fk, (p, s) => s === 'L' ? p.x : mx(p.x)), rest = shuffle(L.concat(R).filter(p => p !== a && p !== c));
      const ts = [a, c].concat(rest.slice(0, rage ? 2 : 1));
      ts.forEach((p, i) => zs.push({ shape: 'w', rel: true, x: 0, y: 0, a: clamp(Math.atan2(p.y - b.y, p.x - b.x), .3, Math.PI - .3), half: .12, len: 1100 * K, delay: i * .3, fuse: 1.0, blast: .8 }));
      break;
    }
    case 'veil': { // 가스 장막: 왼쪽 절반과 오른쪽 절반을 서로 다른 높이에서 가로로 막는 가스 띠
      const hh = 19 * fk, w = m / 2, ys = [];   // 한쪽 절반에 띠 두 줄(분노하면 세 줄), 모든 띠의 높이가 서로 엇갈린다
      for (const [side, list] of [[0, L], [1, R]]) for (let i = 0, n = rage ? 3 : 2, tr = 0; i < n && tr < 40; tr++) {
        const y = pickOf(list).y + rnd(-24, 24) * K;
        if (ys.every(o => Math.abs(o.y - y) > 95 * K)) { ys.push({ y, side }); i++; }
      }
      ys.forEach((o, i) => zs.push({ shape: 'b', x: o.side ? m + w : w, y: o.y, w, hh, delay: i * .15, fuse: 1.0, blast: 1.2 }));
      break;
    }
    case 'gasfall': { // 기둥 붕락(창조의 기둥): 기둥에서 떨어진 가스가 위에서 아래로 세로로 쏟아진다. 왼쪽·오른쪽 기둥은 거울 자리를 비껴 선다
      const cw = 24 * fk, [a, c] = offPair(L, R, cw * 3.2, (p, s) => s === 'L' ? p.x : mx(p.x));
      const xs = [a.x, c.x]; if (tg && Math.min(Math.abs(tg.x - a.x), Math.abs(tg.x - c.x)) > cw * 2) xs[tg.x < m ? 0 : 1] = tg.x;
      for (let n = 0, more = rage ? 2 : 1; n < 40 && more > 0; n++) {   // 기둥을 더 세우되, 이미 선 기둥 · 그 거울 자리와 겹치지 않게
        const x = rnd(cw, G.w - cw);
        if (xs.every(o => Math.abs(o - x) > cw * 3 && Math.abs(mx(o) - x) > cw * 3)) { xs.push(x); more--; }
      }
      xs.forEach((x, i) => zs.push({ shape: 'b', vert: true, x: clamp(x, cw, G.w - cw), w: cw, delay: i * .25, fuse: 1.05, blast: 1.0 }));
      break;
    }
    case 'eggs': { // 증발 가스 구상체(EGG): 기둥 끝에서 떨어져 나온 작은 알들이 양쪽 절반에 따로따로 흩어져 터진다
      const r = 32 * fk, n = rage ? 7 : 5, zsL = [], zsR = [];
      const drop = (arr, lo, hi, other) => {
        for (let tr = 0; arr.length < n && tr < 80; tr++) {
          const x = rnd(lo + r, hi - r), y = rnd(G.arenaTop + 150 * K, G.arenaBot - 90 * K);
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
