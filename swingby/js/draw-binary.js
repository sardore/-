/* 쌍성의 춤(binary.js) 그림: 지나간 자리의 빛 꼬리, 지금 도는 원, 가까워질수록 짙어지는 조석 다리와 빛무리 */
import { G, g } from './state.js';
import { TAU, hexA } from './util.js';
import { DANCE, pairF } from './binary.js';

/** 행성 본체보다 먼저(뒤에) 그린다. a: 전체 불투명도(보스전 유령 행성 등) */
export function drawPairBack(q, a = 1) {
  if (q.done) return;
  const f = pairF(q), T = G.T, [p1, p2] = q.a;
  g.save(); g.globalAlpha = a;
  // 지금 도는 원: 조여 들수록 밝아지고 점선이 빨리 돈다
  g.strokeStyle = hexA(q.cols[0], .16 + .3 * f); g.lineWidth = 1.5; g.setLineDash([3, 8]); g.lineDashOffset = -T * (20 + 120 * f);
  g.beginPath(); g.arc(q.cx, q.cy, q.D, 0, TAU); g.stroke(); g.setLineDash([]);
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  // 빛 꼬리: 오래된 점일수록 가늘고 흐리다. 넓은 번짐 → 색 띠 → 흰 심 세 겹
  q.tr.forEach((tr, i) => {
    if (tr.length < 2) return;
    const p = q.a[i], c = q.cols[i];
    for (const [wk, col, ak] of [[1.5, c, .14], [.7, c, .5], [.18, '#ffffff', .8]]) {
      g.strokeStyle = col;
      for (let j = 1; j < tr.length; j++) {
        const u = 1 - (T - tr[j].t) / DANCE.trail; if (u <= 0) continue;
        g.globalAlpha = a * ak * u * u * (.55 + .45 * f); g.lineWidth = Math.max(.6, p.R * wk * u);
        g.beginPath(); g.moveTo(tr[j - 1].x, tr[j - 1].y); g.lineTo(tr[j].x, tr[j].y); g.stroke();
      }
    }
  });
  // 조석 다리: 가까워질수록 두 별 사이로 물질이 늘어져 이어진다
  if (f > .25) {
    const k = (f - .25) / .75, mx = q.cx, my = q.cy, gr = g.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
    gr.addColorStop(0, hexA(q.cols[0], .5 * k)); gr.addColorStop(.5, 'rgba(255,255,255,' + .35 * k + ')'); gr.addColorStop(1, hexA(q.cols[1], .5 * k));
    g.globalAlpha = a; g.strokeStyle = gr; g.lineWidth = (p1.R + p2.R) * .28 * k;
    const sw = q.D * .5 * Math.sin(q.ph * 2);
    g.beginPath(); g.moveTo(p1.x, p1.y); g.quadraticCurveTo(mx - Math.sin(q.ph) * sw, my + Math.cos(q.ph) * sw, p2.x, p2.y); g.stroke();
    const gl = g.createRadialGradient(mx, my, 0, mx, my, q.D * 1.6 + 30); gl.addColorStop(0, 'rgba(255,240,210,' + .32 * k * k + ')'); gl.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(mx, my, q.D * 1.6 + 30, 0, TAU); g.fill();
  }
  g.restore();
}

/** 본체 위: 조여 드는 막바지에 두 별이 하얗게 달아오른다 */
export function drawPairFront(q, p, i, a = 1) {
  const f = pairF(q); if (f < .55 || q.done) return;
  const k = (f - .55) / .45, r = p.R * (1.2 + .5 * k);
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter';
  const gl = g.createRadialGradient(p.x, p.y, p.R * .3, p.x, p.y, r); gl.addColorStop(0, 'rgba(255,255,255,' + .3 * k + ')'); gl.addColorStop(.6, hexA(q.cols[i], .35 * k)); gl.addColorStop(1, hexA(q.cols[i], 0));
  g.fillStyle = gl; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill();
  g.restore();
}
