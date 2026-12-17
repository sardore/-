/* 쌍둥이 기체(독수리 성운): 붉은 이중 웜홀을 타면 기체가 맵 가운데 선(x = G.w / 2)을 거울삼아 둘로 나뉜다.
 * 둘째 기체는 첫째(G.ship)의 거울상이라 따로 움직이지 않는다: 자리·속도·궤도가 늘 가운데 선에 대해 대칭이다.
 * 그래서 한 번 누르면 둘이 같이 움직이고, 가운데 선 위의 웜홀 행성에는 늘 정확히 같은 순간 빨려 든다
 * (두 기체의 시각을 견주지 않으므로 미세 오차가 끼어들 틈이 없다). 나뉜 구간의 행성은 거울 짝(p.mir)으로 만든다(eagle.js).
 * 보스 공격처럼 대칭이 아닌 것은 shipViews() 로 두 기체를 각각 따지고, 둘째가 맞으면 그 일을 거울에 비춰 첫째에게 그대로 일으킨다
 * (둘이 늘 대칭으로 남는다. 나뉜 동안은 산소가 아주 적어 맞으면 사실상 끝이다) */
import { G } from './state.js';

/** 지금 둘로 나뉘어 있는가 */
export const split = () => !!G.twin;
/** 가운데 선의 x */
export const midX = () => G.w / 2;
/** 가운데 선에 대해 비춘 x */
export const mirX = x => G.w - x;

/** 판정할 기체들. mir 이면 s 는 둘째 기체(거울상)의 좌표 보기다 */
export function shipViews() {
  const s = G.ship;
  if (!G.twin) return [{ s, mir: false }];
  return [{ s, mir: false }, { s: { x: G.w - s.x, y: s.y, vx: -s.vx, vy: s.vy, mode: s.mode, p: s.p && (s.p.mir || s.p), r: s.r }, mir: true }];
}
/** 둘째 기체가 겪은 일(자리 x)을 첫째 기체 쪽으로 비춘다 */
export const toPrime = (x, mir) => mir ? G.w - x : x;

/** 지금 붙잡을 수 없는 행성인가: 나뉘었으면 짝이 없는 행성과 아직 타지 않은 합치는 웜홀(G.eagle.merges[0]) 너머를, 나뉘지 않았으면 거울 짝 행성(나뉜 구간)과 아직 타지 않은 이중 웜홀(G.eagle.gates[0])
 *  너머의 행성을 붙잡지 못한다. 가운데 선 위의 웜홀(짝이 자기 자신)은 그 앞이면 붙잡는다 — 나뉜 구간은 이중 웜홀로만 들어가고 합치는 웜홀로만 나온다 */
export function twinBlocked(p) {
  const E = G.eagle;
  if (G.twin) { const mg = E && E.merges[0]; return !p.mir || !!(p.sp && p.sp.split) || (mg != null && p.i > mg); }   // 나뉜 뒤에는 이중 웜홀에도 다시 붙지 않고, 합치는 웜홀을 건너뛰지 못한다
  const gate = E && E.gates[0];
  return !!(p.mir && p.mir !== p) || (gate != null && p.i > gate);
}

/** 다음에 타야 할 웜홀: 하나일 때는 아직 타지 않은 이중 웜홀, 나뉘었으면 합치는 웜홀(그 너머는 붙잡을 수 없다).
 *  놓치고 지나쳐 추락했으면 여기서 되살아나고(death.js), 화면 밖으로 지나가도 지우지 않는다(game.js cull) */
export function gatePlanet() {
  const E = G.eagle, i = E ? (G.twin ? E.merges[0] : E.gates[0]) : null;
  return i == null ? null : G.planets.find(p => p.i === i) || null;
}
/** 나뉜다: 붉은 이중 웜홀에서. 둘째 기체는 이 순간부터 거울상으로 생긴다 */
export function splitShip() { G.twin = { t: 0 }; if (G.eagle) G.eagle.gates.shift(); }
/** 하나로 합쳐진다: 가운데 선 위의 웜홀에 둘이 같이 빨려 들었을 때 */
export function mergeShip() { G.twin = null; if (G.eagle) G.eagle.merges.shift(); }
export function stepTwin(dt) { if (G.twin) G.twin.t += dt; }
