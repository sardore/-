/* 별 조각 상점의 상품 목록. 값(가격·효과)은 전부 여기서 정한다.
 * 상품 {id, tab, slot, n, d, price, v}: tab 은 화면 탭(fx 이펙트 · ship 기체, 장비 탭은 상품이 아니라 아래 GEAR_*), slot 은 같은 칸에는 하나만 장착, v 는 효과 값.
 * 색은 전부 '페인트' 탭의 색 상품(slot 'pt')이다: 한 번 사면 기체·글로우·불꽃·꼬리(엔진 불꽃과 꼬리 잔상은 한 부위)·충전 링·열기·별빛 어디에든 칠할 수 있다(칠한 곳은 SHOP.eq 의 PAINT_TARGETS 칸).
 * 색 값 v = {h 색상, s 채도(%)} · {rb:1}(무지갯빛) · {duo:[[h,s],[h,s]]}(두 색이 비중을 바꾸며 함께 있는 그라데이션). */

export const TABS = [{ k: 'paint', n: '페인트' }, { k: 'fx', n: '이펙트' }, { k: 'gear', n: '장비' }];

/** 페인트를 칠할 수 있는 부위. k 는 SHOP.eq 의 칸 이름. 불꽃 한 칠이 엔진 불꽃·꼬리·열기를 함께 칠한다(예전 열기 부위는 불꽃으로 합쳤다) */
export const PAINT_TARGETS = [{ k: 'hull', n: '기체' }, { k: 'glowcol', n: '글로우' }, { k: 'flame', n: '불꽃' }, { k: 'chargecol', n: '충전' }, { k: 'starfx', n: '별빛' }];
export const TARGET_NAMES = Object.fromEntries(PAINT_TARGETS.map(t => [t.k, t.n]));

/** 칸(slot) 정의와 화면에 보이는 순서. note 는 칸 머리글 설명 */
export const SLOTS = [
  { k: 'glow',    tab: 'fx',   n: '기체 글로우',   note: '' },
  { k: 'trail',   tab: 'fx',   n: '꼬리 잔상',     note: '색은 페인트 탭' },
  { k: 'landshape', tab: 'fx', n: '착지 링 모양',  note: '색은 기체 색' },
  { k: 'charge',  tab: 'fx',   n: '충전 링 디자인', note: '색은 페인트 탭' },
];

/* 예전의 부품별 색 상품(글로우·불꽃·꼬리·충전 링·열기·별빛 × 8색)은 없어졌다. 가진 만큼 별 조각으로 돌려준다 (shop.js 가 불러올 때 처리) */
const OLD_PAL = ['white', 'gold', 'rose', 'cyan', 'lime', 'violet', 'ember', 'prism'];
const OLD_PRICES = {
  glowcol: [40, 50, 60, 60, 60, 60, 60, 1200], chargecol: [40, 50, 60, 60, 60, 60, 60, 900], starfx: [50, 70, 70, 70, 70, 70, 70, 1000],
  flame: [350, 400, 250, 250, 250, 300, 200, 1000], trail: [300, 400, 250, 250, 250, 300, 250, 1200], heat: [400, 500, 350, 350, 350, 400, 300, 1500]
};

export const ITEMS = {};
export const LIST = [];   // 화면 순서
function add(it) { ITEMS[it.id] = it; LIST.push(it); }

/* ---------- 강화 ----------
 * 사는 상품이 아니라 단계를 올리는 트랙. 단계가 오를수록 비용(cost)이 오르고 성공 확률(p)이 내려간다. 실패하면 별 조각만 사라지고 단계는 그대로다.
 * 상태(도달한 최고 단계 · 적용 중인 단계)와 규칙은 shop.js(upNext/upTry/upUse), 강화 창은 shop-gear-pop.js(장비 창과 같은 틀).
 * 글로우: blur [평소, 비행] 번짐 · aura 맥동 후광 세기(0 = 없음) · n 단계 이름. 0 단계가 기본(약함).
 * 예전 상품 글로우 약/중/강은 3/6/9 단계와 같은 값이다(LEGACY_GLOW 로 옮겨 준다) */
export const GLOW_LEVELS = [
  { n: '기본',        blur: [4, 6],   aura: 0 },
  { n: '희미한 빛',   blur: [6, 9],   aura: 0,    cost: 60,   p: 1 },
  { n: '은은한 빛',   blur: [9, 14],  aura: 0,    cost: 100,  p: .95 },
  { n: '맑은 빛',     blur: [12, 20], aura: 0,    cost: 160,  p: .9 },
  { n: '환한 빛',     blur: [14, 24], aura: 0,    cost: 240,  p: .8 },
  { n: '선명한 빛',   blur: [17, 28], aura: 0,    cost: 340,  p: .7 },
  { n: '짙은 빛',     blur: [19, 32], aura: 0,    cost: 480,  p: .6 },
  { n: '눈부신 빛',   blur: [22, 37], aura: 0,    cost: 660,  p: .5 },
  { n: '후광',        blur: [25, 42], aura: .6,   cost: 900,  p: .4 },
  { n: '찬란한 후광', blur: [29, 48], aura: 1,    cost: 1200, p: .32 },
  { n: '태양',        blur: [33, 55], aura: 1.35, cost: 1600, p: .25 }
];
/** 강화 트랙 목록. 상점 목록에는 up 이 붙은 행 하나로 보인다 */
export const UPGRADES = { glow: { k: 'glow', n: '글로우', levels: GLOW_LEVELS } };
add({ id: 'up_glow', tab: 'fx', slot: 'glow', up: 'glow', n: '기체 글로우', d: '' });
/** 예전 글로우 상품 → 그 값과 같은 강화 단계 */
export const LEGACY_GLOW = { glow1: 3, glow2: 6, glow3: 9 };

add({ id: 'trail_dust', tab: 'fx', slot: 'trail', n: '별가루 꼬리', d: '반짝이는 별가루가 흩날린다', price: 1000, v: { style: 'dust' } });
add({ id: 'trail_ghost', tab: 'fx', slot: 'trail', n: '잔상 분신', d: '비행 중 기체의 잔상이 겹겹이 남는다', price: 1500, v: { style: 'ghost' } });
/* 꼬리 모양 상품: 그림은 draw-fx2.js drawTrail2 */
[['ribbon', '리본 꼬리', '넓은 리본이 꼬이며 나부낀다', 700], ['bolt', '번개 꼬리', '지그재그 번개가 튄다', 800], ['comet', '혜성 꼬리', '굵은 머리 뒤로 얼음 조각이 흩어진다', 900],
  ['note', '음표 꼬리', '음표가 떠올라 흩어진다', 1100], ['glitch', '글리치 꼬리', '깨진 화소와 색 어긋남이 남는다', 1500],
  ['petal', '꽃잎 꼬리', '꽃잎이 팔랑이며 흩날린다', 700], ['aurora', '오로라 꼬리', '꼬리 위로 오로라 커튼이 일렁인다', 1300],
  ['tetris', '테트리스 꼬리', '빛의 블록이 맞물린다 · 로비·항해·보스전 전용 음악', 2400],
  ['galaxy', '은하수 꼬리', '별이 흐르는 은하가 기체를 따라오고, 머리에는 금빛 나선이 돈다', 3000]]
  .forEach(([id, n, d, price]) => add({ id: 'trail_' + id, tab: 'fx', slot: 'trail', n, d, price, v: { style: id } }));

/* 충전 링 디자인: 그림은 charge-fx.js */
[['hex', '육각 응축', '돌며 오므라드는 육각형', 600], ['clock', '시계 눈금', '눈금이 차례로 켜진다', 700], ['sonar', '소나 파문', '바깥에서 안으로 파문이 모인다', 800],
  ['star', '별 문장', '돌며 모이는 오각별', 900], ['orbit', '위성 궤도', '점 여섯 개가 안쪽으로 감겨 든다', 900], ['rune', '룬 링', '반대로 도는 점선 이중 링', 1200], ['petals', '연꽃', '꽃잎이 오므라든다', 1200]]
  .forEach(([id, n, d, price]) => add({ id: 'charge_' + id, tab: 'fx', slot: 'charge', n: '충전 링: ' + n, d, price, v: { style: id } }));

/* 착지 링 모양: 그림은 land-fx.js */
[['hex', '육각', '육각형으로 번진다', 600], ['diamond', '마름모', '마름모로 번진다', 600], ['tri', '삼각', '삼각형으로 번진다', 700], ['cross', '십자 섬광', '네 갈래 십자로 번진다', 800],
  ['star', '오각별', '오각별로 번진다', 900], ['gear', '톱니', '톱니바퀴 모양으로 번진다', 1000], ['flower', '꽃잎', '여덟 꽃잎으로 번진다', 1200],
  ['oct', '팔각', '팔각형으로 번진다', 600], ['clover', '네잎', '네잎 클로버로 번진다', 700], ['burst', '팔방 섬광', '여덟 갈래 섬광이 터진다', 850], ['sun', '태양 광륜', '열여섯 햇살이 겹겹이 번진다', 1500]]
  .forEach(([id, n, d, price]) => add({ id: 'landshape_' + id, tab: 'fx', slot: 'landshape', n: '착지 링: ' + n, d, price, v: { style: id } }));
/* 기간 한정 장식: until(현지 날짜)까지 이펙트 탭 맨 위에서 공짜로 받는다(daily.js cosGift). 값이 없고 희귀도 g 를 직접 적는다. 상자·티켓·합성에는 나오지 않고 재료로도 쓰이지 않는다 */
add({ id: 'landshape_xmas', tab: 'fx', slot: 'landshape', n: '착지 링: 크리스마스', d: '리스와 눈꽃이 번지고 눈이 흩날린다', g: 4, until: '2026-12-26', v: { style: 'xmas' } });
add({ id: 'landshape_newyear', tab: 'fx', slot: 'landshape', n: '착지 링: 새해', d: '금빛 시계가 자정을 가리키면 불꽃이 터진다', g: 4, until: '2027-01-02', v: { style: 'newyear' } });
/** 없어진 상품 → 돌려줄 별 조각. 예전 '착지 링 색'(land_*)과 부품별 색 상품 전부 */
export const LEGACY_REFUND = {};
OLD_PAL.forEach((id, i) => {
  LEGACY_REFUND['land_' + id] = [40, 50, 60, 60, 60, 60, 60, 900][i];
  for (const slot in OLD_PRICES) LEGACY_REFUND[slot + '_' + id] = OLD_PRICES[slot][i];
});
/** 예전 기체 도색 → 같은 색의 페인트 (돌려주지 않고 그대로 바꿔 준다) */
export const LEGACY_PAINT = { paint_crimson: 'pt_crimson', paint_amber: 'pt_amber', paint_emerald: 'pt_emerald', paint_amethyst: 'pt_violet', paint_pink: 'pt_rose', paint_gold: 'pt_gold' };

/* ---------- 페인트 ----------
 * 색 하나가 상품 하나. 한 번 사면 모든 부위(PAINT_TARGETS)에 칠할 수 있다. 부위마다 다른 색을 칠해도 된다.
 * 다색(duo): 두 색이 한 부위에 함께 있고, 두 색의 비중(cos.js 의 duoW)이 시간에 따라 천천히 오르내린다 — 한 색으로 바뀌어 버리지 않는다 */
const SOLID = [ // [id, 이름, 색상, 채도, 값(희귀도를 정하는 원래 가격. 실제 판매가는 희귀도별 PAINT_PRICE)]
  ['white', '순백', 0, 0, 150], ['crimson', '진홍', 6, 100, 100], ['amber', '호박', 30, 100, 100], ['gold', '황금', 46, 100, 150], ['lime', '라임', 100, 95, 120],
  ['emerald', '에메랄드', 140, 100, 120], ['cyan', '청록', 185, 100, 120], ['sky', '하늘', 205, 100, 120], ['violet', '보라', 275, 95, 120], ['rose', '장미', 340, 95, 120]
];
const DUO = [ // [id, 이름, 설명, 색 A [색상, 채도], 색 B, 값]
  ['ocean', '오션', '노랑과 하늘색이 함께 일렁인다', [50, 100], [195, 100], 800],
  ['sunset', '노을', '주황과 보라가 번갈아 짙어진다', [18, 100], [292, 85], 800],
  ['aurora', '오로라', '초록과 보랏빛이 겹쳐 흐른다', [150, 100], [268, 95], 900],
  ['fireice', '빙염', '붉은 불과 푸른 얼음이 맞선다', [8, 100], [195, 100], 900],
  ['neon', '네온', '핑크와 시안이 번쩍인다', [320, 100], [180, 100], 900],
  ['forest', '숲', '라임과 청록이 우거진다', [98, 95], [172, 95], 700],
  ['galaxy', '은하', '남색과 자홍이 소용돌이친다', [238, 95], [305, 95], 800],
  ['champagne', '샴페인', '황금빛과 순백이 어우러진다', [46, 100], [0, 0], 1000]
];
SOLID.forEach(([id, n, h, sat, val]) => add({ id: 'pt_' + id, tab: 'paint', slot: 'pt', grp: '단색', n, d: '', val, v: { h, s: sat } }));
add({ id: 'pt_prism', tab: 'paint', slot: 'pt', grp: '무지개', n: '프리즘', d: '무지갯빛으로 계속 변한다', val: 1500, v: { rb: 1 } });
DUO.forEach(([id, n, d, A, B, val]) => add({ id: 'pt_' + id, tab: 'paint', slot: 'pt', grp: '다색', n, d, val, v: { duo: [A, B] } }));
export const PAINT_GROUPS = [{ k: '단색', n: '단색 페인트', note: '한 통으로 부위 하나를 칠한다 (소모품)' }, { k: '다색', n: '다색 페인트 (그라데이션)', note: '두 색이 함께 있으면서 비중이 천천히 바뀐다' }, { k: '무지개', n: '무지개 페인트', note: '모든 색으로 계속 변한다' }];

/* 기체별 전용 장식(Lv4 기체, 그림·입자는 decor.js)은 상품이 아니라 그 기체의 기본 모습이다. 예전에 산 것은 산 값만큼 별 조각으로 돌려준다 */
Object.assign(LEGACY_REFUND, { dc_gol: 2500, dc_dre: 2000, dc_jug: 1800, dc_ph: 2200, dc_tem: 2000, dc_cit: 1800, dc_aeg: 2000, dc_ark: 1800, dc_lei: 1800, dc_ast: 2200, dc_wor: 2400, dc_gha: 2400 });

/* ---------- 장식의 희귀도 · 장식 상자 · 합성 ----------
 * 장식(이펙트·페인트)은 단계가 없고 희귀도만 있다. 희귀도는 가격표(페인트는 원래 값 val)에서 정한다(COS_TIER 이하면 그 칸): 일반 ~600 · 우수 ~700 · 희귀 ~900 · 영웅 ~1200 · 전설 ~2400 · 신화 그 위.
 * 신화는 장비처럼 상자·티켓으로는 나오지 않고, 전설 여분 셋을 합성해야만 나온다(상자 가중치 w 의 마지막 칸 0 · 티켓은 COS_TK_TOP 까지).
 * 이펙트 상자(COS_BOX)와 합성은 이펙트만 다룬다(페인트는 상점에서 통으로 산다).
 * 이름·색은 장비 등급(GEAR_GRADES)과 같다. 장식 상자(COS_BOX)에서 무작위로 나오고, 이미 가진 장식은 여분으로 쌓인다.
 * 같은 희귀도의 여분 COS_MERGE 개를 합치면 한 단계 위 희귀도의 다른 장식 하나가 된다(shop.js cosMerge) */
export const COS_TIER = [600, 700, 900, 1200, 2400];
export const COS_TOP = COS_TIER.length;   // 신화
export const COS_TK_TOP = COS_TOP - 1;   // 티켓으로 오를 수 있는 끝(전설)
export const COS_MERGE = 3;
for (const it of LIST) { const v = it.val != null ? it.val : it.price; if (v != null) it.g = COS_TIER.filter(p => v > p).length; }
/* 페인트는 소모품: 가방에 통으로 쌓이고 부위 하나를 칠할 때마다 한 통을 쓴다(칠한 색은 부위에 남는다). 희귀도는 원래 값(val)으로, 한 통 값은 희귀도로 정한다 */
export const PAINT_PRICE = [30, 80, 140, 240, 400];
export const isPaint = it => it.slot === 'pt';
for (const it of LIST) if (isPaint(it)) it.price = PAINT_PRICE[it.g];
/** 희귀도별 장식 목록 (상자·합성이 뽑는 곳) */
export const COS_POOL = COS_TIER.concat(0).map((_, gi) => LIST.filter(it => it.g === gi && it.tab === 'fx' && !it.until));   // 상자·합성은 이펙트만(기간 한정 제외)
/** 목록에 쓰는 짧은 이름 ('충전 링: 육각 응축' → '육각 응축') */
export const cosShort = it => it.n.split(': ').pop();
export const COS_BOX = { k: 'deco', cos: true, n: '이펙트 상자', d: '꼬리 · 착지 링 · 충전 링', price: 120, ten: 1080, w: [45, 28, 17, 8, 2, 0], c: '#4a3566', band: '#ff8ad8' };
export const COS_BOX_HI = { k: 'deco_hi', cos: true, n: '고급 이펙트 상자', d: '희귀 이상 확정', price: 450, ten: 4050, w: [0, 0, 62, 30, 8, 0], c: '#17171f', band: '#b48cff' };
export const COS_BOXES = [COS_BOX, COS_BOX_HI];
/* 이펙트 티켓(직접 골라 사기 대신): 희귀도가 있는 교환권. 쓰면 강화 기회 TICKET_TRIES 번 — 성공하면 한 희귀도 위(실패해도 내려가지 않음, 전설까지) —
 * 뒤에(또는 언제든 멈추고) 그 희귀도의 이펙트 중 원하는 것 하나를 고른다. 진행 중인 티켓은 저장된다(shop.js SHOP.tkRun) */
export const TICKETS = [{ g: 0, price: 200 }, { g: 1, price: 350 }, { g: 2, price: 600 }, { g: 3, price: 1000 }];
export const TICKET_TRIES = 4, TICKET_P = [.45, .35, .22, .1];   // 희귀도 g → g+1 성공 확률
/** 디자인 요소마다 미리보기 둘레에 놓이는 기기: n 기기 이름 · art 그림(cos-art.js). 이펙트 칸(SLOTS)과 페인트 부위(PAINT_TARGETS)가 같이 쓴다 */
export const DEVICES = {
  glow: { n: '발광기', art: 'lamp' }, glowcol: { n: '발광기', art: 'lamp' },
  trail: { n: '꼬리 방출기', art: 'nozzle' }, landshape: { n: '착지 링 발생기', art: 'pad' },
  charge: { n: '충전 시계', art: 'clock' }, chargecol: { n: '충전 시계', art: 'clock' },
  hull: { n: '도색 분무기', art: 'spray' }, flame: { n: '버너', art: 'burner' }, starfx: { n: '별빛 수집기', art: 'star' }
};

/* ---------- 장비 (영구, 시작 능력치) ----------
 * 칸 7개에 하나씩 장착한다. 장비 하나 = {id, s 칸, k 종류(칸마다 3종, 위성은 8종), g 등급 0~5, lv 단계, sub 부가능력 [{k, v}]}.
 * 위성 칸(sat)은 주 능력치 대신 기능이 있다: 기체 둘레를 돌며 종류마다 다른 일을 하고, 세기(gearBonus, top 100)는 등급·단계로 오른다(SAT · sat.js)
 * 주 능력치는 칸이 정하고 등급·단계로 오른다(gearBonus). 일반·우수는 주 능력치만, 희귀 1 · 영웅 2 · 전설 3 · 신화 4 개의 부가능력이 붙는다(첫 번째는 종류의 고유 능력).
 * 보스를 잡으면 떨어지고(GEAR_DROP), 상점의 보급 상자(GEAR_BOXES)로도 얻는다. 같은 칸·같은 등급 GEAR_MERGE 개를 합치면 다음 등급 하나가 된다(신화는 전설 셋을 합쳐야만 나온다). 점수 배율은 없다(별 수입이 곧 점수라 복리가 된다) */
export const GEAR_SLOTS = [
  { k: 'engine', n: '엔진',      stat: 'spd',   top: 20, c: '#8affc8', kinds: [{ n: '이온 추진기', sig: 'decay' }, { n: '플라즈마 분사기', sig: 'ram' }, { n: '워프 드라이브', sig: 'grav' }] },
  { k: 'ram',    n: '충각',      stat: 'ram',   top: 60, c: '#ff6a6a', kinds: [{ n: '강철 충각', sig: 'guard' }, { n: '결정 송곳', sig: 'spd' }, { n: '중력 망치', sig: 'grav' }] },
  { k: 'coil',   n: '중력 코일', stat: 'grav',  top: 40, c: '#7dd3ff', kinds: [{ n: '자석 코일', sig: 'shard' }, { n: '쌍성 코일', sig: 'o2' }, { n: '특이점 코일', sig: 'ram' }] },
  { k: 'gyro',   n: '자이로',    stat: 'decay', top: 40, c: '#9dffb0', kinds: [{ n: '기계식 자이로', sig: 'guard' }, { n: '광학 자이로', sig: 'grav' }, { n: '양자 자이로', sig: 'spd' }] },
  { k: 'tank',   n: '산소 탱크', stat: 'o2',    top: 40, c: '#b8a8ff', kinds: [{ n: '압축 탱크', sig: 'spd' }, { n: '재순환기', sig: 'decay' }, { n: '생명 유지 장치', sig: 'guard' }] },
  { k: 'module', n: '비상 모듈', stat: 'o2',    top: 20, c: '#ff9d7a', shield: [0, 0, 1, 1, 2, 3], kinds: [{ n: '비상 추진기', sig: 'spd' }, { n: '보호막 발생기', sig: 'guard' }, { n: '탈출 포드', sig: 'decay' }] },   // 산소 몫은 탱크의 절반, 희귀부터 비상 추진기
  { k: 'sat',    n: '위성',      stat: 'sat',   top: 100, c: '#ffd08a', sat: true, kinds: [{ n: '수집 드론', sig: 'grav', fn: 'grab' }, { n: '방패 위성', sig: 'guard', fn: 'aegis' }, { n: '포탑 위성', sig: 'ram', fn: 'zap' }, { n: '탐사 위성', sig: 'spd', fn: 'scout' }, { n: '산소 위성', sig: 'o2', fn: 'air' }, { n: '채굴 위성', sig: 'shard', fn: 'mine' }, { n: '렌즈 위성', sig: 'grav', fn: 'lens' }, { n: '닻 위성', sig: 'decay', fn: 'anchor' }] }   // 동료 위성: 그림 gear-art.js ART.sat · 기능 sat.js

];
/** 부가능력: 이름 · 등급별 값(희귀·영웅·전설·신화, %p 또는 %). 단계로는 오르지 않고 합성하면 새 등급 값이 된다 */
export const GEAR_SUBS = {
  spd:   { n: '속도',            v: [3, 5, 8, 12] },
  ram:   { n: '충돌',            v: [6, 10, 16, 24] },
  grav:  { n: '인력',            v: [5, 8, 12, 18] },
  decay: { n: '궤도',            v: [5, 8, 12, 18] },
  o2:    { n: '산소',            v: [5, 8, 12, 18] },
  guard: { n: '보스 공격 피해 감소', v: [4, 6, 10, 14], pct: 1 },
  shard: { n: '별 조각 획득',      v: [5, 8, 12, 18], pct: 1 }
};
/** 등급별 부가능력 수 */
export const SUB_N = [0, 0, 1, 2, 3, 4];
/** 등급: 이름 · 색 · 효과 배율 · 최대 단계 */
export const GEAR_GRADES = [
  { n: '일반', c: '#c9cfdb', k: .15, cap: 10 },
  { n: '우수', c: '#7ee08a', k: .3,  cap: 20 },
  { n: '희귀', c: '#6ab8ff', k: .5,  cap: 30 },
  { n: '영웅', c: '#c78bff', k: .75, cap: 40 },
  { n: '전설', c: '#ffaa4a', k: 1,   cap: 50 },
  { n: '신화', c: '#ff5c8a', k: 1.3, cap: 60 }   // 상자·보스로는 나오지 않고 전설 셋을 합쳐야 한다. 60단계는 50단계 기준을 넘어 주 능력치가 1.1배까지 간다
];
export const GEAR_LV_TOP = 50;
/** 합성에 드는 같은 칸·같은 등급 장비 수(등급 g → g+1). 등급이 오를수록 많고, 전설 → 신화만 셋.
 *  일반 1개 값으로 치면 우수 3 · 희귀 12 · 영웅 60 · 전설 360 이라 상자 효율(일반 환산 ÷ 가격)이 보급 .031 < 고급 .047 < 전설 .055 로 비싼 상자일수록 좋다 */
export const GEAR_MERGE = [3, 4, 5, 6, 3];
/** 동료 위성의 기능 세기. v: 위성 세기(gearBonus('sat', …), 일반 1단계 8 → 신화 60단계 143) */
export const SAT = {
  orbit: 30, spin: 1.9,                              // 기체에서의 거리(fs 배) · 도는 각속도
  grab: v => 10 + v * .14,                           // 수집 드론: 위성이 닿은 별을 대신 줍는 반경(px, fs 배)
  aegis: v => Math.max(8, Math.round(40 - v * .22)), // 방패 위성: 보스 공격 1회를 막고 다시 충전되는 시간(초)
  zap: { gap: 2, dmg: v => Math.round(1 + v * .05) }, // 포탑 위성: 보스전에서 몇 초마다 · 레이저 피해
  scout: v => Math.round(v * .8),                    // 탐사 위성: 화물 캡슐 출현 확률 +%
  air: v => Math.round(v * .3) / 100,                // 산소 위성: 보스전 산소 초당 +초
  mine: v => Math.round(v * .15),                    // 채굴 위성: 별 조각 획득 +%
  lens: v => Math.round(v * .3),                     // 렌즈 위성: 별 하나의 점수 +%
  anchor: v => Math.round(v * .25)                   // 닻 위성: 궤도 능력치 +%p(자이로처럼 능력치로 더한다)
};
/** 위성 기능 한 줄. short 면 장비 칸 옆에 들어가는 짧은 글 */
export const satText = (fn, v, short) => ({
  grab: short ? '수집 반경 ' + Math.round(SAT.grab(v)) : '닿은 별을 대신 줍는다 · 반경 ' + Math.round(SAT.grab(v)),
  aegis: short ? '방어 ' + SAT.aegis(v) + '초' : '보스 공격 1회 막음 · ' + SAT.aegis(v) + '초마다',
  zap: short ? '레이저 ' + SAT.zap.dmg(v) : '보스에게 레이저 ' + SAT.zap.dmg(v) + ' · ' + SAT.zap.gap + '초마다',
  scout: short ? '화물 +' + SAT.scout(v) + '%' : '화물 캡슐 출현 +' + SAT.scout(v) + '%',
  air: short ? '산소 +' + SAT.air(v) + '/초' : '보스전 산소 초당 +' + SAT.air(v) + '초',
  mine: short ? '조각 +' + SAT.mine(v) + '%' : '별 조각 획득 +' + SAT.mine(v) + '%',
  lens: short ? '별 점수 +' + SAT.lens(v) + '%' : '별 하나의 점수 +' + SAT.lens(v) + '%',
  anchor: short ? '궤도 +' + SAT.anchor(v) : '궤도 +' + SAT.anchor(v) + '%p'
})[fn];
export const gearSlot = s => GEAR_SLOTS.find(q => q.k === s);
/** 장비 이름: 종류 이름 (희귀 워프 드라이브는 등급 색으로 구분한다) */
export const gearName = it => gearSlot(it.s).kinds[it.k | 0].n;
/** 등급을 붙인 이름 (보상창·안내 문구) */
export const gearFull = it => GEAR_GRADES[it.g].n + ' ' + gearName(it);
/** 주 능력치(%p, 정수): 칸의 최대치(top) × 등급 배율 × 단계(1단계 절반 → 50단계 전부) */
export const gearBonus = (s, g, lv) => Math.max(1, Math.round(gearSlot(s).top * GEAR_GRADES[g].k * (.5 + .5 * lv / GEAR_LV_TOP)));
/** lv → lv+1 강화 비용(별 조각) */
export const gearLvCost = lv => 10 * lv;
/** 보스를 잡으면 이 확률로 장비가 떨어진다. 스테이지의 마지막 보스는 반드시. 등급 가중치(GEAR_DROP_W)는 보급 상자보다 낮다: 좋은 장비는 상자로 얻는다 */
export const GEAR_DROP = .25;
export const GEAR_DROP_W = [70, 24, 5, 1, 0, 0];
/** 보급 상자. w: 등급 가중치(일반·우수·희귀·영웅·전설·신화). 높은 등급은 상자 등급으로 얻는다. ten: 10개 한 번에 열 때 가격(1개 값 ×9).
 *  free: 무료 열기(하루 1회 + 화물 캡슐, daily.js freeBoxes·claimFreeBox)를 받는 상자(그 밖의 무료는 FREE_GIFTS) · sat: 위성이 나올 확률(없으면 칸 일곱 중 무작위) */
const BASIC_W = [55, 30, 12, 3, 0, 0];
export const GEAR_BOXES = [
  { k: 'basic', n: '보급 상자', d: '일반~영웅',                  price: 150,  ten: 1350,  w: BASIC_W, free: true,               c: '#8e99ab', band: '#ffd23a' },
  { k: 'adv',   n: '고급 상자', d: '희귀 이상 확정',              price: 1200, ten: 10800, w: [0, 0, 58, 34, 8, 0],    c: '#4f7fc8', band: '#9fd8ff' },
  { k: 'myth',  n: '전설 상자', d: '영웅 이상 확정 · 전설 35%',     price: 3000, ten: 27000, w: [0, 0, 0, 65, 35, 0],    c: '#55348c', band: '#ffaa4a' },
  { k: 'sat',   n: '위성 상자', d: '위성이 70% 확률로 나온다',      price: 600,  ten: 5400,  w: [30, 34, 24, 10, 2, 0], sat: .7, c: '#1f3c5c', band: '#7df0ff' }
];
/** 기간 한정 무료 열기: 그날(현지 날짜 'y-m-d') 하루만, 계정마다 한 번. 하루 1회·화물 캡슐과 같은 무료 단추로 연다(daily.js freeBoxes·claimFreeBox) */
export const FREE_GIFTS = [{ id: 'sat-2026-12-16', box: 'sat', day: '2026-12-16' }];   // 위성 상자 출시 기념
/** 출석 보상(daily.js): 하루 한 번, 칸 차례대로. 7칸을 다 받으면 1일째로 돌아간다. shards 별 조각 · box 보급 상자(GEAR_BOXES 의 k) 하나를 연다 */
export const DAILY = [{ shards: 100 }, { shards: 150 }, { box: 'basic' }, { shards: 200 }, { shards: 250 }, { firstCos: 'trail_tetris', shards: 300 }, { box: 'adv' }];
/** 가방 크기: 넘치게 얻은 장비는 등급 값(GEAR_SALVAGE)의 별 조각으로 바뀐다 */
export const GEAR_BAG = 60;
export const GEAR_SALVAGE = [20, 60, 180, 540, 1600, 4800];
/** 예전 초기 스펙(능력치마다 5단계, 비상 추진기 1개)은 장비로 바뀌었다. 산 값만큼 별 조각으로 돌려준다 (shop.js restore) */
export const LEGACY_SPEC_PRICE = [300, 600, 1200, 2400, 4800], LEGACY_SHIELD_PRICE = 5000;

/** 별 점수 중 별 조각으로 바뀌는 비율 */
export const SHARD_RATE = .5;   // 별 점수 2 = 별 조각 1 (shop.js settleRun)
