/* 쌍성의 춤(6B) 보스 셋의 몸 그림. boss-art.js 의 ART 에 등록된다. 원점은 보스 중심(호출 전에 translate/scale 되어 있다)
 *   capella  카펠라: 크고 느린 금빛 거성 Aa 와 작고 날카로운 흰 별 Ab. 두 별은 boss-twin.js 가 정한 자리에 그리고, 별마다 남은 체력을 테로 보인다
 *            분노해도 제 색·얼굴 틀은 그대로이고 RAGE_IN 초에 걸쳐 더 밝고 거세진다: Aa 는 금빛 그대로 부풀어 몸 둘레로 불티를 빨아들이며 맥박 치고,
 *            Ab 는 푸른 흰빛 그대로 빛살이 길고 빨라져 푸른 플라스마 꼬리를 끌며 날뛴다
 *   sheliak  셸리악(β Lyr): 짝별 쪽으로 늘어진 물방울 모양 주성과, 두꺼운 강착 원반에 묻힌 짝별. 주성에서 원반으로 물질이 흘러든다
 *   rednova  V1309 전갈자리: 처음에는 한 껍질에 싸인 땅콩 모양 접촉 쌍성이 빠르게 돌고, 분노(b.merged)하면 하나로 합쳐진 붉은 신성이 된다 */
import { G, g } from './state.js';
import { PI, TAU, clamp, lerp, smooth, easeOut } from './util.js';
import { hsl } from './gfx.js';
import { surface, face } from './boss-art.js';
import { TWIN } from './boss-twin.js';
import { RED } from './star-dance.js';

const glow = (x, y, r0, r1, c0, c1) => { const gl = g.createRadialGradient(x, y, r0, x, y, r1); gl.addColorStop(0, c0); gl.addColorStop(1, c1); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r1, 0, TAU); g.fill(); };
function ball(R, c0, c1, c2) {
  const bd = g.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R);
  bd.addColorStop(0, c0); bd.addColorStop(.55, c1); bd.addColorStop(1, c2);
  g.fillStyle = bd; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.stroke();
}
/** 두 색(#rrggbb 또는 [r,g,b,a]) 사이 k 의 색 'rgba(…)': 분노로 바뀌는 색이 한 번에 뒤집히지 않고 스며들게 */
const rgbOf = c => Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(1);
function mix(c0, c1, k) { const a = rgbOf(c0), b = rgbOf(c1), v = a.map((x, i) => lerp(x, b[i] ?? 1, k)); return 'rgba(' + v.slice(0, 3).map(Math.round).join(',') + ',' + v[3].toFixed(3) + ')'; }
/** 분노가 차오르는 시간(초): 색·빛·빛살·얼굴이 이만큼에 걸쳐 스며든다 */
const RAGE_IN = 2.4;
/** 분노 정도 0 → 1 (부드럽게) */
const rageK = t => t.rage ? smooth(clamp(t.rt / RAGE_IN, 0, 1)) : 0;
/** 얼굴: 평소 얼굴에서 분노 얼굴로 겹쳐 바뀐다(한 프레임에 뒤집히지 않게) */
function rageFace(t, calm, mad, R, hue, st) {
  const f = t.rage ? smooth(clamp((t.rt - .15) / 1.1, 0, 1)) : 0;
  if (f < 1) { g.save(); g.globalAlpha *= 1 - f; face(calm, R, hue, st); g.restore(); }
  if (f > 0) { g.save(); g.globalAlpha *= f; face(mad, R, hue, st); g.restore(); }
}
/** 분노가 시작되는 순간: 몸 둘레가 잠깐 환해지고 고리가 튀어 나간다 */
export function onset(t) {
  const k = t.rage ? clamp(t.rt / .7, 0, 1) : 1; if (k >= 1) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  glow(0, 0, t.r * .6, t.r * (1.3 + k), 'rgba(255,255,255,' + (.35 * (1 - k)) + ')', 'rgba(255,240,220,0)');
  g.strokeStyle = 'rgba(255,240,210,' + (1 - k) + ')'; g.lineWidth = 4 * (1 - k) + 1; g.beginPath(); g.arc(0, 0, t.r * (1 + 1.6 * easeOut(k)), 0, TAU); g.stroke();
  g.restore();
}
/** 쓰러진 별의 잔해: 퍼지는 성운 껍질 두 겹과 식어 가며 오그라드는 흰 심 */
const REMNANT = 2.4;
export function remnant(t) {
  const k = (G.T - t.deadT) / REMNANT; if (!(k >= 0 && k < 1)) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [sp, w, a] of [[1, 10, .5], [.7, 5, .7]]) { const r = t.r * (1 + 3.2 * easeOut(k * sp)); g.strokeStyle = hsl(t.hue, 100, 70, a * (1 - k)); g.lineWidth = w * (1 - k) + 1; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  glow(0, 0, 0, t.r * 2.2 * (1 - k * .5), hsl(t.hue, 100, 70, .35 * (1 - k)), hsl(t.hue, 100, 60, 0));
  const cr = t.r * .32 * (1 - k * .7); glow(0, 0, 0, cr * 2.4, 'rgba(255,255,255,' + (1 - k) + ')', 'rgba(200,220,255,0)');
  g.restore();
}
/** 별마다 남은 체력: 몸 둘레의 얇은 테 */
export function hpRing(t, c) {
  const f = clamp(t.hp / t.max, 0, 1), r = t.r + 7;
  g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r, -PI / 2, -PI / 2 + TAU * f); g.stroke();
}

/* ---------- 카펠라 ---------- */
function giantAa(b, t, h) {
  const T = G.T, R = t.r, rg = rageK(t), hh = h - 8 * rg, beat = rg * (.5 + .5 * Math.sin(T * 5));   // 분노: 금빛은 그대로, 빛이 커지고 맥박 친다
  g.save(); g.globalCompositeOperation = 'lighter';
  glow(0, 0, R * .6, R * (2.3 + .6 * rg + .25 * beat), hsl(hh, 100, 60 + 6 * rg, .45 + .25 * rg), hsl(hh, 100, 50, 0));
  g.lineCap = 'round';
  for (let i = 0; i < 5; i++) {   // 느릿한 홍염 고리
    const a = i * 1.26 + T * .12, k = .5 + .5 * Math.sin(T * .9 + i * 2.3), r1 = R * (1.15 + .3 * k);
    g.strokeStyle = hsl(hh - 8, 100, 62 + 8 * rg, .35 + .3 * k + .2 * rg); g.lineWidth = (3 + 3 * k) * (1 + .5 * rg);
    g.beginPath(); g.arc(Math.cos(a) * (R + r1) / 2, Math.sin(a) * (R + r1) / 2, R * (.24 + .14 * k), a + PI * .55, a + PI * 1.45); g.stroke();
  }
  if (rg > 0) for (let i = 0; i < 3; i++) { const k = (T * .7 + i / 3) % 1; g.strokeStyle = hsl(hh, 100, 65, .4 * (1 - k)); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * (2.4 - 1.3 * k), 0, TAU); g.stroke(); }   // 빨려 드는 고리
  g.restore();
  ball(R, '#fffbe8', hsl(hh, 100, 62 + 6 * rg), hsl(hh - 14, 80, 30 + 6 * rg));
  surface(R, hh, 3);
  rageFace(t, 'uneven', 'cyclops', R, hh, b.state);
}
function dwarfAb(b, t, h) {
  const T = G.T, R = t.r, rg = rageK(t), sp = lerp(3.2, 7, rg), beat = rg * (.5 + .5 * Math.sin(T * 7));   // 분노: 푸른 흰빛 그대로, 빛이 커지고 빛살이 길고 빨라진다
  g.save(); g.globalCompositeOperation = 'lighter';
  glow(0, 0, R * .4, R * (2.4 + .8 * rg + .3 * beat), mix([200, 225, 255, .6], [185, 215, 255, .85], rg), mix([150, 190, 255, 0], [120, 160, 255, 0], rg));
  for (let i = 0; i < 8; i++) {   // 날카로운 빛살: 빠르게 돈다
    const a = i / 8 * TAU + T * sp * .3, L = R * (1.7 + .6 * rg + .5 * Math.sin(T * sp + i * 1.9));
    g.fillStyle = mix([215, 235, 255, .6], [230, 242, 255, .8], rg);
    g.beginPath(); g.moveTo(Math.cos(a - .14) * R * .8, Math.sin(a - .14) * R * .8); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + .14) * R * .8, Math.sin(a + .14) * R * .8); g.closePath(); g.fill();
  }
  g.restore();
  ball(R, '#ffffff', mix('#dcebff', '#c4dcff', rg), mix('#4a6ab8', '#3446c0', rg));
  rageFace(t, 'spark', 'slit', R, 210 + 15 * rg, b.state);
}
function frenzyTrail(b, t) {
  if (t.tr.length < 2) return;
  const T = G.T, F = TWIN.frenzy;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const [wk, col] of [[2.4, '110,150,255'], [1.2, '170,205,255'], [.4, '240,248,255']]) {   // Ab 의 푸른 흰빛 플라스마
    for (let i = 1; i < t.tr.length; i++) {
      const q0 = t.tr[i - 1], q = t.tr[i], u = 1 - (T - q.t) / F.life; if (u <= 0) continue;
      g.strokeStyle = 'rgba(' + col + ',' + (.65 * u) + ')'; g.lineWidth = F.band * wk * u + 1;
      g.beginPath(); g.moveTo(q0.x - b.x, q0.y - b.y); g.lineTo(q.x - b.x, q.y - b.y); g.stroke();
    }
  }
  g.restore();
}
export function drawCapella(b, R, h) {
  if (!b.tw) return;
  if (b.state === 'dying') { const t = b.twLast || b.tw[0]; g.save(); (t.k === 'Aa' ? giantAa : dwarfAb)(b, t, h); g.restore(); return; }   // 마지막 별은 분노한 모습 그대로 죽는다
  const al = b.tw.filter(t => !t.dead);
  if (al.length > 1) {   // 공통 궤도: 옅은 점선 타원
    g.strokeStyle = 'rgba(255,220,140,.2)'; g.lineWidth = 1.5; g.setLineDash([4, 8]); g.lineDashOffset = -G.T * 20;
    g.beginPath(); g.ellipse(0, 0, R * TWIN.ro, R * TWIN.ro * .5, 0, 0, TAU); g.stroke(); g.setLineDash([]);
  }
  for (const t of b.tw) if (t.dead && t.deadT != null) { g.save(); g.translate(t.x - b.x, t.y - b.y); remnant(t); g.restore(); }
  for (const t of al) if (t.k === 'Ab' && t.rage) frenzyTrail(b, t);
  for (const t of al.slice().sort((u, v) => u.y - v.y)) {
    g.save(); g.translate(t.x - b.x, t.y - b.y);
    (t.k === 'Aa' ? giantAa : dwarfAb)(b, t, h);
    onset(t);
    if (t.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + clamp(t.flash * 5, 0, .9) + ')'; g.beginPath(); g.arc(0, 0, t.r, 0, TAU); g.fill(); }
    if (b.state === 'fight') hpRing(t, t.k === 'Aa' ? '#ffc94a' : '#bcd8ff');
    g.restore();
  }
}

/* ---------- 셸리악 ---------- */
export function drawSheliak(b, R, h) {
  const T = G.T, a = T * .35, cx = Math.cos(a) * R * 1.7, cy = Math.sin(a) * R * .45, front = Math.sin(a) > 0, tip = Math.atan2(cy, cx);
  const disk = () => {   // 짝별: 두꺼운 원반에 묻혀 보이지 않고, 위아래로 가는 제트를 뿜는다
    g.save(); g.translate(cx, cy);
    g.globalCompositeOperation = 'lighter';
    for (const sg of [-1, 1]) { const jl = g.createLinearGradient(0, 0, 0, sg * R * 1.6); jl.addColorStop(0, 'rgba(170,220,255,.6)'); jl.addColorStop(1, 'rgba(120,180,255,0)'); g.fillStyle = jl; g.beginPath(); g.moveTo(-R * .06, 0); g.lineTo(R * .06, 0); g.lineTo(R * .18, sg * R * 1.6); g.lineTo(-R * .18, sg * R * 1.6); g.closePath(); g.fill(); }
    glow(0, 0, R * .1, R * 1.1, 'rgba(140,210,255,.45)', 'rgba(80,150,255,0)');
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) { const f = i / 6, rx = R * (.95 - f * .55); g.strokeStyle = hsl(205 - f * 30, 90, 55 + f * 30, .85); g.lineWidth = R * .1; g.beginPath(); g.ellipse(0, 0, rx, rx * .3, -.2, 0, TAU); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 5; i++) { const q = T * (2.5 - i * .25) + i * 1.3, rx = R * (.45 + i * .1); g.beginPath(); g.arc(Math.cos(q) * rx * Math.cos(.2) - Math.sin(q) * rx * .3 * Math.sin(-.2), Math.cos(q) * rx * Math.sin(-.2) + Math.sin(q) * rx * .3 * Math.cos(.2), 2.2, 0, TAU); g.fill(); }
    g.restore();
  };
  const stream = () => {   // 주성의 끝(L1)에서 원반으로 흘러드는 물질
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const x0 = Math.cos(tip) * R * 1.15, y0 = Math.sin(tip) * R * 1.15, mx = (x0 + cx) / 2 - Math.sin(tip) * R * .5, my = (y0 + cy) / 2 + Math.cos(tip) * R * .5;
    for (const [w, c] of [[R * .3, 'rgba(120,200,255,.2)'], [R * .12, 'rgba(190,235,255,.6)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, cx, cy); g.stroke(); }
    g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const u = (T * 1.2 + i / 5) % 1, v = 1 - u; g.beginPath(); g.arc(v * v * x0 + 2 * v * u * mx + u * u * cx, v * v * y0 + 2 * v * u * my + u * u * cy, 2.6 * (1 - u * .5), 0, TAU); g.fill(); }
    g.restore();
  };
  if (!front) { disk(); stream(); }
  g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 0, R * .5, R * 2.4, hsl(h, 95, 65, .45), hsl(h, 95, 60, 0)); g.restore();
  // 물방울 모양 주성: 짝별 쪽으로 뾰족하게 늘어진다
  const path = () => { for (let i = 0; i <= 64; i++) { const th = i / 64 * TAU, c = Math.cos(th - tip), r = R * (1 + .32 * Math.pow(Math.max(0, c), 6)); i ? g.lineTo(Math.cos(th) * r, Math.sin(th) * r) : g.moveTo(Math.cos(th) * r, Math.sin(th) * r); } g.closePath(); };
  const bd = g.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R * 1.2); bd.addColorStop(0, b.d.col[0]); bd.addColorStop(.55, b.d.col[1]); bd.addColorStop(1, b.d.col[2]);
  g.fillStyle = bd; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); path(); g.fill(); g.stroke();
  surface(R, h, 5, path);
  face('angular', R, h, b.state);
  if (front) { stream(); disk(); }
}

/* ---------- V1309 전갈자리 ---------- */
export function drawRednova(b, R, h) {
  const T = G.T, m = b.merged || 0;
  if (m >= RED.snap) {   // 합쳐진 붉은 신성: 맞닿아 터진 직후 부풀어 오르며(살짝 넘쳤다 가라앉는다) 먼지 껍질이 퍼지기 시작한다
    const k = (m - RED.snap) / (1 - RED.snap), RR = R * 1.18 * (.78 + .22 * easeOut(k) + .1 * Math.sin(clamp(k * 1.3, 0, 1) * PI));
    g.save(); g.globalCompositeOperation = 'lighter';
    glow(0, 0, RR * .5, RR * 3, 'rgba(255,90,50,' + (.55 + .35 * (1 - k)) + ')', 'rgba(200,30,20,0)');
    for (let i = 0; i < 4; i++) { const q = (T * .35 + i / 4) % 1; g.strokeStyle = 'rgba(255,' + (120 + 80 * q | 0) + ',90,' + .45 * (1 - q) * k + ')'; g.lineWidth = 6 * (1 - q) + 1; g.beginPath(); g.ellipse(0, 0, RR * (1.1 + 1.8 * q), RR * (1 + 1.6 * q), .3, 0, TAU); g.stroke(); }
    g.restore();
    ball(RR, '#ffe8d0', '#ff6a3a', '#5a0a06'); surface(RR, h, 2);
    g.save(); g.beginPath(); g.arc(0, 0, RR, 0, TAU); g.clip(); g.strokeStyle = 'rgba(80,10,0,' + .35 * k + ')'; g.lineWidth = RR * .08;   // 합쳐진 자리의 띠(서서히 드러난다)
    g.beginPath(); g.ellipse(0, 0, RR * 1.05, RR * .22, .3 + Math.sin(T * .5) * .05, 0, TAU); g.stroke(); g.restore();
    face('cyclops', RR, h, b.state);
    if (k < 1) { g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 0, 0, RR * 2.2, 'rgba(255,250,240,' + .95 * (1 - k) * (1 - k) + ')', 'rgba(255,200,160,0)'); g.restore(); }   // 터진 섬광이 가라앉는다
    return;
  }
  // 접촉 쌍성: 한 껍질 안에서 두 별이 빠르게 돈다. 바깥 끝(L2)으로 물질이 나선으로 새어 나간다.
  // 분노가 시작되면(m: 0 → snap) 점점 빨리 돌며 사이가 좁아지고, 껍질·유출이 달아오르다 맞닿는다
  const e = Math.pow(m / RED.snap, 2), a = T * 1.6 + e * e * 10, d = R * .55 * (1 - e), c = Math.cos(a), s = Math.sin(a) * .55;
  g.save(); g.globalCompositeOperation = 'lighter';
  glow(0, 0, R * .5, R * (2.6 + .8 * e), hsl(h, 100, 58 + 15 * e, .5 + .35 * e), hsl(h, 100, 50, 0));
  g.lineCap = 'round';
  for (const sg of [1, -1]) for (let i = 0; i < 18; i++) {   // L2 나선 유출
    const u = i / 18, th = a + (sg > 0 ? 0 : PI) - u * (2.4 + 2 * e), r = R * (1.2 + u * (1.6 + e));
    g.fillStyle = 'rgba(255,' + (170 - 80 * u | 0) + ',110,' + (.55 + .35 * e) * (1 - u) + ')'; g.beginPath(); g.arc(Math.cos(th) * r, Math.sin(th) * r * .55, (3.5 + 2 * e) * (1 - u * .6), 0, TAU); g.fill();
  }
  g.restore();
  const env = g.createRadialGradient(0, 0, R * .2, 0, 0, R * 1.3); env.addColorStop(0, 'rgba(255,' + (190 + 50 * e | 0) + ',' + (140 + 80 * e | 0) + ',' + (.5 + .4 * e) + ')'); env.addColorStop(1, 'rgba(255,110,70,0)');   // 공통 외피
  g.fillStyle = env; g.beginPath(); g.ellipse(0, 0, R * 1.3, R * (1.3 - .5 * Math.abs(c)) * .9 + R * .3, Math.atan2(s, c), 0, TAU); g.fill();
  const pts = [[c * d, s * d, R * (.72 + .12 * e), 1], [-c * d * 1.15, -s * d * 1.15, R * .56 * (1 - .35 * e), 0]].sort((u, v) => u[1] - v[1]);
  for (const [x, y, r, big] of pts) {
    g.save(); g.translate(x, y); ball(r, '#fff0e0', big ? '#ff9a60' : '#ffb080', '#7a1a0e'); surface(r, h, 6);
    if (big) face('uneven', r, h, b.state); g.restore();
  }
  if (e > .5) { g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 0, 0, R * 1.6, 'rgba(255,245,230,' + Math.pow((e - .5) * 2, 3) * .9 + ')', 'rgba(255,180,140,0)'); g.restore(); }   // 맞닿기 직전 하얗게 달아오른다
}
