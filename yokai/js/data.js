// 숫자는 전부 여기. 거리 단위는 도트, 시간은 초.
export const FW = 176, WALL = 270, HX0 = 10, HX1 = 166; // 들판 너비, 요괴가 성벽에 닿는 높이, 닌자가 다니는 범위
export const HERO = { hp: 100, dmg: 4, rate: 0.2, speed: 230, bullet: 360, y: 294 };
export const MOB = { // hp, 속도, 성벽 피해, 금화
  slime: { n: '물방울', hp: 11, spd: 17, dmg: 4, coin: 2 },
  mouse: { n: '쥐 떼', hp: 5, spd: 36, dmg: 2, coin: 1, r: 6 },
  bat: { n: '박쥐', hp: 8, spd: 27, dmg: 3, coin: 2, fly: 1 },
  lantern: { n: '폭탄 등불', hp: 14, spd: 21, dmg: 15, coin: 3, t: '터지면 옆 요괴까지 휩쓴다' },
  flam: { n: '도깨비불', hp: 17, spd: 22, dmg: 5, coin: 4, fly: 1, t: '멈춰 서서 불덩이를 던진다. 불덩이는 쏴서 끌 수 있다' },
  turtle: { n: '자라', hp: 30, spd: 12, dmg: 8, coin: 4, armor: 3, t: '등딱지가 약한 표창을 튕겨 낸다' },
  mole: { n: '두더지', hp: 22, spd: 24, dmg: 6, coin: 4, t: '땅속으로 다가와 성벽 앞에서 나온다' },
  slimeL: { n: '큰 물방울', hp: 34, spd: 14, dmg: 7, coin: 3, r: 17, t: '쓰러지면 셋으로 갈라진다' },
  owl: { n: '올빼미', hp: 20, spd: 20, dmg: 8, coin: 5, fly: 1, t: '맴돌다가 곧장 내리꽂는다' },
  mush: { n: '홀씨 버섯', hp: 52, spd: 11, dmg: 8, coin: 6, t: '둘레의 요괴를 낫게 한다' },
  beast: { n: '외눈 도깨비', hp: 150, spd: 13, dmg: 16, coin: 12, r: 16, t: '크고 질기다' },
};
export const BOSS = {
  frog: { n: '왕개구리', hp: 800, coin: 60, r: 15 }, tanuki: { n: '금너구리', hp: 4500, coin: 90, r: 20 },
  tengu: { n: '푸른 텐구', hp: 11500, coin: 130, r: 20 }, dragon: { n: '녹룡', hp: 30000, coin: 300, r: 16 },
};
// 한 웨이브 = [요괴, 수, 간격, 시작, 대형]. 대형: r 흩어짐, c 한 줄로, v 기러기, l 가로줄
export const WAVES = [
  [['slime', 14, 1.07, 0, 'r'], ['slime', 5, 0, 15, 'l']],
  [['slime', 14, 1.21, 0, 'r'], ['mouse', 10, 0.25, 6, 'c'], ['mouse', 10, 0.25, 14, 'c']],
  [['bat', 7, 0, 1, 'v'], ['slime', 14, 1.07, 4, 'r'], ['bat', 7, 0, 14, 'v']],
  [['slime', 5, 0, 0, 'l'], ['lantern', 1, 0, 1, 'r'], ['slime', 5, 0, 7, 'l'], ['lantern', 3, 1.43, 8, 'r'], ['mouse', 14, 0.21, 14, 'c'], ['slime', 11, 0.64, 17, 'r'], ['lantern', 4, 1.43, 18, 'r']],
  [['BOSS', 'frog']],
  [['flam', 4, 1.79, 0, 'r'], ['slime', 14, 1.14, 2, 'r'], ['flam', 6, 1.43, 13, 'r'], ['mouse', 14, 0.21, 18, 'c']],
  [['turtle', 6, 2.14, 0, 'r'], ['mouse', 13, 0.21, 5, 'c'], ['mouse', 13, 0.21, 11, 'c'], ['turtle', 5, 0, 17, 'l'], ['bat', 7, 0, 21, 'v']],
  [['mole', 7, 1.29, 0, 'r'], ['slime', 11, 1.14, 3, 'r'], ['mole', 10, 0.86, 14, 'r'], ['bat', 7, 0, 20, 'v']],
  [['slimeL', 5, 3, 0, 'r'], ['flam', 7, 2.14, 4, 'r'], ['lantern', 7, 1.71, 8, 'r'], ['slimeL', 4, 2, 19, 'r'], ['mouse', 17, 0.18, 22, 'c']],
  [['BOSS', 'tanuki']],
  [['owl', 7, 1, 0, 'r'], ['turtle', 7, 1.71, 3, 'r'], ['owl', 8, 0.79, 15, 'r'], ['slime', 7, 0, 20, 'l'], ['slime', 7, 0, 23, 'l']],
  [['mush', 3, 4, 0, 'r'], ['slime', 20, 0.71, 1, 'r'], ['lantern', 8, 1.43, 8, 'r'], ['mouse', 20, 0.16, 16, 'c'], ['mush', 2, 2, 17, 'r'], ['mouse', 20, 0.16, 22, 'c']],
  [['mole', 11, 0.93, 0, 'r'], ['flam', 8, 1.43, 4, 'r'], ['bat', 9, 0, 9, 'v'], ['mole', 11, 0.64, 17, 'r'], ['bat', 9, 0, 21, 'v'], ['flam', 6, 0.71, 22, 'r']],
  [['beast', 2, 6, 0, 'r'], ['slimeL', 7, 2.4, 3, 'r'], ['owl', 11, 1.14, 10, 'r'], ['beast', 2, 5, 19, 'r'], ['mouse', 20, 0.16, 24, 'c']],
  [['BOSS', 'tengu']],
  [['turtle', 7, 0, 0, 'l'], ['flam', 11, 1.43, 3, 'r'], ['mouse', 22, 0.14, 9, 'c'], ['turtle', 7, 0, 16, 'l'], ['lantern', 10, 1, 17, 'r'], ['mouse', 22, 0.14, 24, 'c']],
  [['beast', 3, 4, 0, 'r'], ['mole', 14, 1, 3, 'r'], ['mush', 3, 3, 8, 'r'], ['mole', 14, 0.64, 18, 'r'], ['beast', 2, 3, 22, 'r']],
  [['owl', 13, 0.64, 0, 'r'], ['flam', 10, 1.29, 4, 'r'], ['bat', 11, 0, 10, 'v'], ['owl', 14, 0.5, 16, 'r'], ['bat', 11, 0, 20, 'v'], ['mush', 4, 1.5, 21, 'r'], ['slimeL', 7, 1, 23, 'r']],
  [['beast', 4, 4, 0, 'r'], ['turtle', 7, 0, 5, 'l'], ['lantern', 11, 1.07, 8, 'r'], ['owl', 11, 0.71, 14, 'r'], ['mole', 13, 0.57, 20, 'r'], ['mouse', 28, 0.13, 24, 'c'], ['beast', 3, 2, 26, 'r']],
  [['BOSS', 'dragon']],
];
export const LAND = ['벚꽃 고개', '단풍 들판', '눈 덮인 길', '저주받은 숲'];
export const hpScale = w => (1 + 0.18 * (w - 1) + 0.038 * (w - 1) ** 2) * (w > 20 ? 1.12 ** (w - 20) : 1);

export const CARD = { // max, 설명은 지금 단계 → 다음 단계
  dmg: { n: '날 갈기', ic: 'i_katana', max: 8, d: l => `표창 공격력 +${30 * l}%` },
  rate: { n: '빠른 손', ic: 'i_kunai', max: 6, d: l => `던지는 속도 +${20 * l}%` },
  multi: { n: '갈래 표창', ic: 'i_arrow', max: 4, d: l => `한 번에 ${l + 1}개를 던진다 (한 개당 피해 ${[85, 75, 68, 62][l - 1]}%)` },
  pierce: { n: '꿰뚫기', ic: 'i_feather', max: 3, d: l => `요괴 ${l}마리를 더 꿰뚫는다` },
  crit: { n: '급소', ic: 'i_dice', max: 4, d: l => `${10 * l}% 확률로 피해 2.5배` },
  boom: { n: '폭약 표창', ic: 'i_bomb', max: 3, d: l => `${[7, 5, 4][l - 1]}번째 표창마다 터진다` },
  frost: { n: '서리 표창', ic: 'i_ice', max: 3, d: l => `맞은 요괴가 ${[20, 32, 44][l - 1]}% 느려진다` },
  chain: { n: '튕기는 표창', ic: 'i_shuriken', max: 3, d: l => `맞힌 뒤 옆 요괴에게 ${l}번 튄다 (피해 50%)` },
  home: { n: '바람 읽기', ic: 'i_plant', max: 2, d: l => `표창이 요괴 쪽으로 ${l > 1 ? '크게' : '살짝'} 휜다` },
  scroll: { n: '두루마리 수련', ic: 'i_scroll', max: 4, d: l => `두루마리 재사용 ${15 * l}% 빨라짐, 위력 +${25 * l}%` },
  ally: { n: '동료 훈련', ic: 'i_book', max: 5, d: l => `동료 공격력 +${30 * l}%` },
  gold: { n: '돈 냄새', ic: 'i_bag', max: 3, d: l => `금화 +${20 * l}%` },
  wall: { n: '성벽 보강', ic: 'i_hammer', max: 99, d: () => '성벽 최대 체력 +25, 바로 40 회복' },
};
export const SKILL = [
  { id: 'fire', n: '화염', ic: 'i_fire', cd: 16, from: 1, t: '닌자 앞 세로줄을 불태운다' },
  { id: 'ice', n: '얼음', ic: 'i_ice', cd: 24, from: 6, t: '모든 요괴를 3초 얼린다' },
  { id: 'bolt', n: '번개', ic: 'i_bolt', cd: 28, from: 11, t: '튼튼한 요괴 여덟에게 벼락' },
];
export const ALLY = {
  archer: { n: '활잡이', cost: 50, dmg: 5, rate: 0.6, t: '빠르게 한 마리씩' },
  bomber: { n: '폭탄꾼', cost: 70, dmg: 13, rate: 2, t: '뭉친 곳을 폭파' },
  ice: { n: '눈술사', cost: 60, dmg: 5, rate: 1.3, t: '꿰뚫고 느리게' },
  bolt: { n: '번개술사', cost: 80, dmg: 9, rate: 1.7, t: '셋에게 번진다' },
};
export const SLOT = [28, 68, 108, 148], UP = [0, 90, 170], ALV = [1, 1.9, 3.3], FIX = { cost: 25, hp: 25 };
