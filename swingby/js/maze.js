/* 베일 성운 미궁(지대 기믹 maze, 지대 veilneb): 구간마다 한 번, 성운 먼지 벽 사이로 구불구불한 회랑이 갈라지는 미궁이 항로를 가로막는다.
 * 미궁 바로 앞 행성(관문)에 서면 화면이 물러나 미궁 전체를 담는다(camera.js): 넓은 시야로 길을 찾는다.
 * 아래 입구로 들어서면 입구가 필라멘트로 닫히고, 위 출구로 나가 그 위 행성에 앉아야 끝난다. 그동안 보스·진화·강화 선택은 미뤄진다(progress.js).
 * 만들기: 베텔게우스 외피 탈출의 회랑처럼 입구에서 출구까지 구불구불한 본 길 한 줄기에, 옆으로 갈라져 굽이를 돌다 막히는 곁길을 붙인다(아래 buildMaze).
 *   회랑 바깥(미궁 띠 안)은 모두 벽이다: 회랑 중심선까지의 거리 − 반폭 = 벽 깊이(E). 판정과 그림이 이 하나의 값을 함께 쓴다.
 * 행성: 길을 따라 고르지 않은 간격의 디딤돌(자리·크기가 제각각), 곁길 끝에 하나. 포획 범위는 벽에 닿지 않게 묶이고(capLim) 궤도가 천천히 무너진다(decK).
 *   지나온 행성으로 치지 않는다(행성 수·점수 없음). 막다른 곳에는 별이 둘러 있고 가장 깊은 곳에 가끔 화물이 있다.
 * 벽에 부딪히면 튕기고 산소를 조금 잃는다(피해는 없다). 수치 data.js GIM.maze, 그림 draw-maze.js */
import { G } from './state.js';
import { rnd, clamp, smooth, lerp, PI } from './util.js';
import { GIM, GUEST, MAP, BIOMES } from './data.js';
import { fs, shipR } from './stats.js';
import { mkPlanet } from './planets.js';
import { bounceShip, bounceSpeed } from './impact.js';
import { CARGO } from './cargo.js';
import { viewBot } from './camera.js';
import { sparks, burst, addScore, toast, ringFx, shakeAdd } from './fx.js';
import { beep, noise, sweep } from './audio.js';

export const MAZE_COL = { o3: '#7ff5e6', ha: '#ff8fb0' };   // 이온화된 산소(청록) · 수소 알파(분홍)

/** 지금 만들 차례인가: 이번 스테이지 지대가 미궁이고, 이번 구간(보스 차례)에 아직 없고, 구간 처음에서 충분히 왔고, 관문이 될 앞 행성이 가만히 있는 평범한 행성 */
export function mazeDue(prev) {
  const c = GIM.maze, n = MAP[G.node];
  if (G.boss || G.maze || G.tuto || G.ops || BIOMES[G.biome].gim !== 'maze' || G.mazeSeg === G.kills || !n.boss || G.kills - n.stage >= n.boss.length) return false;
  const at = G.kills === n.stage ? c.first : G.guestAt - GUEST.from + c.after;
  return G.genI >= at && !prev.sp && !prev.drift && !prev.giant && !prev.dead && prev.t !== 'm' && prev.t !== 'g';
}
/** 미궁이 끝나지 않았다: 보스·진화·강화 선택을 미룬다 */
export const mazeHold = () => !!G.maze && !G.maze.done;

/* ---------- 만들기 ----------
 * 베텔게우스 외피 탈출의 회랑처럼: 입구에서 출구까지 한 줄기 본 길이 굽이마다 옆으로 크게 옮겨 가며 코사인으로 이어진다.
 * 본 길(또는 먼저 난 곁길)의 아무 데서나 곁길이 옆으로 갈라져 나가 굽이를 돌다 막힌다. 칸·격자는 없다.
 * 새 길이 다른 길(이어진 곳 근처는 빼고)이나 제 자신의 먼 부분과 벽 두께 wmin 보다 붙으면 버리고 다시 뽑는다 */
export function buildMaze(gate) {
  const c = GIM.maze, fk = fs(), W = Math.max(G.w, c.w * fk), seg = clamp(G.kills - MAP[G.node].stage, 0, c.len.length - 1), hw = c.hw * fk;
  const bot = gate.y - c.gap * fk, top = bot - c.len[seg] * fk, lo = hw + 14 * fk;
  const o = { top, bot, hw, lo, hi: W - lo, gate };
  let main = null;
  for (let tr = 0; tr < 30 && !main; tr++) { const P = mainPath(c, fk, o); if (fits(P, [], c, fk, 0)) main = P; }
  if (!main) main = mainPath(c, fk, o);
  const paths = [main];
  for (let n = 0, tr = 0; n < c.br[seg] && tr < 60; tr++) {
    const par = paths.length > 1 && Math.random() < c.sub ? paths[1 + Math.floor(rnd(0, paths.length - 1))] : main;
    const B = branch(par, c, fk, o);
    if (B && fits(B, paths, c, fk, hw * 3.4)) { paths.push(B); n++; }
  }
  const M = { w: W, edges: paths, main, vt: main.pts[main.pts.length - 1], top, bot, hw, gate, t: 0, sealT: -1, cam: false, done: false, seg, hits: [], seed: rnd(0, 1000) };
  field(M, fk);
  plant(M, c, fk);
  M.seal = sealCurve(M, fk);
  G.planets.push(...M.cells, M.exitP);
  G.genY = M.exitP.y; G.pat.left = 0;
  G.maze = M; G.mazeSeg = G.kills;
}
/** 굽이 점들을 잇는다: 이웃 두 점 사이 세로는 고르게, 가로는 코사인으로(굽이 점에서 길이 세로로 선다). 4fk 마다 잰 점(x, y, 반폭 hw, 길이 s) */
function wind(ctl, hw, fk) {
  const pts = [], ph = rnd(0, 9), f = rnd(.004, .007) / fk;
  let s = 0;
  for (let i = 0; i < ctl.length - 1; i++) {
    const a = ctl[i], b = ctl[i + 1], n = Math.max(2, Math.ceil((Math.abs(b.x - a.x) * 1.6 + Math.abs(b.y - a.y)) / (4 * fk)));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, x = a.x + (b.x - a.x) * (1 - Math.cos(t * PI)) / 2, y = lerp(a.y, b.y, t), q = pts[pts.length - 1];
      if (q) s += Math.hypot(x - q.x, y - q.y);
      pts.push({ x, y, s, hw });
    }
  }
  for (const p of pts) p.hw = hw * (1 + .09 * Math.sin(p.s * f + ph));   // 폭이 조금씩 숨 쉰다
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  return { pts, L: s, hm: hw * 1.1, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}
/** 가로로 크게 옮길 다음 굽이 x */
function swing(x, lo, hi, k) {
  let nx = x;
  for (let tr = 0; tr < 12; tr++) { nx = rnd(lo, hi); if (Math.abs(nx - x) > k * (hi - lo)) break; }
  return nx;
}
/** 본 길: 관문 쪽 아래 띠 밖에서 들어와 굽이마다 옆으로 옮겨 가며 올라가 위 띠 밖으로 나간다 */
function mainPath(c, fk, o) {
  const { top, bot, hw, lo, hi, gate } = o;
  let x = clamp(gate.x, lo, hi), y = bot - hw * .6;
  const ctl = [{ x, y: bot + hw * 1.4 }, { x, y }];
  for (y -= rnd(...c.wave) * fk; y > top + hw * .9; y -= rnd(...c.wave) * fk) { x = swing(x, lo, hi, .4); ctl.push({ x, y }); }
  ctl.push({ x, y: top - hw * 1.4 });
  return Object.assign(wind(ctl, hw, fk), { a: -1, par: null, js: 0 });
}
/** 곁길: 어미 길 한 점에서 옆으로 꺾어 나가(갈고리), 위로(가끔 아래로) 굽이를 0~2번 돌고 막힌다 */
function branch(par, c, fk, o) {
  const { top, bot, hw, lo, hi } = o, Js = par.pts.filter(p => p.y < bot - hw * 1.2 && p.y > top + hw * 1.2 && p.s > hw * 2), J = Js[Math.floor(rnd(0, Js.length))];
  if (!J) return null;
  const up = Math.random() < c.up ? -1 : 1, near = J.x - lo > hi - J.x ? -1 : 1, side = Math.random() < .75 ? near : -near;
  let x = clamp(J.x + side * rnd(.35, .7) * (hi - lo), lo, hi), y = clamp(J.y + up * rnd(50, 100) * fk, top + hw, bot - hw);
  const ctl = [{ x: J.x, y: J.y }, { x, y }], turns = Math.floor(rnd(0, 3));
  for (let k = 0; k < turns; k++) { const ny = y + up * rnd(...c.wave) * fk; if (ny < top + hw || ny > bot - hw) break; y = ny; x = swing(x, lo, hi, .25); ctl.push({ x, y }); }
  const B = Object.assign(wind(ctl, hw * rnd(.85, 1), fk), { a: 0, par, js: J.s });
  if (B.L < hw * 3 || B.y0 < top + hw * .8 || B.y1 > bot - hw * .8) return null;
  return B;
}
/** 길 P 가 다른 길들(이어진 곳에서 skip 안쪽은 빼고)·제 먼 부분과 벽 두께 wmin 이상 떨어졌나 */
function fits(P, paths, c, fk, skip) {
  const need = c.wmin * fk, A = P.pts, st = 3;
  for (let i = 0; i < A.length; i += st) for (let j = i + st; j < A.length; j += st) {   // 제 자신: 길 따라 충분히 먼 두 점
    const p = A[i], q = A[j], m = p.hw + q.hw + need;
    if (q.s - p.s > m * 1.7 && Math.hypot(p.x - q.x, p.y - q.y) < m) return false;
  }
  for (const Q of paths) {
    const m0 = P.hm + Q.hm + need;
    if (P.x1 + m0 < Q.x0 || Q.x1 + m0 < P.x0 || P.y1 + m0 < Q.y0 || Q.y1 + m0 < P.y0) continue;
    for (let i = 0; i < A.length; i += st) {
      const p = A[i]; if (p.s < skip) continue;
      for (let j = 0; j < Q.pts.length; j += st) { const q = Q.pts[j]; if (Math.hypot(p.x - q.x, p.y - q.y) < p.hw + q.hw + need) return false; }
    }
  }
  return true;
}
/** 회랑 거리장: 격자에 '중심선까지 거리 − 반폭'의 최솟값을 찍는다. 미궁 띠의 위아래 가장자리(물결)까지와 견줘 작은 쪽이 벽 깊이 E */
const GS = 4;
function field(M, fk) {
  const gs = GS * fk, pad = 60 * fk, x0 = -pad, y0 = M.top - pad, nx = Math.ceil((M.w + pad * 2) / gs) + 1, ny = Math.ceil((M.bot - M.top + pad * 2) / gs) + 1, F = new Float32Array(nx * ny).fill(999), R = 80 * fk;
  for (const e of M.edges) for (const p of e.pts) {
    const r = p.hw + R, i0 = Math.max(0, Math.floor((p.x - r - x0) / gs)), i1 = Math.min(nx - 1, Math.ceil((p.x + r - x0) / gs)), j0 = Math.max(0, Math.floor((p.y - r - y0) / gs)), j1 = Math.min(ny - 1, Math.ceil((p.y + r - y0) / gs));
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const d = Math.hypot(x0 + k * gs - p.x, y0 + j * gs - p.y) - p.hw, o = j * nx + k; if (d < F[o]) F[o] = d; }
  }
  const ph = [rnd(0, 9), rnd(0, 9), rnd(0, 9), rnd(0, 9)], wave = (x, a, b) => (14 * Math.sin(x * .017 / fk + ph[a]) + 8 * Math.sin(x * .047 / fk + ph[b])) * fk;
  const tEdge = x => M.top - 16 * fk + wave(x, 0, 1), bEdge = x => M.bot + 16 * fk + wave(x, 2, 3);
  M.sd = (x, y) => Math.min(y - tEdge(x), bEdge(x) - y);   // 미궁 띠 안쪽으로 들어온 거리(밖이면 −)
  M.Ec = (x, y) => {   // 회랑 가장자리에서 벽 속으로 들어간 거리(− 회랑 안)
    const fx = (x - x0) / gs, fy = (y - y0) / gs, i = Math.floor(fx), j = Math.floor(fy);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return 999;
    const u = fx - i, v = fy - j, o = j * nx + i;
    return (F[o] * (1 - u) + F[o + 1] * u) * (1 - v) + (F[o + nx] * (1 - u) + F[o + nx + 1] * u) * v;
  };
  M.E = (x, y) => { const sd = M.sd(x, y); return sd < -40 ? sd : Math.min(M.Ec(x, y), sd); };   // 벽 깊이: + 벽 속 · − 회랑(또는 미궁 띠 밖)
}
/** 행성(디딤돌): 길마다 고르지 않은 간격으로, 옆으로 조금씩 비켜 놓는다. 곁길은 막힌 끝에 하나. 이웃 행성끼리 잇는 그래프(봇의 길 찾기·출구 점수) */
function plant(M, c, fk) {
  const sr = shipR(), cells = [], link = [];
  const add = (x, y) => {
    for (const q of cells) if (Math.hypot(q.x - x, q.y - y) < c.near * fk) return q;   // 이미 가까이 있으면 그 행성을 쓴다(둘이 붙어 보이지 않게)
    const p = mkPlanet(G.genI + (cells.length + 1) / 1000, x, y, G.biome, 'n');
    p.R = rnd(...c.R) * fk;
    let room = -M.E(p.x, p.y) - sr - 3 * fk;
    if (room < p.R + 24 * fk) {   // 벽에 너무 붙었다: 회랑 가운데 쪽으로 당긴다
      const ctr = nearest(M, p.x, p.y); p.x = lerp(p.x, ctr.x, .85); p.y = lerp(p.y, ctr.y, .85); room = -M.E(p.x, p.y) - sr - 3 * fk;
      p.R = Math.min(p.R, Math.max(10 * fk, room - 24 * fk));
    }
    p.capLim = room; p.cap = room; p.decK = c.dec; p.seen = true; p.mz = cells.length;
    cells.push(p); link.push([]); return p;
  };
  const tie = (a, b) => { if (a !== b && !link[a.mz].includes(b.mz)) { link[a.mz].push(b.mz); link[b.mz].push(a.mz); } };
  /** a → b 를 회랑 점 pts 위에서 잇는다: 곧게 날아 벽에 걸리면 그 사이 곡선 위(직선에서 가장 먼 곳)에 행성을 하나 더 둔다 */
  const join = (a, b, pts, depth = 0) => {
    if (depth > 2 || clearLine(M, a.x, a.y, b.x, b.y, sr + 4 * fk)) { tie(a, b); return; }
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    let bp = null, bd = -1;
    for (const q of pts) { const t = ((q.x - a.x) * dx + (q.y - a.y) * dy) / (l * l); if (t < .2 || t > .8) continue; const d = Math.abs((q.x - a.x) * dy - (q.y - a.y) * dx) / l; if (d > bd) { bd = d; bp = q; } }
    if (!bp) { tie(a, b); return; }
    const m = add(bp.x, bp.y);
    if (m === a || m === b) { tie(a, b); return; }
    join(a, m, pts, depth + 1); join(m, b, pts, depth + 1);
  };
  /** 길 P 위 길이 s 에서 옆으로 o(반폭 배수) 비킨 점 */
  const at = (P, s, o) => {
    const A = P.pts, i = clamp(A.findIndex(p => p.s >= s), 1, A.length - 2), q = A[i], d = A[i + 1], b = A[i - 1], l = Math.hypot(d.x - b.x, d.y - b.y) || 1;
    return { x: q.x - (d.y - b.y) / l * o * q.hw, y: q.y + (d.x - b.x) / l * o * q.hw };
  };
  const sub = (P, s0, s1) => P.pts.filter(p => p.s >= Math.min(s0, s1) && p.s <= Math.max(s0, s1));
  const st = (c.step[0] + c.step[1]) / 2 * fk;
  for (const P of M.edges) {
    const main = P === M.main, s0 = main ? M.hw * 1.9 : rnd(110, 150) * fk, s1 = main ? P.L - M.hw * 2 : P.L - M.hw * .55;
    const n = Math.max(1, Math.round((s1 - s0) / st)), list = [];
    for (let i = main ? 0 : 1; i <= n; i++) {
      const s = s0 + (s1 - s0) * (i + (i && i < n ? rnd(-.22, .22) : 0)) / n, q = at(P, s, i === n && !main ? rnd(-.15, .15) : rnd(-.32, .32));
      const p = add(q.x, q.y); if (!list.length || list[list.length - 1].p !== p) list.push({ p, s });
    }
    if (!main) {   // 곁길 첫 행성: 어미 길에서 갈린 곳에 가장 가까운 행성과 잇는다
      let best = P.par.list[0]; for (const e of P.par.list) if (Math.abs(e.s - P.js) < Math.abs(best.s - P.js)) best = e;
      list.unshift(best);
      const f = list[1], seam = sub(P.par, best.s, P.js).concat(sub(P, 0, f.s));
      join(best.p, f.p, seam);
    }
    for (let i = main ? 1 : 2; i < list.length; i++) join(list[i - 1].p, list[i].p, sub(P, list[i - 1].s, list[i].s));
    P.list = list;
  }
  const L = M.main.list;
  M.first = L[0].p; M.last = L[L.length - 1].p;
  // 출구 위 행성: 여기 앉으면 끝. 다음 지형은 여기서 이어진다
  M.exitP = mkPlanet(G.genI++, M.vt.x, M.top - c.gap * fk, G.biome, 'n');
  M.cells = cells; M.link = link;
  const dX = new Int16Array(cells.length).fill(-1), q = [M.last.mz]; dX[q[0]] = 1;   // 마지막 본 길 행성이 1: 출구 위 행성까지의 걸음 수
  while (q.length) { const k = q.shift(); for (const n of link[k]) if (dX[n] < 0) { dX[n] = dX[k] + 1; q.push(n); } }
  M.dX = dX; M.len = dX[M.first.mz] + 1;
  // 막다른 곳: 궤도를 돌면 줍는 자리에 별을 두르고, 출구 길에서 가장 먼 곳에 가끔 화물
  const onPath = new Uint8Array(cells.length);
  for (let k = M.first.mz; ; k = link[k].find(n => dX[n] === dX[k] - 1)) { onPath[k] = 1; if (dX[k] === 1) break; }
  const far = new Int16Array(cells.length).fill(-1), fq = [];
  for (let k = 0; k < cells.length; k++) if (onPath[k]) { far[k] = 0; fq.push(k); }
  while (fq.length) { const k = fq.shift(); for (const n of link[k]) if (far[n] < 0) { far[n] = far[k] + 1; fq.push(n); } }
  const dead = cells.filter(p => link[p.mz].length === 1 && p !== M.first && p !== M.last);
  for (const p of dead) { const r = (p.R + p.capLim) / 2 + 2 * fk, a0 = rnd(0, PI * 2); for (let i = 0; i < c.star; i++) { const a = a0 + i / c.star * PI * 2; G.stars.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, got: false, ph: rnd(0, 6.3) }); } }
  const deep = dead.sort((a, b) => far[b.mz] - far[a.mz])[0];
  if (deep && far[deep.mz] >= 2 && G.cargoN < CARGO.max && Math.random() < c.cargo) {
    const r = (deep.R + deep.capLim) / 2 + 2 * fk, a = rnd(0, PI * 2);
    G.cargo.push({ x: deep.x + Math.cos(a) * r, y: deep.y + Math.sin(a) * r, ph: rnd(0, 6.3), got: false }); G.cargoN++;
  }
}
/** (x0,y0)→(x1,y1) 을 곧게 날 때 벽에서 m 이상 떨어져 있는가 */
export function clearLine(M, x0, y0, x1, y1, m) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
  for (let i = 1; i < n; i++) if (M.E(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) > -m) return false;
  return true;
}
/** 가장 가까운 회랑 중심선 위 점 */
function nearest(M, x, y) {
  let b = null, bd = Infinity;
  for (const e of M.edges) for (const p of e.pts) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; b = p; } }
  return b;
}

/* ---------- 입구를 닫는 필라멘트 ----------
 * 입구 회랑을 가로지르는 한 줄기(양쪽 벽 속까지). 들어선 뒤 양끝에서 자라 가운데서 맞물린다. pts: x, y, 법선, 길이 s, 굵기 배율 w */
function sealCurve(M, fk) {
  const e = M.edges.find(q => q.a === -1), y = M.bot - 6 * fk;
  let best = e.pts[0]; for (const p of e.pts) if (Math.abs(p.y - y) < Math.abs(best.y - y)) best = p;
  let xl = best.x, xr = best.x;
  while (M.E(xl, y) < 0 && xl > -40) xl -= 2 * fk;
  while (M.E(xr, y) < 0 && xr < M.w + 40) xr += 2 * fk;
  xl -= 8 * fk; xr += 8 * fk;
  const n = Math.ceil((xr - xl) / (4 * fk)), bw = rnd(-1, 1) * 6 * fk, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push({ x: lerp(xl, xr, t), y: y + bw * Math.sin(PI * t) + 2 * fk * Math.sin(3 * PI * t), s: t * (xr - xl), w: .45 + .55 * Math.sin(PI * t) }); }
  for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; pts[i].nx = -(b.y - a.y) / l; pts[i].ny = (b.x - a.x) / l; }
  return { pts, L: xr - xl, seed: rnd(0, 1000) };
}
/** 입구 벽이 자란 정도(0~1) */
export const sealK = M => M.sealT < 0 ? 0 : smooth(clamp(M.sealT / GIM.maze.seal, 0, 1));
/** 입구 벽의 점 i 가 이미 자랐나: 양끝에서 가운데로 자란다 */
export const sealHas = (M, i) => { const w = M.seal, g = sealK(M) * w.L / 2, s = w.pts[i].s; return s <= g || s >= w.L - g; };

/* ---------- 프레임 ---------- */
export function updateMaze(dt) {
  const M = G.maze; if (!M) return;
  const s = G.ship, p = s.mode === 'orb' ? s.p : null, c = GIM.maze, fk = fs();
  M.t += dt;
  if (p) M.cam = !M.done && (p.mz != null || p === M.gate);
  if (p && p.mz != null && M.sealT < 0) { M.sealT = 0; sweep(180, 620, c.seal, .07, 'sine'); noise(c.seal, .06, 900, 3000); }
  if (M.sealT >= 0) M.sealT += dt;
  if (p && !M.done && p.mz == null && p !== M.gate && p.y < M.top) {   // 출구를 빠져나와 위 행성에 앉았다
    M.done = true;
    addScore(c.bonus * M.len, p.x, p.y - p.R - 18, MAZE_COL.o3, '미궁 돌파', 20);
    toast('미궁 돌파', MAZE_COL.o3); ringFx(p.x, p.y, MAZE_COL.o3, p.R, p.R + 90 * fk, .6, 3);
    beep(880, .14, 'triangle', .08); beep(1320, .2, 'sine', .05);
  }
  if (M.hits.length) M.hits = M.hits.filter(h => (h.t += dt) < 1);
  if (M.done && M.bot > viewBot() + 300) G.maze = null;   // 화면 아래로 충분히 지나갔다
  // 카메라가 담을 범위: 미궁 위(HUD 자리까지)부터 관문 행성의 포획 범위 아래까지(camera.js)
  const H = M.bot - M.top, ft = M.top - H * .1 - 46 * fk, fb = M.gate.y + M.gate.cap + 26 * fk;
  M.cy = (ft + fb) / 2; M.fh = fb - ft;
}

/** 비행 중 벽 판정: 벽 깊이가 기체 반경 안쪽까지 오면 회랑 쪽(깊이가 줄어드는 쪽)으로 튕긴다. 닫힌 입구는 곡선 선분으로 */
export function hitMaze() {
  const M = G.maze, s = G.ship, sr = shipR() * .6, fk = fs();
  if (s.y < M.top - 60 * fk || s.y > M.bot + 60 * fk) return;
  let cx, cy, nx, ny;
  const e = M.E(s.x, s.y);
  if (e > -sr) {
    const h = 2 * fk, gx = M.E(s.x + h, s.y) - M.E(s.x - h, s.y), gy = M.E(s.x, s.y + h) - M.E(s.x, s.y - h), l = Math.hypot(gx, gy) || 1;
    nx = -gx / l; ny = -gy / l;   // 회랑 쪽
    const back = e + sr + 1.5 * fk; cx = s.x + nx * back; cy = s.y + ny * back;
  } else if (M.sealT >= 0) {
    const P = M.seal.pts, wr = 7 * fk;
    let best = null;
    for (let i = 0; i < P.length - 1; i++) {
      if (!(sealHas(M, i) && sealHas(M, i + 1))) continue;
      const a = P[i], b = P[i + 1], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1, u = clamp(((s.x - a.x) * vx + (s.y - a.y) * vy) / l2, 0, 1), px = a.x + vx * u, py = a.y + vy * u, d = Math.hypot(s.x - px, s.y - py);
      if (d < wr + sr && (!best || d < best.d)) best = { px, py, d, nx: a.nx, ny: a.ny };
    }
    if (!best) return;
    nx = best.d ? (s.x - best.px) / best.d : best.nx; ny = best.d ? (s.y - best.py) / best.d : best.ny;
    if (!best.d && s.vx * nx + s.vy * ny > 0) { nx = -nx; ny = -ny; }
    cx = best.px + nx * (wr + sr + 1.5 * fk); cy = best.py + ny * (wr + sr + 1.5 * fk);
  } else return;
  s.last = null;   // 튕겨 나온 행성에 다시 붙을 수 있다
  bounceShip(cx, cy, nx, ny, 0, bounceSpeed());
  s.air += GIM.maze.air;
  const hx = s.x - nx * (sr + 2 * fk), hy = s.y - ny * (sr + 2 * fk), ang = Math.atan2(ny, nx);
  M.hits.push({ x: hx, y: hy, t: 0 });
  sparks(hx, hy, MAZE_COL.o3, 7, 220, ang, .9); sparks(hx, hy, MAZE_COL.ha, 6, 180, ang, 1.1);
  burst(hx, hy, 'rgba(255,200,220,.55)', 5, 70);
  noise(.22, .07, 3200, 900); beep(240, .08, 'sine', .05); shakeAdd(2);
}

/** 봇·테스트용: 미궁 안에서 다음에 노릴 행성(출구까지 가장 짧은 길의 다음 행성, 출구 갈림점이면 출구 위 행성) */
export function mazeNext() {
  const M = G.maze, s = G.ship;
  if (!M || M.done || s.mode !== 'orb') return null;
  const p = s.p;
  if (p === M.gate) return M.first;
  if (p.mz == null) return null;
  if (M.dX[p.mz] === 1) return M.exitP;
  const k = M.link[p.mz].find(n => M.dX[n] === M.dX[p.mz] - 1);
  return k == null ? null : M.cells[k];
}
