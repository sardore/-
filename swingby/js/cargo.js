/* 표류 화물 캡슐: 스테이지 중 드물게 행성 궤도 바깥을 떠도는 보급 상자.
 * 닿으면 회수해 들고 다니고, 스테이지를 깨면 상점으로 들여와 보급 상자 무료 열기가 된다(하루 1회 무료와 같은 단추, daily.js freeBoxes). 죽으면 들고 있던 캡슐은 잃는다.
 * 튜토리얼·블랙쉽·무한 모드(깰 보스가 없는 노드)에는 나오지 않는다 */
import { G, g } from './state.js';
import { TAU, rnd, clamp } from './util.js';
import { fs } from './stats.js';
import { MAP } from './data.js';
import { GEAR_BOXES } from './shop-data.js';
import { addCargo } from './shop.js';
import { drawCrate } from './gear-art.js';
import { beep, vibe } from './audio.js';
import { burst, ringFx, popText } from './fx.js';
import { satCargoMul } from './sat.js';

export const CARGO = { from: 6, odds: .05, max: 2, box: GEAR_BOXES.find(b => b.free), r: 13, grab: 30 };   // 몇 번째 행성부터 · 행성마다 나올 확률 · 한 판 최대 · 안에 든 것 · 그림 크기 · 회수 거리

/** 행성 prev → p 사이 길목 바깥쪽(블랙홀 자리와 같은 식)에 가끔 캡슐을 띄운다. 두 행성의 포획 범위·블랙홀과는 떨어지게 */
export function maybeCargo(prev, p, dy) {
  const n = MAP[G.node];
  if (G.tuto || G.ops || !n || !n.boss || G.genI <= CARGO.from || G.cargoN >= CARGO.max || Math.random() >= CARGO.odds * satCargoMul()) return;   // 탐사 위성이 있으면 더 자주
  const k = fs(), c = { x: clamp(G.w - (prev.x + p.x) / 2 + rnd(-50, 50) * k, 34, G.w - 34), y: G.genY + dy / 2 + rnd(-30, 30) * k, ph: rnd(0, TAU), got: false };
  const far = (o, d) => Math.hypot(c.x - o.x, c.y - o.y) > d;
  if (!far(p, p.cap + 34 * k) || !far(prev, prev.cap + 34 * k) || G.holes.some(h => !far(h, 70 * k))) return;
  G.cargo.push(c); G.cargoN++;
}
/** 기체가 닿으면 회수 */
export function collectCargo() {
  const s = G.ship, d = CARGO.grab * fs();
  for (const c of G.cargo) {
    if (c.got || Math.hypot(s.x - c.x, s.y - c.y) > d) continue;
    c.got = true; G.cargoHeld++;
    beep(660, .08, 'triangle'); beep(990, .12, 'triangle'); vibe(20);
    burst(c.x, c.y, CARGO.box.band, 10, 160); ringFx(c.x, c.y, CARGO.box.band, 6, 46, .4, 3);
    popText(c.x, c.y - 30, '화물 캡슐 회수', CARGO.box.band, 15);
  }
}
/** 스테이지를 깼다: 들고 있던 캡슐을 상점으로 들여온다(보급 상자 무료 열기). 디버그판은 저장하지 않는다 */
export function bankCargo() {
  if (G.debug || !G.cargoHeld) return;
  addCargo(G.cargoHeld); G.cargoGain = G.cargoHeld;
}
/** 월드: 둥실 뜨며 천천히 도는 캡슐과 위치를 알리는 깜빡이는 고리 */
export function drawCargo(top, bot) {
  const r = CARGO.r * fs();
  for (const c of G.cargo) {
    if (c.got || c.y < top - 40 || c.y > bot + 40) continue;
    const T = G.T, y = c.y + Math.sin(T * 2 + c.ph) * 4, bl = (T * .8 + c.ph) % 1;
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = CARGO.box.band; g.globalAlpha = (1 - bl) * .6; g.lineWidth = 2;
    g.beginPath(); g.arc(c.x, y, r * (1.3 + bl * 1.4), 0, TAU); g.stroke(); g.restore();
    g.save(); g.translate(c.x, y); g.rotate(Math.sin(T * 1.3 + c.ph) * .18); drawCrate(0, 0, r, CARGO.box, 0, .9); g.restore();
  }
}
