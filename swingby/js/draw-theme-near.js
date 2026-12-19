/* 스테이지 테마의 가까운 연출(THEMES.near): 발밑 행성 위·무대 아래에 그린다(draw-backdrop.js → draw-theme.js drawSkyFx).
 * 뒤쪽 스테이지마다 하나. 모두 올라간 만큼 시차로 내려와 고도·깊이를 보여 주고, 무대를 가리지 않게 옅게·가장자리 위주로 둔다.
 * 그 지대에 늘 걸리는 힘(data.js FIELD)과 어울리게 움직인다(맥동에 맞춰 부푸는 홍염 등). 하늘 연출의 먼 첨탑도 여기 있다 */
import { G, g } from './state.js';
import { TAU, h01, mod } from './util.js';
import { SOLIDS, rotMat, drawMesh, hslRgb } from './geo3d.js';
import { FIELD } from './data.js';
import { sprite, FR, CELL } from './debris-art.js';
import { pillar } from './eagle-art.js';

/** 올라간 높이(화면 px) */
const climb = () => Math.max(0, -G.camY);

/* ---------- 첨탑: 구름 바다에서 솟은 결정 첨탑. 시차로 내려오는 첨탑 끝이 고도를 보여 준다 ----------
 *  z 시차(올라간 만큼 × z 로 내려온다) · n 개수 · gap 첨탑 끝 사이 높이(VH 배) · w 반폭 범위 · a 세기 · side 화면 양옆에만 · l 면 밝기(왼쪽·앞·오른쪽) */
export const FAR_SPIRES = { z: .08, n: 70, gap: .3, w: [5, 12], a: .34, side: false, l: [58, 48, 38], seed: 40 };
const NEAR_SPIRES = { z: .3, n: 60, gap: .55, w: [24, 40], a: .78, side: true, l: [30, 19, 10], seed: 90 };
export function spires(VW, VH, T, hz, L) {
  const up = climb() * L.z;
  for (let j = 0; j < L.n; j++) {
    const r = k => h01(j * 7 + L.seed + k), top = VH * (.12 + .4 * r(0)) - j * L.gap * VH + up;
    if (top > VH) continue;
    const a = L.a * Math.min(1, Math.max(0, 1 + top / (VH * .6)));   // 아직 높은 첨탑은 대기에 묻혀 옅다
    if (a < .02) continue;
    const x = L.side ? (j % 2 ? VW * (.03 + .13 * r(1)) : VW * (.97 - .13 * r(1))) : VW * r(1), w = L.w[0] + (L.w[1] - L.w[0]) * r(2);
    spire(x, top, w, a, VH, T, hz, L.l, j);
  }
}
/** 첨탑 하나: 육각 기둥(빛 받는 왼쪽 · 앞 · 그늘 오른쪽)이 위에서 결정 촉으로 모인다. 고리 띠가 빛나고 촉 끝에 신호등이 깜빡인다 */
function spire(x, y, w, a, VH, T, hz, l, j) {
  const sh = y + w * 2.6, bot = VH + 30, wb = w * (1 + (bot - sh) / VH * .25), h = hz[0];
  const c = (li, al = 1) => 'hsla(' + (h + 6) + ',38%,' + li + '%,' + al + ')';
  const quad = (pts, col) => { g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fillStyle = col; g.fill(); };
  g.save(); g.globalAlpha = a;
  quad([[x - w, sh], [x - w * .45, sh], [x - wb * .45, bot], [x - wb, bot]], c(l[0]));
  quad([[x - w * .45, sh], [x + w * .45, sh], [x + wb * .45, bot], [x - wb * .45, bot]], c(l[1]));
  quad([[x + w * .45, sh], [x + w, sh], [x + wb, bot], [x + wb * .45, bot]], c(l[2]));
  quad([[x, y], [x - w, sh], [x - w * .45, sh]], c(l[0] + 14));   // 촉
  quad([[x, y], [x - w * .45, sh], [x + w * .45, sh]], c(l[1] + 10));
  quad([[x, y], [x + w * .45, sh], [x + w, sh]], c(l[2] + 6));
  const rim = g.createLinearGradient(0, y, 0, y + VH * .7); rim.addColorStop(0, 'rgba(220,235,255,.7)'); rim.addColorStop(1, 'rgba(220,235,255,0)');   // 왼쪽 위 거성 빛을 받는 모서리
  g.strokeStyle = rim; g.lineWidth = Math.max(1, w * .06); g.beginPath(); g.moveTo(x, y); g.lineTo(x - w, sh); g.lineTo(x - wb, bot); g.stroke();
  g.globalCompositeOperation = 'lighter';
  const gap = w * 4.2;
  for (let i = 0; i < 40; i++) {   // 고리 띠: 기둥을 둘러 아래로 휜다
    const yy = sh + gap * (i + .7); if (yy > bot) break;
    const ww = w * (1 + (yy - sh) / VH * .25), pul = .5 + .5 * Math.sin(T * 1.6 - i * .7 + j);
    g.strokeStyle = 'hsla(' + (h - 8) + ',100%,78%,' + (.25 + .3 * pul) + ')'; g.lineWidth = Math.max(1, w * .07);
    g.beginPath(); g.ellipse(x, yy, ww, ww * .16, 0, 0, Math.PI); g.stroke();
  }
  g.strokeStyle = 'hsla(' + (h - 10) + ',100%,80%,.22)'; g.lineWidth = Math.max(.8, w * .05);   // 앞면의 세로 창 줄
  g.beginPath(); for (const u of [-.2, .2]) { g.moveTo(x + u * w, sh + w * .8); g.lineTo(x + u * wb, bot); } g.stroke();
  const bl = .5 + .5 * Math.sin(T * 3 + j * 1.7), bg = g.createRadialGradient(x, y, 0, x, y, w * 1.4);   // 촉 끝 신호등
  bg.addColorStop(0, 'rgba(235,245,255,' + (.5 + .5 * bl) + ')'); bg.addColorStop(.3, 'hsla(' + (h - 10) + ',100%,75%,' + .35 * bl + ')'); bg.addColorStop(1, 'hsla(' + h + ',100%,70%,0)');
  g.fillStyle = bg; g.beginPath(); g.arc(x, y, w * 1.4, 0, TAU); g.fill();
  g.restore();
}
/* ---------- 창조의 기둥 숲(독수리 성운): 첨탑과 같은 시차 규칙으로 솟은 가스 기둥(eagle-art.js 의 기둥 그림). 오른쪽 위 NGC 6611 의 빛을 받는다 ---------- */
const PILLAR_TONE = { body: [10, 48, 9], rim: [34, 100, 64], knots: 3, lit: 1 };
export const FAR_PILLARS = { z: .08, n: 60, gap: .3, w: [14, 30], a: .5, side: false, seed: 140, tone: PILLAR_TONE };
const NEAR_PILLARS = { z: .3, n: 60, gap: .55, w: [70, 110], a: .8, side: true, seed: 190, tone: Object.assign({}, PILLAR_TONE, { body: [8, 50, 6], knots: 5 }) };
export function pillarField(VW, VH, T, hz, L) {
  const up = climb() * L.z;
  for (let j = 0; j < L.n; j++) {
    const r = k => h01(j * 7 + L.seed + k), top = VH * (.12 + .4 * r(0)) - j * L.gap * VH + up;
    if (top > VH) continue;
    const a = L.a * Math.min(1, Math.max(0, 1 + top / (VH * .6)));   // 아직 높은 기둥은 가스에 묻혀 옅다
    if (a < .02) continue;
    const x = L.side ? (j % 2 ? VW * (.02 + .1 * r(1)) : VW * (.98 - .1 * r(1))) : VW * r(1), w = L.w[0] + (L.w[1] - L.w[0]) * r(2), h = VH * 1.3;   // 높이를 고정해 구운 그림을 다시 쓴다(밑동은 화면 밖)
    pillar(x, top + h, h, w, (r(3) - .5) * .08 + (L.side ? (j % 2 ? .03 : -.03) : 0), j + L.seed, Object.assign({}, L.tone, { a }));
  }
}
const nearPillars = (VW, VH, T, hz) => pillarField(VW, VH, T, hz, NEAR_PILLARS);

/** 층운: 납작하고 긴 구름 띠가 올라가는 만큼 빠르게 아래로 지나간다 */
function strata(VW, VH, T, hz) {
  const up = climb() * .6, span = VH * 2.2;
  for (let i = 0; i < 4; i++) {
    const y = ((i * span / 4 + up + h01(i + 200) * 80) % span + span) % span - VH * .5, x = VW * (.5 + .3 * Math.sin(i * 2.3 + T * .03)), rw = VW * (.7 + .3 * h01(i + 201)), rh = VH * (.035 + .025 * h01(i + 202));
    g.save(); g.translate(x, y); g.scale(rw / rh, 1);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rh); gr.addColorStop(0, 'hsla(' + hz[0] + ',45%,82%,.16)'); gr.addColorStop(.6, 'hsla(' + hz[0] + ',45%,80%,.07)'); gr.addColorStop(1, 'hsla(' + hz[0] + ',45%,80%,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rh, 0, TAU); g.fill(); g.restore();
  }
}

/* ---------- 홍염 아치(초거성의 끝): 별 표면에서 솟은 자기장 고리를 따라 플라스마가 흐르고, 맥동에 맞춰 부풀며 밝아진다 ---------- */
const ARCH = Array.from({ length: 6 }, (_, i) => ({ x: i % 2 ? .08 + .3 * h01(i + 300) : .62 + .3 * h01(i + 300), w: .1 + .14 * h01(i + 301), h: .22 + .36 * h01(i + 302), z: .05 + .1 * h01(i + 303), tilt: (h01(i + 304) - .5) * .5, ph: h01(i + 305) * TAU })).sort((a, b) => a.z - b.z);
function arches(VW, VH, T) {
  const k = Math.sin(T / FIELD.pulse.per * TAU), swell = 1 + .06 * k;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const [i, a] of ARCH.entries()) {
    const base = VH * 1.02 + climb() * a.z, w = a.w * VW * (1 + a.z * 4), H = a.h * VH * swell * (1 + a.z * 2), cx = a.x * VW, n = 26;
    if (base - H > VH + 20) continue;
    const pt = u => { const t = Math.PI * u; return [cx - Math.cos(t) * w + Math.sin(t) * H * a.tilt, base - Math.sin(t) * H]; };
    const depth = .15 + a.z * 1.4, lw = (2 + 4 * a.z * 6) * (1 + .15 * k);
    const hue = 20 + 20 * h01(i + 9), P = Array.from({ length: n + 1 }, (_, s) => pt(s / n));
    const nrm = s => { const [ax, ay] = P[Math.max(0, s - 1)], [bx, by] = P[Math.min(n, s + 1)], l = Math.hypot(bx - ax, by - ay) || 1; return [-(by - ay) / l, (bx - ax) / l]; };
    const ribbon = (wf, off) => {   // 발치는 가늘고 꼭대기로 갈수록 부푼 빛의 관(면으로 채운다)
      g.beginPath();
      for (let s = 0; s <= n; s++) { const [x, y] = P[s], [nx, ny] = nrm(s), w = wf(s / n), o = off ? off(s / n) : 0; s ? g.lineTo(x + nx * (w + o), y + ny * (w + o)) : g.moveTo(x + nx * (w + o), y + ny * (w + o)); }
      for (let s = n; s >= 0; s--) { const [x, y] = P[s], [nx, ny] = nrm(s), w = wf(s / n), o = off ? off(s / n) : 0; g.lineTo(x - nx * (w - o), y - ny * (w - o)); }
      g.closePath(); g.fill();
    };
    const sw = u => .45 + .55 * Math.sin(u * Math.PI);
    g.fillStyle = 'hsla(' + hue + ',100%,60%,' + .05 * depth * (1 + .5 * k) + ')'; ribbon(u => lw * 1.8 * sw(u));
    g.fillStyle = 'hsla(' + hue + ',100%,66%,' + .1 * depth * (1 + .5 * k) + ')'; ribbon(u => lw * .9 * sw(u));
    for (let f = 0; f < 3; f++) {   // 꼬인 자기력선 가닥
      g.fillStyle = 'hsla(' + (hue + 10) + ',100%,80%,' + .2 * depth * (1 + .4 * k) + ')';
      ribbon(u => lw * .14 * sw(u), u => lw * .5 * sw(u) * Math.sin(u * 9 + f * 2.1 + T * .8));
    }
    for (let b = 0; b < 3; b++) {   // 고리를 따라 흐르는 플라스마 덩이
      const u = mod(T * (.08 + .05 * h01(i + b)) + b / 5 + a.ph, 1), [x, y] = pt(u), r = lw * (1.1 + .6 * Math.sin(u * Math.PI));
      const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.4); gl.addColorStop(0, 'rgba(255,240,210,' + .45 * depth + ')'); gl.addColorStop(1, 'rgba(255,120,60,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill();
    }
  }
  g.restore();
  const hot = g.createLinearGradient(0, VH * .6, 0, VH); hot.addColorStop(0, 'rgba(255,90,60,0)'); hot.addColorStop(1, 'rgba(255,110,70,' + (.1 + .06 * k) + ')');   // 아래 별 표면의 열기가 맥동한다
  g.fillStyle = hot; g.fillRect(0, VH * .6, VW, VH * .4);
}

/* ---------- 잔해 소행성(중성자별 잔해): 세 겹 깊이로 떠도는 로우폴리 바위·결정. 가까울수록 크고 빠르게 지나간다 ---------- */
const DEB = Array.from({ length: 26 }, (_, i) => ({ x: h01(i + 400), y: h01(i + 401), z: [.05, .14, .32][i % 3], s: .5 + h01(i + 402), sp: (h01(i + 403) - .5) * 1.2, gem: h01(i + 404) < .3, ph: h01(i + 405) * TAU })).sort((a, b) => a.z - b.z);
function debris(VW, VH, T, hz) {
  const fno = Math.floor(T * 60);
  for (const [i, d] of DEB.entries()) {
    const span = VH * 1.6, y = mod(d.y * span + climb() * d.z * 2.2 + T * 4 * d.z * 10, span) - VH * .3, near = d.z > .2;
    const x = near ? (d.x < .5 ? d.x * VW * .3 : VW - (1 - d.x) * VW * .3) : d.x * VW, R = (near ? 26 : d.z > .1 ? 12 : 5) * d.s;
    if (y < -R * 3 || y > VH + R * 3) continue;
    if (!d.gem) {   // 바위: debris-art.js 의 입체 모형(빛을 받는 면·그늘·광맥이 있다)
      const spr = sprite(i % 4, fno); if (!spr) continue;
      const S = R * 2 / .72, fr = Math.floor(mod(d.ph + T * d.sp * .15, 1) * FR) % FR;
      g.globalAlpha = near ? .8 : .45 + .25 * d.z * 5; g.drawImage(spr, fr * CELL, 0, CELL, CELL, x - S / 2, y - S / 2, S, S); g.globalAlpha = 1;
      if (!near) { g.fillStyle = 'hsla(' + hz[0] + ',40%,12%,' + (.45 - d.z * 2.5) + ')'; g.beginPath(); g.arc(x, y, R * 1.02, 0, TAU); g.fill(); }   // 먼 것은 하늘색에 묻힌다
      continue;
    }
    const M = rotMat(T * d.sp + d.ph, d.ph, T * d.sp * .6), base = hslRgb(hz[0] + 10, 70, 62);
    g.save(); g.globalCompositeOperation = 'lighter';   // 결정: 안에서 빛이 새어 나온다
    const gl = g.createRadialGradient(x, y, 0, x, y, R * 2.2); gl.addColorStop(0, 'hsla(' + (hz[0] + 10) + ',80%,70%,' + (near ? .22 : .12) + ')'); gl.addColorStop(1, 'hsla(' + hz[0] + ',80%,60%,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, R * 2.2, 0, TAU); g.fill(); g.restore();
    g.save(); g.globalAlpha = near ? .75 : .45 + .2 * d.z * 5;
    drawMesh(SOLIDS.gem, M, x, y, R, () => [...base, .5, 1], { amb: .4, rim: .8, edge: 'rgba(235,215,255,.6)' });
    g.restore();
  }
}

/* ---------- 가스 기둥(마젤란 성운): 발밑에서 솟은 분홍 가스 기둥. 머리 쪽 가장자리가 밝게 이온화되고 별이 태어나는 매듭이 빛난다 ---------- */
const PILL = Array.from({ length: 7 }, (_, i) => ({ x: i % 2 ? .02 + .2 * h01(i + 500) : .98 - .2 * h01(i + 500), top: .1 + .5 * h01(i + 501) - Math.floor(i / 2) * .9, w: .07 + .06 * h01(i + 502), z: i < 4 ? .12 : .26, lean: (h01(i + 503) - .5) * .3 }));
function pillars(VW, VH, T, hz) {
  for (const [i, p] of PILL.entries()) {
    const top = p.top * VH + climb() * p.z, w = p.w * VW * (1 + p.z * 2), x0 = p.x * VW, near = p.z > .2;
    if (top > VH + 40) continue;
    const segs = Math.ceil((VH + 60 - top) / (w * .7)) + 1;
    for (let s = segs; s >= 0; s--) {   // 아래에서 위로 쌓인 뭉게 덩이
      const y = top + s * w * .7, u = s / segs, x = x0 + p.lean * (y - top) * .3 + Math.sin(s * 1.7 + i) * w * .25, r = w * (.75 + .5 * u + .25 * h01(i * 30 + s));
      const gl = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
      gl.addColorStop(0, 'hsla(' + (hz[0] + 12) + ',45%,' + (near ? 26 : 34) + '%,' + (near ? .62 : .42) + ')'); gl.addColorStop(.75, 'hsla(' + (hz[0] - 6) + ',55%,' + (near ? 9 : 16) + '%,' + (near ? .58 : .38) + ')'); gl.addColorStop(1, 'hsla(' + hz[0] + ',55%,8%,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,190,225,' + (near ? .18 : .1) * (1 - u * .7) + ')'; g.lineWidth = Math.max(1, r * .06); g.beginPath(); g.arc(x, y, r * .82, Math.PI * 1.05, Math.PI * 1.55); g.stroke();   // 빛 받는 왼쪽 위 테두리
    }
    g.save(); g.globalCompositeOperation = 'lighter';
    const hx = x0, rim = g.createRadialGradient(hx, top, 0, hx, top, w * 1.3);   // 이온화된 머리
    rim.addColorStop(0, 'rgba(255,210,235,' + (near ? .3 : .2) + ')'); rim.addColorStop(1, 'rgba(255,150,210,0)');
    g.fillStyle = rim; g.beginPath(); g.arc(hx, top, w * 1.3, 0, TAU); g.fill();
    for (let k = 0; k < 4; k++) {   // 별이 태어나는 매듭
      const kx = hx + (h01(i * 9 + k) - .5) * w, ky = top + w * (.3 + 1.6 * h01(i * 9 + k + 3)), tw = .5 + .5 * Math.sin(T * 2 + k + i);
      g.fillStyle = 'rgba(255,235,250,' + (.4 + .5 * tw) + ')'; g.beginPath(); g.arc(kx, ky, (near ? 1.8 : 1.2) * (1 + tw * .4), 0, TAU); g.fill();
    }
    g.restore();
  }
}

/* ---------- 별 흐름(은하 중심): 은하 중심을 도는 기울어진 궤도 위의 별 무리. 앞쪽 반은 밝고 크게, 뒤쪽은 어둡게. 가까운 큰 별이 지나간다 ---------- */
const ORB = Array.from({ length: 5 }, (_, i) => ({ r: .28 + .2 * i, tilt: .18 + .12 * h01(i + 600), rot: (h01(i + 601) - .5) * .7, sp: .12 / (1 + i * .5), n: 26 + i * 6 }));
function streams(VW, VH, T) {
  const cx = VW * .5, cy = VH * .22 + Math.min(VH * .25, climb() * .02), M = Math.max(VW, VH);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [i, o] of ORB.entries()) {
    const R = o.r * M, co = Math.cos(o.rot), si = Math.sin(o.rot);
    for (let s = 0; s < o.n; s++) {
      const a = s / o.n * TAU + T * o.sp + h01(i * 50 + s) * .2, ex = Math.cos(a) * R, ey = Math.sin(a) * R * o.tilt, front = Math.sin(a);
      const x = cx + ex * co - ey * si, y = cy + ex * si + ey * co, z = .5 + .5 * front, r = .6 + 2.2 * z;
      g.fillStyle = 'rgba(255,' + (200 + 40 * z | 0) + ',' + (150 + 70 * z | 0) + ',' + (.07 + .3 * z) + ')'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
  }
  for (let j = 0; j < 7; j++) {   // 가까이 지나가는 큰 별(빛 갈래)
    const span = VH * 1.5, y = mod(h01(j + 700) * span + climb() * .35 + T * 6, span) - VH * .25, x = j % 2 ? VW * (.04 + .18 * h01(j + 701)) : VW * (.96 - .18 * h01(j + 701)), tw = .6 + .4 * Math.sin(T * 1.5 + j), L = 10 + 12 * h01(j + 702);
    const gl = g.createRadialGradient(x, y, 0, x, y, L); gl.addColorStop(0, 'rgba(255,240,210,' + .4 * tw + ')'); gl.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, L, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,230,190,' + .35 * tw + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - L * 1.6, y); g.lineTo(x + L * 1.6, y); g.moveTo(x, y - L * 1.6); g.lineTo(x, y + L * 1.6); g.stroke();
  }
  g.restore();
}

/* ---------- 시공간 깔때기(블랙홀 TON 618): 발밑의 격자가 블랙홀 쪽으로 깊게 꺼져 들어가고, 격자 전체가 시계 방향으로 끌려 돈다 ---------- */
function warp(VW, VH, T) {
  const cx = VW * .68, cy = VH * .2 + Math.min(VH * .1, climb() * .002), sw = T * .2, M = Math.max(VW, VH);
  const P = (r, a) => { const d = 1 / (1 + r / (M * .12)); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .38 + d * M * .5]; };   // 안쪽일수록 깊다(아래로 꺼진다)
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineWidth = 1;
  for (let i = 1; i <= 9; i++) {   // 동심원
    const r = M * .05 * Math.pow(1.38, i), al = .05 + .1 * (1 - i / 10);
    g.strokeStyle = 'rgba(170,130,255,' + al + ')'; g.beginPath();
    for (let s = 0; s <= 48; s++) { const [x, y] = P(r, s / 48 * TAU); s ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  for (let j = 0; j < 24; j++) {   // 끌려 도는 날줄
    const a0 = j / 24 * TAU + sw; g.strokeStyle = 'rgba(190,150,255,.07)'; g.beginPath();
    for (let s = 0; s <= 16; s++) { const r = M * .05 * Math.pow(1.38, 1 + s * .5), [x, y] = P(r, a0 + s * .05); s ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  for (let j = 0; j < 16; j++) {   // 빨려 드는 빛 알갱이
    const k = mod(T * (.12 + .08 * h01(j + 800)) + h01(j + 801), 1), r = M * .7 * (1 - k) + M * .05, a = h01(j + 802) * TAU + sw * 2 + k * 3, [x, y] = P(r, a);
    g.fillStyle = 'rgba(230,200,255,' + .5 * k + ')'; g.beginPath(); g.arc(x, y, 1 + 1.5 * k, 0, TAU); g.fill();
  }
  g.restore();
}

/* ---------- 가까운 첨탑(청색 항성풍대): 화면 양옆의 큰 첨탑과 지나가는 층운. 발밑은 구름 바다에 묻힌다 ---------- */
function nearSpires(VW, VH, T, hz) {
  strata(VW, VH, T, hz);
  spires(VW, VH, T, hz, NEAR_SPIRES);
  const fog = g.createLinearGradient(0, VH * .55, 0, VH); fog.addColorStop(0, 'hsla(' + hz[0] + ',40%,72%,0)'); fog.addColorStop(.5, 'hsla(' + hz[0] + ',42%,74%,.22)'); fog.addColorStop(1, 'hsla(' + hz[0] + ',45%,78%,.5)');
  g.fillStyle = fog; g.fillRect(0, VH * .55, VW, VH * .45);
}

/* ---------- 결정 조각(시리우스 쌍성계): 식어 굳은 백색 왜성의 속처럼 투명한 육각 결정판이 화면 양옆을 시차로 떠내려간다.
 *  판마다 천천히 기울며 돌고, 오른쪽 위 시리우스 빛을 마주하는 순간 반짝 빛난다. 항성풍(draft)에 실려 조금씩 아래로 흐른다 ---------- */
const CRYST = { z: .3, n: 90, gap: .18, s: [9, 26], a: .55, fall: 14 };
function crystals(VW, VH, T) {
  const up = climb() * CRYST.z;
  g.save(); g.lineJoin = 'round';
  for (let j = 0; j < CRYST.n; j++) {
    const r = k => h01(j * 11 + 300 + k), y = mod(VH * r(0) - j * CRYST.gap * VH + up + T * CRYST.fall * (.5 + r(5)), VH * CRYST.n * CRYST.gap * .5) - 40;
    if (y < -60 || y > VH + 60) continue;
    const side = j % 3, x = side === 2 ? VW * (.3 + .4 * r(1)) : side ? VW * (.02 + .16 * r(1)) : VW * (.98 - .16 * r(1)), sz = CRYST.s[0] + (CRYST.s[1] - CRYST.s[0]) * r(2) * (side === 2 ? .5 : 1);
    const rot = T * (.15 + .25 * r(3)) * (j % 2 ? 1 : -1) + r(4) * TAU, tilt = Math.abs(Math.sin(T * (.3 + .3 * r(6)) + j)), sq = .25 + .75 * tilt;
    const glint = Math.pow(Math.max(0, Math.cos(T * (.3 + .3 * r(6)) + j - .4)), 24), al = CRYST.a * (side === 2 ? .45 : 1);
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, sq);
    const hx = k => [Math.cos(k * Math.PI / 3) * sz, Math.sin(k * Math.PI / 3) * sz];
    const fill = g.createLinearGradient(-sz, -sz, sz, sz); fill.addColorStop(0, 'rgba(225,240,255,' + (.16 + .5 * glint) * al + ')'); fill.addColorStop(1, 'rgba(120,170,255,' + .06 * al + ')');
    g.fillStyle = fill; g.strokeStyle = 'rgba(220,238,255,' + (.35 + .6 * glint) * al + ')'; g.lineWidth = 1.2;
    g.beginPath(); for (let k = 0; k <= 6; k++) { const [px, py] = hx(k); k ? g.lineTo(px, py) : g.moveTo(px, py); } g.fill(); g.stroke();
    g.strokeStyle = 'rgba(220,238,255,' + .18 * al + ')'; g.lineWidth = .8; g.beginPath(); for (let k = 0; k < 3; k++) { const [px, py] = hx(k), [qx, qy] = hx(k + 3); g.moveTo(px * .55, py * .55); g.lineTo(qx * .55, qy * .55); } g.stroke();   // 안쪽 결정 결
    g.restore();
    if (glint > .05) {   // 반짝임: 판 가운데에 번지는 빛과 짧은 네 갈래 빛(끝으로 갈수록 옅다)
      g.save(); g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(x, y, 0, x, y, sz * 1.3); gr.addColorStop(0, 'rgba(240,248,255,' + .5 * glint * al + ')'); gr.addColorStop(1, 'rgba(200,225,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, sz * 1.3, 0, TAU); g.fill();
      const L = sz * (.8 + .8 * glint);
      for (const [ux, uy, k] of [[1, 0, 1], [0, 1, .7]]) { const lg = g.createLinearGradient(x - ux * L * k, y - uy * L * k, x + ux * L * k, y + uy * L * k); lg.addColorStop(0, 'rgba(240,248,255,0)'); lg.addColorStop(.5, 'rgba(240,248,255,' + .8 * glint * al + ')'); lg.addColorStop(1, 'rgba(240,248,255,0)'); g.strokeStyle = lg; g.lineWidth = 1; g.beginPath(); g.moveTo(x - ux * L * k, y - uy * L * k); g.lineTo(x + ux * L * k, y + uy * L * k); g.stroke(); }
      g.restore();
    }
  }
  g.restore();
}

export const NEAR = { spires: nearSpires, arches, debris, pillars, streams, warp, eaglePillars: nearPillars, crystals };
