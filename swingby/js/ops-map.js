/* 블랙쉽 작전 지도(OPS_NODE_PLAN.md): 판마다 새로 만드는 3막 노드 지도. 이 파일은 지도 데이터만 만든다(그리기는 ops-map-ui.js).
 * 막마다 9층: 1층 출발 · 2~8층 무작위 노드 · 5층 보스 층(모든 길이 지난다) · 9층 막 최종 보스(고정). 3막 최종 보스 뒤에 탈출(핵 응축선).
 * 층과 층 사이 선은 서로 엇갈리지 않는다(두 층을 왼쪽부터 같이 훑으며 잇는다). 모든 노드는 위로 가는 길과 아래에서 오는 길을 가진다 */
import { OPS_BOSSES } from './ops-data.js';

/** 막: 이름 · 영문 · 쓰는 구역 · 일반 보스 후보(OPS_BOSSES 인덱스, 새 보스는 아직 없어 기존으로 채운다) · 최종 보스 */
export const ACTS = [
  { n: '정찰', e: 'RECON', zones: ['o1', 'o2', 'o3'], pool: [0, 1], last: 2 },
  { n: '침투', e: 'INFILTRATION', zones: ['o4', 'o5', 'o6'], pool: [3, 4], last: 5 },
  { n: '사령부', e: 'COMMAND', zones: ['o7', 'o8'], pool: [6], last: 7 }
];
export const LAYERS = 9, BOSS_LAYER = 5;
/** 노드 종류: 이름 · 색. 무작위 층에서 나오는 비율은 pickType 이 정한다 */
export const KINDS = {
  start: { n: '출격', c: '#cfd8e8' },
  nav: { n: '항해', c: '#8fd0ff' },
  rescue: { n: '구출', c: '#7fe0a0' },
  supply: { n: '보급', c: '#ffcf6a' },
  event: { n: '교신', c: '#c8a0ff' },
  elite: { n: '정예', c: '#ff8a5a' },
  boss: { n: '보스', c: '#ff5a6a' },
  final: { n: '최종 보스', c: '#ff3a4a' },
  escape: { n: '탈출', c: '#ffe8a0' }
};

/** 판 시드로 같은 지도를 다시 만들 수 있는 난수 */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 무작위 층의 노드 종류. 아래 노드(부모)들과 같은 특수 종류(보급·정예)가 연달아 오지 않게 고른다 */
function pickType(r, layer, parents) {
  const bag = [['nav', 50], ['event', 10]];
  if (layer >= 3) bag.push(['rescue', 12]);
  if (layer >= 3) bag.push(['supply', 10]);
  if (layer >= 4) bag.push(['elite', 8]);
  const ok = bag.filter(([t]) => !((t === 'supply' || t === 'elite') && parents.some(p => p.t === t)));
  let x = r() * ok.reduce((a, b) => a + b[1], 0);
  for (const [t, w] of ok) if ((x -= w) <= 0) return t;
  return 'nav';
}

/** 두 층을 잇는다: 왼쪽부터 같이 훑으며 (i, j) 를 잇고, 다음 노드가 더 왼쪽에 있는 쪽이 한 칸 나아간다(가까우면 가끔 둘 다).
 * 가로 위치를 따라 이으므로 선이 엇갈리지 않고 짧으며, 한 노드에 선이 몰리지 않는다. 모든 노드가 위·아래로 이어진다 */
function link(A, B, r) {
  let i = 0, j = 0; const add = () => { if (!A[i].up.includes(B[j])) A[i].up.push(B[j]); };
  add();
  while (i < A.length - 1 || j < B.length - 1) {
    if (i === A.length - 1) j++;
    else if (j === B.length - 1) i++;
    else { const d = A[i + 1].x - B[j + 1].x; if (Math.abs(d) < .1 && r() < .6) { i++; j++; } else if (d < 0) i++; else j++; }
    add();
  }
}

/** 판 하나의 지도. 노드: { id, a 막, l 층(1~9), x 가로 0~1, t 종류, boss OPS_BOSSES 인덱스, up 위층으로 이어진 노드들 } */
export function makeOpsMap(seed = Date.now()) {
  const r = rng(seed), acts = [];
  let id = 0, prevTop = null;
  ACTS.forEach((act, a) => {
    const layers = [];
    for (let l = 1; l <= LAYERS; l++) {
      let n = l === 1 || l === LAYERS ? 1 : l === BOSS_LAYER ? Math.min(3, act.pool.length + 1) : 2 + Math.floor(r() * 4);
      if (l === BOSS_LAYER) n = Math.max(2, n);
      const row = [];
      for (let k = 0; k < n; k++) {
        const half = Math.min(.4, .15 * (n - 1)), base = n === 1 ? .5 : .5 - half + 2 * half * k / (n - 1), jit = n === 1 ? 0 : (r() - .5) * half / (n - 1) * .6;   // 노드 수만큼만 벌려 고르게 놓고 조금 흔든다
        row.push({ id: id++, a, l, x: base + jit, t: 'nav', up: [] });
      }
      layers.push(row);
    }
    // 종류
    layers[0][0].t = a === 0 ? 'start' : 'nav';
    const bosses = act.pool.concat(act.pool).sort(() => r() - .5);
    layers[BOSS_LAYER - 1].forEach((nd, k) => { nd.t = 'boss'; nd.boss = bosses[k % bosses.length]; });
    layers[LAYERS - 1][0].t = 'final'; layers[LAYERS - 1][0].boss = act.last;
    for (let l = 0; l < LAYERS - 1; l++) link(layers[l], layers[l + 1], r);
    for (let l = 1; l < LAYERS - 1; l++) {
      if (l === BOSS_LAYER - 1) continue;
      for (const nd of layers[l]) nd.t = pickType(r, l + 1, layers[l - 1].filter(p => p.up.includes(nd)));
    }
    const pre = layers[LAYERS - 2]; if (!pre.some(nd => nd.t === 'supply')) pre[Math.floor(r() * pre.length)].t = 'supply';   // 최종 보스 바로 앞에는 보급이 하나 이상
    if (prevTop) prevTop.up.push(layers[0][0]);   // 앞 막의 최종 보스 → 이 막의 출발
    prevTop = layers[LAYERS - 1][0];
    acts.push({ act, layers });
  });
  const esc = { id: id++, a: 2, l: LAYERS + 1, x: .5, t: 'escape', up: [] };
  prevTop.up.push(esc);
  return { seed, acts, escape: esc, at: acts[0].layers[0][0], path: [acts[0].layers[0][0]] };
}
export const bossOf = nd => nd.boss != null ? OPS_BOSSES[nd.boss] : null;
