/* 시리우스 쌍성계(12B) 보스 몸 그림. boss-art.js 의 ART 에 등록된다. 원점은 보스 중심(호출 전에 translate/scale 되어 있다)
 *   wdwarf  시리우스 B: 지구만 한 몸에 태양 하나를 눌러 담은 백색 왜성. 작고 단단한 몸이 눈부시게 하얗고,
 *           둘레의 강한 중력이 뒤쪽 별빛을 휘어 가는 빛 고리(아인슈타인 고리)와 그 위를 미끄러지는 활 모양 별상을 만든다.
 *           날카로운 회절 빛살 여섯 갈래 · 식어 가며 결정이 된 속(육각 격자가 비친다) · 멀리 기울어진 궤도를 도는 큰 짝별 시리우스 A 의 푸른 빛
 *   siriusduo  시리우스 쌍성(boss-twin.js): 위의 B 와 아레나 아래에 걸린 큰 A */
import { G, g } from './state.js';
import { TAU, PI, h01, clamp } from './util.js';
import { hsl } from './gfx.js';
import { surface, face, fillBody, circle } from './boss-art.js';
import { onset, remnant, hpRing } from './boss-art-dance.js';

/** 시리우스 B(혼자 나올 때: 멀리 도는 짝별 A 의 빛과 함께) */
export const drawWdwarf = (b, R, h) => dwarf(b, R, h, true);
/** 백색 왜성 몸. far: 멀리 기울어진 궤도를 도는 시리우스 A 의 빛도 그린다 */
function dwarf(b, R, h, far) {
  const T = G.T, oa = T * .35, ox = Math.cos(oa) * R * 3.4, oy = Math.sin(oa) * R * 1.1, back = far && Math.sin(oa) < 0;
  const companion = () => {   // 시리우스 A: 크고 부드러운 푸른 빛(몸은 화면 밖에 걸릴 만큼 크다는 느낌만)
    g.save(); g.globalCompositeOperation = 'lighter';
    const r = R * 1.5, cg = g.createRadialGradient(ox, oy, 0, ox, oy, r * 2.2);
    cg.addColorStop(0, 'rgba(255,255,255,.75)'); cg.addColorStop(.18, hsl(h - 4, 100, 82, .45)); cg.addColorStop(.5, hsl(h, 100, 66, .12)); cg.addColorStop(1, hsl(h, 100, 60, 0));
    g.fillStyle = cg; g.beginPath(); g.arc(ox, oy, r * 2.2, 0, TAU); g.fill();
    g.restore();
  };
  if (far) { g.save(); g.strokeStyle = hsl(h, 80, 80, .12); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, R * 3.4, R * 1.1, 0, 0, TAU); g.stroke(); g.restore(); }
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
  if (far && !back) companion();
}

/** 시리우스 A(쌍성의 아래 별): 크고 푸른 흰 주계열성. 망원경 사진처럼 겹겹의 빛무리 고리와 네 갈래 긴 회절 빛살, 천천히 자전하는 표면,
 *  위쪽(B 쪽)으로 흘러가는 빛의 흐름. 몸 아래쪽은 아레나 밑으로 잠긴다 */
function giantA(b, R, h) {
  const T = G.T;
  g.save(); g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(0, 0, R * .8, 0, 0, R * 3.2); halo.addColorStop(0, hsl(h, 100, 88, .5)); halo.addColorStop(.4, hsl(h, 100, 72, .14)); halo.addColorStop(1, hsl(h, 100, 60, 0));
  g.fillStyle = halo; g.beginPath(); g.arc(0, 0, R * 3.2, 0, TAU); g.fill();
  for (let i = 1; i <= 3; i++) { g.strokeStyle = hsl(h, 100, 86, .22 / i); g.lineWidth = 3 / i + 1; g.beginPath(); g.arc(0, 0, R * (1.25 + .45 * i) + 4 * Math.sin(T * .8 + i), 0, TAU); g.stroke(); }   // 빛무리 고리
  for (let i = 0; i < 4; i++) {   // 회절 빛살: 길고 가늘다
    const a = PI / 4 + i * PI / 2 + .03 * Math.sin(T * .4), L = R * (4.4 + .3 * Math.sin(T * 1.3 + i)), wd = R * .07, ux = Math.cos(a), uy = Math.sin(a);
    const lg = g.createLinearGradient(0, 0, ux * L, uy * L); lg.addColorStop(0, 'rgba(255,255,255,.9)'); lg.addColorStop(.25, hsl(h, 100, 86, .4)); lg.addColorStop(1, hsl(h, 100, 80, 0));
    g.fillStyle = lg; g.beginPath(); g.moveTo(-uy * wd, ux * wd); g.lineTo(ux * L, uy * L); g.lineTo(uy * wd, -ux * wd); g.closePath(); g.fill();
  }
  for (let i = 0; i < 14; i++) {   // 위로 흘러가는 빛의 흐름(B 쪽으로)
    const u = (T * .35 + h01(i + 500)) % 1, x = (h01(i + 501) - .5) * R * 1.6, y = -R * (1 + u * 2.6), al = .35 * Math.sin(u * PI);
    g.strokeStyle = hsl(h, 100, 88, al); g.lineWidth = 1.5 + 2 * h01(i + 502); g.beginPath(); g.moveTo(x, y + R * .35); g.lineTo(x * (1 - u * .3), y); g.stroke();
  }
  g.restore();
  fillBody(R, b.d.col, circle(R)); surface(R, h, 4);
  const core = g.createRadialGradient(-R * .25, -R * .3, 0, 0, 0, R); core.addColorStop(0, 'rgba(255,255,255,.7)'); core.addColorStop(.6, 'rgba(255,255,255,.12)'); core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  face('visor', R, h, b.state);
}

/** 시리우스 쌍성: 위의 B(목표) · 아래의 A. 두 별 사이를 잇는 옅은 중력의 다리 */
export function drawSiriusDuo(b, R, h) {
  if (!b.tw) { dwarf(b, R, h, true); return; }
  const al = b.tw.filter(t => !t.dead), A = b.tw.find(t => t.k === 'A'), B = b.tw.find(t => t.k === 'B');
  if (!A.dead && !B.dead) {
    const lg = g.createLinearGradient(0, 0, A.x - b.x, A.y - b.y); lg.addColorStop(0, hsl(h, 100, 90, .16)); lg.addColorStop(.5, hsl(h, 100, 80, .05)); lg.addColorStop(1, hsl(h, 100, 90, .16));
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = lg; g.lineWidth = R * .5; g.setLineDash([2, 14]); g.lineDashOffset = G.T * 40;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(A.x - b.x, A.y - b.y); g.stroke(); g.restore();
  }
  for (const t of b.tw) if (t.dead && t.deadT != null) { g.save(); g.translate(t.x - b.x, t.y - b.y); remnant(t); g.restore(); }
  for (const t of al) {
    g.save(); g.translate(t.x - b.x, t.y - b.y);
    (t.k === 'A' ? giantA : (bb, r, hh) => dwarf(bb, r, hh, false))(b, t.r, t.hue);
    onset(t);
    if (t.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + clamp(t.flash * 5, 0, .9) + ')'; g.beginPath(); g.arc(0, 0, t.r, 0, TAU); g.fill(); }
    if (b.state === 'fight') hpRing(t, t.goal ? '#e6f3ff' : '#7ab8ff');
    g.restore();
  }
}
