/* 독수리 성운(M16)의 공용 그림: 창조의 기둥 실루엣. 하늘 연출(draw-theme.js) · 성도 천체(draw-map-look.js) · 보스 '창조의 기둥'(boss-art.js)이 같은 모양을 쓴다.
 * 기둥 셋은 왼쪽이 가장 높고 오른쪽이 가장 낮다. 별빛을 받는 머리 쪽 가장자리가 밝게 이온화되어 있다 */
import { G, g } from './state.js';
import { TAU, h01 } from './util.js';

/** 기둥 셋: 가로 자리 · 높이 · 폭 · 기울기(모두 h 에 대한 비율) */
export const PILLARS = [{ x: -.4, h: 1, w: .3, lean: -.05 }, { x: .04, h: .64, w: .25, lean: .05 }, { x: .4, h: .44, w: .21, lean: .1 }];

/** 기둥 하나. (x, base) 밑동, h 높이, w 밑동 폭. tone: { body [h,s,l], rim [h,s,l], a 진하기, knots 매듭 수 }
 *  tone.lit: 빛이 오는 쪽(-1 왼쪽 기본, 1 오른쪽).
 *  몸은 위로 갈수록 가늘어지는 하나의 윤곽(가장자리가 뭉게뭉게 울퉁불퉁)이고, 밑동은 아래로 옅어진다. 머리와 빛 받는 왼쪽 가장자리가 밝다 */
export function pillar(x, base, h, w, lean, seed, tone) {
  const T = G.T, n = 28, [bh, bs, bl] = tone.body, [rh, rs, rl] = tone.rim, A = tone.a;
  const cx = u => x + lean * h * u + Math.sin(u * 5 + seed) * w * .08;
  const hw = (u, sd) => w * .5 * (1 - .4 * u) * (1 + .16 * Math.sin(u * 23 + seed * 3 + sd) + .1 * Math.sin(u * 41 + seed * 7 - sd * 2)) * (u > .9 ? Math.sqrt(Math.max(0, (1 - u) / .1)) * .5 + .5 : 1);
  const path = () => {
    g.beginPath();
    for (let i = 0; i <= n; i++) { const u = i / n; g.lineTo(cx(u) - hw(u, 1), base - h * u); }
    const tx = cx(1), ty = base - h; g.bezierCurveTo(cx(1) - hw(1, 1) * 1.3, ty - w * .38, tx + hw(1, -1) * 1.3, ty - w * .38, cx(1) + hw(1, -1), ty);   // 둥근 머리
    for (let i = n; i >= 0; i--) { const u = i / n; g.lineTo(cx(u) + hw(u, -1), base - h * u); }
    g.closePath();
  };
  const body = g.createLinearGradient(0, base, 0, base - h);
  body.addColorStop(0, 'hsla(' + bh + ',' + bs + '%,' + bl + '%,0)'); body.addColorStop(.12, 'hsla(' + bh + ',' + bs + '%,' + bl + '%,' + A + ')');
  body.addColorStop(.85, 'hsla(' + bh + ',' + bs + '%,' + (bl + 6) + '%,' + A + ')'); body.addColorStop(1, 'hsla(' + (bh + 10) + ',' + bs + '%,' + (bl + 14) + '%,' + A + ')');
  g.fillStyle = body; path(); g.fill();
  g.save(); path(); g.clip();   // 안쪽 결: 세로로 흐르는 먼지 줄기와 빛 받는 왼쪽 가장자리
  const lit = tone.lit || -1, side = g.createLinearGradient(x + lit * w * .6, 0, x - lit * w * .6, 0);   // lit: 빛이 오는 쪽(-1 왼쪽, 1 오른쪽)
  side.addColorStop(0, 'hsla(' + rh + ',' + rs + '%,' + rl + '%,' + .28 * A + ')'); side.addColorStop(.35, 'hsla(' + rh + ',' + rs + '%,' + rl + '%,0)');
  g.fillStyle = side; g.fillRect(x - w + lean * h * .5 - w, base - h - w, w * 4, h + w * 2);
  g.strokeStyle = 'hsla(' + bh + ',' + bs + '%,' + Math.max(0, bl - 6) + '%,' + .5 * A + ')'; g.lineWidth = Math.max(1, w * .04);
  for (let k = 0; k < 4; k++) { const off = (h01(seed * 5 + k) - .5) * .6; g.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12 * .9; g.lineTo(cx(u) + off * hw(u, 0) * 2, base - h * u); } g.stroke(); }
  g.restore();
  const hx = cx(1), hy = base - h, hr = w * .3;   // 머리: 별빛을 받아 이온화되어 증발하는 가장자리
  g.save(); g.globalCompositeOperation = 'lighter';
  const rim = g.createRadialGradient(hx, hy, hr * .3, hx, hy, hr * 3);
  rim.addColorStop(0, 'hsla(' + rh + ',' + rs + '%,' + rl + '%,' + .5 * A + ')'); rim.addColorStop(1, 'hsla(' + rh + ',' + rs + '%,' + rl + '%,0)');
  g.fillStyle = rim; g.beginPath(); g.arc(hx, hy, hr * 3, 0, TAU); g.fill();
  g.strokeStyle = 'hsla(' + rh + ',' + rs + '%,' + (rl + 15) + '%,' + .75 * A + ')'; g.lineWidth = Math.max(1, w * .05); g.lineCap = 'round';
  g.beginPath(); for (let i = 0; i <= 10; i++) { const u = .82 + i / 10 * .18; g.lineTo(cx(u) + (lit < 0 ? -hw(u, 1) : hw(u, -1)), base - h * u); } g.stroke();
  for (let k = 0; k < (tone.knots || 0); k++) {   // 머리에서 증발하는 가스 매듭(별이 태어나는 곳)
    const kx = hx + (h01(seed * 7 + k) - .5) * w * .5, ky = hy - hr * (.4 + 1.2 * h01(seed * 7 + k + 3)), tw = .5 + .5 * Math.sin(T * 2.4 + k + seed);
    g.fillStyle = 'hsla(' + rh + ',90%,' + (rl + 18) + '%,' + (.35 + .45 * tw) * A + ')'; g.beginPath(); g.arc(kx, ky, Math.max(.8, w * .04 * (1 + tw * .5)), 0, TAU); g.fill();
  }
  g.restore();
}
/** 창조의 기둥 셋을 (x, base) 밑동 기준, 가장 높은 기둥의 높이 h 로 */
export function pillars(x, base, h, tone) {
  PILLARS.forEach((p, i) => pillar(x + p.x * h, base, h * p.h, h * p.w, p.lean, i + 1, tone));
}
