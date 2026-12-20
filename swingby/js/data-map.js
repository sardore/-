/* 정적 데이터 — 성도: 스테이지 노드(MAP), 스테이지 테마(THEMES), 해금 기능. data.js 가 다시 내보낸다 */
import { STAGE_N } from './data-boss.js';

/** 성도(지도): 행성 하나가 스테이지 하나이고, 스테이지마다 보스 셋을 차례로 잡는다. 한 판 = 한 스테이지, 기체는 판마다 1단에서 새로 키운다.
 *  kind   stage(기본) · tuto(태양: 튜토리얼) · hole(블랙홀: 마지막) · fog(미지의 안개: 무한 모드, 1단으로 시작해 보스가 끝없이 이어진다)
 *  r, x   지도 위치: r 아래에서부터의 줄, x 가로(0~1)
 *  links  다음 노드. 다음 노드는 앞 노드 하나만 깨도 닿는다. lock 이 있는 노드는 닿은 뒤 열쇠 1개로 연다
 *  stage  첫 보스의 난이도 칸(STAGE_N 눈금). 두 번째·세 번째 보스는 한 칸씩 위
 *  tier   성도의 단계(1~13, 안개 14). 특수 행성 종류가 처음 나오는 단계(special.js SPECIAL.tier)와 견준다
 *  sp     이 스테이지에 나오는 특수 행성 종류(special.js): 같은 종류를 여러 스테이지가 돌려 쓰고 조합이 다르다
 *  spw    종류별 뽑힐 가중치(없으면 special.js SPECIAL.w) · spFrom 특수 행성이 나오기 시작하는 보스 격파 수 · spRate 나올 확률 배율
 *  boss   나오는 차례대로 보스(BOSSES 인덱스). 칸이 배열이면 후보 중 요일마다 하나가 나온다(nodeBosses)
 *  zone   스테이지의 지대(BIOMES 키): 행성 겉모습·종류·지형 패턴·기믹
 *  guest  첫·두 번째 보스를 잡은 뒤 구간 가운데에 차례로 끼어드는 공용 지대(GUEST)
 *  evo    진화 계획(대부분 3단으로 스테이지를 마친다): at 첫 보스 전에 진화하는 행성 차례(한 칸에 한 단) · boss 스테이지 보스마다 잡은 뒤 진화하는가(1) 강화 카드인가(0)
 *  reward 처음 깼을 때의 보상: shards 별 조각 · key 열쇠 · unlock 새 기능(UNLOCKS) */
export const MAP = [
  { id: 'sun', kind: 'tuto', n: '태양', r: 0, x: .5, links: ['1'], reward: { shards: 20 } },
  { id: '1', n: '가까운 별들', r: 1, x: .5, root: true, tier: 1, sp: ['lift', 'pulse'], stage: 0, boss: [0, [1, 2]], zone: 'sea', guest: ['nebula', 'belt'], links: ['2A', '2B'], evo: { at: [8], boss: [0, 0] }, reward: { key: 1, shards: 100 } },
  { id: '2A', n: '목동자리', r: 2.4, x: .27, lock: true, tier: 2, sp: ['lift', 'sling'], stage: 2, boss: [12, 13, 7], zone: 'dune', guest: ['belt', 'monster'], links: ['3'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 150 } },
  { id: '2B', n: '북극성 항로', r: 2.4, x: .73, lock: true, tier: 2, sp: ['pulse', 'sling'], stage: 2, boss: [14, 15, 8], zone: 'ice', guest: ['void', 'belt'], links: ['3'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 150 } },
  { id: '3', n: '독 행성 지대', r: 3.8, x: .5, tier: 3, sp: ['moon', 'pulse', 'sling'], stage: 3, boss: [16, 17, 11], zone: 'bog', guest: ['nebula', 'redzone'], links: ['4'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, unlock: 'ops', shards: 200 } },
  { id: '4', n: '카이퍼 띠', r: 5.2, x: .5, tier: 4, sp: ['bomb', 'moon', 'sling'], stage: 3, boss: [15, 32, 24], zone: 'kuiper', guest: ['belt', 'void'], links: ['5A', '5B'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 220 } },
  { id: '5A', n: '붉은 거성들', r: 6.6, x: .27, lock: true, tier: 5, sp: ['bomb', 'spin', 'lift'], stage: 4, boss: [18, 3, 4], zone: 'lava', guest: ['redzone', 'monster'], links: ['6A'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 250 } },
  { id: '5B', n: '푸른 성단', r: 6.6, x: .73, lock: true, tier: 5, sp: ['spin', 'moon', 'pulse'], stage: 4, boss: [19, 20, 9], zone: 'crystal', guest: ['void', 'nebula'], links: ['6B'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 250 } },
  // 6단계: 붉은 거성들(5A) 다음은 고리 성운, 푸른 성단(5B) 다음은 쌍성의 춤. 열쇠는 쓰지 않는다(앞 갈림길이 길을 정한다)
  { id: '6A', n: '고리 성운', r: 8, x: .27, tier: 6, sp: ['spin', 'pulse', 'bomb'], stage: 4, boss: [12, 17, 25], zone: 'ringneb', guest: ['nebula', 'redzone'], links: ['7'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 300 } },
  // 쌍성의 춤: 쌍성 행성(special.js binary)이 처음부터 자주 나오고, 보스 셋이 모두 쌍성이다(star-dance.js · boss-twin.js)
  { id: '6B', n: '쌍성의 춤', r: 8, x: .73, tier: 6, sp: ['binary', 'pulse', 'moon'], spw: { binary: 3.5 }, spFrom: 0, spRate: 1.7, stage: 4, boss: [32, 31, 33], zone: 'binary', guest: ['nebula', 'void'], links: ['7'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 300 } },
  { id: '7', n: '초거성의 끝', r: 9.4, x: .5, tier: 7, sp: ['bomb', 'mirage', 'lift', 'binary'], stage: 5, boss: [21, 10, 5], zone: 'flare', guest: ['redzone', 'nebula'], links: ['8A', '8B'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, unlock: 'siege', shards: 400 } },
  { id: '8A', n: '청색 거성', r: 10.8, x: .27, lock: true, tier: 8, sp: ['mirage', 'sling', 'spin'], stage: 5, boss: [19, 9, 26], zone: 'bluegiant', guest: ['void', 'nebula'], links: ['9'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 450 } },
  { id: '8B', n: '중성자별 쌍성', r: 10.8, x: .73, lock: true, tier: 8, sp: ['bomb', 'sling', 'spin', 'pulse', 'binary'], stage: 5, boss: [21, 13, 27], zone: 'neutron', guest: ['void', 'redzone'], links: ['9'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 450 } },
  // 북극성 항구: 보스는 북극성 하나뿐이고 세 번 만난다(polar.js). 1·2번째는 체력 절반에서 위로 달아나고, 그 뒤 구간이 바뀐다(1→흑백 극야, 2→항로 개입). 지대 사이 공용 지대는 없다
  { id: '9', n: '북극성 항구', r: 12.2, x: .5, tier: 9, sp: ['pulse', 'lift'], stage: 5, boss: [30, 30, 30], zone: 'harbor', links: ['10'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 550 } },
  { id: '10', n: '대마젤란 은하', r: 13.6, x: .5, tier: 10, sp: ['mirage', 'moon', 'lift', 'bomb', 'binary'], stage: 6, boss: [18, 20, 28], zone: 'magellan', guest: ['nebula', 'belt'], links: ['11'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 600 } },
  { id: '11', n: '은하 중심', r: 15, x: .5, tier: 11, sp: ['spin', 'mirage', 'sling', 'bomb', 'binary'], stage: 6, boss: [10, 3, 29], zone: 'galcenter', guest: ['void', 'redzone'], links: ['12'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 700 } },
  // 시리우스 쌍성계: 독수리 성운과 같은 정해진 항로(eagle.js ROUTES.sirius)에 북극성 항구의 밝음·어둠 행성(거울 건너편은 색이 뒤집힌다)과
  // 청색 거성의 항성풍(draft)을 얹었다. 먼저 1번 노드의 시리우스가, 다음엔 그 짝인 시리우스 B 가, 마지막엔 둘이 함께 나온다(아래의 A 가 방해하는 동안 위의 B 를 쓰러뜨린다, boss-twin.js)
  { id: '12', n: '시리우스 쌍성계', r: 16.4, x: .5, tier: 12, route: 'sirius', sp: [], stage: 6, boss: [1, 36, 37], zone: 'sirius', links: ['13'], evo: { at: [5], boss: [1, 0, 0] }, reward: { shards: 850 } },
  // 독수리 성운: 항로가 정해져 있다(eagle.js). 붉은 이중 웜홀로 기체가 가운데 선을 경계로 둘로 나뉘고, 보라 웜홀에서 다시 합쳐진다.
  // 나뉜 길 중간에 다음 보스가 미리 나와 공격한다. 보스는 둘이고 둘 다 방어막을 두른다(shield.js). 특수 행성은 섞지 않는다
  { id: '13', n: '독수리 성운', r: 17.8, x: .5, tier: 13, route: 'eagle', sp: [], stage: 6, boss: [34, 35], zone: 'eagle', links: ['hole'], evo: { at: [5], boss: [1, 0] }, reward: { shards: 850 } },
  { id: 'hole', kind: 'hole', n: '블랙홀 TON 618', r: 19.2, x: .5, tier: 14, sp: ['mirage', 'bomb', 'spin', 'sling', 'moon', 'binary', 'worm'], spw: { worm: 2.5 }, stage: 6, boss: [22, 23, 6], zone: 'horizon', guest: ['void', 'belt'], links: ['fog'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 1000 } },
  { id: 'fog', kind: 'fog', n: '미지의 안개', r: 20.6, x: .5, tier: 15, sp: ['lift', 'moon', 'pulse', 'bomb', 'mirage', 'sling', 'spin', 'binary', 'worm'], stage: STAGE_N, links: [], evo: { at: [8] } }
];
export const nodeById = id => MAP.find(n => n.id === id);
/** 노드의 오늘 보스 차례: boss 칸이 후보 배열이면 요일(0 일요일 ~ 6 토요일)을 후보 수로 나눈 나머지 번째 */
export const nodeBosses = (n, d = new Date()) => n.boss && n.boss.map(e => Array.isArray(e) ? e[d.getDay() % e.length] : e);
/* ---------- 스테이지 테마: 스테이지마다 하늘·발밑 행성·하늘 연출·행성 색이 다르다 (그리기 draw-backdrop.js · draw-theme.js) ----------
 * 지대(BIOMES)는 행성·지형·기믹과 먼지·가장자리 색을, 테마는 풍경을 맡는다. 블랙쉽은 테마 없이 지대 풍경을 쓴다.
 *  sky     하늘 위/아래 색 · haze 대기·구름 색 [h,s,l] · cl 하늘 구름 세기
 *  ground  발밑 행성: style 표면 모양(land 대륙 · dune 모래 능선 · ice 얼음 판 · lava 용암 균열 · crystal 결정 · gas 가로 띠 · shard 부서진 암반)
 *          pal 깊은 곳 → 높은 곳 여섯 층 색 [h,s,l] · glow 스스로 빛나는 층 번호
 *  fx      하늘 연출(draw-theme.js)
 *  near    발밑 행성 앞에 얹는 가까운 연출(draw-theme.js, 없으면 생략) */
export const THEMES = {
  sun:  { sky: ['#0b1030', '#3a2446'], haze: [24, 80, 58], cl: .12, fx: 'dawn',
    ground: { style: 'land', pal: [[215, 60, 18], [205, 55, 28], [45, 40, 52], [110, 35, 30], [95, 25, 40], [40, 20, 80]] } },
  '1':  { sky: ['#050c22', '#0f1f3d'], haze: [205, 70, 50], cl: .1, fx: 'meteors',
    ground: { style: 'land', pal: [[220, 65, 16], [210, 60, 26], [195, 45, 40], [135, 40, 28], [120, 30, 36], [210, 15, 80]] } },
  '2A': { sky: ['#1d0c05', '#5a2a0c'], haze: [30, 85, 52], cl: .12, fx: 'sand',
    ground: { style: 'dune', pal: [[18, 55, 18], [24, 60, 28], [30, 65, 38], [35, 70, 48], [40, 70, 58], [45, 60, 72]] } },
  '2B': { sky: ['#020815', '#0a1d38'], haze: [190, 70, 58], cl: .08, fx: 'aurora',
    ground: { style: 'ice', pal: [[215, 50, 22], [205, 45, 36], [198, 40, 52], [195, 35, 68], [190, 30, 80], [185, 20, 93]] } },
  '3':  { sky: ['#020c05', '#0d2a12'], haze: [110, 65, 36], cl: .26, fx: 'spores',
    ground: { style: 'land', pal: [[92, 75, 30], [105, 60, 20], [135, 40, 13], [125, 35, 19], [110, 30, 26], [85, 30, 36]], glow: [0] } },
  '5A': { sky: ['#140202', '#3c0806'], haze: [12, 90, 48], cl: .16, fx: 'giant',
    ground: { style: 'lava', pal: [[10, 14, 8], [15, 16, 11], [20, 18, 15], [25, 14, 19], [14, 85, 38], [30, 95, 48]], glow: [4, 5] } },
  '5B': { sky: ['#03041a', '#0d1446'], haze: [220, 80, 60], cl: .08, fx: 'cluster',
    ground: { style: 'crystal', pal: [[235, 50, 16], [225, 55, 26], [210, 60, 40], [195, 70, 55], [185, 75, 66], [190, 40, 82]], glow: [5] } },
  '7':  { sky: ['#0e0418', '#3a0f2c'], haze: [330, 70, 50], cl: .14, fx: 'flare', near: 'arches',
    ground: { style: 'gas', pal: [[270, 40, 20], [300, 45, 30], [330, 55, 40], [15, 65, 46], [32, 70, 56], [45, 50, 70]] } },
  '4':  { sky: ['#030206', '#140a10'], haze: [16, 45, 55], cl: .05, fx: 'kuiper',
    ground: { style: 'ice', pal: [[350, 30, 18], [5, 35, 30], [14, 40, 46], [20, 38, 62], [24, 30, 76], [200, 30, 90]] } },
  '6A': { sky: ['#01080a', '#0a2026'], haze: [172, 70, 46], cl: .2, fx: 'ringneb',
    ground: { style: 'gas', pal: [[195, 50, 16], [180, 55, 26], [170, 60, 36], [160, 55, 46], [6, 60, 48], [355, 70, 60]], glow: [5] } },
  '6B': { sky: ['#04030f', '#16112e'], haze: [236, 45, 42], cl: .08, fx: 'binary',
    ground: { style: 'gas', pal: [[234, 42, 10], [230, 45, 15], [226, 46, 21], [222, 44, 28], [40, 50, 30], [44, 62, 42]], glow: [5] } },
  '8A': { sky: ['#03102e', '#1a3f86'], haze: [214, 85, 62], cl: .08, fx: 'bluegiant', near: 'spires',
    ground: { style: 'gas', pal: [[218, 30, 30], [215, 34, 40], [212, 38, 50], [210, 40, 60], [206, 38, 70], [200, 34, 82]] } },
  '8B': { sky: ['#04010c', '#140630'], haze: [278, 75, 58], cl: .06, fx: 'merger', near: 'debris',
    ground: { style: 'crystal', pal: [[262, 45, 14], [270, 50, 24], [278, 55, 36], [286, 60, 50], [292, 70, 64], [300, 40, 82]], glow: [5] } },
  '9':  { sky: ['#01030c', '#0b1430'], haze: [48, 60, 62], cl: .05, fx: 'harbor', near: 'pier',
    ground: { style: 'ice', pal: [[228, 40, 10], [226, 34, 18], [222, 26, 30], [44, 30, 52], [46, 50, 70], [50, 70, 90]], glow: [5] } },
  '10': { sky: ['#0c020a', '#2a0820'], haze: [330, 70, 56], cl: .24, fx: 'magellan', near: 'pillars',
    ground: { style: 'land', pal: [[300, 45, 14], [315, 50, 22], [330, 55, 32], [342, 60, 44], [350, 70, 58], [20, 60, 76]], glow: [4] } },
  '11': { sky: ['#0a0502', '#241206'], haze: [32, 80, 54], cl: .12, fx: 'galcenter', near: 'streams',
    ground: { style: 'shard', pal: [[20, 30, 8], [24, 34, 12], [28, 38, 18], [32, 50, 26], [36, 80, 44], [42, 95, 60]], glow: [4, 5] } },
  // 독수리 성운: 붉고 금빛인 가스 속에 창조의 기둥이 서 있고, 오른쪽 위에서 젊은 별 무리(NGC 6611)가 비춘다
  '13': { sky: ['#1a0608', '#7a2a12'], haze: [22, 85, 58], cl: .1, fx: 'eagle', near: 'eaglePillars',
    ground: { style: 'gas', pal: [[350, 45, 12], [6, 55, 20], [16, 65, 30], [26, 75, 42], [36, 85, 54], [44, 70, 72]], glow: [5] } },
  // 시리우스 쌍성계: 푸른 흰 빛에 잠긴 깊은 남색 하늘. 시리우스 A 의 빛 곁을 작은 백색 왜성이 돈다
  '12': { sky: ['#020818', '#14306a'], haze: [208, 80, 70], cl: .06, fx: 'sirius', near: 'crystals',
    ground: { style: 'ice', pal: [[222, 40, 10], [218, 40, 18], [214, 40, 28], [208, 50, 42], [204, 60, 60], [200, 70, 80]], glow: [5] } },
  hole: { sky: ['#000002', '#06021a'], haze: [265, 70, 40], cl: .05, fx: 'disk', near: 'warp',
    ground: { style: 'shard', pal: [[260, 20, 6], [255, 25, 10], [250, 30, 14], [265, 40, 20], [275, 60, 32], [285, 70, 46]], glow: [5] } },
  fog:  { sky: ['#606e92', '#a8b0c8'], haze: [214, 26, 68], cl: .4, fx: 'abyss', deep: true,   // deep: 하늘·대기가 깊이에 따라 칠흑으로 가라앉는다(draw-theme-deep.js abyssLook)
    ground: { style: 'shard', pal: [[224, 14, 10], [222, 14, 15], [220, 12, 20], [218, 10, 26], [214, 12, 34], [210, 18, 52]] } }
};
for (const k in THEMES) THEMES[k].id = k;
/** 스테이지를 깨면 열리는 새 기능 */
export const UNLOCKS = { siege: { n: '궤도 공성전', sub: '타이틀 왼쪽 공성전 버튼' }, ops: { n: '블랙쉽 모드', sub: '타이틀 왼쪽 버튼' } };
/** 디버그로 보스를 바로 부를 때: 그 보스가 나오는 노드의 MAP 인덱스와, 그 보스 차례의 난이도 칸 */
export function bossSlot(bi) {
  const has = e => e === bi || (Array.isArray(e) && e.includes(bi));
  const i = Math.max(1, MAP.findIndex(n => n.boss && n.boss.some(has))), n = MAP[i];
  return { node: i, kills: n.stage + Math.max(0, n.boss.findIndex(has)) };
}
