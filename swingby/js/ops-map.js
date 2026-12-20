/* 블랙쉽 작전 지도 데이터(OPS_NODE_PLAN.md): 판마다 새로 만드는 3막 지도. 그리기는 ops-map-ui.js.
 * 지도는 나아가면서 만든다: 처음엔 출격 지점과 그 다음 갈래만 있고, 노드에 들어설 때마다 그 노드에서 갈 수 있는 다음 갈래를 만든다(expand).
 * 고르지 않은 갈래는 그 자리에 남지만(흐리게 그린다) 그 뒤 길은 만들지 않는다.
 * 막마다 9층: 1층 진입 · 2~4층 무작위 · 5층 보스(후보 보스마다 한 갈래) · 6~8층 무작위(8층에는 보급이 하나 이상) · 9층 막 최종 보스(고정). 3막 최종 보스 뒤에 탈출(핵 응축선).
 * 막 최종 보스와 탈출은 처음부터 정해져 있다(목적지로 멀리 보인다) */
import { OPS_BOSSES } from './ops-data.js';

/** 막: 이름 · 영문 · 쓰는 구역(층이 오를수록 다음 구역) · 일반 보스 후보(OPS_BOSSES 인덱스, 새 보스는 아직 없어 기존으로 채운다) · 최종 보스 */
export const ACTS = [
  { n: '정찰', e: 'RECON', zones: ['o1', 'o9', 'o2', 'o3'], pool: [0, 1], last: 2 },
  { n: '침투', e: 'INFILTRATION', zones: ['o4', 'o10', 'o5', 'o6'], pool: [3, 4], last: 5 },
  { n: '사령부', e: 'COMMAND', zones: ['o7', 'o8'], pool: [6], last: 7 }
];
export const LAYERS = 9, BOSS_LAYER = 5;
/** 노드 종류: 이름 · 색 */
export const KINDS = {
  start: { n: '출격', c: '#cfd8e8' },
  entry: { n: '진입', c: '#cfd8e8' },
  nav: { n: '항해', c: '#8fd0ff' },
  rescue: { n: '구출', c: '#7fe0a0' },
  supply: { n: '보급', c: '#ffcf6a' },
  event: { n: '교신', c: '#c8a0ff' },
  elite: { n: '정예', c: '#ff8a5a' },
  boss: { n: '보스', c: '#ff5a6a' },
  final: { n: '최종 보스', c: '#ff3a4a' },
  escape: { n: '탈출', c: '#ffe8a0' }
};

/** 시드로 같은 값을 다시 만드는 난수(노드마다 시드 ^ 노드 번호로 따로 돌린다) */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 무작위 층의 노드 종류. 바로 앞 노드와 같은 특수 종류(보급·정예)는 연달아 오지 않는다 */
function pickType(r, layer, from) {
  const bag = [['nav', 50], ['event', 10]];
  if (layer >= 3) bag.push(['rescue', 12], ['supply', 10]);
  if (layer >= 4) bag.push(['elite', 8]);
  const ok = bag.filter(([t]) => !((t === 'supply' || t === 'elite') && from.t === t));
  let x = r() * ok.reduce((a, b) => a + b[1], 0);
  for (const [t, w] of ok) if ((x -= w) <= 0) return t;
  return 'nav';
}
/** 그 층의 구역: 막의 구역을 층 순서대로 나눠 쓴다 */
export const zoneOf = nd => { const z = ACTS[nd.a].zones; return z[Math.min(z.length - 1, Math.floor((Math.min(nd.l, LAYERS) - 1) / LAYERS * z.length))]; };

/** 판 하나의 지도. 노드: { id, a 막, l 층(1~9), x 가로 0~1, t 종류, boss OPS_BOSSES 인덱스, from 들어온 노드, kids 다음 갈래(들어선 노드만 가진다) } */
export function makeOpsMap(seed = Date.now()) {
  const M = { seed: seed >>> 0, id: 0, nodes: [], at: null, path: [] };
  M.finals = ACTS.map((act, a) => node(M, { a, l: LAYERS, x: .5, t: 'final', boss: act.last }));
  M.escape = node(M, { a: ACTS.length - 1, l: LAYERS + 1, x: .5, t: 'escape' });
  enter(M, node(M, { a: 0, l: 1, x: .5, t: 'start' }));
  return M;
}
function node(M, o) { const nd = Object.assign({ id: M.id++, kids: [], from: null }, o); M.nodes.push(nd); return nd; }

/** 노드에 들어선다: 지금 자리를 옮기고 그 노드의 다음 갈래를 만든다 */
export function enter(M, nd) { M.at = nd; M.path.push(nd); expand(M, nd); }
/** 거쳐 온 노드인가 */
export const visited = (M, nd) => M.path.includes(nd);

function expand(M, nd) {
  if (nd.kids.length || nd.t === 'escape') return;
  const { a, l } = nd, r = rng(M.seed ^ Math.imul(nd.id + 1, 0x9e3779b1));
  if (l === LAYERS) { nd.kids.push(link(a < ACTS.length - 1 ? node(M, { a: a + 1, l: 1, x: .5, t: 'entry' }) : M.escape, nd)); return; }   // 막 최종 보스 → 다음 막 진입 / 탈출
  if (l === LAYERS - 1) { nd.kids.push(link(M.finals[a], nd)); return; }   // 막 최종 보스는 모든 길의 끝
  const act = ACTS[a], boss = l + 1 === BOSS_LAYER;
  const n = boss ? act.pool.length : 2 + (r() < .45 ? 1 : 0);   // 보스 층은 후보 보스마다 한 갈래(같은 보스가 두 번 나오지 않는다)
  const half = n === 1 ? 0 : n === 2 ? .2 : .32, c = Math.min(.88 - half, Math.max(.12 + half, nd.x));   // 지금 자리 둘레로 벌리되 가장자리를 넘지 않게
  const bosses = act.pool.slice().sort(() => r() - .5);
  for (let k = 0; k < n; k++) {
    const kid = node(M, { a, l: l + 1, x: (n === 1 ? c : c - half + 2 * half * k / (n - 1)) + (r() - .5) * .06, t: boss ? 'boss' : pickType(r, l + 1, nd) });
    if (boss) kid.boss = bosses[k];
    nd.kids.push(link(kid, nd));
  }
  if (l + 1 === LAYERS - 1 && !nd.kids.some(k => k.t === 'supply')) nd.kids[Math.floor(r() * n)].t = 'supply';   // 최종 보스 바로 앞에는 보급이 하나 이상
}
function link(kid, from) { if (!kid.from) kid.from = from; return kid; }

export const bossOf = nd => nd.boss != null ? OPS_BOSSES[nd.boss] : null;
