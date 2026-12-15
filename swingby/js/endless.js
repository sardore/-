/* 무한 모드: TON 618 을 쓰러뜨린 뒤의 항해. 별 조각은 계속 모이고, 대신 행성의 인력(포획 범위)이 진행도에 비례해 점점 줄어든다.
 * 보스는 별 카탈로그 번호(HD 209458 …)를 이름으로 갖는 무작위 보스다: 전용 패턴 5개 중 둘 + 공용 패턴 몇 개를 들고 나오고, 스킬 이름은 알려주지 않는다.
 * 공격력·체력은 보스를 잡을 때마다 지수로 오른다 — 인력 감소(선형)보다 가팔라서 언젠가는 반드시 게임오버가 된다. */
import { G } from './state.js';
import { rint, shuffle, rnd, clamp } from './util.js';
import { STAGE_N, BIOMES } from './data.js';
import { genLook } from './boss-gen.js';

/** 체력·공격력에 곱하는 무작위 편차 (1 ± var) */
const dev = () => 1 + rnd(-ENDLESS.var, ENDLESS.var);
export const ENDLESS = {
  grav: .012,                // 클리어 뒤 행성 하나를 지날 때마다 행성의 포획 범위(인력)가 처음의 1.2%p 씩 줄어든다 (선형)
  hp0: 800, hpG: 1.22,       // ramp 번째 무한 보스의 체력, 그 뒤 보스마다 곱해지는 비율
  ramp: 8, hpStart: 200, atkStart: 7,   // 안개에서 1단 기체로 시작하므로 처음 ramp 보스 동안은 지역 1 수준(체력 hpStart·공격 atkStart)에서 hp0·atk0 까지 곧게 오른다
  var: .3,                   // 체력·공격력의 무작위 편차(±). 체력은 100 단위, 공격력은 정수로 맞춘다
  atk0: 15, atkG: 1.09,       // ramp 번째 무한 보스의 공격력(맞을 때 깎이는 산소 초), 그 뒤 보스마다 곱해지는 비율
  gap: 12,                   // 다음 보스까지의 행성 수
  evolve: { 2: 1, 3: 3 },    // 무한 모드의 진화: 2단→3단은 무한 보스 1, 3단→4단은 무한 보스 3 (2단은 행성 8개째). 4단은 무한 모드에서만(progress.js tierMax)
  gravFrom: 4,               // 무한 보스를 이만큼 잡은 뒤부터 인력이 줄기 시작한다 (안개에서 1단 기체로 시작하므로 처음엔 봐준다)
  r0: 56, r1: 90, rk: 7, rv: 10, rmax: 100   // 보스 반지름: 중심값이 r0 에서 r1 로 (1-e^(-n/rk)) 만큼 커지고 ±rv 만큼 흔들린다. 최소 46, 최대 rmax
};
const EXCLUSIVE = ['rain', 'ripple', 'grid', 'sweep', 'snare'];
const COMMON = ['meteor', 'comet', 'jet', 'hole', 'collapse', 'wind', 'cross', 'tail', 'soot', 'pinwheel', 'seven', 'tide', 'stream', 'storm', 'cage', 'ejecta', 'facet',
  'throb', 'warden', 'startrail', 'guide', 'lighthouse', 'stomp', 'shell', 'beads'];   // 스테이지 보스의 장치형 패턴 중 몸체 그림에 매이지 않는 것(star-skills·star-tricks·star-deep)   // 부채꼴·플레어 같은 초반 기술은 넣지 않는다. 뒤 열 개는 항성 보스의 장치형 패턴을 그대로 나눠 쓴다(star-skills.js)
/** 카탈로그 약어와 실제 목록의 번호 범위(가중치) */
const CATALOGS = [['HD', 359083, 3], ['HIP', 118322, 3], ['HR', 9110, 1], ['GJ', 1291, 1], ['SAO', 258997, 1]];

/** 무한 모드: 보스를 잡을 때마다 스테이지 지대 가운데 하나로 */
export function endlessBiome() { const pool = Object.keys(BIOMES).filter(k => k !== 'normal' && !BIOMES[k].ops); return pool[Math.random() * pool.length | 0]; }
/** 지금 판이 무한 모드(TON 618 격파 이후의 보스)인지 */
export const endlessNext = () => G.kills >= STAGE_N;
/** 클리어 뒤에 지난 행성 수에 비례하는 궤도 붕괴 배율 (클리어 전에는 1) */
export const endlessGrav = () => G.endHop == null ? 1 : Math.max(0, 1 - ENDLESS.grav * Math.max(0, G.hops - G.endHop));

function catalogName() {
  const tot = CATALOGS.reduce((a, c) => a + c[2], 0); let r = Math.random() * tot;
  for (const [ab, max, w] of CATALOGS) if ((r -= w) <= 0) return ab + ' ' + rint(1, max);
  return 'HD ' + rint(1, 359083);
}

/** n(0부터)번째 무한 보스의 체력·공격력 바탕값: ramp 까지는 곧게, 그 뒤로 지수 */
const grow = (n, lo, hi, gr) => n < ENDLESS.ramp ? lo + (hi - lo) * n / ENDLESS.ramp : hi * Math.pow(gr, n - ENDLESS.ramp);
/** n(0부터)번째 무한 보스를 만든다. BOSSES 항목과 같은 모양 + endless 표시 */
export function makeEndlessBoss(n) {
  const name = catalogName(), look = genLook();   // 외형은 기존 보스 그림을 쓰지 않고 boss-gen.js 가 부품을 조합해 그린다
  const own = shuffle(EXCLUSIVE.slice()).slice(0, 2), com = shuffle(COMMON.slice()).slice(0, 3);
  return {
    n: name, e: name, endless: n + 1, R: Math.round(clamp(ENDLESS.r0 + (ENDLESS.r1 - ENDLESS.r0) * (1 - Math.exp(-n / ENDLESS.rk)) + rnd(-ENDLESS.rv, ENDLESS.rv), 46, ENDLESS.rmax)), hue: look.pal.h, kind: 'gen', look,
    hp: Math.max(100, Math.round(grow(n, ENDLESS.hpStart, ENDLESS.hp0, ENDLESS.hpG) * dev() / 100) * 100), atk: Math.max(1, Math.round(grow(n, ENDLESS.atkStart, ENDLESS.atk0, ENDLESS.atkG) * dev())),
    pat: shuffle(own.concat(com)), q: n >= 4 ? 4 : 3, line: '이름만 남은 카탈로그의 별'
  };
}
