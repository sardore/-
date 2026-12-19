/* 독수리 성운(M16)의 공용 그림: 창조의 기둥. 하늘 연출(draw-theme.js) · 가까운 연출(draw-theme-near.js) · 성도 천체(draw-map-look.js) ·
 * 보스 '창조의 기둥'(boss-art-eagle.js)이 같은 그림을 쓴다.
 * 기둥은 선으로 긋지 않고 면으로 칠한다: 덩어리진 먼지 구름이 쌓인 몸, 빛이 오는 쪽 가장자리가 금빛으로 이온화되어 번지는 후광,
 * 몸 안의 밝고 어두운 구름 덩이, 머리에서 빛 쪽으로 피어오르는 증발 가스. 한 번 칠한 기둥은 스프라이트로 구워 두고 그대로 찍는다 */
import { G, g, V } from './state.js';
import { TAU, h01 } from './util.js';

/** 기둥 셋: 가로 자리 · 높이 · 폭 · 기울기(모두 h 에 대한 비율). 왼쪽이 가장 높고 오른쪽이 가장 낮다 */
export const PILLARS = [{ x: -.4, h: 1, w: .3, lean: -.05 }, { x: .04, h: .64, w: .25, lean: .05 }, { x: .4, h: .44, w: .21, lean: .1 }];

const CACHE = new Map(), CACHE_MAX = 90;
const hsla = (c, dl, a) => 'hsla(' + c[0] + ',' + c[1] + '%,' + Math.max(0, Math.min(100, c[2] + dl)) + '%,' + a + ')';

/** 기둥의 윤곽(스프라이트 좌표, 밑동 가운데 (bx, by)). 위로 갈수록 가늘고, 가장자리가 구름처럼 울퉁불퉁하다(울퉁불퉁함의 크기는 폭에 맞춘다) */
function outline(c, bx, by, h, w, lean, seed) {
  const n = Math.max(24, Math.round(h / w * 10)), q = h / w;
  const cx = u => bx + lean * h * u + Math.sin(u * q * .7 + seed) * w * .07;
  const hw = (u, sd) => {
    const bump = .14 * Math.sin(u * q * 2.3 + seed * 3 + sd) + .09 * Math.sin(u * q * 5.1 + seed * 7 - sd * 2) + .05 * Math.sin(u * q * 9.7 + seed + sd * 5);
    return w * .5 * (1 - .38 * u) * (1 + bump) * (u > .92 ? Math.sqrt(Math.max(0, (1 - u) / .08)) * .45 + .55 : 1);
  };
  c.beginPath();
  for (let i = 0; i <= n; i++) { const u = i / n; c.lineTo(cx(u) - hw(u, 1), by - h * u); }
  const ty = by - h; c.bezierCurveTo(cx(1) - hw(1, 1) * 1.4, ty - w * .42, cx(1) + hw(1, -1) * 1.4, ty - w * .42, cx(1) + hw(1, -1), ty);   // 둥근 머리
  for (let i = n; i >= 0; i--) { const u = i / n; c.lineTo(cx(u) + hw(u, -1), by - h * u); }
  c.closePath();
  return { cx, hw };
}

/** 기둥 하나를 스프라이트에 칠한다 */
function paint(c, bx, by, h, w, lean, seed, tone) {
  const body = tone.body, rim = tone.rim, lit = tone.lit || -1;
  // 후광: 이온화된 가장자리 빛이 몸 둘레로 번진다
  c.save(); c.shadowColor = hsla(rim, -6, .75); c.shadowBlur = w * .45; c.fillStyle = hsla(body, 0, 1); outline(c, bx, by, h, w, lean, seed); c.fill(); c.restore();
  const { cx, hw } = outline(c, bx, by, h, w, lean, seed);
  const vg = c.createLinearGradient(0, by, 0, by - h);   // 몸: 아래는 어둡고 머리 쪽이 녹슨 빛
  vg.addColorStop(0, hsla(body, -2, 1)); vg.addColorStop(.6, hsla(body, 3, 1)); vg.addColorStop(1, hsla(body, 10, 1));
  c.fillStyle = vg; c.fill();
  c.save(); c.clip();
  const span = w * 1.6 + Math.abs(lean) * h, x0 = bx - span, x1 = bx + span + lean * h;
  const sg = c.createLinearGradient(lit < 0 ? x0 : x1, 0, lit < 0 ? x1 : x0, 0);   // 빛 받는 쪽은 밝고 반대쪽은 그늘
  sg.addColorStop(.28, hsla(rim, -18, .55)); sg.addColorStop(.42, hsla(rim, -30, .12)); sg.addColorStop(.6, hsla(body, -6, 0)); sg.addColorStop(.75, hsla(body, -8, .45));
  c.fillStyle = sg; c.fillRect(x0 - w, by - h - w, x1 - x0 + w * 2, h + w * 2);
  const nb = Math.round(h / w * 5);   // 몸 안의 구름 덩이: 그늘진 덩이와 빛을 받은 덩이
  for (let i = 0; i < nb; i++) {
    const u = h01(seed * 31 + i) * .97, side = h01(seed * 37 + i) * 2 - 1, px = cx(u) + side * hw(u, 0) * .8, py = by - h * u, r = w * (.12 + .22 * h01(seed * 41 + i));
    const bright = side * lit > .1 && h01(seed * 43 + i) < .55;
    const rg = c.createRadialGradient(px + lit * r * .3, py - r * .3, 0, px, py, r);
    if (bright) { rg.addColorStop(0, hsla(rim, -14, .32)); rg.addColorStop(1, hsla(rim, -20, 0)); }
    else { rg.addColorStop(0, hsla(body, -5, .5)); rg.addColorStop(1, hsla(body, -5, 0)); }
    c.fillStyle = rg; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
  }
  const hx = cx(1), hy = by - h, hr = hw(.9, 0) * 1.6;   // 머리: 별빛이 정면으로 닿아 가장 밝다
  const hg = c.createRadialGradient(hx + lit * hr * .3, hy - hr * .2, 0, hx, hy + hr * .3, hr * 1.4);
  hg.addColorStop(0, hsla(rim, 4, .75)); hg.addColorStop(.5, hsla(rim, -14, .28)); hg.addColorStop(1, hsla(rim, -20, 0));
  c.fillStyle = hg; c.fillRect(hx - hr * 2, hy - hr * 2, hr * 4, hr * 4);
  const fade = c.createLinearGradient(0, by, 0, by - h * .14);   // 밑동은 아래로 옅어진다
  fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = fade; c.fillRect(x0 - w, by - h * .14, x1 - x0 + w * 2, h * .14 + 2);
  c.restore();
  c.save(); c.globalCompositeOperation = 'lighter';   // 증발 가스: 머리에서 빛 쪽 위로 피어오르는 옅은 가스 자락
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + lit * (.25 + .5 * h01(seed * 53 + i)), d = w * (.25 + .55 * h01(seed * 59 + i)), px = hx + Math.cos(a) * d, py = hy + Math.sin(a) * d, r = w * (.18 + .18 * h01(seed * 61 + i));
    const eg = c.createRadialGradient(px, py, 0, px, py, r); eg.addColorStop(0, hsla(rim, -6, .22)); eg.addColorStop(1, hsla(rim, -10, 0));
    c.fillStyle = eg; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
  }
  c.restore();
}

// 캔버스 객체가 살아 있어도 배경 복귀나 메모리 회수 뒤 그림만 비어 있을 수 있다.
// 매 프레임 GPU를 읽지 않고, 몸통 안쪽 한 픽셀만 주기적으로 확인한다.
const CHECK_MS = 1000;
function intact(entry) {
  const { sp, ctx, px, py } = entry;
  if (!sp.width || !sp.height || ctx.isContextLost?.()) return false;
  const now = performance.now();
  if (now < entry.nextCheck) return true;
  entry.nextCheck = now + CHECK_MS;
  return ctx.getImageData(px, py, 1, 1).data[3] !== 0;
}

/** 기둥 하나. (x, base) 밑동 가운데, h 높이, w 밑동 폭, lean 기울기(h 에 대한 비율), seed 모양.
 *  tone: { body [h,s,l] 몸 색, rim [h,s,l] 이온화된 가장자리 색, a 진하기, knots 머리의 반짝이는 별 탄생 매듭 수, lit 빛이 오는 쪽(-1 왼쪽 기본, 1 오른쪽) }.
 *  모양은 스프라이트로 구워 두고(크기가 같으면 다시 쓴다) 지금 변환 그대로 찍는다 */
export function pillar(x, base, h, w, lean, seed, tone) {
  if (h < 2 || w < 1) return;
  const k = Math.min(3, V.S * V.DPR * (tone.res || 1)), pad = w * 1.2, left = pad + Math.max(0, -lean * h), cw = left + pad + Math.max(0, lean * h), ch = h + w * 1.3;
  const key = [Math.round(h), Math.round(w * 2), Math.round(lean * 100), seed, tone.body, tone.rim, tone.lit || -1, Math.round(k * 4)].join('|');
  let entry = CACHE.get(key);
  if (!entry || !intact(entry)) {
    const sp = document.createElement('canvas'); sp.width = Math.ceil(cw * k); sp.height = Math.ceil(ch * k);
    const ctx = sp.getContext('2d');
    if (!ctx || ctx.isContextLost?.()) return;
    ctx.scale(k, k); paint(ctx, left, ch, h, w, lean, seed, tone);
    // 가운데 단면의 중심은 윤곽의 흔들림과 밑동 투명 처리에서 벗어난다.
    entry = { sp, ctx, px: Math.floor((left + lean * h / 2) * k), py: Math.floor((ch - h / 2) * k),
      nextCheck: performance.now() + CHECK_MS * h01(seed) };
    sp.addEventListener('contextlost', () => {
      if (CACHE.get(key) === entry) CACHE.delete(key);
    }, { once: true });
    CACHE.set(key, entry); if (CACHE.size > CACHE_MAX) CACHE.delete(CACHE.keys().next().value);
  }
  const a0 = g.globalAlpha; g.globalAlpha = a0 * (tone.a == null ? 1 : tone.a);
  g.drawImage(entry.sp, x - left, base - ch, cw, ch);
  g.globalAlpha = a0;
  if (tone.knots) {   // 별 탄생 매듭: 머리 둘레에서 반짝인다(굽지 않고 매번)
    const hx = x + lean * h, hy = base - h, T = G.T;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < tone.knots; i++) {
      const kx = hx + (h01(seed * 7 + i) - .5) * w * .5, ky = hy + w * (.1 + .9 * h01(seed * 7 + i + 3)), tw = .5 + .5 * Math.sin(T * 2.4 + i + seed);
      g.fillStyle = hsla(tone.rim, 22, (.35 + .5 * tw) * (tone.a == null ? 1 : tone.a)); g.beginPath(); g.arc(kx, ky, Math.max(.7, w * .03 * (1 + tw * .5)), 0, TAU); g.fill();
    }
    g.restore();
  }
}
/** 창조의 기둥 셋을 (x, base) 밑동 기준, 가장 높은 기둥의 높이 h 로 */
export function pillars(x, base, h, tone) {
  PILLARS.forEach((p, i) => pillar(x + p.x * h, base, h * p.h, h * p.w, p.lean, i + 1, tone));
}
