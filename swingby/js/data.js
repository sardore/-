/* 정적 데이터: 능력치 정의, 업그레이드 카드, 보스, 공격 패턴, 스테이지, 바이옴 */
import { OPS_ATK, OPS_BIOMES, OPS_DEC } from './ops-data.js';   // 블랙쉽 모드의 몫은 ops-data.js 에 있고 여기서 합쳐진다

/* ---------- 능력치 ----------
 * 모든 능력치는 퍼센트이며 100% = Lv1 기본 기체. 추진기(shield)만 개수. */
export const STATS = [ // 레이더 차트 축 순서
  { k: 'spd',   n: '속도',   c: '#8affc8' },
  { k: 'ram',   n: '충돌', c: '#ff6a6a' },
  { k: 'grav',  n: '인력',   c: '#7dd3ff' },
  { k: 'decay', n: '궤도',   c: '#9dffb0' },
  { k: 'o2',    n: '산소',   c: '#b8a8ff' },
  { k: 'mult',  n: '점수',   c: '#ff8fd0' }
];
const SHIELD = { k: 'shield', n: '추진기', c: '#ff9d7a' };
export const STAT_INFO = Object.fromEntries(STATS.concat([SHIELD]).map(s => [s.k, s]));
export const baseStats = () => ({ spd: 100, ram: 100, grav: 100, decay: 100, o2: 100, mult: 100, shield: 0 });

/** 업그레이드 카드(4단 진화 이후). step 은 퍼센트포인트, cap 은 상한 */
export const CARDS = [
  { k: 'spd',   n: '추력 증강',   d: '비행 속도',     step: 5,  cap: 160 },
  { k: 'ram',   n: '충돌 강화', d: '보스 충돌 피해',     step: 12, cap: 400 },
  { k: 'grav',  n: '중력 증폭',   d: '행성 포획·별 수집 범위', step: 10, cap: 300 },
  { k: 'decay', n: '안정 궤도',   d: '궤도가 천천히 줄어듦', step: 12, cap: 320 },
  { k: 'o2',    n: '산소 탱크',   d: '비행 시간·보스전 산소', step: 12, cap: 300 },
  { k: 'mult',  n: '항해 일지',   d: '모든 점수',          step: 10, cap: 400 },
  { k: 'shield', n: '비상 추진기', d: '사망 1회 방지',      step: 1,  cap: 9 }
];

/** 보스를 쓰러뜨릴 때마다 점수 배율이 30%씩 복리로 오른다 (화면에는 표시하지 않는다) */
export const BOSS_MUL = 1.3;

/* ---------- 보스 ----------
 * kind: 그리는 방식, pat: 쓰는 패턴, q: 동시에 예고해 두는 공격 수, atk: 한 번 맞을 때 깎이는 산소(초) */
export const BOSSES = [
  { n: '프록시마 센타우리', e: 'PROXIMA CENTAURI', R: 44, hp: 120,  atk: 6,    hue: 10,  kind: 'dwarf', col: ['#ffd9a8', '#ff7a3a', '#8a2208'], pat: ['flare', 'meteor'], q: 1, line: '가장 가까운 이웃 별' },
  { n: '시리우스',         e: 'SIRIUS',           R: 44, hp: 170,  atk: 7,  hue: 205, kind: 'spike', col: ['#ffffff', '#9fd8ff', '#2a62b8'], pat: ['beam', 'comet', 'cross'], q: 2, line: '밤하늘에서 가장 밝은 별' },
  { n: '베가',             e: 'VEGA',             R: 47, hp: 220,  atk: 6,    hue: 218, kind: 'ring',  col: ['#ffffff', '#b4c8ff', '#4660c8'], pat: ['comet', 'collapse', 'spokes'], q: 2, line: '빠르게 자전하는 푸른 별' },
  { n: '알데바란',         e: 'ALDEBARAN',        R: 55, hp: 400,  atk: 9,  hue: 28,  kind: 'bull', col: ['#ffe0a0', '#ff9a3a', '#a04a10'], pat: ['collapse', 'flare', 'quake'], q: 2, line: '황소의 눈, 늙은 거성' },
  { n: '안타레스',         e: 'ANTARES',          R: 59, hp: 470,  atk: 10,  hue: 2,   kind: 'pulse', col: ['#ffc0a0', '#e83a2a', '#6a0a10'], pat: ['beam', 'collapse', 'meteor', 'pulse'], q: 3, line: '전갈의 심장, 맥동하는 적색 초거성' },
  { n: '베텔게우스',       e: 'BETELGEUSE',       R: 63, hp: 680,  atk: 12,    hue: 16,  kind: 'super', col: ['#ffd0a0', '#ff6a2a', '#7a1608'], pat: ['meteor', 'collapse', 'beam', 'flare', 'nova'], q: 3, line: '곧 폭발할 초거성' },
  { n: 'TON 618',          e: 'TON 618',          R: 80, hp: 1100, atk: 14,   hue: 275, kind: 'quasar', col: ['#000', '#05030a', '#000'], pat: ['beam', 'jet', 'collapse', 'meteor', 'flare', 'sing'], q: 3, line: '태양 660억 개의 질량, 우주의 끝' }
,
  { n: '아크투루스',       e: 'ARCTURUS',         R: 50, hp: 270,  atk: 7,    hue: 40,  kind: 'swirl', col: ['#fff2c4', '#ffc23a', '#a86a10'], pat: ['beam', 'collapse', 'spiral'], q: 2, line: '목동자리의 주황빛 거성' },
  { n: '폴라리스',         e: 'POLARIS',          R: 42, hp: 240,  atk: 6,  hue: 52,  kind: 'twin',  col: ['#ffffff', '#fff2a0', '#b8a030'], pat: ['beam', 'hole', 'twin'], q: 2, line: '북극성, 동반성을 거느린 길잡이' },
  { n: '리겔',             e: 'RIGEL',            R: 58, hp: 560,  atk: 11,  hue: 222, kind: 'hex', col: ['#ffffff', '#a8c8ff', '#3050c8'], pat: ['comet', 'hole', 'jet', 'hex'], q: 3, line: '오리온의 발끝, 푸른 초거성' },
  { n: '에타 카리나',      e: 'ETA CARINAE',      R: 60, hp: 640,  atk: 12,   hue: 14,  kind: 'eta',   col: ['#ffd8b0', '#ff7a30', '#701808'], pat: ['collapse', 'hole', 'wind', 'beam', 'lobes'], q: 3, line: '언제 터질지 모르는 극대거성' },
  { n: '포식성 그롬',      e: 'GROM THE DEVOURER', R: 56, hp: 420,  atk: 9,    hue: 125, kind: 'devour', col: ['#d8ffb0', '#4fd84a', '#124a14'], pat: ['meteor', 'hole', 'collapse', 'pool'], q: 2, line: '독 행성들의 왕, 닥치는 대로 삼킨다' },
  // 새 항성 (추가 챕터용 시안, 아직 성도 노드에 배치하지 않았다)
  { n: '미라',           e: 'MIRA',           R: 50, hp: 300, atk: 8,  hue: 345, kind: 'mira',    col: ['#ffd0d8', '#ff4a6a', '#5a0a20'], pat: ['comet', 'meteor', 'collapse'], q: 2, line: '꼬리를 끄는 놀라운 변광성' },
  { n: '알타이르',       e: 'ALTAIR',         R: 46, hp: 320, atk: 8,  hue: 48,  kind: 'altair',  col: ['#ffffff', '#fff0b0', '#c8a030'], pat: ['beam', 'comet', 'cross'], q: 2, line: '너무 빨리 돌아 납작해진 별' },
  { n: '카펠라',         e: 'CAPELLA',        R: 54, hp: 380, atk: 9,  hue: 38,  kind: 'capella', col: ['#fff4d0', '#ffc850', '#9a6010'], pat: ['twin', 'collapse', 'meteor'], q: 2, line: '맞붙어 도는 두 노란 거성' },
  { n: '데네브',         e: 'DENEB',          R: 58, hp: 520, atk: 11, hue: 200, kind: 'deneb',   col: ['#ffffff', '#e0f0ff', '#80a8d8'], pat: ['beam', 'spokes', 'nova'], q: 3, line: '백조의 꼬리, 눈부신 흰 초거성' },
  { n: '스피카',         e: 'SPICA',          R: 50, hp: 400, atk: 9,  hue: 215, kind: 'spica',   col: ['#ffffff', '#a8c4ff', '#2a4ab0'], pat: ['comet', 'twin', 'hole'], q: 2, line: '서로 당겨 늘어난 푸른 쌍성' },
  { n: '게 펄서',        e: 'CRAB PULSAR',    R: 44, hp: 360, atk: 9,  hue: 180, kind: 'pulsar',  col: ['#ffffff', '#b0fff4', '#1a7a8a'], pat: ['beam', 'pulse', 'spokes'], q: 2, line: '1초에 서른 번 도는 등대' },
  { n: 'WR 124',         e: 'WR 124',         R: 52, hp: 460, atk: 10, hue: 20,  kind: 'wolf',    col: ['#fff0e0', '#ff9a50', '#8a2a08'], pat: ['meteor', 'wind', 'collapse'], q: 3, line: '껍질을 불어 날리는 폭풍의 별' },
  { n: '힌드의 진홍별',  e: "HIND'S CRIMSON", R: 56, hp: 480, atk: 10, hue: 355, kind: 'hind',    col: ['#ff9a8a', '#c0141e', '#3a0208'], pat: ['flare', 'hole', 'collapse'], q: 3, line: '그을음에 가려진 핏빛 탄소별' }
];
/** 보스 고유 단계(난이도 눈금): 인덱스가 보스 강도·아레나·산소 보정의 기준이고, 성도 노드의 stage 가 이 눈금을 쓴다.
 * 이 표의 길이를 넘는 보스부터 무한 모드(endless.js)다 */
export const STAGES = [[0], [1, 2], [7, 8], [11], [3, 4], [9], [5, 10], [5, 10], [6]];
/** 성도(지도): 행성 하나가 스테이지 하나이고, 스테이지마다 보스 하나다. 한 판 = 한 스테이지.
 * 기체(진화 경로·강화 카드)는 챕터마다 따로 저장되어 그 챕터의 다음 스테이지로 이어지고, 새 챕터는 1단부터 다시 키운다(progress.js).
 *  kind   stage(기본) · tuto(태양: 튜토리얼) · hole(블랙홀: 마지막) · fog(미지의 안개: 무한 모드, 1단으로 시작해 보스가 끝없이 이어진다)
 *  ch     챕터 번호: 기체 진행을 같이 쓰는 묶음
 *  r, x   지도 위치: r 아래에서부터의 줄, x 가로(0~1)
 *  links  다음 노드. 다음 노드는 앞 노드 하나만 깨도 닿는다. lock 이 있는 노드는 닿은 뒤 열쇠 1개로 연다
 *  stage  보스의 난이도 단계(STAGES 눈금)
 *  boss   보스 후보(BOSSES 인덱스). 둘 이상이면 갈림길에서 정해진다
 *  leg    보스 앞 항로의 바이옴. 문자열이면 그 바이옴으로 곧장, 배열이면 그 둘을 갈림길에서 고른다
 *  reward 처음 깼을 때의 보상: shards 별 조각 · key 열쇠 · unlock 새 기능(UNLOCKS) */
export const MAP = [
  { id: 'sun', kind: 'tuto', n: '태양', r: 0, x: .5, links: ['1-1'], reward: { shards: 20 } },
  { id: '1-1', ch: 1, n: '첫 궤도', r: 1, x: .42, root: true, stage: 0, boss: [0], leg: 'normal', links: ['1-2'], reward: { shards: 40 } },
  { id: '1-2', ch: 1, n: '밝은 이웃', r: 2, x: .58, stage: 1, boss: [1], leg: ['nebula', 'redzone'], links: ['1-3A', '1-3B'], reward: { key: 1, shards: 100 } },
  { id: '1-3A', ch: 1, n: '베가의 원반', r: 3, x: .27, lock: true, stage: 1, boss: [2], leg: 'nebula', links: ['1-4'], reward: { shards: 120 } },
  { id: '1-3B', ch: 1, n: '목동자리', r: 3, x: .73, lock: true, stage: 2, boss: [7], leg: 'redzone', links: ['1-4'], reward: { shards: 120 } },
  { id: '1-4', ch: 1, n: '북극성 항로', r: 4, x: .5, stage: 2, boss: [8], leg: ['belt', 'void'], links: ['2-1'], reward: { key: 1, unlock: 'tier4' } },
  { id: '2-1', ch: 2, n: '독 행성 지대', r: 5, x: .5, stage: 3, boss: [11], leg: 'monster', links: ['2-2A', '2-2B', '2-2C'], reward: { key: 1, unlock: 'ops' } },
  { id: '2-2A', ch: 2, n: '소행성대', r: 6, x: .2, lock: true, stage: 4, boss: [3], leg: 'belt', links: ['2-3'], reward: { shards: 200 } },
  { id: '2-2B', ch: 2, n: '붉은 심장', r: 6, x: .5, lock: true, stage: 4, boss: [4], leg: 'redzone', links: ['2-3'], reward: { shards: 200 } },
  { id: '2-2C', ch: 2, n: '공허 항로', r: 6, x: .8, lock: true, stage: 5, boss: [9], leg: 'void', links: ['2-3'], reward: { shards: 200 } },
  { id: '2-3', ch: 2, n: '성운 심부', r: 7, x: .5, stage: 5, boss: [11], leg: ['nebula', 'monster'], links: ['5-1'], reward: { key: 2, shards: 300 } },
  { id: '5-1', ch: 5, n: '잔해의 띠', r: 8, x: .4, stage: 6, boss: [5], leg: 'void', links: ['5-2'], reward: { shards: 400 } },
  { id: '5-2', ch: 5, n: '에타 카리나의 껍질', r: 9, x: .6, stage: 7, boss: [10], leg: ['redzone', 'nebula'], links: ['hole'], reward: { shards: 300 } },
  { id: 'hole', ch: 5, kind: 'hole', n: '블랙홀 TON 618', r: 10.2, x: .5, stage: 8, boss: [6], leg: 'void', links: ['fog'], reward: { shards: 1000 } },
  { id: 'fog', kind: 'fog', n: '미지의 안개', r: 11.6, x: .5, stage: 9, links: [] }
];
export const nodeById = id => MAP.find(n => n.id === id);
/** 스테이지를 깨면 열리는 새 기능 */
export const UNLOCKS = { tier4: { n: '4단 진화', sub: '챕터에서 보스를 둘 잡으면 4단 기체로' }, ops: { n: '블랙쉽 모드', sub: '타이틀 왼쪽 버튼' } };
/** 그 보스가 나오는 노드의 MAP 인덱스 (디버그로 보스를 바로 부를 때). 고유 단계로 나오는 노드를 먼저 고른다 */
export function nodeOfBoss(bi) {
  const i = MAP.findIndex(n => n.boss && n.boss.includes(bi) && STAGES[n.stage] && STAGES[n.stage].includes(bi));
  return i >= 0 ? i : Math.max(1, MAP.findIndex(n => n.boss && n.boss.includes(bi)));
}
/** 독 행성 지대: 이 바이옴 항로는 len 개의 행성을 지나야 보스를 만난다 */
export const MONSTER_ZONE = { len: 12 };
/** 기체 진화에 필요한 이번 챕터의 보스 격파 수 (현재 단계 → 격파 수). 1단→2단은 챕터 첫 스테이지의 행성 8개째, 2단→3단은 챕터 첫 보스, 3단→4단은 두 번째 보스(4단 진화를 연 뒤). 진화하지 않는 격파는 강화 카드 */
export const EVOLVE_AT = { 2: 1, 3: 2 };

/* 공격 패턴: n 짧은 이름, c 색, cast 시전 문구, pow 피해 배율(보스 atk 에 곱한다), keep 발동 뒤 유지되는 턴 수(예고 지연 없이 바로 작동하는 지속형만) */
export const ATK = Object.assign({
  meteor:   { n: '운석',     c: '#ffb06a', cast: '운석 낙하',      pow: 1 },
  comet:    { n: '혜성군',   c: '#9fe8ff', cast: '혜성군 폭격',    pow: .8 },
  beam:     { n: '부채꼴',   c: '#ff6a8a', cast: '부채꼴 광선',    pow: 1.2 },
  jet:      { n: '쌍제트',   c: '#c89aff', cast: '상대론적 제트',  pow: 1.25 },
  flare:    { n: '플레어',   c: '#ffe27a', cast: '플레어 폭발',    pow: 1.3 },
  hole:     { n: '블랙홀',   c: '#c88aff', cast: '흡수 블랙홀',    pow: .9, keep: 4 },
  collapse: { n: '행성 붕괴', c: '#ff7a6a', cast: '행성 붕괴',      pow: 1.1 },
  wind:     { n: '항성풍',   c: '#8affc8', cast: '항성풍',         pow: 0, keep: 4 },
  // 고유 패턴: 2번째 보스부터 보스마다 하나씩
  cross:    { n: '십자 섬광', c: '#9fe0ff', cast: '십자 섬광',      pow: 1.2 },   // 시리우스
  spokes:   { n: '방사 광선', c: '#8fb0ff', cast: '방사 광선',      pow: 1.1 },   // 베가
  spiral:   { n: '나선 폭발', c: '#ffc23a', cast: '나선 폭발',      pow: .9 },    // 아크투루스
  twin:     { n: '쌍성 폭격', c: '#fff2a0', cast: '쌍성 폭격',      pow: 1.1 },   // 폴라리스
  pool:     { n: '독 웅덩이', c: '#7dff7a', cast: '독 웅덩이',      pow: .8 },    // 포식성 그롬
  quake:    { n: '지축 균열', c: '#ff9a3a', cast: '지축 균열',      pow: 1.1 },   // 알데바란
  pulse:    { n: '맥동파',   c: '#ff5a4a', cast: '심장 맥동파',    pow: 1.2 },   // 안타레스
  hex:      { n: '육각 결정', c: '#7fa8ff', cast: '육각 결정',      pow: 1.1 },   // 리겔
  nova:     { n: '초신성',   c: '#ff7a2a', cast: '초신성 폭발',    pow: 1.5 },   // 베텔게우스
  lobes:    { n: '쌍엽 분출', c: '#ff8a50', cast: '쌍엽 분출',      pow: 1.3 },   // 에타 카리나
  sing:     { n: '특이점',   c: '#d070ff', cast: '특이점 붕괴',    pow: 1.2, keep: 5 },   // TON 618
  // 무한 모드(endless.js)의 카탈로그 보스 전용 패턴: 이 보스들이 둘씩 가지고 나온다
  rain:     { n: '별똥비',   c: '#8affd8', cast: '별똥비',         pow: 1 },
  ripple:   { n: '공명파',   c: '#ffd070', cast: '공명 파동',      pow: 1.1 },
  grid:     { n: '격자망',   c: '#ff8ae0', cast: '격자망',         pow: 1.15 },
  sweep:    { n: '소탕선',   c: '#ff9a5a', cast: '회전 소탕',      pow: 1.2 },
  snare:    { n: '올가미',   c: '#a0a8ff', cast: '중력 올가미',    pow: 1.1 },
  // 패턴 풀에는 없는 특수 공격: TON 618 체력이 1/3 이하가 된 다음 턴에 발동해 보스전이 끝날 때까지 지속
  horizon:  { n: '사건의 지평선', c: '#b070ff', cast: '사건의 지평선', pow: 0 }
}, OPS_ATK);

/* ---------- 행성 종류 ----------
 * dec: 궤도 붕괴 속도 배율 (n 일반 · r 적색왜성 · g 가스행성 · a 소행성 · m 거대 암석행성) */
export const PLANET_DEC = Object.assign({ n: 1, r: 1.8, g: .5, a: 1.15, m: .08 }, OPS_DEC);

/* ---------- 바이옴: 갈림길 이후 다음 보스까지의 행성 스타일과 배경 ----------
 * sc 점수 배율 · ph 일반 행성 색상(hue) 범위
 * look: sky 하늘 위/아래 색 · haze 구름 색(h,s,l) · cl 구름 세기 · dust 먼지(색, 크기, 떠오르는 속도) · vig 가장자리 어둠/색(색, 세기) */
export const BIOMES = Object.assign({
  normal:  { n: '일반',      c: '#9fb4ff', hue: 230, sc: 1,    ph: [190, 320], look: { sky: ['#070818', '#0c0a1f'], haze: [230, 60, 45], cl: .05, dust: ['#cfd8ff', 1, 0],    vig: ['#000000', 0] } },
  belt:    { n: '소행성대',  c: '#e0a878', hue: 28,  sc: 1.25, ph: [18, 48],   look: { sky: ['#1c1006', '#3a230e'], haze: [30, 75, 46],  cl: .13, dust: ['#f0c690', 1.9, -1], vig: ['#4a2400', .4] } },
  nebula:  { n: '가스 성운', c: '#b68aff', hue: 268, sc: .8,   ph: [265, 325], look: { sky: ['#16063c', '#34105a'], haze: [305, 85, 52], cl: .3,  dust: ['#ecd0ff', 1.1, 1],  vig: ['#7a28b8', .35] } },
  redzone: { n: '적색 지대', c: '#ff7a6a', hue: 4,   sc: 1.4,  ph: [200, 330],  look: { sky: ['#2c0507', '#4c0b10'], haze: [4, 92, 48],   cl: .24, dust: ['#ffb070', 1.5, 3],  vig: ['#ff2a14', .38] } },
  monster: { n: '독 행성',  c: '#8dff7a', hue: 128, sc: 1.3,  ph: [180, 255], look: { sky: ['#031208', '#0a2614'], haze: [135, 70, 36], cl: .22, dust: ['#b8ff9a', 1.4, 1], vig: ['#22ff5a', .34] } },
  void:    { n: '공허대',    c: '#8a8aff', hue: 248, sc: 1.5,  ph: [222, 268], look: { sky: ['#010105', '#05031a'], haze: [255, 70, 32], cl: .14, dust: ['#8a8aff', .8, 0],   vig: ['#000000', .65] } }
}, OPS_BIOMES);
