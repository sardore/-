/* 하늘 연출 두 가지(draw-theme.js 의 FX 에 등록된다). 모두 화면 좌표, 무대보다 어둡고 옅게.
 *   binary  쌍성의 춤(6B): 금빛 거성과 푸른 별이 큰 타원을 마주 돈다. 코로나와 회절 빛살, 거성에서 푸른 별로 빨려 드는 물질 흐름과 그 끝의 강착 소용돌이,
 *           둘을 두른 기체 원반, 지나온 궤도의 빛 리본, 가운데서 퍼지는 중력파 물결, 금빛·남빛 성운 띠와 먼지 줄기
 *   abyss   미지의 안개(무한 모드): 깊이 들어갈수록(abyssK 0 → 1) 하늘이 밝은 잿빛 새벽에서 칠흑으로 가라앉는다.
 *           처음엔 위에서 내려오는 빛줄기와 빛의 장막, 깊어질수록 차가운 별이 드러나고 멀리 부서진 거대 고리 구조물과 꺼져 가는 별이 보인다.
 *           세 겹 시차로 떠도는 우주 잔해(빛을 받는 3D 바위·얼음·선체 판·위성·철골·함선 통, debris-art.js)는 깊어질수록 많아지고, 가까운 것은 실루엣으로 지나간다
 * 하늘 그라데이션·대기 색의 깊이 변화는 draw-backdrop.js(abyssLook) */
import { G, g } from './state.js';
import { TAU, PI, h01, clamp, lerp } from './util.js';
import { VARIANTS, sprite, FR, CELL } from './debris-art.js';

const sink = VH => Math.min(VH * .1, Math.max(0, -G.camY) * .002);
const radial = (x, y, r, stops) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); for (const [p, c] of stops) gr.addColorStop(p, c); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

/* ---------- 쌍성의 춤 ---------- */
export function binarySky(VW, VH, T) {
  const M = Math.max(VW, VH), x = VW * .5, y = VH * .21 + sink(VH), rx = Math.min(VW * .36, 175), ry = rx * .34, tilt = -.16, c = Math.cos(tilt), s = Math.sin(tilt);
  const at = (an, k) => { const ex = Math.cos(an) * rx * k, ey = Math.sin(an) * ry * k; return [x + ex * c - ey * s, y + ex * s + ey * c]; };
  const a = T * .3;
  g.save(); if (G.boss) g.globalAlpha = .3;   // 보스전: 하늘의 쌍성이 보스(카펠라의 두 별 등)와 헷갈리지 않게 옅게
  // 성운 띠: 비스듬한 금빛·남빛 구름과 그 사이 먼지 줄기
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const u = i / 8, bx = VW * (-.1 + 1.2 * u), by = y + VH * (.2 - .32 * u) + Math.sin(T * .05 + i) * 6, r = M * (.16 + .1 * h01(i + 40));
    radial(bx, by, r, [[0, i % 3 ? 'rgba(90,100,220,.07)' : 'rgba(255,190,110,.07)'], [1, 'rgba(60,60,160,0)']]);
  }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 4; i++) {
    g.save(); g.translate(VW * (.15 + .25 * i), y + VH * (.12 - .1 * i)); g.rotate(-.5 + .1 * h01(i + 50));
    radial(0, 0, M * .12, [[0, 'rgba(4,2,12,.35)'], [1, 'rgba(4,2,12,0)']]); g.restore();
  }
  g.globalCompositeOperation = 'lighter';
  // 둘을 두른 기체 원반: 기울어진 큰 고리, 결을 따라 흐르는 밝은 점
  for (let j = 0; j < 5; j++) {
    const k = 1.55 + j * .16; g.strokeStyle = 'rgba(' + (j % 2 ? '150,160,255' : '255,210,150') + ',' + (.06 - j * .008) + ')'; g.lineWidth = 9 - j;
    g.beginPath(); for (let i = 0; i <= 64; i++) { const [px, py] = at(i / 64 * TAU, k); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
  }
  for (let i = 0; i < 40; i++) { const an = h01(i + 60) * TAU + T * (.06 + .03 * h01(i + 61)), [px, py] = at(an, 1.5 + .7 * h01(i + 62)); g.fillStyle = 'rgba(255,235,210,' + (.15 + .25 * h01(i + 63)) + ')'; g.fillRect(px, py, 1.4, 1.4); }
  // 중력파 물결: 가운데서 타원으로 퍼진다
  for (let i = 0; i < 3; i++) { const k = (T * .09 + i / 3) % 1; g.strokeStyle = 'rgba(200,190,255,' + .08 * (1 - k) + ')'; g.lineWidth = 1 + 2 * (1 - k); g.beginPath(); g.ellipse(x, y, rx * (.3 + 2.6 * k), ry * (.3 + 2.6 * k), tilt, 0, TAU); g.stroke(); }
  // 궤도 빛 리본: 별 뒤로 반 바퀴, 세 겹
  const stars = [{ off: 0, k: .9, col: '255,196,110', R: 24, hot: '255,240,210' }, { off: PI, k: 1.12, col: '140,180,255', R: 13, hot: '235,245,255' }];
  g.lineCap = 'round';
  for (const st of stars) for (const [wk, al] of [[2.2, .08], [1, .22], [.35, .45]]) {
    for (let i = 0; i < 30; i++) {
      const u = i / 30, [x0, y0] = at(a + st.off - u * 2.6, st.k), [x1, y1] = at(a + st.off - (u + 1 / 30) * 2.6, st.k);
      g.strokeStyle = 'rgba(' + (wk < .5 ? st.hot : st.col) + ',' + al * (1 - u) * (1 - u) + ')'; g.lineWidth = st.R * .7 * wk * (1 - u * .75); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
  }
  const [gx, gy] = at(a, stars[0].k), [bx, by] = at(a + PI, stars[1].k);
  // 물질 흐름: 거성의 끝에서 푸른 별 쪽으로 휘어 들고, 푸른 별 둘레에 소용돌이
  const mx = (gx + bx) / 2 - (by - gy) * .25, my = (gy + by) / 2 + (bx - gx) * .25;
  for (const [w, col] of [[10, 'rgba(255,200,140,.07)'], [4, 'rgba(255,225,180,.18)'], [1.4, 'rgba(255,250,235,.35)']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(gx, gy); g.quadraticCurveTo(mx, my, bx, by); g.stroke(); }
  for (let i = 0; i < 8; i++) { const u = (T * .35 + i / 8) % 1, v = 1 - u; g.fillStyle = 'rgba(255,240,215,' + .5 * Math.sin(u * PI) + ')'; g.beginPath(); g.arc(v * v * gx + 2 * v * u * mx + u * u * bx, v * v * gy + 2 * v * u * my + u * u * by, 1.8, 0, TAU); g.fill(); }
  for (let j = 0; j < 3; j++) { g.strokeStyle = 'rgba(170,200,255,' + (.28 - j * .07) + ')'; g.lineWidth = 2 - j * .5; g.beginPath(); g.ellipse(bx, by, 22 + j * 9, (22 + j * 9) * .32, tilt, T * (1.6 - j * .3), T * (1.6 - j * .3) + 4.4); g.stroke(); }
  // 두 별: 넓은 코로나 → 몸 → 회절 빛살. 아래쪽(가까운) 별을 나중에
  const draw = (st, sx, sy) => {
    radial(sx, sy, st.R * 6, [[0, 'rgba(' + st.col + ',.35)'], [.3, 'rgba(' + st.col + ',.1)'], [1, 'rgba(' + st.col + ',0)']]);
    for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + T * .05 * (st.off ? -1 : 1), L = st.R * (2.4 + .5 * Math.sin(T * .8 + i)); g.strokeStyle = 'rgba(' + st.col + ',.12)'; g.lineWidth = st.R * .5; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(an) * L, sy + Math.sin(an) * L); g.stroke(); }   // 코로나 줄기
    g.globalCompositeOperation = 'source-over';
    const bd = g.createRadialGradient(sx - st.R * .3, sy - st.R * .3, st.R * .1, sx, sy, st.R);
    bd.addColorStop(0, 'rgba(' + st.hot + ',.95)'); bd.addColorStop(.6, 'rgba(' + st.col + ',.9)'); bd.addColorStop(1, 'rgba(' + st.col + ',.55)');
    g.fillStyle = bd; g.beginPath(); g.arc(sx, sy, st.R, 0, TAU); g.fill();
    g.globalCompositeOperation = 'lighter';
    g.lineWidth = 1.2;
    for (const [an, L] of [[0, 7], [PI / 2, 4.5], [PI / 4, 2.4], [-PI / 4, 2.4]]) {   // 회절 빛살
      const gr = g.createLinearGradient(sx - Math.cos(an) * st.R * L, sy - Math.sin(an) * st.R * L, sx + Math.cos(an) * st.R * L, sy + Math.sin(an) * st.R * L);
      gr.addColorStop(0, 'rgba(' + st.hot + ',0)'); gr.addColorStop(.5, 'rgba(' + st.hot + ',.45)'); gr.addColorStop(1, 'rgba(' + st.hot + ',0)');
      g.strokeStyle = gr; g.beginPath(); g.moveTo(sx - Math.cos(an) * st.R * L, sy - Math.sin(an) * st.R * L); g.lineTo(sx + Math.cos(an) * st.R * L, sy + Math.sin(an) * st.R * L); g.stroke();
    }
  };
  for (const [st, sx, sy] of [[stars[0], gx, gy], [stars[1], bx, by]].sort((p, q) => p[2] - q[2])) draw(st, sx, sy);
  // 렌즈 잔상: 금빛 별에서 화면 가운데를 지나는 선 위로 옅은 원 셋
  for (const [f, r, col] of [[.6, 10, '255,200,140'], [1.15, 18, '140,170,255'], [1.5, 7, '255,230,200']]) { const lx = gx + (VW / 2 - gx) * f * 2, ly = gy + (VH * .55 - gy) * f; radial(lx, ly, r, [[0, 'rgba(' + col + ',.06)'], [.8, 'rgba(' + col + ',.04)'], [1, 'rgba(' + col + ',0)']]); }
  g.restore();
}

/* ---------- 심연(무한 모드) ---------- */
/** 깊이 0(막 들어옴) → 1(아주 깊다): 지나온 행성 수로 서서히 */
export const abyssK = () => clamp(1 - Math.exp(-Math.max(0, G.hops) / 110), 0, 1);
/** 하늘·대기의 깊이 변화: 잿빛 새벽 → 남빛 어스름 → 칠흑 */
const DEEP = [
  { k: 0, top: [96, 110, 146], bot: [168, 176, 200], haze: [214, 26, 68], cl: .4 },
  { k: .45, top: [18, 20, 40], bot: [48, 46, 72], haze: [236, 24, 40], cl: .25 },
  { k: 1, top: [0, 0, 3], bot: [7, 6, 14], haze: [252, 22, 16], cl: .12 }
];
export function abyssLook(k) {
  const i = k < DEEP[1].k ? 0 : 1, A = DEEP[i], B = DEEP[i + 1], u = (k - A.k) / (B.k - A.k), mix = (p, q) => p.map((v, j) => lerp(v, q[j], u));
  return { top: mix(A.top, B.top), bot: mix(A.bot, B.bot), haze: mix(A.haze, B.haze), cl: lerp(A.cl, B.cl, u) };
}

/* 잔해: 빛을 받는 작은 3D 모형(바위·얼음·선체 판·위성·철골·함선 통, debris-art.js)을 미리 구운 각도별 스프라이트로 그린다.
 * 깊이마다 드러나는 차례(show)가 있어 깊어질수록 많아진다. z 시차: 멀수록 작고 대기에 묻혀 옅다 */
const DEBRIS = Array.from({ length: 60 }, (_, i) => {
  const z = i % 3;
  return { x: h01(i + 102), y: h01(i + 103) * 1800, z, par: [.05, .12, .3][z], sz: [8, 15, 30][z] * (.65 + .7 * h01(i + 104)), vi: Math.floor(h01(i + 100) * VARIANTS.length), show: h01(i + 105) * .85,
    rot: h01(i + 106), spin: (h01(i + 107) - .5) * .12, dx: (h01(i + 108) - .5) * 5 };
});
const FLECK = Array.from({ length: 50 }, (_, i) => ({ x: h01(i + 700), y: h01(i + 701) * 1400, par: .08 + .2 * h01(i + 702), ph: h01(i + 703) * TAU, show: h01(i + 704) * .9 }));
const STARS = Array.from({ length: 150 }, (_, i) => ({ x: h01(i + 300), y: h01(i + 301), s: h01(i + 302) > .93 ? 1.8 : 1, t: h01(i + 303) * TAU }));

export function abyss(VW, VH, T, hz) {
  const k = abyssK(), M = Math.max(VW, VH);
  g.save();
  // 얕은 곳: 위에서 비스듬히 내려오는 빛줄기와 빛의 장막
  const lit = 1 - k;
  if (lit > .02) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x0 = VW * (.1 + .17 * i) + Math.sin(T * .07 + i) * 20, w = VW * (.05 + .05 * h01(i + 400)), al = (.05 + .05 * h01(i + 401)) * lit * (.7 + .3 * Math.sin(T * .3 + i * 1.7));
      const gr = g.createLinearGradient(0, 0, 0, VH * .8); gr.addColorStop(0, 'rgba(235,240,255,' + al + ')'); gr.addColorStop(1, 'rgba(235,240,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - w, 0); g.lineTo(x0 + w, 0); g.lineTo(x0 + w * 3 + VW * .12, VH * .8); g.lineTo(x0 - w + VW * .12, VH * .8); g.closePath(); g.fill();
    }
    radial(VW * .5, -VH * .1, M * .7, [[0, 'rgba(240,244,255,' + .18 * lit + ')'], [1, 'rgba(240,244,255,0)']]);
    g.globalCompositeOperation = 'source-over';
  }
  // 깊은 곳: 차가운 별이 하나둘 드러난다
  if (k > .1) {
    g.globalCompositeOperation = 'lighter';
    const sh = (G.camY * .01) % VH;
    for (const st of STARS) { const a = clamp((k - .1) * 1.6, 0, 1) * (.35 + .5 * (.5 + .5 * Math.sin(T * .8 + st.t))); g.fillStyle = 'rgba(200,215,255,' + a * .7 + ')'; g.fillRect(st.x * VW, ((st.y * VH - sh) % VH + VH) % VH * .8, st.s, st.s); }
    g.globalCompositeOperation = 'source-over';
  }
  // 부서진 거대 고리 구조물과 그 안의 꺼져 가는 별
  const ra = clamp((k - .15) / .5, 0, 1);
  if (ra > 0) {
    const cx = VW * .5, cy = VH * .24 + sink(VH), R = Math.min(VW * .55, 260), tilt = -.3, rot = T * .012;
    radial(cx, cy, R * .5, [[0, 'rgba(255,110,70,' + .22 * ra * k + ')'], [.15, 'rgba(200,70,50,' + .1 * ra * k + ')'], [1, 'rgba(120,30,30,0)']]);
    g.fillStyle = 'rgba(255,150,110,' + .5 * ra * k + ')'; g.beginPath(); g.arc(cx, cy, 3.5, 0, TAU); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(1, .32);
    for (let i = 0; i < 9; i++) {   // 고리 조각: 사이사이가 끊겨 있다
      const a0 = rot + i / 9 * TAU + h01(i + 500) * .2, a1 = a0 + TAU / 9 * (.45 + .4 * h01(i + 501)), w = 9 + 6 * h01(i + 502);
      g.strokeStyle = 'rgba(22,24,40,' + .8 * ra + ')'; g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, a0, a1); g.stroke();
      g.strokeStyle = 'hsla(' + hz[0] + ',' + hz[1] + '%,' + (hz[2] + 40) + '%,' + .45 * ra + ')'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R - w / 2, a0, a1); g.stroke();   // 안쪽 테두리 빛
      for (let j = 0; j < 3; j++) { const am = a0 + (a1 - a0) * (j + .5) / 3; g.strokeStyle = 'rgba(6,7,14,' + .7 * ra + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(am) * (R - w * .5), Math.sin(am) * (R - w * .5)); g.lineTo(Math.cos(am) * (R - w * 1.6), Math.sin(am) * (R - w * 1.6)); g.stroke(); }   // 늘어진 버팀대
    }
    g.restore();
  }
  // 떠도는 잔해: 멀리 → 가까이. 작은 금속 조각은 별빛을 받아 반짝인다
  const m = VH + 160, fno = Math.floor(T * 60);
  g.globalCompositeOperation = 'lighter';
  for (const f of FLECK) {
    if (f.show > .1 + k) continue;
    const y = (((f.y - G.camY * f.par - T * 4) % m) + m) % m - 80, gl = Math.pow(.5 + .5 * Math.sin(T * 2.2 + f.ph), 8);
    g.fillStyle = 'rgba(220,230,255,' + (.25 + .7 * gl) + ')'; g.fillRect(f.x * VW, y, 1.2 + gl, 1.2 + gl);
  }
  g.globalCompositeOperation = 'source-over';
  for (const d of DEBRIS) {
    if (d.show > .12 + k) continue;
    const spr = sprite(d.vi, fno); if (!spr) continue;
    const fade = clamp((.12 + k - d.show) / .1, 0, 1), y = (((d.y - G.camY * d.par - T * 3 * (d.z + 1)) % m) + m) % m - 80, x = ((d.x * VW + T * d.dx * (d.z + 1)) % (VW + 80) + VW + 80) % (VW + 80) - 40;
    const fr = Math.floor((((d.rot + T * d.spin) % 1) + 1) % 1 * FR) % FR, S = d.sz / .36;
    g.globalAlpha = [.28, .45, .55][d.z] * fade; g.drawImage(spr, fr * CELL, 0, CELL, CELL, x - S / 2, y - S / 2, S, S);
  }
  g.globalAlpha = 1;
  g.restore();
}
