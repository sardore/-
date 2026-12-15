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
/** guard·shard 는 장비 부가능력(%): 보스 공격 피해 감소 · 별 조각 획득 */
/** 보스 공격 피해 감소의 상한(%) */
export const GUARD_CAP = 40;
export const baseStats = () => ({ spd: 100, ram: 100, grav: 100, decay: 100, o2: 100, mult: 100, shield: 0, guard: 0, shard: 0 });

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
/** 처음 나온 스테이지보다 뒤 스테이지에 다시 나오는 보스의 공격력 배율(boss-arena.js startBoss) */
export const RETURN_ATK = 1.3;
/** 장비를 감안한 보스 강화: 노드 단계(tier) 1~12 의 보스 체력·공격 배율(안개는 12단계 값). 공격은 정수, 체력은 십의 자리로 반올림.
 *  tools/boss-curve.mjs 가 계산한다: 스테이지별 별 조각 수입(실측)과 장비 드롭·강화 비용으로 평균 플레이어가 그 단계에서 가진 장비의
 *  버티는 힘(피해 감소·산소·보스전 산소)과 때리는 힘(충돌)을 구해 1단계 대비 비율로 맞추고, 공격에는 단계당 3% 방지턱을 더 얹었다.
 *  → 평균만큼 장비를 모으면 1단계와 같은 체감, 덜 모았으면 보스 공격에 막힌다 */
export const BOSS_GEAR = { hp: [1, 1.03, 1.05, 1.08, 1.1, 1.12, 1.14, 1.16, 1.18, 1.2, 1.22, 1.24], atk: [1, 1.05, 1.1, 1.15, 1.21, 1.26, 1.31, 1.37, 1.43, 1.49, 1.55, 1.62] };
export const bossGear = (k, tier) => BOSS_GEAR[k][Math.max(0, Math.min(BOSS_GEAR[k].length, tier || 1) - 1)];

/* ---------- 보스 ----------
 * kind: 그리는 방식, pat: 쓰는 패턴, q: 동시에 예고해 두는 공격 수, atk: 한 번 맞을 때 깎이는 산소(초) */
export const BOSSES = [
  { n: '프록시마 센타우리', e: 'PROXIMA CENTAURI', R: 44, hp: 120,  atk: 6,    hue: 10,  kind: 'dwarf', col: ['#ffd9a8', '#ff7a3a', '#8a2208'], pat: ['flare', 'meteor', 'flicker'], q: 1, line: '가장 가까운 이웃 별' },
  { n: '시리우스',         e: 'SIRIUS',           R: 44, hp: 170,  atk: 7,  hue: 205, kind: 'spike', col: ['#ffffff', '#9fd8ff', '#2a62b8'], pat: ['beam', 'comet', 'cross'], q: 2, line: '밤하늘에서 가장 밝은 별' },
  { n: '베가',             e: 'VEGA',             R: 47, hp: 220,  atk: 6,    hue: 218, kind: 'ring',  col: ['#ffffff', '#b4c8ff', '#4660c8'], pat: ['comet', 'collapse', 'spokes'], q: 2, line: '빠르게 자전하는 푸른 별' },
  { n: '알데바란',         e: 'ALDEBARAN',        R: 55, hp: 470,  atk: 10, hue: 28,  kind: 'bull', col: ['#ffe0a0', '#ff9a3a', '#a04a10'], pat: ['collapse', 'hyades', 'quake', 'stomp'], favor: ['stomp'], q: 2, line: '황소의 눈, 늙은 거성' },
  { n: '안타레스',         e: 'ANTARES',          R: 59, hp: 560,  atk: 11,  hue: 2,   kind: 'pulse', col: ['#ffc0a0', '#e83a2a', '#6a0a10'], pat: ['companion', 'collapse', 'meteor', 'pulse', 'heart'], favor: ['heart'], q: 3, line: '전갈의 심장, 맥동하는 적색 초거성' },
  { n: '베텔게우스',       e: 'BETELGEUSE',       R: 63, hp: 540,  atk: 12,    hue: 16,  kind: 'super', col: ['#ffd0a0', '#ff6a2a', '#7a1608'], pat: ['meteor', 'collapse', 'dimming', 'nova'], q: 3, escape: true, line: '곧 폭발할 초거성' },
  { n: 'TON 618',          e: 'TON 618',          R: 80, hp: 1100, atk: 14,   hue: 275, kind: 'quasar', col: ['#000', '#05030a', '#000'], pat: ['snare', 'jet', 'collapse', 'accrete', 'rain', 'sing'], q: 3, line: '태양 660억 개의 질량, 우주의 끝' }
,
  { n: '아크투루스',       e: 'ARCTURUS',         R: 50, hp: 380,  atk: 8,    hue: 40,  kind: 'swirl', col: ['#fff2c4', '#ffc23a', '#a86a10'], pat: ['spiral', 'warden', 'collapse'], q: 2, line: '목동자리의 주황빛 거성' },
  { n: '폴라리스',         e: 'POLARIS',          R: 46, hp: 380,  atk: 8,  hue: 52,  kind: 'twin',  col: ['#ffffff', '#fff2a0', '#b8a030'], pat: ['hole', 'startrail', 'guide'], q: 2, line: '북극성, 동반성을 거느린 길잡이' },
  { n: '리겔',             e: 'RIGEL',            R: 58, hp: 560,  atk: 11,  hue: 222, kind: 'hex', col: ['#ffffff', '#a8c8ff', '#3050c8'], pat: ['comet', 'hole', 'jet', 'hex', 'hexburst'], favor: ['hexburst'], q: 3, line: '오리온의 발끝, 푸른 초거성' },
  { n: '에타 카리나',      e: 'ETA CARINAE',      R: 60, hp: 560,  atk: 12,   hue: 14,  kind: 'eta',   col: ['#ffd8b0', '#ff7a30', '#701808'], pat: ['collapse', 'hole', 'rain', 'lobes', 'ejecta'], favor: ['ejecta'], q: 2, line: '언제 터질지 모르는 극대거성' },
  { n: '포식성 그롬',      e: 'GROM THE DEVOURER', R: 56, hp: 460,  atk: 10,   hue: 125, kind: 'devour', col: ['#d8ffb0', '#4fd84a', '#124a14'], pat: ['devour', 'pool', 'retch'], q: 2, line: '독 행성들의 왕, 닥치는 대로 삼킨다' },
  // 스테이지 2A 목동자리
  { n: '알비레오',         e: 'ALBIREO',          R: 46, hp: 220,  atk: 6,    hue: 42,  kind: 'double', col: ['#fff6d0', '#ffc94a', '#9a6210'], pat: ['comet', 'duet'], q: 1, line: '금빛과 푸른빛, 색이 다른 쌍둥이 별' },
  { n: '미라',             e: 'MIRA',             R: 48, hp: 300,  atk: 7,    hue: 352, kind: 'mira',   col: ['#ffd0d8', '#ff5a7a', '#7a1030'], pat: ['collapse', 'throb', 'tail'], q: 2, line: '혜성 꼬리를 끄는 맥동 변광성' },
  // 스테이지 2B 북극성 항로
  { n: '데네브',           e: 'DENEB',            R: 46, hp: 220,  atk: 6,    hue: 192, kind: 'swan',   col: ['#ffffff', '#c8f0ff', '#4a9ac8'], pat: ['comet', 'wings'], q: 1, line: '백조자리 꼬리, 새하얀 초거성' },
  { n: '알골',             e: 'ALGOL',            R: 47, hp: 280,  atk: 7,    hue: 232, kind: 'eclipse', col: ['#ffffff', '#b8c4ff', '#3a48b0'], pat: ['flare', 'hole', 'eclipse'], q: 2, line: '주기적으로 어두워지는 식쌍성' },
  // 스테이지 3 독 행성 지대
  { n: '북쪽왕관자리 R',   e: 'R CORONAE BOREALIS', R: 48, hp: 240, atk: 7,   hue: 58,  kind: 'soot',   col: ['#fffbd0', '#f2d84a', '#7a6a10'], pat: ['meteor', 'soot', 'fade'], q: 1, line: '그을음을 뿜어 스스로를 가리는 별' },
  { n: 'WR 104',           e: 'WR 104',           R: 50, hp: 380,  atk: 8,    hue: 268, kind: 'pinwheel', col: ['#ffffff', '#d0b8ff', '#5a2ab0'], pat: ['pinwheel', 'dustshell', 'collapse'], q: 2, line: '먼지 바람개비를 돌리는 볼프-레이에 별' },
  // 스테이지 4A 붉은 거성들(첫 보스)
  { n: '가넷 별',          e: 'GARNET STAR',      R: 54, hp: 260,  atk: 9,    hue: 345, kind: 'garnet', col: ['#ffc8d4', '#d8264a', '#5a0418'], pat: ['facet', 'gcage', 'meteor'], q: 1, line: '허셜의 석류석, 가장 붉은 별' },
  // 스테이지 4B 푸른 성단
  { n: '플레이아데스',     e: 'PLEIADES',         R: 52, hp: 260,  atk: 8,    hue: 208, kind: 'cluster', col: ['#ffffff', '#a8d4ff', '#2a5ab8'], pat: ['comet', 'seven'], q: 1, line: '일곱 자매가 모인 푸른 성단' },
  { n: '스피카',           e: 'SPICA',            R: 52, hp: 420,  atk: 10,   hue: 214, kind: 'egg',    col: ['#ffffff', '#b0c8ff', '#3a54c0'], pat: ['orbit', 'collapse', 'tide'], q: 2, line: '서로를 달걀 모양으로 당기는 쌍성' },
  // 스테이지 5 초거성의 끝
  { n: '게 펄서',          e: 'CRAB PULSAR',      R: 40, hp: 280,  atk: 9,    hue: 184, kind: 'pulsar', col: ['#ffffff', '#a8fff4', '#1a8a90'], pat: ['comet', 'lighthouse'], q: 1, line: '1초에 30번 도는 초신성의 심장' },
  // 블랙홀 스테이지
  { n: '시그너스 X-1',     e: 'CYGNUS X-1',       R: 58, hp: 300,  atk: 10,   hue: 204, kind: 'feeder', col: ['#ffffff', '#9cc8ff', '#2a4aa8'], pat: ['snare', 'stream'], q: 1, line: '보이지 않는 짝에게 빨려 드는 푸른 초거성' },
  { n: '마그네타',         e: 'MAGNETAR',         R: 44, hp: 600,  atk: 13,   hue: 296, kind: 'magnetar', col: ['#ffe8ff', '#e07aff', '#5a1a8a'], pat: ['jet', 'grid', 'storm'], q: 2, line: '우주에서 가장 강한 자석' },
  // 12단계 성도의 뒤쪽 스테이지(각 스테이지의 마지막 보스). rage: 첫 분노 때 죽을 때까지 남는 기믹(star-deep.js startRage)
  { n: '아로코스',         e: 'ARROKOTH',         R: 54, hp: 520,  atk: 11,   hue: 16,  kind: 'snowman', col: ['#ffd8c4', '#c0664a', '#4a1a12'], pat: ['roll', 'meteor', 'collapse'], favor: ['roll'], q: 2, rage: 'spray', line: '태양계 끝에서 붙어 버린 붉은 눈사람' },
  { n: '고리 성운',        e: 'RING NEBULA M57',  R: 50, hp: 560,  atk: 12,   hue: 168, kind: 'nebula', col: ['#ffffff', '#c8fff4', '#3aa89a'], pat: ['shell', 'rain', 'hole'], favor: ['shell'], q: 2, rage: 'ion', line: '껍질을 벗어 던진 별의 마지막 숨' },
  { n: 'R136a1',           e: 'R136a1',           R: 62, hp: 640,  atk: 13,   hue: 212, kind: 'blue', col: ['#ffffff', '#c4dcff', '#3a62d8'], pat: ['gale', 'comet', 'jet', 'collapse'], favor: ['gale'], q: 3, rage: 'shed', line: '알려진 가장 무거운 별, 스스로를 날려 보낸다' },
  { n: 'GW170817',         e: 'GW170817',         R: 50, hp: 680,  atk: 13,   hue: 276, kind: 'merger', col: ['#ffffff', '#e0ccff', '#6a3ac8'], pat: ['gwave', 'comet', 'storm', 'collapse'], favor: ['gwave'], q: 3, rage: 'kilonova', line: '서로를 삼키며 시공간을 흔드는 두 중성자별' },
  { n: 'SN 1987A',         e: 'SN 1987A',         R: 54, hp: 700,  atk: 13,   hue: 332, kind: 'sn87',   col: ['#ffffff', '#ffd0e8', '#c03a7a'], pat: ['beads', 'rain', 'jet', 'collapse'], favor: ['beads'], q: 3, rage: 'echo', line: '대마젤란 은하의 초신성, 진주 목걸이를 걸었다' },
  { n: '궁수자리 A*',      e: 'SAGITTARIUS A*',   R: 62, hp: 800,  atk: 14,   hue: 28,  kind: 'sgra',   col: ['#ffe0b0', '#ff9a40', '#5a1a00'], pat: ['sstars', 'snare', 'hole', 'collapse'], favor: ['sstars'], q: 3, rage: 'orbit', line: '우리 은하 한가운데, 별들을 휘두르는 블랙홀' },
  // 북극성 항구(9): 진짜 북극성. 한 스테이지에서 세 번 만난다(enc). 1·2번째는 체력이 절반이 되면 위로 달아난다(flee, boss.js · polar.js)
  { n: '북극성',           e: 'POLARIS · α UMi',  R: 54, hp: 600,  atk: 12,   hue: 48,  kind: 'polestar', col: ['#ffffff', '#fff3c4', '#c89a38'], pat: ['startrail', 'guide', 'comet', 'cross'], q: 2, pole: true, line: '하늘의 축, 모든 항로가 그를 가리킨다',
    enc: [{ flee: true, line: '하늘의 축, 모든 항로가 그를 가리킨다' },
          { flee: true, hp: 1.15, q: 3, pat: ['startrail', 'guide', 'sidebeam', 'meteor', 'cross'], favor: ['sidebeam'], line: '돌아온 북극성 — 항구의 등대가 불을 켠다' },
          { hp: 1.35, q: 3, pat: ['startrail', 'guide', 'sidebeam', 'meteor', 'cross', 'comet'], favor: ['sidebeam', 'guide'], line: '마지막 항해 — 하늘의 축이 무너진다' }] }
];
/** 보스 난이도 눈금의 칸 수: G.kills(이번 판에서 지나온 보스 자리)가 보스 강도·아레나·산소 보정의 기준이다.
 * 스테이지는 node.stage 칸에서 시작해 보스마다 한 칸씩 오르고, 이 칸 수를 넘으면 무한 모드(endless.js)다 */
export const STAGE_N = 9;
/** 성도(지도): 행성 하나가 스테이지 하나이고, 스테이지마다 보스 셋을 차례로 잡는다. 한 판 = 한 스테이지, 기체는 판마다 1단에서 새로 키운다.
 *  kind   stage(기본) · tuto(태양: 튜토리얼) · hole(블랙홀: 마지막) · fog(미지의 안개: 무한 모드, 1단으로 시작해 보스가 끝없이 이어진다)
 *  r, x   지도 위치: r 아래에서부터의 줄, x 가로(0~1)
 *  links  다음 노드. 다음 노드는 앞 노드 하나만 깨도 닿는다. lock 이 있는 노드는 닿은 뒤 열쇠 1개로 연다
 *  stage  첫 보스의 난이도 칸(STAGE_N 눈금). 두 번째·세 번째 보스는 한 칸씩 위
 *  tier   성도의 단계(1~12, 안개 13). 특수 행성 종류가 처음 나오는 단계(special.js SPECIAL.tier)와 견준다
 *  sp     이 스테이지에 나오는 특수 행성 종류(special.js): 같은 종류를 여러 스테이지가 돌려 쓰고 조합이 다르다
 *  boss   나오는 차례대로 보스 셋(BOSSES 인덱스)
 *  zone   스테이지의 지대(BIOMES 키): 행성 겉모습·종류·지형 패턴·기믹
 *  guest  첫·두 번째 보스를 잡은 뒤 구간 가운데에 차례로 끼어드는 공용 지대(GUEST)
 *  evo    진화 계획(대부분 3단으로 스테이지를 마친다): at 첫 보스 전에 진화하는 행성 차례(한 칸에 한 단) · boss 스테이지 보스마다 잡은 뒤 진화하는가(1) 강화 카드인가(0)
 *  reward 처음 깼을 때의 보상: shards 별 조각 · key 열쇠 · unlock 새 기능(UNLOCKS) */
export const MAP = [
  { id: 'sun', kind: 'tuto', n: '태양', r: 0, x: .5, links: ['1'], reward: { shards: 20 } },
  { id: '1', n: '가까운 별들', r: 1, x: .5, root: true, tier: 1, sp: ['lift', 'pulse'], stage: 0, boss: [0, 1, 2], zone: 'sea', guest: ['nebula', 'belt'], links: ['2A', '2B'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 100 } },
  { id: '2A', n: '목동자리', r: 2.4, x: .27, lock: true, tier: 2, sp: ['lift', 'sling'], stage: 2, boss: [12, 13, 7], zone: 'dune', guest: ['belt', 'monster'], links: ['3'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 150 } },
  { id: '2B', n: '북극성 항로', r: 2.4, x: .73, lock: true, tier: 2, sp: ['pulse', 'sling'], stage: 2, boss: [14, 15, 8], zone: 'ice', guest: ['void', 'belt'], links: ['3'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 150 } },
  { id: '3', n: '독 행성 지대', r: 3.8, x: .5, tier: 3, sp: ['moon', 'pulse', 'sling'], stage: 3, boss: [16, 17, 11], zone: 'bog', guest: ['nebula', 'redzone'], links: ['4'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, unlock: 'ops', shards: 200 } },
  { id: '4', n: '카이퍼 띠', r: 5.2, x: .5, tier: 4, sp: ['bomb', 'moon', 'sling'], stage: 3, boss: [15, 14, 24], zone: 'kuiper', guest: ['belt', 'void'], links: ['5A', '5B'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 220 } },
  { id: '5A', n: '붉은 거성들', r: 6.6, x: .27, lock: true, tier: 5, sp: ['bomb', 'spin', 'lift'], stage: 4, boss: [18, 3, 4], zone: 'lava', guest: ['redzone', 'monster'], links: ['6'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 250 } },
  { id: '5B', n: '푸른 성단', r: 6.6, x: .73, lock: true, tier: 5, sp: ['spin', 'moon', 'pulse'], stage: 4, boss: [19, 20, 9], zone: 'crystal', guest: ['void', 'nebula'], links: ['6'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 250 } },
  { id: '6', n: '고리 성운', r: 8, x: .5, tier: 6, sp: ['spin', 'pulse', 'bomb'], stage: 4, boss: [17, 12, 25], zone: 'ringneb', guest: ['nebula', 'redzone'], links: ['7'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 300 } },
  { id: '7', n: '초거성의 끝', r: 9.4, x: .5, tier: 7, sp: ['bomb', 'mirage', 'lift'], stage: 5, boss: [21, 10, 5], zone: 'flare', guest: ['redzone', 'nebula'], links: ['8A', '8B'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 400 } },
  { id: '8A', n: '청색 거성', r: 10.8, x: .27, lock: true, tier: 8, sp: ['mirage', 'sling', 'spin'], stage: 5, boss: [9, 19, 26], zone: 'bluegiant', guest: ['void', 'nebula'], links: ['9'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 450 } },
  { id: '8B', n: '중성자별 쌍성', r: 10.8, x: .73, lock: true, tier: 8, sp: ['bomb', 'sling', 'spin', 'pulse'], stage: 5, boss: [21, 13, 27], zone: 'neutron', guest: ['void', 'redzone'], links: ['9'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 450 } },
  // 북극성 항구: 보스는 북극성 하나뿐이고 세 번 만난다(polar.js). 1·2번째는 체력 절반에서 위로 달아나고, 그 뒤 구간이 바뀐다(1→흑백 극야, 2→항로 개입). 지대 사이 공용 지대는 없다
  { id: '9', n: '북극성 항구', r: 12.2, x: .5, tier: 9, sp: ['pulse', 'lift'], stage: 5, boss: [30, 30, 30], zone: 'harbor', links: ['10'], evo: { at: [8], boss: [0, 1, 0] }, reward: { key: 1, shards: 550 } },
  { id: '10', n: '대마젤란 은하', r: 13.6, x: .5, tier: 10, sp: ['mirage', 'moon', 'lift', 'bomb'], stage: 6, boss: [18, 20, 28], zone: 'magellan', guest: ['nebula', 'belt'], links: ['11'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 600 } },
  { id: '11', n: '은하 중심', r: 15, x: .5, tier: 11, sp: ['spin', 'mirage', 'sling', 'bomb'], stage: 6, boss: [10, 3, 29], zone: 'galcenter', guest: ['void', 'redzone'], links: ['hole'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 700 } },
  { id: 'hole', kind: 'hole', n: '블랙홀 TON 618', r: 16.4, x: .5, tier: 12, sp: ['mirage', 'bomb', 'spin', 'sling', 'moon'], stage: 6, boss: [22, 23, 6], zone: 'horizon', guest: ['void', 'belt'], links: ['fog'], evo: { at: [8], boss: [0, 1, 0] }, reward: { shards: 1000 } },
  { id: 'fog', kind: 'fog', n: '미지의 안개', r: 17.8, x: .5, tier: 13, stage: STAGE_N, links: [], evo: { at: [8] } }
];
export const nodeById = id => MAP.find(n => n.id === id);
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
  '6':  { sky: ['#01080a', '#0a2026'], haze: [172, 70, 46], cl: .2, fx: 'ringneb',
    ground: { style: 'gas', pal: [[195, 50, 16], [180, 55, 26], [170, 60, 36], [160, 55, 46], [6, 60, 48], [355, 70, 60]], glow: [5] } },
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
  hole: { sky: ['#000002', '#06021a'], haze: [265, 70, 40], cl: .05, fx: 'disk', near: 'warp',
    ground: { style: 'shard', pal: [[260, 20, 6], [255, 25, 10], [250, 30, 14], [265, 40, 20], [275, 60, 32], [285, 70, 46]], glow: [5] } },
  fog:  { sky: ['#06070a', '#1a1c24'], haze: [220, 12, 52], cl: .45, fx: 'mist',
    ground: { style: 'land', pal: [[220, 8, 12], [220, 8, 18], [30, 6, 26], [30, 6, 32], [30, 5, 40], [0, 0, 70]] } }
};
for (const k in THEMES) THEMES[k].id = k;
/** 스테이지를 깨면 열리는 새 기능 */
export const UNLOCKS = { ops: { n: '블랙쉽 모드', sub: '타이틀 왼쪽 버튼' } };
/** 디버그로 보스를 바로 부를 때: 그 보스가 나오는 노드의 MAP 인덱스와, 그 보스 차례의 난이도 칸 */
export function bossSlot(bi) {
  const i = Math.max(1, MAP.findIndex(n => n.boss && n.boss.includes(bi))), n = MAP[i];
  return { node: i, kills: n.stage + Math.max(0, n.boss.indexOf(bi)) };
}
/** 독 행성이 떠다니는 지대(mons)는 len 개의 행성을 지나야 첫 보스를 만난다 */
export const MONSTER_ZONE = { len: 12 };
/** 지대 전용 기믹(zone-gim.js). p 나올 확률 · from 이 순번부터. 길이는 필드 배율(fs)을 곱한다
 *  shard  얼음 조각 행성: reach 바로 앞 행성에 착지하면 이 거리 안의 조각 구름이 dur 초 동안 모인다
 *  gust   모래 돌풍 띠: h 띠 반높이 · pow 옆으로 미는 가속 · gap 띠 사이 최소 간격
 *  vent   분화구 행성: per 주기 · warn 예고 · on 분출 시간 · len 용암 줄기 길이 · half 줄기 반각 · v 튕겨 나가는 속도 배율
 *  prism  떠 있는 결정: r 크기 · off 항로에서 비켜선 거리
 *  flare  적색왜성의 충격파: per 주기 · warn 예고 · v 퍼지는 속도 · push 미는 속도 · life 수명
 *  lens   블랙홀 중력 렌즈: R 당기는 범위 · pull 가장 안쪽의 가속
 *  pole   북극성 항구의 밝음·어둠 행성(polar.js): p 일반 행성이 둘 중 하나가 될 확률 · from 이 순번부터 · dur 잔해가 모이거나 흩어지는 시간 · reach 이 거리 안의 행성만 눈앞에서 모이고 흩어진다(나머지는 바로) */
export const GIM = {
  shard: { p: .6, from: 6, reach: 520, dur: .9 },
  gust:  { p: .5, from: 5, h: 170, pow: 150, gap: 560 },
  vent:  { p: .55, from: 6, per: 3.6, warn: .95, on: .55, len: 150, half: .3, v: 1.05 },
  prism: { p: .55, from: 5, r: 22, off: [52, 88] },
  flare: { per: 3.2, warn: .8, v: 300, push: 250, life: 1.1 },
  lens:  { R: 150, pull: 430 },
  pole:  { p: .8, from: 2, dur: .45, reach: 1100 }
};
/** 지대 전체에 늘 걸리는 효과(BIOMES.field). 보스전에서는 멎는다. 길이·속도는 필드 배율(fs)을 곱한다. 글자 안내 없이 그림으로만 보인다
 *  draft  청색 항성풍(zone-gim.js): 날고 있으면 늘 아래로 밀린다. pow 가속
 *  pulse  초거성의 맥동(stats.js capOf): 행성의 포획 범위가 별의 맥동에 맞춰 숨 쉰다. per 주기(초) · cap 늘고 주는 비율
 *  ripple 중력파(zone-gim.js): 오른쪽 위 쌍성에서 퍼지는 파면이 지나가면 행성이 출렁였다 가라앉는다. per 주기 · v 퍼지는 속도 · amp 출렁임 크기 · w 파면 두께 · damp 가라앉는 시간(초)
 *  veil   성운 장막(draw-zone-gim.js): 짙은 가스 장막이 행성을 가리고, 기체가 다가가야 걷힌다. gap 장막 사이 높이 · R 반지름 범위 · see 걷히기 시작하는 거리 · clear 다 걷히는 거리
 *  stream 별 흐름(zone-gim.js): 별 조각이 높이마다 엇갈린 방향으로 흘러가고 벽을 넘으면 반대편에서 나온다. v 속도 범위 · band 같은 방향으로 흐르는 띠 높이
 *  dilate 중력 시간 지연(stats.js timeMul): 행성마다 시간이 다르게 흘러 궤도를 도는 빠르기가 다르다. tf 배율 범위 */
export const FIELD = {
  draft:  { pow: 180 },
  pulse:  { per: 4.2, cap: .32 },
  ripple: { per: 3.4, v: 420, amp: 26, w: 26, damp: 1.4 },
  veil:   { gap: 420, R: [120, 190], see: 300, clear: 130 },
  stream: { v: [45, 95], band: 150 },
  dilate: { tf: [.55, 1.7] }
};
/** 공용 지대 구간: 보스를 잡은 뒤 from 번째 행성부터 len 개 */
export const GUEST = { from: 3, len: 5 };
/** 스테이지 안에서 보스를 잡은 뒤 다음 보스까지 지나는 행성 수 */
export const BOSS_GAP = 10;
/** 스테이지·무한 모드에서 오르는 마지막 진화 단계(블랙쉽은 ops-data.js opsTarget). 진화 차례는 노드마다 MAP 의 evo, 무한 모드 보스 뒤는 ENDLESS.evolve */
export const TIER_MAX = 3;
/** 튜토리얼의 첫 보스 전 진화 차례(행성 수) */
export const TUTO_EVO = [4];
/** 끝 단계에 닿은 뒤 행성을 몇 개 지날 때마다 강화 카드를 줄지 */
export const CARD_EVERY = 8;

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
  pool:     { n: '독 웅덩이', c: '#7dff7a', cast: '독 웅덩이',      pow: .8 },    // 포식성 그롬
  quake:    { n: '지축 균열', c: '#ff9a3a', cast: '지축 균열',      pow: 1.1 },   // 알데바란
  pulse:    { n: '맥동파',   c: '#ff5a4a', cast: '심장 맥동파',    pow: 1.2 },   // 안타레스
  hex:      { n: '육각 결정', c: '#7fa8ff', cast: '육각 결정',      pow: 1.1 },   // 리겔
  nova:     { n: '초신성',   c: '#ff7a2a', cast: '초신성 폭발',    pow: 1.5 },   // 베텔게우스
  lobes:    { n: '쌍엽 분출', c: '#ff8a50', cast: '쌍엽 분출',      pow: 1.3 },   // 에타 카리나
  flicker:  { n: '연속 플레어', c: '#ffa070', cast: '연속 플레어',    pow: .9 },    // 프록시마
  duet:     { n: '두 빛깔',  c: '#ffd86a', cast: '금빛·푸른빛',    pow: 1.1 },   // 알비레오: 빛깔별로 행성 둘레가 차례로 터진다 (star-skills.js)
  tail:     { n: '혜성 꼬리', c: '#ff7a9a', cast: '혜성 꼬리',      pow: 1 },     // 미라: 가로지르는 혜성과 남는 꼬리
  wings:    { n: '날갯짓',   c: '#c8f0ff', cast: '백조의 날갯짓',  pow: .8 },    // 데네브: 행성을 옆으로 밀고 깃털을 흩날린다
  eclipse:  { n: '식',       c: '#8a96ff', cast: '어둠의 식',      pow: 1.1, keep: 4 },   // 알골: 어둠 속에서 짝별이 쫓아온다
  soot:     { n: '그을음',   c: '#c8c070', cast: '그을음 구름',    pow: .9, keep: 4 },    // 북쪽왕관자리 R: 행성을 붙잡을 수 없게 한다. 첫 구름은 기체를 따라 행성을 바꾸고, 내려앉을 때 그 행성에 있으면 다친다
  pinwheel: { n: '바람개비', c: '#ffaa60', cast: '먼지 바람개비',  pow: 1 },     // WR 104: 행성 전체가 돌고 먼지 팔이 같이 돈다
  facet:    { n: '결정화',   c: '#ff5a7a', cast: '석류석 결정',    pow: 1.2, keep: 2 },   // 가넷 별: 굳은 행성이 깨지며 파편, 한 조각은 기체가 닿을 자리를 겨눈다
  seven:    { n: '일곱 자매', c: '#a8d4ff', cast: '일곱 자매',      pow: 1 },     // 플레이아데스: 기체를 겨눈 돌진
  tide:     { n: '조석',     c: '#90b0ff', cast: '조석 충돌',      pow: 1.3 },   // 스피카: 두 행성이 끌려가 부딪힌다
  lighthouse: { n: '등대',   c: '#7affee', cast: '펄서 등대',      pow: 1.1 },   // 게 펄서: 돌며 깜빡이는 쌍둥이 빛줄기
  stream:   { n: '흡입',     c: '#7ab8ff', cast: '행성 흡입',      pow: 1.2 },   // 시그너스 X-1: 행성을 끌어당겨 삼킨다
  storm:    { n: '자기 울타리', c: '#f08aff', cast: '자기 울타리',  pow: 1.1, keep: 3 },   // 마그네타: 행성 사이 번개 울타리
  stomp:    { n: '발구르기', c: '#ffa04a', cast: '황소의 발구르기', pow: 1 },     // 알데바란: 쿵 하는 순간 행성 위에 있으면 다친다
  heart:    { n: '심장 박동', c: '#ff3a4a', cast: '붉은 심장 박동', pow: 1.2 },   // 안타레스: 행성이 심장 쪽으로 끌려가고 닿으면 탄다
  cage:     { n: '육각 감옥', c: '#7fb0ff', cast: '푸른 육각 감옥', pow: 1.2 },   // 무한 모드·가넷 별(석류석 감옥): 도는 육각 벽이 조여 든다, 틈으로 탈출
  hexburst: { n: '육각 폭발', c: '#8fb0ff', cast: '푸른 육각 폭발', pow: 1.2 },   // 리겔: 기체가 있는 행성에서 방사 광선 여섯 줄기가 터지며 행성이 부서진다(boss-zones.js)
  throb:    { n: '맥동 고리', c: '#ff7a9a', cast: '맥동 고리',      pow: 1 },     // 미라: 틈 하나가 행성을 가리키는 고리가 차례로 퍼진다 (star-tricks.js)
  warden:   { n: '수호 위성', c: '#ffc23a', cast: '곰 지킴이 위성', pow: 1, keep: 3 },   // 아크투루스: 기체 궤도를 뒤에서 따라잡는 위성, 행성을 옮기면 따라온다
  startrail: { n: '일주 운동', c: '#fff2a0', cast: '별의 일주',     pow: 1.1 },   // 폴라리스: 틈 하나씩 난 별 궤적 동심원이 돌며 조여 든다
  guide:    { n: '길잡이',   c: '#fff6c0', cast: '길잡이 별',      pow: 1.3 },   // 폴라리스: 가리킨 행성 둘레만 남기고 아레나 전체가 휩쓸린다
  sidebeam: { n: '북극광 장벽', c: '#fff4c0', cast: '북극광 장벽', pow: 1.3 },   // 북극성: 아레나 왼쪽·오른쪽 가장자리를 세로로 길게 태우는 광선(가운데로 몰린다)
  fade:     { n: '급감광',   c: '#c8b060', cast: '급감광',         pow: 0, keep: 4 },     // 북쪽왕관자리 R: 별빛이 꺼져 기체 바로 둘레만 보인다 (star-tricks.js)
  ejecta:   { n: '대분출',   c: '#ff7a3a', cast: '대분출',         pow: 1 },     // 에타 카리나: 튕겨 다니는 용암 덩어리
  roll:     { n: '쌍성 굴리기', c: '#ffb8a0', cast: '접촉 쌍성 굴리기', pow: 1.1 },   // 아로코스: 도는 눈사람 얼음덩이가 기체 높이로 구른다 (star-deep.js)
  shell:    { n: '껍질 방출', c: '#6affe0', cast: '행성상 껍질',    pow: 1.1 },   // 고리 성운: 퍼지는 껍질이 행성을 밀어내고, 날고 있으면 다친다
  gwave:    { n: '중력파',   c: '#c8a0ff', cast: '중력파 처프',    pow: 1.1 },   // GW170817: 4엽 무늬 물결이 점점 빨리, 마디로 피한다
  beads:    { n: '진주 목걸이', c: '#ff9ac8', cast: '진주 목걸이 점화', pow: 1.1 },   // SN 1987A: 행성 둘레 진주가 차례로 터지며 궤도를 돈다
  sstars:   { n: 'S 별',     c: '#ffc890', cast: 'S 별 궤도',      pow: 1.2 },   // 궁수자리 A*: 케플러 타원으로 도는 별들
  gale:     { n: '항성풍 폭풍', c: '#9cc4ff', cast: '항성풍 폭풍',   pow: 1 },     // R136a1: 파편이 쏟아지는 바람 부채꼴이 차례로 분다
  // 변형(of): 다른 보스의 장치를 이 보스의 컨셉에 맞춘 이름·색·피해와 일부 수치(opt)로 쓴다(star-skills.js)
  hyades:   { n: '히아데스', c: '#ffb070', cast: '히아데스 돌진',  pow: 1.1, of: 'seven', opt: { n: [4, 6], r: 16, v: 560 } },   // 알데바란: 앞에 겹쳐 보이는 히아데스 성단의 큰 별들이 돌진 (일곱 자매의 변형)
  companion: { n: '동반성',  c: '#ff7a5a', cast: '동반성 조석',    pow: 1.4, of: 'tide' },     // 안타레스: 동반성 안타레스 B 가 두 행성을 끌어 부딪친다 (조석의 변형)
  orbit:    { n: '쌍성 공전', c: '#9ab8ff', cast: '쌍성 공전',      pow: 1, of: 'pinwheel', opt: { w: .5 } },   // 스피카: 서로 도는 두 별이 행성을 더 빨리 돌린다 (바람개비의 변형)
  dimming:  { n: '대감광',   c: '#b08a70', cast: '대감광 먼지',    pow: 0, keep: 5, of: 'soot', opt: { more: 1 } },   // 베텔게우스: 크게 어두워졌던 때의 먼지가 행성을 하나 더, 더 오래 덮는다 (그을음의 변형)
  accrete:  { n: '강착',     c: '#d070ff', cast: '강착 원반 흡입', pow: 1.3, of: 'stream', opt: { more: 1, spit: { n: 5, spread: .8, v: 300 } } },   // TON 618: 행성을 하나 더 삼킨다 (흡입의 변형)
  devour:   { n: '포식',     c: '#7dff7a', cast: '행성 포식',      pow: 1.1, of: 'stream', opt: { more: 0, spit: { n: 9, spread: 1.4, v: 340 } } },   // 포식성 그롬: 행성을 끌어와 삼키고 더 넓게 뱉는다 (흡입의 변형)
  retch:    { n: '게워 내기', c: '#9aff6a', cast: '게워 내기',      pow: 1, of: 'ejecta', opt: { n: [7, 8, 9] } },   // 포식성 그롬: 삼킨 덩어리를 튕겨 다니게 게워 낸다 (대분출의 변형)
  gcage:    { n: '석류석 감옥', c: '#ff5a7a', cast: '석류석 감옥',  pow: 1.2, of: 'cage' },   // 가넷 별: 결정 벽이 돌며 조여 든다 (육각 감옥의 변형)
  dustshell: { n: '먼지 껍질', c: '#d0b8ff', cast: '먼지 껍질',     pow: 1, of: 'throb', opt: { n: [2, 2, 3], gap: 1.2, v: 220 } },   // WR 104: 바람개비가 남긴 먼지 껍질이 틈 하나씩 연달아 퍼진다 (맥동 고리의 변형)
  swell:    { n: '외피 팽창', c: '#ff6a2a', cast: '외피 팽창',      pow: 1 },     // 베텔게우스: 처음 분노할 때 한 번, 외피 탈출(escape.js)의 이름·색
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

/* ---------- 지대(바이옴): 스테이지마다 하나. 행성 겉모습·종류 비율·지형 패턴·기믹이 지대마다 다르다 ----------
 * n 이름 · c 색 · sc 점수 배율 · look (sky·haze·cl 은 테마가 없는 블랙쉽 풍경, dust 먼지(색, 크기, 떠오르는 속도) · vig 가장자리 색(색, 세기))
 * skin 일반 행성 겉모습(draw-planet2.js SKINS) · ph 일반 행성 색상(hue) 범위 · gh 가스행성 색상 범위 · ah 소행성 색상 범위
 * mix 행성 종류 비율 · pat 지형 패턴의 가중치·시작 순번 바꾸기(world.js PATTERNS) · holes 블랙홀 확률 배율
 * mons 독 행성이 떠다니고, 스테이지 지대면 지대를 다 지나야(MONSTER_ZONE) 첫 보스
 * shared 공용 지대: 스테이지 지대 사이에 끼어드는 구간(MAP 의 guest) · gim 지대 전용 기믹(GIM, zone-gim.js) · field 지대 전체에 늘 걸리는 효과(FIELD) */
const LK = (sky0, sky1, haze, cl, dust, vig) => ({ sky: [sky0, sky1], haze, cl, dust, vig });
export const BIOMES = Object.assign({
  normal:  { n: '일반', c: '#9fb4ff', sc: 1, skin: 'sea', ph: [190, 240], mix: { n: .64, r: .2, g: .16 },
             look: LK('#070818', '#0c0a1f', [230, 60, 45], .05, ['#cfd8ff', 1, 0], ['#000000', 0]) },
  sea:     { n: '푸른 바다 행성대', c: '#7ac8ff', sc: 1, skin: 'sea', ph: [185, 225], gh: [195, 215], mix: { n: .66, g: .18, r: .16 },
             look: LK('#050c22', '#0f1f3d', [205, 70, 50], .1, ['#d0ecff', 1, .5], ['#0a2a5a', .3]) },
  dune:    { n: '모래 폭풍대', c: '#f0b070', sc: 1.25, skin: 'dune', gim: 'gust', ph: [22, 46], gh: [26, 40], ah: [20, 36], mix: { n: .5, a: .32, r: .18 },
             pat: { drift: { w: 3.5, from: 6 }, zigzag: { w: 2, from: 4 } },
             look: LK('#1d0c05', '#5a2a0c', [30, 85, 52], .12, ['#ffd49a', 2, -1.5], ['#4a2400', .4]) },
  ice:     { n: '빙결 항로', c: '#a8ecff', sc: 1.35, skin: 'ice', gim: 'shard', ph: [180, 210], gh: [188, 204], ah: [190, 205], mix: { n: .45, a: .4, g: .15 },
             pat: { column: { w: 2.5, from: 6 } },
             look: LK('#020815', '#0a1d38', [190, 70, 58], .08, ['#eaffff', 1.3, -.5], ['#06305a', .38]) },
  bog:     { n: '독 늪 지대', c: '#8dff7a', sc: 1.3, skin: 'bog', ph: [90, 140], gh: [95, 125], mix: { n: .7, g: .15, r: .15 }, mons: true,
             pat: { cluster: { w: 2.5, from: 8 } },
             look: LK('#020c05', '#0d2a12', [110, 65, 36], .26, ['#b8ff9a', 1.4, 1], ['#22ff5a', .34]) },
  lava:    { n: '용암 지대', c: '#ff7a4a', sc: 1.4, skin: 'lava', gim: 'vent', ph: [4, 28], gh: [14, 30], ah: [8, 24], mix: { n: .42, r: .43, g: .15 },
             pat: { zigzag: { w: 3, from: 4 } },
             look: LK('#140202', '#3c0806', [12, 90, 48], .16, ['#ffb070', 1.5, 3], ['#ff2a14', .38]) },
  crystal: { n: '결정 성단', c: '#8fb4ff', sc: 1.45, skin: 'crystal', gim: 'prism', ph: [200, 250], gh: [215, 245], ah: [200, 230], mix: { n: .55, a: .25, g: .2 }, holes: 1.6,
             pat: { cluster: { w: 3, from: 6 } },
             look: LK('#03041a', '#0d1446', [220, 80, 60], .08, ['#d8e6ff', 1.1, .3], ['#2a3aa8', .34]) },
  flare:   { n: '초거성 화염대', c: '#ff8ac8', sc: 1.35, skin: 'ember', gim: 'flare', field: 'pulse', ph: [300, 350], gh: [305, 345], mix: { g: .45, r: .3, n: .25 },
             pat: { giant: { w: 3, from: 6 } },
             look: LK('#0e0418', '#3a0f2c', [330, 70, 50], .14, ['#ffc0e0', 1.2, 2], ['#a8186a', .36]) },
  horizon: { n: '사건의 지평선', c: '#a88aff', sc: 1.5, skin: 'void', gim: 'lens', field: 'dilate', ph: [245, 285], gh: [262, 290], ah: [250, 275], mix: { n: .62, a: .2, g: .18 }, holes: 2.2,
             look: LK('#000002', '#06021a', [265, 70, 40], .05, ['#a88aff', .8, 0], ['#000000', .65]) },
  // 12단계 성도의 뒤쪽 스테이지: 앞 지대의 겉모습·기믹을 다른 조합과 빛깔로 돌려 쓴다
  kuiper:  { n: '카이퍼 띠', c: '#ffb8a0', sc: 1.4, skin: 'ice', gim: 'shard', ph: [8, 30], gh: [14, 32], ah: [10, 28], mix: { a: .45, n: .4, g: .15 },
             pat: { cluster: { w: 2.5, from: 4 }, column: { w: 2, from: 6 } },
             look: LK('#06040a', '#1a0e14', [14, 50, 52], .06, ['#ffd8c8', 1.2, -.5], ['#3a1008', .4]) },
  ringneb: { n: '행성상 성운', c: '#6affe0', sc: 1.45, skin: 'ember', gim: 'flare', ph: [160, 192], gh: [165, 195], mix: { g: .4, n: .4, r: .2 },
             pat: { giant: { w: 2.5, from: 4 }, zigzag: { w: 2, from: 6 } },
             look: LK('#020a0c', '#0c1e24', [170, 70, 48], .18, ['#c8fff4', 1.1, 1], ['#0a5a52', .36]) },
  bluegiant: { n: '청색 항성풍대', c: '#9cc4ff', sc: 1.5, skin: 'lava', field: 'draft', ph: [200, 224], gh: [205, 225], ah: [200, 220], mix: { n: .5, a: .3, g: .2 },
             pat: { drift: { w: 3, from: 4 }, column: { w: 2, from: 6 } },
             look: LK('#020616', '#0a1a44', [212, 85, 60], .1, ['#dce8ff', 1.5, -7], ['#1a3aa8', .36]) },
  neutron: { n: '중성자별 잔해', c: '#c8a0ff', sc: 1.5, skin: 'crystal', gim: 'prism', field: 'ripple', ph: [268, 296], gh: [272, 300], ah: [265, 290], mix: { n: .5, a: .3, g: .2 }, holes: 1.4,
             pat: { cluster: { w: 2.5, from: 4 }, zigzag: { w: 2, from: 6 } },
             look: LK('#06020f', '#180a34', [276, 80, 60], .08, ['#e8d8ff', 1.1, .3], ['#4a1a9a', .36]) },
  magellan: { n: '마젤란 성운', c: '#ff9ac8', sc: 1.55, skin: 'bog', gim: 'vent', field: 'veil', ph: [318, 346], gh: [320, 350], mix: { n: .55, g: .25, r: .2 },
             pat: { giant: { w: 2, from: 4 }, drift: { w: 2.5, from: 6 } },
             look: LK('#10030c', '#2c0a24', [330, 75, 56], .22, ['#ffd8ec', 1.2, 1], ['#8a1a5a', .36]) },
  galcenter: { n: '은하 중심', c: '#ffc890', sc: 1.6, skin: 'ember', gim: 'lens', field: 'stream', ph: [22, 46], gh: [26, 44], ah: [20, 40], mix: { n: .5, a: .25, g: .25 }, holes: 1.8,
             pat: { column: { w: 2.5, from: 4 }, cluster: { w: 2, from: 6 } },
             look: LK('#0c0602', '#2a1606', [32, 85, 56], .14, ['#ffe0b0', 1.3, 1], ['#7a3a08', .38]) },
  harbor:  { n: '북극성 항구', c: '#ffe9a8', sc: 1.6, skin: 'pole', gim: 'pole', ph: [206, 222], gh: [206, 222], ah: [214, 228], mix: { n: .74, g: .14, a: .12 },
             pat: { zigzag: { w: 2.5, from: 4 }, column: { w: 2, from: 6 } },
             look: LK('#01030c', '#0b1430', [48, 60, 62], .05, ['#fff3c8', 1.1, -.3], ['#0a1430', .4]) },
  // 공용 지대: 여러 스테이지의 보스 사이 구간에 잠깐 끼어든다(MAP 의 guest, GUEST)
  belt:    { n: '소행성대', c: '#e0a878', sc: 1.25, shared: true, skin: 'rock', ph: [22, 42], ah: [18, 42], mix: { a: .65, n: .35 },
             pat: { cluster: { w: 3, from: 0 } },
             look: LK('#1c1006', '#3a230e', [30, 75, 46], .13, ['#f0c690', 1.9, -1], ['#4a2400', .4]) },
  nebula:  { n: '가스 성운', c: '#b68aff', sc: .9, shared: true, skin: 'sea', ph: [265, 320], gh: [255, 300], mix: { g: .65, n: .35 },
             pat: { giant: { w: 3, from: 0 } },
             look: LK('#16063c', '#34105a', [305, 85, 52], .3, ['#ecd0ff', 1.1, 1], ['#7a28b8', .35]) },
  redzone: { n: '적색 지대', c: '#ff7a6a', sc: 1.4, shared: true, skin: 'rock', ph: [0, 22], mix: { r: .45, n: .4, g: .15 },
             pat: { zigzag: { w: 3, from: 0 } },
             look: LK('#2c0507', '#4c0b10', [4, 92, 48], .24, ['#ffb070', 1.5, 3], ['#ff2a14', .38]) },
  monster: { n: '독 행성대', c: '#8dff7a', sc: 1.3, shared: true, mons: true, skin: 'sea', ph: [130, 170], mix: { n: .75, g: .15, r: .1 },
             look: LK('#031208', '#0a2614', [135, 70, 36], .22, ['#b8ff9a', 1.4, 1], ['#22ff5a', .34]) },
  void:    { n: '공허대', c: '#8a8aff', sc: 1.5, shared: true, skin: 'rock', ph: [232, 262], mix: { n: .7, r: .15, g: .15 }, holes: 2.2,
             pat: { column: { w: 3, from: 0 } },
             look: LK('#010105', '#05031a', [255, 70, 32], .14, ['#8a8aff', .8, 0], ['#000000', .65]) }
}, OPS_BIOMES);
