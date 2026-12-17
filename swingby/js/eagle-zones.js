/* 독수리 성운 보스(NGC 6611 · 창조의 기둥)의 패턴: 존 구성(boss-zones.js uniqueZones 가 부른다).
 * 모두 맵 왼쪽 절반과 오른쪽 절반에 따로 놓고, 두 절반의 자리를 일부러 엇갈리게 한다. 쌍둥이 기체(twin.js)는 거울로 움직이므로
 * 오른쪽 절반의 공격은 왼쪽 기체에게 "거울에 비춘 자리"의 공격과 같다 — 한쪽 절반에 위험이 두 배로 생기고, 양쪽을 다 봐야 한다.
 * 기체가 하나일 때(보스전)도 좌우가 엇갈린 공격이라 그대로 쓴다.
 * 대부분은 보스(별)에서 뻗어 나와 필드를 가르고(성단 광선 · 광압 고리 · 교차 광선) 정해진 때에 터진다 — 무작정 다음 행성으로 뛰면 길을 가로지르다 맞으므로 언제 뛸지를 골라야 한다 */
import { G } from './state.js';
import { PI, rnd, clamp, pickOf, shuffle } from './util.js';
import { twinBlocked } from './twin.js';
import { capOf } from './stats.js';
import { place } from './boss-zones.js';
import { inZone } from './boss-attacks.js';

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
/** 가는 길(미리 나온 보스)의 줄: 기체 위쪽 행성을 높이가 같은 것끼리(나뉘었으면 거울 짝이 한 줄) 가까운 줄부터 */
function rows(K) {
  const s = G.ship, sy = s.mode === 'orb' && s.p ? s.p.y : s.y, out = [];
  const up = G.planets.filter(p => !p.dead && p.y < sy - 20 * K && !twinBlocked(p)).sort((p, q) => q.y - p.y);
  for (const p of up) { const r = out[out.length - 1]; if (r && Math.abs(r[0].y - p.y) < 2) r.push(p); else out.push([p]); }
  return out;
}
/** 존 z 가 행성 p 를 도는 기체(궤도 어디든)를 맞히는가 */
function orbitHit(z, p, b) {
  const h = place(z, b), ro = capOf(p);
  if (inZone(h, p)) return true;
  for (let i = 0; i < 16; i++) if (inZone(h, { x: p.x + Math.cos(i * PI / 8) * ro, y: p.y + Math.sin(i * PI / 8) * ro })) return true;
  return false;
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
  // 가는 길: 자리는 터질 때(착지한 순간) 정한다(boss-attacks.js late). 지금 선 행성(나뉘었으면 그 짝도)의 궤도는 비워 두고, 앞 두 줄(내려앉을 곳)과
  // 가는 길을 친다 — 무작정 뛰면 맞고, 서서 터지기를 기다렸다가 뛰면 산다
  let safe = [];
  if (b.pre) {
    const s = G.ship, rs = rows(K);
    if (s.mode === 'orb' && s.p) safe = s.p.mir ? [s.p, s.p.mir] : [s.p];
    if (rs.length) { pl = rs.slice(0, 2).flat(); tg = pickOf(rs[0]); }
  }
  const ok = z => safe.every(p => !orbitHit(z, p, b));
  const zs = [], m = G.w / 2, { L, R } = b.pre ? split(pl) : halves(pl, K);
  switch (k) {
    case 'evap': { // 광증발(NGC 6611): 젊은 별의 빛이 행성 둘레 가스를 태워 날린다. 양쪽 절반에서 엇갈린 행성들이 차례로 터진다
      const n = per(b, 1, 2), ls = shuffle(L.slice()).slice(0, n), rs = shuffle(R.filter(q => !ls.some(p => p === q.mir))).slice(0, n);
      if (tg && !ls.includes(tg) && !rs.includes(tg)) (tg.x < m ? ls : rs)[0] = tg;   // 기체가 노리는 행성 하나는 꼭 넣는다
      const all = []; for (let i = 0; i < n; i++) { if (ls[i]) all.push(ls[i]); if (rs[i]) all.push(rs[i]); }
      all.map(p => ({ shape: 'c', x: p.x, y: p.y, r: p.R + 50 * fk })).filter(ok).forEach((z, i) => zs.push(Object.assign(z, { delay: i * .22, fuse: .9, blast: .35 })));
      break;
    }
    case 'crossfire': { // 교차 광선(NGC 6611): 보스가 있던 자리에서 왼쪽 행성 하나·오른쪽 행성 하나로 광선. 오른쪽 과녁은 왼쪽 과녁의 거울 자리가 아니다
      const [a, c] = offPair(L, R, 70 * fk, (p, s) => s === 'L' ? p.x : mx(p.x)), rest = shuffle(L.concat(R).filter(p => p !== a && p !== c));
      const ts = [a, c].concat(rest.slice(0, per(b, 0, 1)));   // 가는 광선(멀어져도 넓어지지 않게 각을 좁게)
      ts.map(p => { const a = clamp(Math.atan2(p.y - b.y, p.x - b.x), .3, PI - .3); return { shape: 'w', rel: true, x: 0, y: 0, a, half: .05, len: reach(b, a) + 200 * fk }; }).filter(ok).forEach((z, i) => zs.push(Object.assign(z, { delay: i * .3, fuse: 1.0, blast: .7 })));   // 보스에서 나와 필드 끝까지(방향은 예고 때 정해지고, 터지는 동안 보스는 멈춘다)
      break;
    }
    case 'gasfall': { // 기둥 붕락(창조의 기둥): 기둥에서 떨어진 가스가 행성을 세로로 덮쳐 쏟아진다. 왼쪽·오른쪽 기둥은 거울 자리를 비껴 선다
      const cw = 24 * fk, hh = 150 * K, [a, c] = offPair(L, R, cw * 3.2, (p, s) => s === 'L' ? p.x : mx(p.x));   // 행성 둘레 높이만 덮는다(위로 빠져나갈 길이 남게)
      const ps = [a, c]; if (tg && !ps.includes(tg)) ps[tg.x < m ? 0 : 1] = tg;
      for (let n = 0, more = per(b, 0, 1); n < 40 && more > 0; n++) {   // 기둥을 더 세우되, 이미 선 기둥 · 그 거울 자리와 겹치지 않게
        const q = pickOf(L.concat(R));
        if (ps.every(o => Math.abs(o.x - q.x) > cw * 3 && Math.abs(mx(o.x) - q.x) > cw * 3)) { ps.push(q); more--; }
      }
      ps.map(q => ({ shape: 'b', x: clamp(q.x, cw, G.w - cw), y: q.y + 40 * K, w: cw, hh })).filter(ok).forEach((z, i) => zs.push(Object.assign(z, { delay: i * .25, fuse: 1.05, blast: .9 })));
      break;
    }
    case 'rays': { // 성단 광선: 보스에서 필드 끝까지 뻗는 가는 광선이 왼쪽 아래 · 오른쪽 아래로 번갈아 박힌다. 오른쪽 광선의 거울 방향은 왼쪽 광선을 비낀다
      const n = per(b, 1, 2), as = [[], []];
      for (const side of [0, 1]) for (let tr = 0; as[side].length < n && tr < 60; tr++) {
        const a = side ? rnd(.32, PI / 2 - .1) : rnd(PI / 2 + .1, PI - .32), all = as[0].concat(as[1]);
        if (all.every(o => Math.abs(o - a) > .2 && Math.abs(PI - o - a) > .12) && ok({ shape: 'w', x: 0, y: 0, rel: true, a, half: .04, len: reach(b, a) + 200 * fk })) as[side].push(a);
      }
      const seq = []; for (let i = 0; i < n; i++) for (const side of Math.random() < .5 ? [0, 1] : [1, 0]) if (as[side][i] != null) seq.push(as[side][i]);
      seq.forEach((a, i) => zs.push({ shape: 'w', rel: true, x: 0, y: 0, a, half: .04, len: reach(b, a) + 200 * fk, delay: i * .45, fuse: 1.0, blast: .35 }));
      break;
    }
    case 'ring': { // 광압 고리: 보스를 둘러싼 고리 조각이 안쪽부터 차례로 터진다. 왼쪽 아래와 오른쪽 아래는 반지름이 반 칸 엇갈리고 때도 다르다
      const th = 18 * fk, gap = 250 * K, r1 = b.hr + 110 * fk, rmax = Math.max(r1 + gap, G.arenaBot - b.y), n = per(b, 1, 2), lag = rnd(.3, .5), D = (G.arenaBot - b.y) * .6;
      for (const side of [0, 1]) {   // 각 조각은 맵의 왼쪽 절반 · 오른쪽 절반 가운데를 향한다(보스가 한쪽으로 가 있어도 화면 안을 덮게)
        const r0 = r1 + (side ? gap / 2 : 0) + rnd(0, gap * .25), a = Math.atan2(D, G.w * (side ? .75 : .25) - b.x);
        for (let i = 0, r = r0; i < n && r <= rmax; r += gap * .2) {   // 서 있을 줄을 지나는 반지름은 비껴 바깥으로 민다
          const z = { shape: 'a', rel: true, x: 0, y: 0, r, th, a, half: .38 };
          if (ok(z)) { zs.push(Object.assign(z, { delay: i * .55 + side * lag, fuse: 1.0, blast: .3 })); i++; r += gap * .8; }
        }
      }
      break;
    }
    default: return null;
  }
  return zs;
}
