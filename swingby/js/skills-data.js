/* 무한 모드 스킬: 6종 · 5단계. 한 판에 둘까지 지닌다. 발동 조건이 맞으면 저절로(궤도 꺾기는 비행 중 탭) 나간다.
 * 값은 단계별 표(인덱스 0 = Lv1). 효과는 skills.js, 그림은 skill-art.js */
export const SKILL_MAX = 5, SKILL_SLOTS = 2;
/** 스킬 선택지는 무한 모드 강화 선택 3번 중 1번(1·4·7…번째) */
export const SKILL_EVERY = 3;

const pct = k => Math.round(k * 100) + '%';
export const SKILLS = {
  hurl: {
    n: '행성 투척', hue: 28, when: '보스전 · 착지',
    cd: [9, 8, 7, 6, 5], dmg: [1.4, 1.7, 2, 2.3, 2.6], n2: [1, 1, 1, 1, 2],
    d: L => '가까운 행성을 뽑아 보스에게 던진다 · 돌진 피해 ' + pct(L.dmg) + (L.n2 > 1 ? ' · 2개' : ''),
  },
  bend: {
    n: '궤도 꺾기', hue: 190, when: '비행 중 탭',
    cd: [6, 5, 4, 3, 2.2], kick: [1, 1.1, 1.2, 1.3, 1.4], n2: [1, 1, 1, 1, 2],
    d: L => '보스에게 꺾어 돌진한다(보스가 없으면 알맞은 행성으로)' + (L.kick > 1 ? ' · 속도 +' + pct(L.kick - 1) : '') + (L.n2 > 1 ? ' · 비행마다 2번' : ''),
  },
  summon: {
    n: '행성 소환', hue: 140, when: '추락 직전',
    cd: [30, 25, 20, 16, 12], capK: [1, 1.1, 1.2, 1.3, 1.45], stars: [0, 0, 0, 0, 8],
    d: L => '떨어지거나 산소가 바닥나기 전, 앞길에 행성을 세운다' + (L.capK > 1 ? ' · 포획 범위 +' + pct(L.capK - 1) : '') + (L.stars ? ' · 별 고리' : ''),
  },
  nova: {
    n: '초신성 고리', hue: 48, when: '보스 연속 타격',
    every: [3, 3, 2, 2, 2], r: [200, 240, 280, 330, 380], dmg: [1, 1.3, 1.6, 2, 2.4],
    d: L => '보스를 ' + L.every + '번 연속 때릴 때마다 보스까지 닿는 충격파 · 피해 ' + pct(L.dmg) + ' · 평소엔 x' + (L.every + 3) + ' 콤보',
  },
  swarm: {
    n: '유도 위성탄', hue: 300, when: '근접 스윙',
    shots: [2, 3, 4, 5, 6], dmg: [.35, .4, .45, .5, .55], cd: [1.2, 1.2, 1.2, 1.2, 1.2],
    d: L => '위성탄 ' + L.shots + '발이 보스를 쫓는다(평소엔 독 행성·별) · 발당 ' + pct(L.dmg),
  },
  lance: {
    n: '중력 창', hue: 262, when: '풀차지 발사',
    cd: [4, 3.5, 3, 2.5, 2], dmg: [1.2, 1.5, 1.8, 2.1, 2.5], n2: [1, 1, 1, 1, 2],
    d: L => '보스를 겨눠 꿰뚫는 창 · 피해 ' + pct(L.dmg) + (L.n2 > 1 ? ' · 2갈래' : '') + ' · 평소엔 쏘는 방향',
  },
};
export const SKILL_IDS = Object.keys(SKILLS);
/** id 스킬의 lv(1~5) 값들: { cd, dmg, … } */
export function skillVals(id, lv) {
  const d = SKILLS[id], o = {};
  for (const k in d) if (Array.isArray(d[k])) o[k] = d[k][Math.min(SKILL_MAX, lv) - 1];
  return o;
}
export const skillDesc = (id, lv) => SKILLS[id].d(skillVals(id, lv));
export const skillHsl = (id, l = 66, a = 1) => 'hsla(' + SKILLS[id].hue + ',95%,' + l + '%,' + a + ')';
