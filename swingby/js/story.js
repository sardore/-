// 프롤로그 장면 카드: 처음 성도로 가기 전에 한 번 보여 준다. 그림은 성도·보스·기체의 기존 그림을 그대로 쓴다
import { G, V, g } from './state.js';
import { TAU, PI, clamp, easeOut } from './util.js';
import { BOSSES } from './data.js';
import { OPS_BOSSES } from './ops-data.js';
import { mkPlanet } from './planets.js';
import { drawPlanet2 } from './draw-planet2.js';
import { drawBoss } from './draw-boss.js';
import { SHIPS } from './ships.js';
import { drawShip } from './ship-art.js';
import { rr, txt } from './gfx.js';
import { beep } from './audio.js';

const KEY = 'swingby_story';
const S = { i: 0, t: 0, flip: 0, done: null, base: null };
const boss = (d, R) => ({ x: 0, y: 0, R, d, state: 'fight', st: 0, sq: 0, cast: 0, flash: 0, hp: 1, max: 1, q: [] });

const CARDS = [
  { line: '그날, 우리 기지가 불타올랐다', sub: '정체 모를 우주생명체 세력의 기습', draw: sceneBase },
  { line: '살아남은 건 정찰기 한 대뿐', sub: '연료는 없다. 중력을 타고 날아갈 뿐', draw: sceneScout },
  { line: '놈들은 별을 삼켜 배를 움직인다', sub: '곳곳의 기지를 거쳐, 하나씩 부순다', draw: sceneEnemy },
];

export const storySeen = () => localStorage.getItem(KEY) === '1';
/** 장면 카드를 연다. 다 넘기면 next() 로 간다 */
export function openStory(next) { S.i = 0; S.t = 0; S.flip = 0; S.done = next; G.st = 'story'; }
export function storyStep(dt) { S.t += dt; if (S.flip > 0) S.flip = Math.max(0, S.flip - dt * 4.5); }
export function storyTap() {
  if (S.t < .25) return;
  beep(440 + S.i * 90, .06);
  if (++S.i >= CARDS.length) { localStorage.setItem(KEY, '1'); S.done(); return; }
  S.t = 0; S.flip = 1;
}

function sceneBase(w, h, t) {
  if (!S.base) S.base = mkPlanet(9, 0, 0, 'normal', 's');
  const p = S.base; p.x = 0; p.y = h * .06; drawPlanet2(p);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {   // 폭발 불꽃
    const u = (t * .6 + i / 26) % 1, a = i * 2.4, r = 20 + u * w * .42;
    g.globalAlpha = (1 - u) * .9; g.fillStyle = `hsl(${20 + i % 4 * 10},100%,${60 + u * 20}%)`;
    g.beginPath(); g.arc(Math.cos(a) * r, p.y + Math.sin(a) * r * .8, 2 + (1 - u) * 5, 0, TAU); g.fill();
  }
  const f = .5 + .5 * Math.sin(t * 9); g.globalAlpha = .35 + .25 * f;
  const gr = g.createRadialGradient(0, p.y, 0, 0, p.y, w * .45); gr.addColorStop(0, '#ffb060'); gr.addColorStop(1, 'rgba(255,80,20,0)');
  g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function sceneScout(w, h, t) {
  for (let i = 0; i < 40; i++) {   // 흘러가는 별
    const x = ((i * 97 - t * 60) % w + w) % w - w / 2, y = (i * 53 % h) - h / 2;
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, y, 2, 2);
  }
  const y = Math.sin(t * 1.4) * 8;
  g.strokeStyle = 'rgba(140,200,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-w * .5, y + 14); g.quadraticCurveTo(-w * .2, y, -12, y); g.stroke();
  g.save(); g.translate(0, y); g.scale(1.6, 1.6); drawShip(g, SHIPS.base, .3, t, .8); g.restore();
}
function sceneEnemy(w, h, t) {
  g.save(); g.translate(w * .1, -h * .05 + Math.sin(t) * 5); g.scale(.9, .9); drawBoss(boss(OPS_BOSSES[3], 84)); g.restore();
  g.save(); g.translate(w * .1, -h * .05); g.scale(.28, .28); drawBoss(boss(BOSSES[4], 60)); g.restore();   // 삼킨 별이 원자로
  g.save(); g.translate(-w * .28, h * .2 + Math.cos(t * 1.3) * 6); g.scale(.55, .55); drawBoss(boss(BOSSES[11], 60)); g.restore();
}

export function drawStory() {
  const W = V.VW, H = V.VH;
  g.fillStyle = '#03050c'; g.fillRect(0, 0, W, H);
  const cw = Math.min(W * .86, 420), ch = Math.min(H * .62, 520), cx = W / 2, cy = H * .45;
  const k = easeOut(1 - S.flip), off = (1 - k) * W * .7, c = CARDS[S.i];
  if (S.i + 1 < CARDS.length) { g.save(); g.translate(cx + 10, cy + 10); rr(-cw / 2, -ch / 2, cw, ch, 22); g.fillStyle = '#0b1222'; g.fill(); g.restore(); }   // 다음 카드 모서리
  g.save(); g.translate(cx + off, cy); g.rotate((1 - k) * .12);
  rr(-cw / 2, -ch / 2, cw, ch, 22); g.fillStyle = '#081022'; g.fill(); g.save(); g.clip();
  const sh = ch - 120; g.translate(0, -ch / 2 + sh / 2);
  g.save(); g.beginPath(); g.rect(-cw / 2, -sh / 2, cw, sh); g.clip(); c.draw(cw, sh, G.T); g.restore();
  g.restore();
  rr(-cw / 2, -ch / 2, cw, ch, 22); g.strokeStyle = 'rgba(160,200,255,.35)'; g.lineWidth = 2; g.stroke();
  g.globalAlpha = clamp(k * 1.5 - .3, 0, 1);
  txt(c.line, 0, ch / 2 - 72, 19, '#fff', 'center', 800);
  txt(c.sub, 0, ch / 2 - 42, 13, 'rgba(200,220,255,.7)', 'center', 600);
  g.globalAlpha = 1; g.restore();
  for (let i = 0; i < CARDS.length; i++) { g.fillStyle = i === S.i ? '#fff' : 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(cx + (i - 1) * 16, cy + ch / 2 + 28, 4, 0, TAU); g.fill(); }
  txt(S.i + 1 < CARDS.length ? '터치해서 넘기기' : '터치해서 출발', cx, cy + ch / 2 + 60, 13, `rgba(255,255,255,${.45 + .25 * Math.sin(G.T * 3)})`, 'center', 600);
}
