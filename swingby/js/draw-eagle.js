/* 독수리 성운 그리기: 보스의 방어막(shield.js) */
import { G, g } from './state.js';
import { TAU } from './util.js';
import { fs } from './stats.js';
import { shieldR } from './shield.js';

/** 방어막(shield.js): 보스를 감싼 빛의 껍질. 가장자리가 진하고 안쪽은 비치며, 벌집 무늬 판이 천천히 돈다. 부딪히면 번쩍인다 */
export function drawShield(b) {
  const sh = b.sh, f = sh.f; if (f <= .01) return;
  const r = shieldR(b), T = G.T, c = sh.col === 'r' ? [255, 80, 80] : [190, 120, 255], rgba = a => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  const hit = sh.hitT > 0 ? sh.hitT / .35 : 0, k = fs();
  g.save(); g.translate(b.x, b.y); g.globalCompositeOperation = 'lighter';
  const bub = g.createRadialGradient(0, 0, r * .55, 0, 0, r * 1.08);
  bub.addColorStop(0, rgba(0)); bub.addColorStop(.8, rgba(.12 * f)); bub.addColorStop(.97, rgba((.45 + .4 * hit) * f)); bub.addColorStop(1, rgba(0));
  g.fillStyle = bub; g.beginPath(); g.arc(0, 0, r * 1.08, 0, TAU); g.fill();
  g.rotate(T * .25);
  const n = 18;   // 벌집 판: 가장자리 둘레의 육각형
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, x = Math.cos(a) * r * .9, y = Math.sin(a) * r * .9, s = r * .17, tw = .5 + .5 * Math.sin(T * 3 + i * 1.3);
    g.strokeStyle = rgba((.22 + .25 * tw + .4 * hit) * f); g.lineWidth = 1.4 * k;
    g.beginPath(); for (let j = 0; j < 6; j++) { const u = a + j * TAU / 6; j ? g.lineTo(x + Math.cos(u) * s, y + Math.sin(u) * s) : g.moveTo(x + Math.cos(u) * s, y + Math.sin(u) * s); } g.closePath(); g.stroke();
  }
  g.strokeStyle = rgba(.8 * f); g.lineWidth = 2.4 * k; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,' + (.35 + .5 * hit) * f + ')'; g.lineWidth = 1 * k; g.beginPath(); g.arc(0, 0, r, -1.9, -.9); g.stroke();
  g.restore();
}
