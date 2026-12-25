// 판마다 달라지는 것은 전부 여기 있는 조건표뿐이다.
const FATHER = { v: 9, w: 9.6, name: '아버지의 추', last: true, mark: '추' };
export const DUELS = [
  { foe: 'gwak', habit: 'gwak' }, { foe: 'mogap', habit: 'mogap', money: [19, 21] }, { foe: 'yun', habit: 'yun', money: [13, 27] }, { foe: 'duchil', habit: 'duchil', money: [18, 22] }, { foe: 'wang', habit: 'wang', money: [15, 25] },
  { foe: 'baek', habit: 'baek', money: [16, 24], mine: [1, 2, 3, 4, 5, FATHER], theirChu: [2, 4, 6, 10] },
  { foe: 'palbong', habit: 'palbong', dark: true, money: [13, 27] }, { foe: 'hwangbo', habit: 'hwangbo', money: [16, 24] }, { foe: 'seok', habit: 'seok', bias: 1 },
  { foe: 'baek', habit: 'baek2', money: [12, 28], first: 0, theirs: [1, 2, 3, 4, 5, { v: 10, w: 10.4, name: '달포 원기', last: true, mark: '원' }], myChu: [2, 4, 6, { v: 10, w: 10, name: '아버지의 추', mark: '추' }] }
];
