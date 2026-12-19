/* 정적 데이터 — 보스: 보스 목록(BOSSES), 공격 패턴(ATK), 보스 강도 눈금(STAGE_N)과 강화 배율. data.js 가 다시 내보낸다 */
import { OPS_ATK } from './ops-data.js';   // 블랙쉽 모드의 공격 패턴은 ops-data.js 에 있고 여기서 합쳐진다

/** 처음 나온 스테이지보다 뒤 스테이지에 다시 나오는 보스의 공격력 배율(boss-arena.js startBoss) */
export const RETURN_ATK = 1.3;
/** 장비를 감안한 보스 강화: 노드 단계(tier) 1~12 의 보스 체력·공격 배율(안개는 12단계 값). 공격은 정수, 체력은 십의 자리로 반올림.
 *  tools/boss-curve.mjs 가 계산한다: 스테이지별 별 조각 수입(실측)과 장비 드롭·강화 비용으로 평균 플레이어가 그 단계에서 가진 장비의
 *  버티는 힘(피해 감소·산소·보스전 산소)과 때리는 힘(충돌)을 구해 1단계 대비 비율로 맞추고, 공격에는 단계당 3% 방지턱을 더 얹었다.
 *  → 평균만큼 장비를 모으면 1단계와 같은 체감, 덜 모았으면 보스 공격에 막힌다 */
export const BOSS_GEAR = { hp: [1,1.01,1.03,1.05,1.06,1.08,1.1,1.13,1.15,1.17,1.2,1.23], atk: [1,1.04,1.08,1.12,1.17,1.22,1.27,1.32,1.38,1.44,1.51,1.58] };
export const bossGear = (k, tier) => BOSS_GEAR[k][Math.max(0, Math.min(BOSS_GEAR[k].length, tier || 1) - 1)];
/** 스테이지 견제: 성도 노드 단계가 오를 때마다 장비로 높아진 능력치를 조금씩 깎는다(단계 1 은 그대로, 한 단계마다 이만큼씩. 보스전 밖에서만).
 *  grav 포획 범위 · orb 궤도 회전 속도 · spd 비행 속도 · decay 궤도 붕괴 속도 · o2 비행 시간. 공격은 BOSS_GEAR 의 보스 체력이 맡는다 */
export const STAGE_PRESS = { grav: -.012, orb: .01, spd: -.006, decay: .02, o2: -.01 };

/* ---------- 보스 ----------
 * kind: 그리는 방식, pat: 쓰는 패턴, q: 동시에 예고해 두는 공격 수, atk: 한 번 맞을 때 깎이는 산소(초) */
export const BOSSES = [
  { n: '프록시마 센타우리', e: 'PROXIMA CENTAURI', R: 44, hp: 120,  atk: 6,    hue: 10,  kind: 'dwarf', col: ['#ffd9a8', '#ff7a3a', '#8a2208'], pat: ['flare', 'meteor', 'flicker'], q: 1, line: '가장 가까운 이웃 별' },
  { n: '시리우스',         e: 'SIRIUS',           R: 44, hp: 170,  atk: 7,  hue: 205, kind: 'spike', col: ['#ffffff', '#9fd8ff', '#2a62b8'], pat: ['beam', 'comet', 'cross'], q: 2, line: '밤하늘에서 가장 밝은 별',
    at: { '12B': { n: '시리우스 A', hp: 640, atk: 10, pat: ['beam', 'cross', 'sirrays', 'comet'], q: 3 } } },   // at: 그 노드에 다시 나올 때의 모습(bossAt). 시리우스 쌍성계(12B)의 마지막 보스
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
          { hp: 1.35, q: 3, pat: ['startrail', 'guide', 'sidebeam', 'meteor', 'cross', 'comet'], favor: ['sidebeam', 'guide'], line: '마지막 항해 — 하늘의 축이 무너진다' }] },
  // 쌍성의 춤(6B): 쌍성 보스 셋. 패턴은 star-dance.js, 그림은 boss-art-dance.js
  { n: '카펠라',           e: 'CAPELLA',          R: 50, hp: 380,  atk: 8,    hue: 44,  kind: 'capella', col: ['#fffbe8', '#ffd36a', '#a8661a'], pat: ['capa', 'capb'], q: 2, twin: true, line: '서로 다른 두 거성, 하나가 쓰러지면 남은 하나가 미쳐 날뛴다' },   // 표적이 둘: boss-twin.js
  { n: '셸리악',           e: 'SHELIAK · β Lyr',  R: 48, hp: 260,  atk: 7,    hue: 196, kind: 'sheliak', col: ['#ffffff', '#bfe8ff', '#2a6aa8'], pat: ['roche', 'comet', 'collapse'], favor: ['roche'], q: 1, line: '짝별에게 제 몸을 흘려보내는 거문고자리의 쌍성' },
  { n: 'V1309 전갈자리',   e: 'V1309 SCORPII',    R: 52, hp: 560,  atk: 12,   hue: 14,  kind: 'rednova', col: ['#fff0e0', '#ffa070', '#8a1a10'], pat: ['dance', 'ejecta', 'collapse'], favor: ['dance'], q: 2, rage: 'redfire', line: '서로를 끌어안고 돌다 하나로 터진 붉은 신성' },
  // 독수리 성운(12): 둘 다 방어막을 두른다(shield: 같은 색 웜홀로 돌진해야 깨진다, shield.js)
  { n: 'NGC 6611',         e: 'NGC 6611',         R: 52, hp: 560,  atk: 12,   hue: 205, kind: 'ngc6611', col: ['#ffffff', '#c4e2ff', '#3a6ad0'], pat: ['rays', 'ring', 'crossfire', 'evap'], q: 2, shield: true, line: '독수리 성운을 밝히는 젊고 뜨거운 별 무리' },
  { n: '창조의 기둥',      e: 'PILLARS OF CREATION', R: 60, hp: 680, atk: 13,  hue: 24,  kind: 'pillars', col: ['#ffe0b8', '#ff8a3a', '#5a1a08'], pat: ['ring', 'rays', 'gasfall', 'crossfire'], favor: ['ring'], q: 3, shield: true, line: '별빛에 깎여 나가며 별을 낳는 가스 기둥' },
  // 시리우스 쌍성계(12B): 먼저 시리우스 B 가, 다음엔 시리우스 A(위 1번, at['12B'])가 나온다. 둘 다 나뉜 길 중간에 미리 나온다(eagle.js)
  { n: '시리우스 B',       e: 'SIRIUS B',         R: 36, hp: 560,  atk: 12,   hue: 208, kind: 'wdwarf', col: ['#ffffff', '#e6f3ff', '#7aa4e0'], pat: ['degen', 'pupbeam', 'comet'], favor: ['degen'], q: 2, line: '지구만 한 몸에 태양 하나를 눌러 담은 백색 왜성' }
];
/** 노드(id)에 맞춘 보스 모습: BOSSES 의 at[노드 id] 가 있으면 그 값으로 덮는다(앞 스테이지의 보스가 뒤 스테이지에 강해져서 다시 나온다) */
export const bossAt = (bi, id) => { const d = BOSSES[bi]; return d && d.at && d.at[id] ? Object.assign({}, d, d.at[id]) : d; };
/** 보스 난이도 눈금의 칸 수: G.kills(이번 판에서 지나온 보스 자리)가 보스 강도·아레나·산소 보정의 기준이다.
 * 스테이지는 node.stage 칸에서 시작해 보스마다 한 칸씩 오르고, 이 칸 수를 넘으면 무한 모드(endless.js)다 */
export const STAGE_N = 9;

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
  quake:    { n: '지축 균열', c: '#ff9a3a', cast: '지축 균열',      pow: 1.1 },   // 알데바란·파놉티콘(블랙쉽): 모든 행성을 지정하고 0.8초 뒤 행성 근처에 충격파 한 번(ops-skills.js 의 QUAKE)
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
  capa:     { n: '홍염 낙하', c: '#ffb040', cast: '거성의 홍염',    pow: 1.2 },   // 카펠라 Aa: 불꽃 아치가 걸린 행성 둘레가 크게 터지고 불바다가 남는다 (star-dance.js)
  capb:     { n: '플레어 연사', c: '#bfe0ff', cast: '플레어 연사',   pow: .8 },    // 카펠라 Ab: 기체를 겨눈 불꽃 바늘을 연달아 쏜다
  roche:    { n: '로슈 흐름', c: '#8ad8ff', cast: '로슈 흐름',      pow: 1.1 },   // 셸리악: 보스에서 행성으로 흐르는 플라스마, 끝에 강착 원반이 터진다
  evap:     { n: '광증발',   c: '#bfe4ff', cast: '광증발',         pow: 1.1 },   // NGC 6611: 양쪽 절반의 엇갈린 행성 둘레가 차례로 터진다 (eagle-zones.js)
  crossfire: { n: '교차 광선', c: '#9fd0ff', cast: '교차 광선',     pow: 1.2 },   // NGC 6611: 왼쪽·오른쪽 거울 자리를 비낀 광선
  gasfall:  { n: '기둥 붕락', c: '#ffb070', cast: '기둥 붕락',      pow: 1.2 },   // 창조의 기둥: 거울 자리를 비낀 세로 가스 기둥
  rays:     { n: '성단 광선', c: '#d8ecff', cast: '성단 광선',      pow: 1.1 },   // 독수리 성운 보스: 보스에서 필드 끝까지 뻗는 가는 광선이 왼쪽 아래·오른쪽 아래로 번갈아
  ring:     { n: '광압 고리', c: '#ffd29a', cast: '광압 고리',      pow: 1.1 },   // 독수리 성운 보스: 보스를 둘러싼 고리 조각이 안쪽부터 차례로, 왼쪽·오른쪽 반 칸 엇갈려
  degen:    { n: '축퇴압',   c: '#e6f3ff', cast: '축퇴압 고리',    pow: 1.1, of: 'ring' },        // 시리우스 B: 눌려 담긴 전자의 압력이 고리 조각으로 터진다 (광압 고리의 변형)
  pupbeam:  { n: '강아지별 광선', c: '#bfe0ff', cast: '강아지별 광선', pow: 1.2, of: 'crossfire' },   // 시리우스 B: 왼쪽·오른쪽 거울 자리를 비낀 광선 (교차 광선의 변형)
  sirrays:  { n: '천랑성 광채', c: '#cfeaff', cast: '천랑성 광채',   pow: 1.1, of: 'rays' },        // 시리우스 A: 왼쪽 아래·오른쪽 아래로 번갈아 박히는 광선 (성단 광선의 변형)
  dance:    { n: '죽음의 춤', c: '#ff8a5a', cast: '쌍성 병합',      pow: 1.3 },   // V1309 전갈자리: 두 행성이 마주 돌며 조여 들다 합쳐져 터진다
  // 변형(of): 다른 보스의 장치를 이 보스의 컨셉에 맞춘 이름·색·피해와 일부 수치(opt)로 쓴다(star-skills.js)
  hyades:   { n: '히아데스', c: '#ffb070', cast: '히아데스 돌진',  pow: 1.1, of: 'seven', opt: { n: [3, 4], r: 15, v: 460 } },   // 알데바란: 앞에 겹쳐 보이는 히아데스 성단의 큰 별들이 돌진 (일곱 자매의 변형)
  companion: { n: '동반성',  c: '#ff7a5a', cast: '동반성 조석',    pow: 1.4, of: 'tide' },     // 안타레스: 동반성 안타레스 B 가 두 행성을 끌어 부딪친다 (조석의 변형)
  orbit:    { n: '쌍성 공전', c: '#9ab8ff', cast: '쌍성 공전',      pow: 1, of: 'pinwheel', opt: { w: .5 } },   // 스피카: 서로 도는 두 별이 행성을 더 빨리 돌린다 (바람개비의 변형)
  dimming:  { n: '대감광',   c: '#b08a70', cast: '대감광 먼지',    pow: 0, keep: 5, of: 'soot', opt: { more: 1 } },   // 베텔게우스: 크게 어두워졌던 때의 먼지가 행성을 하나 더, 더 오래 덮는다 (그을음의 변형)
  accrete:  { n: '강착',     c: '#d070ff', cast: '강착 원반 흡입', pow: 1.3, of: 'stream', opt: { more: 1, spit: { n: 5, spread: .8, v: 300 } } },   // TON 618: 행성을 하나 더 삼킨다 (흡입의 변형)
  devour:   { n: '포식',     c: '#7dff7a', cast: '행성 포식',      pow: 1.1, of: 'stream', opt: { more: 0, spit: { n: 9, spread: 1.4, v: 340 } } },   // 포식성 그롬: 행성을 끌어와 삼키고 더 넓게 뱉는다 (흡입의 변형)
  retch:    { n: '게워 내기', c: '#9aff6a', cast: '게워 내기',      pow: 1, of: 'ejecta', opt: { n: [7, 8, 9] } },   // 포식성 그롬: 삼킨 덩어리를 튕겨 다니게 게워 낸다 (대분출의 변형)
  gcage:    { n: '석류석 감옥', c: '#ff5a7a', cast: '석류석 감옥',  pow: 1.2, of: 'cage' },   // 가넷 별: 결정 벽이 돌며 조여 든다 (육각 감옥의 변형)
  dustshell: { n: '먼지 껍질', c: '#d0b8ff', cast: '먼지 껍질',     pow: 1, of: 'throb', opt: { n: [2, 2, 3], gap: 1.2, v: 220, open: .75 } },   // WR 104: 바람개비가 남긴 먼지 껍질이 틈 하나씩 연달아 퍼진다 (맥동 고리의 변형)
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
/** 패턴의 장치 키: 변형(of)이면 원래 패턴, 아니면 그대로. 이름·색·피해는 변형 것을 쓴다(star-skills.js · boss-zones.js) */
export const atkBase = k => (ATK[k] && ATK[k].of) || k;
