/* 정적 데이터 — 지대: 바이옴(BIOMES)과 지대 기믹(GIM)·지대 효과(FIELD)·공용 지대 구간·행성 종류. data.js 가 다시 내보낸다 */
import { OPS_BIOMES, OPS_DEC } from './ops-data.js';   // 블랙쉽 모드의 지대·행성은 ops-data.js 에 있고 여기서 합쳐진다

/** 독 행성이 떠다니는 지대(mons)는 len 개의 행성을 지나야 첫 보스를 만난다 */
export const MONSTER_ZONE = { len: 12 };
/** 지대 전용 기믹(zone-gim.js). p 나올 확률 · from 이 순번부터. 길이는 필드 배율(fs)을 곱한다
 *  shard  얼음 조각 행성: reach 바로 앞 행성에 착지하면 이 거리 안의 조각 구름이 dur 초 동안 모인다
 *  gust   모래 돌풍 띠: h 띠 반높이 · pow 옆으로 미는 가속 · gap 띠 사이 최소 간격
 *  vent   분화구 행성: per 주기 · warn 예고 · on 분출 시간 · len 용암 줄기 길이 · half 줄기 반각 · v 튕겨 나가는 속도 배율
 *  prism  떠 있는 결정: r 크기 · off 항로에서 비켜선 거리
 *  flare  적색왜성의 충격파: per 주기 · warn 예고 · v 퍼지는 속도 · push 미는 속도 · life 수명
 *  lens   블랙홀 중력 렌즈: R 당기는 범위 · pull 가장 안쪽의 가속
 *  pole   북극성 항구의 밝음·어둠 행성(polar.js): p 일반 행성이 둘 중 하나가 될 확률 · from 이 순번부터 · dur 잔해가 모이거나 흩어지는 시간 · reach 이 거리 안의 행성만 눈앞에서 모이고 흩어진다(나머지는 바로)
 *  maze   베일 성운 미궁(maze.js): 구간마다 한 번. w 미궁 폭(필드가 이보다 좁으면 미궁 동안 넓힌다) · view 미궁 동안 화면에 담는 폭(기체를 따라 옆으로) · len 구간(보스 차례)마다 미궁 높이 · first 첫 구간은 이 순번에서 · after 보스 뒤 구간은 그 구간 처음에서 이만큼 뒤(공용 지대가 지나간 뒤)
 *         wave 본 길·곁길 굽이 사이 세로 간격 · turnR 가장 좁은 굽이 반지름(반폭 배수) · sw 본 길이 굽이마다 옆으로 옮기는 거리 범위(폭 배수, 좌우 번갈아): 폭을 다 휘젓지 않아 양옆에 곁길이 자랄 자리가 남는다 · br 구간마다 곁길 수 · blen 곁길 길이(빈 자리를 따라 자라다 막히면 더 짧다) · sub 곁길이 다른 곁길에서 갈릴 확률 · up 곁길이 위로 뻗을 확률 · step 길 따라 행성 사이 간격 · near 이보다 가까운 두 행성은 하나로
 *         hw 회랑 반폭 · wmin 서로 다른 회랑 사이 벽의 최소 두께 · gap 관문 행성·출구 행성과 미궁 사이
 *         R 행성 반지름 · dec 미궁 행성의 궤도 붕괴 배율 · air 벽에 부딪힐 때 잃는 비행 산소(초) · cd 그 뒤 다시 잃지 않는 시간 · seal 입구가 닫히는 시간
 *         star 막다른 곳에 두는 별 수 · cargo 가장 깊은 막다른 곳에 화물이 있을 확률 · bonus 출구까지 가장 짧은 길의 행성마다 점수 */
export const GIM = {
  shard: { p: .6, from: 6, reach: 520, dur: .9 },
  gust:  { p: .5, from: 5, h: 170, pow: 150, gap: 560 },
  vent:  { p: .55, from: 6, per: 3.6, warn: .95, on: .55, len: 150, half: .3, v: 1.05 },
  prism: { p: .55, from: 5, r: 22, off: [52, 88] },
  flare: { per: 3.2, warn: .8, v: 300, push: 250, life: 1.1 },
  lens:  { R: 150, pull: 430 },
  pole:  { p: .8, from: 2, dur: .45, reach: 1100 },
  maze:  { w: 1100, view: 800, len: [2200, 2700, 3200], first: 7, after: 9, wave: [300, 420], sw: [.14, .36], turnR: 1.45, br: [5, 6, 7], blen: [380, 900], sub: .35, up: .75, step: [220, 290], near: 150, hw: 92, wmin: 70, gap: 150, R: [15, 21], dec: .35, air: .9, cd: .6, seal: .7, star: 4, cargo: .5, bonus: 30 }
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
  veilneb: { n: '베일 성운', c: '#7fe8e0', sc: 1.55, skin: 'crystal', gim: 'maze', ph: [170, 196], gh: [340, 358], ah: [176, 200], mix: { n: .55, g: .25, a: .2 },
             pat: { zigzag: { w: 2.5, from: 4 }, scatter: { w: 2 } },
             look: LK('#03060c', '#120a22', [352, 60, 52], .16, ['#d8fff8', 1.1, .6], ['#5a1a3a', .36]) },
  galcenter: { n: '은하 중심', c: '#ffc890', sc: 1.6, skin: 'ember', gim: 'lens', field: 'stream', ph: [22, 46], gh: [26, 44], ah: [20, 40], mix: { n: .5, a: .25, g: .25 }, holes: 1.8,
             pat: { column: { w: 2.5, from: 4 }, cluster: { w: 2, from: 6 } },
             look: LK('#0c0602', '#2a1606', [32, 85, 56], .14, ['#ffe0b0', 1.3, 1], ['#7a3a08', .38]) },
  binary:  { n: '쌍성의 춤', c: '#ffd27a', sc: 1.45, skin: 'sea', ph: [205, 228], gh: [36, 50], ah: [210, 230], mix: { n: .6, g: .25, a: .15 },
             pat: { zigzag: { w: 2, from: 4 }, column: { w: 2, from: 6 } },
             look: LK('#04030f', '#16112e', [236, 45, 42], .08, ['#fff0c8', 1.1, .4], ['#2a2a7a', .34]) },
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
