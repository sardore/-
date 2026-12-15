/* 정적 데이터: 능력치 정의, 업그레이드 카드, 진행 규칙 수치. 보스·성도·지대·배경음악은 data-boss.js · data-map.js · data-zone.js · data-music.js 에 두고 여기서 다시 내보낸다(어디서든 './data.js' 하나로 가져온다) */
export * from './data-boss.js';
export * from './data-map.js';
export * from './data-zone.js';
export * from './data-music.js';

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
/** 스테이지 안에서 보스를 잡은 뒤 다음 보스까지 지나는 행성 수 */
export const BOSS_GAP = 10;
/** 스테이지·무한 모드에서 오르는 마지막 진화 단계(블랙쉽은 ops-data.js opsTarget). 진화 차례는 노드마다 MAP 의 evo, 무한 모드 보스 뒤는 ENDLESS.evolve */
export const TIER_MAX = 3;
/** 튜토리얼의 첫 보스 전 진화 차례(행성 수) */
export const TUTO_EVO = [4];
/** 끝 단계에 닿은 뒤 행성을 몇 개 지날 때마다 강화 카드를 줄지 */
export const CARD_EVERY = 8;
