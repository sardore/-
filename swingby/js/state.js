/* 캔버스, 화면 크기, 그리고 게임 전체가 공유하는 단일 상태 G.
 * 다른 모듈은 상태를 직접 갖지 않고 모두 G 를 읽고 쓴다. */
import { W0, PI, load } from './util.js';
import { baseStats } from './data.js';
import { pixelRatio } from './quality.js';

export const cv = document.getElementById('c');
const screen = cv.getContext('2d');
/** 지금 그리는 곳. 평소엔 화면이고, drawInto 안에서만 다른 판이다 */
export let g = screen;

/** 화면 지표. S: 월드→화면 배율, VW/VH: 화면이 보여주는 월드 크기, OX: 가로 여백 */
export const V = { S: 1, VW: 420, VH: 700, OX: 0, DPR: 1 };
export function resize() {
  const cw = window.innerWidth, ch = window.innerHeight;
  V.DPR = pixelRatio(cw, ch);
  cv.width = Math.round(cw * V.DPR); cv.height = Math.round(ch * V.DPR);
  V.S = Math.min(cw / W0, ch / 620); V.VW = cw / V.S; V.VH = ch / V.S; V.OX = (V.VW - W0) / 2;
}
/** fn 이 그리는 것을 화면 대신 ctx 에, dpr 의 해상도로 그린다 */
export function drawInto(ctx, dpr, fn) {
  const was = V.DPR; g = ctx; V.DPR = dpr;
  try { ctx.setTransform(dpr * V.S, 0, 0, dpr * V.S, 0, 0); fn(); } finally { g = screen; V.DPR = was; }
}

/** 한 판(run) 동안만 유지되는 값. newRun() 이 새 객체로 통째로 교체한다 */
function freshRun() {
  return {
    debug: false,                      // 디버그판(?debug)이면 기록을 저장하지 않는다
    tuto: null,                        // 튜토리얼 중이면 진행 상태(tutorial.js). 점수·기록·별 조각 정산을 하지 않는다
    ops: null,                         // 블랙쉽 모드 중이면 그 상태(ops.js): 작전 시간·선단·벽·소형함 …
    st: 'title',                       // title · shop · play · pause · pick · clear · dead
    // 월드
    planets: [], stars: [], holes: [], mons: [], gim: [], cargo: [], cargoN: 0, cargoHeld: 0, cargoGain: 0, sat: null,   // cargo: 떠도는 화물 캡슐(cargo.js) · 나온 수 · 들고 있는 수 · 스테이지를 깨고 상점에 들여온 수
    genY: 0, genI: 0, biome: 'normal', guest: null, guestAt: 0, pat: { k: '', left: 0, side: 1, gap: false },
    w: W0, camY: 0, camTop: null, safeGen: 0, vz: 1,             // w: 지금 필드 폭(진행할수록 넓어짐) · vz: 카메라 줌(필드가 넓어지면 줌아웃)
    viewW: 0, camX: W0 / 2,                                     // viewW: 화면에 담는 폭(0 이면 필드 전체, 외피 탈출처럼 필드보다 좁게 볼 때만) · camX: 화면 가운데의 월드 x
    // 진행
    score: 0, combo: 0, maxCombo: 0, hops: 0, kills: 0, cleared: false, newBest: false,
    node: 1, chClear: false, reward: null,   // 이번 판의 성도 노드(MAP 인덱스) · 스테이지(튜토리얼 포함)를 깼는가 · 보상창 내용(progress.js clearNode, tutorial.js tutorialClear: 깬 노드 · 성도에서 카메라가 갈 노드 · 튜토리얼 클리어 횟수 · 줄들)
    path: [], ckills: 0,   // 진화 경로 · 이번 판에 잡은 보스 수
    nextOffer: Infinity, nextBoss: 10, nextBi: 0, starChain: 0,
    starScore: 0, starPaid: 0, shardGain: 0, gearGain: [], endHop: null, endBag: null,   // 별에서 얻은 점수 · 이미 별 조각으로 정산한 몫 · 이번 판에 얻은 별 조각 · 이번 판에 얻은 장비(shop.js dropGear 결과) · TON 618 격파(무한 모드 시작) 때의 행성 수
    // 기체
    ship: null, stats: baseStats(), tier: 1, shipId: 'base',
    // 선택 화면
    cards: [], evoOpts: [], pickMode: 'card', pickTitle: '', pickT: 0,
    skills: [], skillOpts: [], sk: [], offerN: 0,   // 무한 모드 스킬(skills.js): 지닌 스킬 { id, lv, cd } · 스킬 선택지 · 날아가는 스킬 효과 · 지금까지 받은 강화 선택 수
    deadT: 0, deadWhy: '', clearT: 0, held: false,   // 지금 누르고 있는가(비행 중에 미리 눌러 두면 궤도에 안착할 때부터 충전)
    // 보스전
    pole: null,                        // 북극성 항구의 밝음·어둠 행성과 구간 효과(polar.js)
    boss: null, tryEscape: false, haz: [], bo2: 0, bo2max: 0, arenaTop: 0, arenaBot: 0, bcombo: 0,
    twin: null, eagle: null, pre: null, preDmg: {},   // 독수리 성운: 둘로 나뉜 기체(twin.js) · 정해진 항로 · 길 중간에 미리 나온 보스 · 그 보스에게 미리 깎은 체력(eagle.js)
    // 연출
    parts: [], texts: [], fxr: [], shake: 0, freeze: 0, ts: 1, tsT: 0, zoom: 0,
    scoreCue: null, flashA: 0, flashC: '#fff', banner: null, toastO: null, casts: [], lowO2: 0
  };
}

export const G = Object.assign(freshRun(), {
  T: 0, gdt: 0,                                       // 누적 시간 / 화면용 dt(히트스톱 반영)
  best: +load('swingby_best', 0) || 0
});

/** 새 판 시작: 첫 행성에서 궤도를 돌고 있는 상태로 만든다 */
export function newRun() {
  Object.assign(G, freshRun(), { routeMisses: 0 });
  const p = {
    i: 0, x: W0 / 2, y: 0, R: 26, cap: 110, t: 'n', hue: 205, seen: true, ph: 0,
    dead: false, re: 0, born: 1, sq: 0, pulse: 0
  };
  G.planets.push(p); G.genI = 1; G.genY = 0; G.camY = -V.VH * .64;
  G.ship = {
    mode: 'orb', p, a: PI / 2, r: p.R + 52, dir: 1, x: p.x, y: p.y + p.R + 52, vx: 0, vy: 0,
    air: 0, swept: 0, trail: [], last: null, inv: 0, ramT: 0, bumped: false, fallT: 0, hitF: false, evoT: 0, grace: 0,
    charging: false, charge: 0, boost: 1, heat: 0, ghosts: [], worm: false, wormTo: null
  };
}

/** 공격하는 적: 보스전의 보스, 아니면 길 중간에 미리 나온 보스(eagle.js). 공격 예고·턴·피격(boss-attacks.js)이 함께 쓴다 */
export const foe = () => G.boss || G.pre;

/** 기체가 지금 있는 지대: 마지막으로 붙잡은 행성의 지대(공용 지대 구간이면 그 지대). 먼지·벽 색·지대 표시·점수 배율이 따른다 */
export const hereZone = () => (G.ship && G.ship.p && G.ship.p.z) || G.biome;
