/* 메가 블랙홀 그림(웜홀과 함께 놓인다, special.js 의 wormLink).
 *  강착 원반은 정면에서 본 질감(온도 빛 · 궤도 방향으로 늘어진 난류 줄무늬 · 틈)을 한 번만 픽셀로 만들어 두고, 매 프레임 돌려
 *  도플러 빛을 입힌 뒤 기울여 납작하게 눌러 그린다(안쪽 층이 더 빨리 돈다).
 *  렌즈(그림자 · 몸 위로 휘어 넘어오는 뒤쪽 원반 아치 · 아래 얇은 띠 · 광자 고리)도 픽셀 단위로 한 번 계산한 그림이다.
 *  순서: 인력 우물 → 빨려드는 불씨 → 원반 뒤쪽 반 → 렌즈 → 원반 앞쪽 반 → 번짐 */
import { G, g } from './state.js';
import { TAU, PI, clamp } from './util.js';
import { baked } from './sprite-keep.js';

const DISK = { tilt: -.22, sq: .3, rin: 1.4, rout: 3.2, spin: .35, fast: 1.1 };   // 기울기 · 납작함(cos 기울기) · 안쪽·바깥 반지름(몸 배수) · 도는 빠르기(바깥 층 · 안쪽 층)
const P = 64;                                                                     // 질감 해상도: 몸 반지름 1 = 64px
const LENS = { out: 1.95 };                                                       // 렌즈 그림 반지름(몸 배수)

/* ---------- 질감 재료: 주기적인 값 잡음 ---------- */
const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const sm = t => t * t * (3 - 2 * t);
const step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function vnoise(u, v, per, s) {   // v 는 per 마다 이어진다(원반 한 바퀴)
  const i = Math.floor(u), j = Math.floor(v), fu = sm(u - i), fv = sm(v - j), j0 = ((j % per) + per) % per, j1 = (j0 + 1) % per;
  const a = hash(i, j0, s), b = hash(i + 1, j0, s), c = hash(i, j1, s), d = hash(i + 1, j1, s);
  return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
}
function fbm(u, v, per, s) { let t = 0, a = .5, n = 0; for (let o = 0; o < 4; o++) { t += vnoise(u, v, per, s + o) * a; n += a; u *= 2; v *= 2; per *= 2; a *= .5; } return t / n; }
/** 온도 빛: 0 식은 검붉음 → 1 흰빛 */
const HEAT = [[0, 70, 12, 24], [.25, 190, 50, 32], [.5, 255, 128, 48], [.75, 255, 205, 130], [1, 255, 250, 236]];
function heat(t) {
  t = clamp(t, 0, 1);
  for (let i = 1; i < HEAT.length; i++) if (t <= HEAT[i][0]) { const a = HEAT[i - 1], b = HEAT[i], f = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f]; }
  return HEAT[HEAT.length - 1].slice(1);
}
const canvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
/** 정사각 그림을 픽셀마다 채운다. f(X, Y)(몸 반지름 단위, 가운데 0) → [r, g, b, a(0~1)] 또는 null */
function paint(rad, f) {
  const n = Math.ceil(rad * 2 * P), c = canvas(n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const o = f((px + .5) / P - rad, (py + .5) / P - rad); if (!o) continue;
    const k = (py * n + px) * 4; d[k] = o[0]; d[k + 1] = o[1]; d[k + 2] = o[2]; d[k + 3] = clamp(o[3], 0, 1) * 255;
  }
  x.putImageData(im, 0, 0); return c;
}

/* ---------- 강착 원반(정면) ---------- */
/** 원반 질감 한 층. lo~hi 는 원반 폭(0 안쪽 ~ 1 바깥) 중 이 층이 맡는 곳, s 는 잡음 씨앗 */
function diskLayer(lo, hi, s, gain) {
  const { rin, rout } = DISK;
  return paint(rout, (X, Y) => {
    const R = Math.hypot(X, Y), u = (R - rin) / (rout - rin); if (u < -.06 || u > 1) return null;
    const phi = (Math.atan2(Y, X) / TAU + 1) % 1, n = fbm(u * 26, phi * 10, 10, s), lane = .55 + .45 * step(.3, .6, fbm(u * 60, phi * 3, 3, s + 20));   // 틈: 반지름 방향으로 잘게, 둘레로는 길게
    const t = Math.pow(1 - clamp(u, 0, 1), 1.25), edge = step(-.05, .04, u) * (1 - step(.5, 1, u)) * step(lo - .1, lo, u) * (1 - step(hi - .1, hi, u));
    const I = (t * 1.3 + .25) * (.35 + 1.6 * n * n) * lane * edge * gain * 1.7;
    return [...heat(t * (.75 + .45 * n)), 1 - Math.exp(-I * 1.6)];
  });
}
/** 렌즈: 그림자 · 위로 넘어오는 아치(뒤쪽 원반의 상) · 아래 얇은 띠 · 광자 고리. 오른쪽(다가오는 쪽)이 밝다 */
function lensSprite() {
  return paint(LENS.out, (X, Y) => {
    const rho = Math.hypot(X, Y); if (rho > LENS.out) return null;
    const th = Math.atan2(Y, X), up = Math.pow(Math.max(0, -Y / rho), .55), dn = Math.pow(Math.max(0, Y / rho), .8) * .5, dop = 1 + .55 * Math.cos(th);
    const q = (rho - 1.04) / .42, qb = (rho - 1.02) / .2, n = fbm(clamp(q, 0, 1) * 22, (th / TAU + 1) % 1 * 8, 8, 9);
    const arch = q > 0 && q < 1 ? up * step(0, .05, q) * Math.pow(1 - q, 1.3) * (.2 + 2.2 * n * n) * 1.6 : 0;
    const band = qb > 0 && qb < 1 ? dn * step(0, .12, qb) * Math.pow(1 - qb, 2) : 0;
    const ring = Math.exp(-(((rho - 1.03) / .022) ** 2)) * (1 + .4 * Math.cos(th)), glow = Math.exp(-(((rho - 1.05) / .09) ** 2)) * .14;
    const Ia = (arch + band) * dop * 1.15, c = heat(.95 - clamp(q, 0, 1) * .8);
    const la = Math.min(1, Ia + ring + glow), sh = 1 - step(.985, 1.002, rho), A = sh + la * (1 - sh); if (A <= 0) return null;
    const mix = (ch, w) => (c[ch] * Ia + w * ring + [255, 214, 150][ch] * glow) / Math.max(1e-4, Ia + ring + glow);
    const k = la * (1 - sh) / A;   // 그림자와 빛을 섞은 색(검정 위에 빛)
    return [mix(0, 255) * k, mix(1, 248) * k, mix(2, 232) * k, A];
  });
}

// 처음 그릴 때 한 번 굽는다. 폰에서 그림이 비면(sprite-keep.js) 다시 굽는다 — 안 그러면 원반·그림자가 사라진 블랙홀이 된다
const art = baked(() => ({ outer: diskLayer(.25, 1.1, 1, 1), inner: diskLayer(-.1, .5, 5, .75), lens: lensSprite(), buf: canvas(Math.ceil(DISK.rout * 2 * P)) }), A => [A.lens, A.outer, A.inner]);

/** 이번 프레임의 원반(정면): 두 층을 각자 빠르기로 돌리고, 다가오는 오른쪽은 희게 · 멀어지는 왼쪽은 붉고 어둡게 물들인다 */
function diskFrame(h) {
  const A = art(), b = A.buf, x = b.getContext('2d'), n = b.width, c = n / 2, T = G.T + h.ph * 3;
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, n, n);
  for (const [img, w, op] of [[A.outer, DISK.spin, 'source-over'], [A.inner, DISK.fast, 'lighter']]) {
    x.globalCompositeOperation = op; x.setTransform(1, 0, 0, 1, c, c); x.rotate(T * w); x.drawImage(img, -c, -c);
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop';
  const red = x.createLinearGradient(0, 0, n, 0); red.addColorStop(0, 'rgba(60,0,20,.62)'); red.addColorStop(.5, 'rgba(60,0,20,0)'); red.addColorStop(1, 'rgba(60,0,20,0)');
  x.fillStyle = red; x.fillRect(0, 0, n, n);
  const hot = x.createLinearGradient(0, 0, n, 0); hot.addColorStop(0, 'rgba(255,250,240,0)'); hot.addColorStop(.5, 'rgba(255,250,240,0)'); hot.addColorStop(1, 'rgba(255,250,240,.45)');
  x.fillStyle = hot; x.fillRect(0, 0, n, n);
  return b;
}
/** 원반: 뒤(back)는 통째로, 앞(front)은 그림자 위로 지나는 아래쪽만 다시 그린다(반으로 오린 이음매가 보이지 않게) */
function diskPass(h, b, front) {
  const s = h.r / P;
  g.save(); g.translate(h.x, h.y); g.rotate(DISK.tilt);
  if (front) { g.beginPath(); g.arc(0, 0, h.r * .99, 0, PI); g.clip(); }
  g.scale(s, s * DISK.sq); g.drawImage(b, -b.width / 2, -b.height / 2);
  g.restore();
}

/* ---------- 빨려드는 불씨 ---------- */
/** 인력 범위 끝에서 태어나 네 갈래 나선 팔을 따라 감겨 들며(안쪽일수록 빨리 돈다) 원반 면으로 눌리고 뜨거워진다.
 *  꼬리는 지나온 나선을 따라 휘게 여러 점으로 긋는다 */
const INFALL = { n: 70, arms: 4, life: 3.2, turns: 1.6, tail: .06, seg: 10 };
function infall(h) {
  const T = G.T, r = h.r, x = h.x, y = h.y, R0 = h.pull * .95, R1 = r * 1.05, c = Math.cos(DISK.tilt), sn = Math.sin(DISK.tilt), C = INFALL;
  const at = (i, k) => {   // k 0(태어남) → 1(지평선)
    const e = k * k, rr = R0 + (R1 - R0) * e, an = h.ph + (i % C.arms) * TAU / C.arms + ((i * 0.618) % 1 - .5) * .5 + T * .25 + C.turns * TAU * Math.pow(e, 1.3);
    const sq = 1 - (1 - DISK.sq) * Math.min(1, e * 1.2), ex = Math.cos(an) * rr, ey = Math.sin(an) * rr * sq;   // 안으로 갈수록 원반 면으로 눌린다
    return [x + ex * c - ey * sn, y + ex * sn + ey * c];
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < C.n; i++) {
    const k = (T / C.life + i / C.n * 2.7) % 1, al = Math.min(1, k * 5) * (1 - Math.pow(k, 10)), hot = k * k;
    g.strokeStyle = 'rgba(255,' + Math.round(130 + 120 * hot) + ',' + Math.round(80 + 165 * hot) + ',' + (.12 + .55 * hot) * al + ')';
    g.lineWidth = .5 + 1.5 * hot;
    g.beginPath();
    for (let j = 0; j <= C.seg; j++) { const [px, py] = at(i, Math.max(0, k - C.tail * (1 - j / C.seg))); j ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
    if (hot > .45) { const [px, py] = at(i, k); g.fillStyle = 'rgba(255,250,235,' + al * (hot - .45) * 1.6 + ')'; g.beginPath(); g.arc(px, py, 1 + 2 * hot, 0, TAU); g.fill(); }
  }
}

export function drawMegaHole(h) {
  const T = G.T, x = h.x, y = h.y, r = h.r, A = art();
  g.save();
  // 인력 범위: 아주 옅게 어두워지는 우물과 천천히 안으로 흐르는 점선
  const well = g.createRadialGradient(x, y, r, x, y, h.pull); well.addColorStop(0, 'rgba(0,0,0,.6)'); well.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = well; g.beginPath(); g.arc(x, y, h.pull, 0, TAU); g.fill();
  g.setLineDash([5, 12]); g.lineDashOffset = T * 18; g.strokeStyle = 'rgba(200,150,255,.28)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, h.pull, 0, TAU); g.stroke(); g.setLineDash([]);
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(x, y, r, x, y, r * 4.2); halo.addColorStop(0, 'rgba(255,160,80,.18)'); halo.addColorStop(.35, 'rgba(255,110,60,.08)'); halo.addColorStop(1, 'rgba(255,90,60,0)');
  g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 4.2, 0, TAU); g.fill();
  infall(h);
  g.restore();
  const b = diskFrame(h);
  diskPass(h, b, false);   // 원반 전체(뒤)
  g.save(); g.translate(x, y); g.rotate(DISK.tilt); const s = r / P, L = A.lens.width / 2; g.scale(s, s); g.drawImage(A.lens, -L, -L); g.restore();
  diskPass(h, b, true);    // 그림자 앞을 지나는 원반
  g.save(); g.globalCompositeOperation = 'lighter';   // 광자 고리 둘레의 은은한 번짐(살짝 숨쉰다)
  const bl = g.createRadialGradient(x, y, r * .95, x, y, r * 1.6), a = .12 + .05 * Math.sin(T * 2.3 + h.ph);
  bl.addColorStop(0, 'rgba(255,225,170,' + a + ')'); bl.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = bl; g.beginPath(); g.arc(x, y, r * 1.6, 0, TAU); g.arc(x, y, r * .98, 0, TAU, true); g.fill('evenodd');
  g.restore();
}
