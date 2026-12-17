/* 독수리 성운(M16) 보스 둘의 몸 그림. boss-art.js 의 ART 에 등록된다. 원점은 보스 중심(호출 전에 translate/scale 되어 있다)
 *   ngc6611  NGC 6611: 성운을 밝히는 젊고 뜨거운 푸른 별 무리. 한가운데의 푸른 흰 별 둘레로 별바람이 사방으로 뿜어 나가
 *            주변 가스를 밀어내고, 밀려난 가스가 붉게 빛나는 빈 거품(공동)의 벽을 이룬다. 거품 안쪽에 작은 뜨거운 별들이 박혀 있다
 *   pillars  창조의 기둥: 어두운 먼지 몸 뒤로 기둥 셋이 솟고(eagle-art.js), 별빛을 받는 머리 쪽이 금빛으로 이온화되어 증발한다 */
import { G, g } from './state.js';
import { TAU, PI, h01 } from './util.js';
import { hsl } from './gfx.js';
import { surface, face, fillBody, circle } from './boss-art.js';
import { pillars } from './eagle-art.js';

/** NGC 6611 */
export function drawNgc6611(b, R, h) {
  const T = G.T;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) {   // 밀려난 가스 거품의 벽: 붉게 빛나는 덩이가 둘레에서 바깥으로 조금씩 밀린다
    const a = i / 22 * TAU + .3 * Math.sin(i * 2.7), push = (T * .08 + h01(i)) % 1, r = R * (1.6 + .35 * push + .15 * Math.sin(i * 1.3)), s = R * (.32 + .18 * h01(i + 40));
    const x = Math.cos(a) * r, y = Math.sin(a) * r, al = .3 * Math.sin(push * PI);
    const gl = g.createRadialGradient(x, y, 0, x, y, s); gl.addColorStop(0, hsl(i % 3 ? 8 : 30, 95, 60, al)); gl.addColorStop(1, hsl(8, 95, 50, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
  }
  for (let i = 0; i < 12; i++) {   // 별바람: 몸에서 거품 벽까지 뻗는 옅은 빛살
    const a = i / 12 * TAU + T * .1, w = .07 + .03 * Math.sin(T * 2 + i), L = R * (1.55 + .1 * Math.sin(T * 1.7 + i * 2));
    const lg = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); lg.addColorStop(0, hsl(h, 100, 85, .35)); lg.addColorStop(1, hsl(h, 100, 70, 0));
    g.fillStyle = lg; g.beginPath(); g.moveTo(Math.cos(a - w) * R * .8, Math.sin(a - w) * R * .8); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + w) * R * .8, Math.sin(a + w) * R * .8); g.closePath(); g.fill();
  }
  for (let i = 0; i < 7; i++) {   // 거품 안의 작은 뜨거운 별들: 회절 빛살 넷
    const a = h01(i + 70) * TAU + T * (.05 + .03 * (i % 2)), d = R * (1.12 + .3 * h01(i + 71)), x = Math.cos(a) * d, y = Math.sin(a) * d, r = R * (.05 + .04 * h01(i + 72)), tw = .7 + .3 * Math.sin(T * 4 + i);
    const gl = g.createRadialGradient(x, y, 0, x, y, r * 4); gl.addColorStop(0, 'rgba(255,255,255,' + .9 * tw + ')'); gl.addColorStop(.3, hsl(h, 100, 80, .5 * tw)); gl.addColorStop(1, hsl(h, 100, 70, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 4, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(220,240,255,' + .5 * tw + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - r * 5, y); g.lineTo(x + r * 5, y); g.moveTo(x, y - r * 5); g.lineTo(x, y + r * 5); g.stroke();
  }
  g.restore();
  fillBody(R * .8, b.d.col, circle(R * .8)); surface(R * .8, h, 8);
  face('spark', R * .8, h, b.state);
}

/** 창조의 기둥 */
export function drawPillars(b, R, h) {
  const T = G.T, tone = { body: [h - 8, 55, 16], rim: [h + 14, 100, 62], a: .95, knots: 3 };
  g.save();
  const halo = g.createRadialGradient(0, -R, R * .4, 0, -R, R * 3); halo.addColorStop(0, hsl(h + 10, 95, 55, .3)); halo.addColorStop(1, hsl(h, 95, 45, 0));
  g.fillStyle = halo; g.beginPath(); g.arc(0, -R, R * 3, 0, TAU); g.fill();
  pillars(0, R * .55, R * 2.5, tone);   // 몸 뒤로 솟은 기둥 셋(가장 높은 왼쪽 기둥 머리가 몸 위로 높이 나온다)
  g.restore();
  fillBody(R, b.d.col, circle(R)); surface(R, h, 5);
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();   // 몸에 낀 먼지 줄무늬: 천천히 흘러간다
  for (let i = 0; i < 4; i++) {
    const y = -R * .6 + i * R * .42 + Math.sin(T * .4 + i) * R * .05;
    g.fillStyle = 'rgba(30,8,2,' + (.25 + .1 * h01(i + 90)) + ')'; g.beginPath(); g.ellipse(Math.sin(T * .2 + i) * R * .2, y, R * 1.1, R * (.06 + .04 * h01(i + 91)), -.15, 0, TAU); g.fill();
  }
  g.restore();
  face('angry', R, h, b.state);
}
