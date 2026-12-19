/* 시리우스 쌍성계(12B) 보스 몸 그림. boss-art.js 의 ART 에 등록된다. 원점은 보스 중심(호출 전에 translate/scale 되어 있다)
 *   wdwarf  시리우스 B: 지구만 한 몸에 태양 하나를 눌러 담은 백색 왜성. 작고 단단한 몸이 눈부시게 하얗고,
 *           둘레의 강한 중력이 뒤쪽 별빛을 휘어 가는 빛 고리(아인슈타인 고리)와 그 위를 미끄러지는 활 모양 별상을 만든다.
 *           날카로운 회절 빛살 여섯 갈래 · 식어 가며 결정이 된 속(육각 격자가 비친다) · 멀리 기울어진 궤도를 도는 큰 짝별 시리우스 A 의 푸른 빛 */
import { G, g } from './state.js';
import { TAU, PI, h01 } from './util.js';
import { hsl } from './gfx.js';
import { surface, face, fillBody, circle } from './boss-art.js';

/** 시리우스 B */
export function drawWdwarf(b, R, h) {
  const T = G.T, oa = T * .35, ox = Math.cos(oa) * R * 3.4, oy = Math.sin(oa) * R * 1.1, back = Math.sin(oa) < 0;
  const companion = () => {   // 시리우스 A: 크고 부드러운 푸른 빛(몸은 화면 밖에 걸릴 만큼 크다는 느낌만)
    g.save(); g.globalCompositeOperation = 'lighter';
    const r = R * 1.5, cg = g.createRadialGradient(ox, oy, 0, ox, oy, r * 2.2);
    cg.addColorStop(0, 'rgba(255,255,255,.75)'); cg.addColorStop(.18, hsl(h - 4, 100, 82, .45)); cg.addColorStop(.5, hsl(h, 100, 66, .12)); cg.addColorStop(1, hsl(h, 100, 60, 0));
    g.fillStyle = cg; g.beginPath(); g.arc(ox, oy, r * 2.2, 0, TAU); g.fill();
    g.restore();
  };
  g.save(); g.strokeStyle = hsl(h, 80, 80, .12); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, R * 3.4, R * 1.1, 0, 0, TAU); g.stroke(); g.restore();
  if (back) companion();
  g.save(); g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(0, 0, R * .6, 0, 0, R * 3);   // 눈부신 빛무리
  halo.addColorStop(0, hsl(h, 100, 92, .55)); halo.addColorStop(.35, hsl(h, 100, 80, .16)); halo.addColorStop(1, hsl(h, 100, 70, 0));
  g.fillStyle = halo; g.beginPath(); g.arc(0, 0, R * 3, 0, TAU); g.fill();
  const rr = R * 1.62;   // 아인슈타인 고리: 가늘고 밝은 띠 + 그 위를 미끄러지는 활 모양 별상
  g.strokeStyle = hsl(h, 100, 90, .38 + .08 * Math.sin(T * 2)); g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke();
  for (let i = 0; i < 5; i++) {
    const a = h01(i + 300) * TAU + T * (.22 + .12 * h01(i + 301)) * (i % 2 ? -1 : 1), len = .26 + .3 * h01(i + 302), w = R * (.05 + .05 * h01(i + 303)), al = .6 + .35 * h01(i + 304);
    for (let s = 0; s < 6; s++) {   // 가운데가 굵고 밝은 활
      const u0 = s / 6, u1 = (s + 1) / 6, mid = 1 - Math.abs(u0 + u1 - 1);
      g.strokeStyle = hsl(i % 3 ? h : 38, i % 3 ? 90 : 70, 92, al * mid); g.lineWidth = w * (.4 + .6 * mid);
      g.beginPath(); g.arc(0, 0, rr + (i - 2) * .6, a + len * (u0 - .5), a + len * (u1 - .5)); g.stroke();
    }
  }
  for (let i = 0; i < 6; i++) {   // 회절 빛살: 긴 넷 · 짧은 둘(망원경 거울의 받침대 자국처럼)
    const a = -PI / 2 + i * PI / 3 + .05 * Math.sin(T * .7), L = R * (i % 3 === 0 ? 4.2 : 2.6) * (1 + .06 * Math.sin(T * 3 + i)), wd = R * .06, ux = Math.cos(a), uy = Math.sin(a);
    const lg = g.createLinearGradient(0, 0, ux * L, uy * L); lg.addColorStop(0, 'rgba(255,255,255,.95)'); lg.addColorStop(.3, hsl(h, 100, 88, .45)); lg.addColorStop(1, hsl(h, 100, 80, 0));
    g.fillStyle = lg; g.beginPath(); g.moveTo(-uy * wd, ux * wd); g.lineTo(ux * L, uy * L); g.lineTo(uy * wd, -ux * wd); g.closePath(); g.fill();
  }
  g.restore();
  fillBody(R, b.d.col, circle(R)); surface(R, h, 3);
  g.save(); g.beginPath(); g.arc(0, 0, R * .98, 0, TAU); g.clip();   // 결정이 된 속: 몸을 비쳐 보이는 옅은 육각 격자가 천천히 돈다
  g.rotate(T * .08); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
  const c = R * .34;
  g.beginPath();
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
    const cx = c * 1.5 * q, cy = c * Math.sqrt(3) * (r + q / 2); if (Math.hypot(cx, cy) > R * 1.1) continue;
    for (let k = 0; k <= 6; k++) { const an = k * PI / 3, x = cx + Math.cos(an) * c * .92, y = cy + Math.sin(an) * c * .92; k ? g.lineTo(x, y) : g.moveTo(x, y); }
  }
  g.stroke(); g.restore();
  const core = g.createRadialGradient(-R * .2, -R * .25, 0, 0, 0, R);   // 표면이 너무 뜨거워 가운데가 하얗게 타 보인다
  core.addColorStop(0, 'rgba(255,255,255,.85)'); core.addColorStop(.5, 'rgba(255,255,255,.25)'); core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  face('slit', R, h, b.state);
  if (!back) companion();
}
