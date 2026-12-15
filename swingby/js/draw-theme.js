/* 스테이지 테마의 하늘 연출: 하늘 그라데이션 바로 위, 구름·발밑 행성 아래에 그린다(draw-backdrop.js 가 부른다).
 * 연출 이름은 data.js THEMES 의 fx. 모두 무대(행성·보스)보다 어둡고 옅게, 화면 좌표로 그린다.
 * 멀리 있는 천체(거성·성단·초거성·강착원반)는 위로 올라갈수록 아주 조금 가라앉는다(sink). */
import { G, g } from './state.js';
import { TAU } from './util.js';

/** 고정 난수(같은 i 면 같은 값, 0~1) */
const h01 = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** 먼 천체가 가라앉는 양 */
const sink = VH => Math.min(VH * .1, Math.max(0, -G.camY) * .002);

/* ---------- 첨탑: 구름 바다에서 솟은 결정 첨탑. 시차로 내려오는 첨탑 끝이 고도를 보여 준다 ----------
 *  z 시차(올라간 만큼 × z 로 내려온다) · n 개수 · gap 첨탑 끝 사이 높이(VH 배) · w 반폭 범위 · a 세기 · side 화면 양옆에만 · l 면 밝기(왼쪽·앞·오른쪽) */
const FAR_SPIRES = { z: .08, n: 70, gap: .3, w: [5, 12], a: .34, side: false, l: [58, 48, 38], seed: 40 };
const NEAR_SPIRES = { z: .3, n: 60, gap: .55, w: [24, 40], a: .78, side: true, l: [30, 19, 10], seed: 90 };
function spires(VW, VH, T, hz, L) {
  const climb = Math.max(0, -G.camY) * L.z;
  for (let j = 0; j < L.n; j++) {
    const r = k => h01(j * 7 + L.seed + k), top = VH * (.12 + .4 * r(0)) - j * L.gap * VH + climb;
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
/** 층운: 납작하고 긴 구름 띠가 올라가는 만큼 빠르게 아래로 지나간다 */
function strata(VW, VH, T, hz) {
  const climb = Math.max(0, -G.camY) * .6, span = VH * 2.2;
  for (let i = 0; i < 4; i++) {
    const y = ((i * span / 4 + climb + h01(i + 200) * 80) % span + span) % span - VH * .5, x = VW * (.5 + .3 * Math.sin(i * 2.3 + T * .03)), rw = VW * (.7 + .3 * h01(i + 201)), rh = VH * (.035 + .025 * h01(i + 202));
    g.save(); g.translate(x, y); g.scale(rw / rh, 1);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rh); gr.addColorStop(0, 'hsla(' + hz[0] + ',45%,82%,.16)'); gr.addColorStop(.6, 'hsla(' + hz[0] + ',45%,80%,.07)'); gr.addColorStop(1, 'hsla(' + hz[0] + ',45%,80%,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rh, 0, TAU); g.fill(); g.restore();
  }
}

const FX = {
  /** 새벽: 지평선 왼쪽에서 번지는 따뜻한 빛과 느리게 도는 빛줄기 */
  dawn(VW, VH, T) {
    const x = VW * .3, y = VH * .76, r = Math.max(VW, VH) * .8;
    const gl = g.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, 'rgba(255,176,96,.32)'); gl.addColorStop(.4, 'rgba(255,120,90,.1)'); gl.addColorStop(1, 'rgba(255,120,90,0)');
    g.fillStyle = gl; g.fillRect(0, 0, VW, VH);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * .22 + .05 * Math.sin(T * .2 + i), w = .035 + .02 * h01(i);
      g.fillStyle = 'rgba(255,200,140,' + (.035 + .02 * Math.sin(T * .5 + i * 1.7)) + ')';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - w) * r, y + Math.sin(a - w) * r); g.lineTo(x + Math.cos(a + w) * r, y + Math.sin(a + w) * r); g.closePath(); g.fill();
    }
    g.restore();
  },
  /** 유성: 몇 초마다 하늘 위쪽을 비스듬히 긋는 별똥별 두 줄기 */
  meteors(VW, VH, T) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [per, off] of [[3.4, 0], [5.1, 1.7]]) {
      const n = Math.floor((T + off) / per), k = ((T + off) % per) / .8; if (k > 1) continue;
      const side = h01(n) < .5 ? 1 : -1, a = Math.PI / 2 + side * (.55 + .25 * h01(n + 3)), L = 130 + 90 * h01(n + 5);
      const sx = VW * (.15 + .7 * h01(n + 1)), sy = VH * (.05 + .3 * h01(n + 2)), d = k * L * 1.6;
      const hx = sx + Math.cos(a) * d, hy = sy + Math.sin(a) * d, tx = hx - Math.cos(a) * L * Math.min(1, k * 2), ty = hy - Math.sin(a) * L * Math.min(1, k * 2);
      const gr = g.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, 'rgba(180,220,255,0)'); gr.addColorStop(1, 'rgba(235,248,255,' + .75 * (1 - k) + ')');
      g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
    }
    g.restore();
  },
  /** 모래 바람: 옆으로 흘러가는 가는 모래 줄과 지평선 위의 흙먼지 띠 */
  sand(VW, VH, T) {
    const band = g.createLinearGradient(0, VH * .5, 0, VH * .8); band.addColorStop(0, 'rgba(255,170,80,0)'); band.addColorStop(1, 'rgba(255,160,70,.16)');
    g.fillStyle = band; g.fillRect(0, VH * .5, VW, VH * .3);
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const y = VH * (.12 + .62 * h01(i)) + Math.sin(T * .6 + i) * 6, sp = 40 + 70 * h01(i + 3), L = 50 + 110 * h01(i + 4), span = VW + L * 2;
      const x = ((T * sp + h01(i + 6) * span) % span) - L;
      const gr = g.createLinearGradient(x, 0, x + L, 0); gr.addColorStop(0, 'rgba(255,210,150,0)'); gr.addColorStop(.6, 'rgba(255,210,150,' + (.08 + .08 * h01(i + 8)) + ')'); gr.addColorStop(1, 'rgba(255,210,150,0)');
      g.strokeStyle = gr; g.lineWidth = 1 + h01(i + 9) * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y - L * .04); g.stroke();
    }
  },
  /** 오로라: 하늘 위쪽에 출렁이는 녹색·청록 커튼 세 겹 */
  aurora(VW, VH, T) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const y0 = VH * (.07 + .06 * i), hgt = VH * (.16 + .04 * i), hue = 140 + i * 22, top = [], bot = [];
      for (let x = -20; x <= VW + 20; x += 12) {
        const w = Math.sin(x * .011 + T * .35 + i * 2) * 26 + Math.sin(x * .029 - T * .22 + i) * 10;
        top.push([x, y0 + w]); bot.push([x, y0 + w + hgt * (.7 + .3 * Math.sin(x * .02 + T * .3 + i))]);
      }
      const gr = g.createLinearGradient(0, y0 - 30, 0, y0 + hgt + 30);
      gr.addColorStop(0, 'hsla(' + hue + ',90%,65%,0)'); gr.addColorStop(.25, 'hsla(' + hue + ',90%,62%,' + (.16 - i * .03) + ')'); gr.addColorStop(1, 'hsla(' + (hue + 40) + ',80%,55%,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(top[0][0], top[0][1]);
      for (const p of top) g.lineTo(p[0], p[1]);
      for (let j = bot.length - 1; j >= 0; j--) g.lineTo(bot[j][0], bot[j][1]);
      g.closePath(); g.fill();
      g.strokeStyle = 'hsla(' + hue + ',90%,75%,' + (.08 - i * .015) + ')'; g.lineWidth = 1;   // 커튼의 세로 결
      g.beginPath(); for (let j = 0; j < top.length; j += 2) { g.moveTo(top[j][0], top[j][1] + 4); g.lineTo(bot[j][0], bot[j][1] - hgt * .3); } g.stroke();
    }
    g.restore();
  },
  /** 포자: 천천히 떠오르며 흔들리는 연두빛 포자 */
  spores(VW, VH, T) {
    g.save(); g.globalCompositeOperation = 'lighter'; const m = VH + 40;
    for (let i = 0; i < 38; i++) {
      const z = .3 + .7 * h01(i + 2), x = h01(i) * VW + Math.sin(T * .5 + i) * 14 * z, y = (((h01(i + 9) * m - T * (6 + 14 * z) - G.camY * .06 * z) % m) + m) % m - 20, r = 1 + 1.8 * z;
      const tw = .6 + .4 * Math.sin(T * 2 + i * 1.3);
      g.fillStyle = 'hsla(95,90%,62%,' + .1 * tw + ')'; g.beginPath(); g.arc(x, y, r * 3.2, 0, TAU); g.fill();
      g.fillStyle = 'hsla(85,95%,72%,' + .55 * tw + ')'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.restore();
  },
  /** 적색 거성: 오른쪽 위 하늘을 차지한 거대한 붉은 별. 가장자리가 어둡고, 표면의 어두운 얼룩이 천천히 흐른다 */
  giant(VW, VH, T) {
    const R = Math.min(VW, VH) * .42, x = VW * .84, y = VH * .18 + sink(VH);
    const co = g.createRadialGradient(x, y, R * .9, x, y, R * 1.7); co.addColorStop(0, 'rgba(255,90,40,.22)'); co.addColorStop(1, 'rgba(255,60,30,0)');
    g.fillStyle = co; g.beginPath(); g.arc(x, y, R * 1.7, 0, TAU); g.fill();
    const body = g.createRadialGradient(x - R * .2, y + R * .15, R * .1, x, y, R); body.addColorStop(0, 'hsl(22,95%,52%)'); body.addColorStop(.7, 'hsl(10,90%,40%)'); body.addColorStop(1, 'hsl(2,85%,26%)');
    g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fillStyle = body; g.fill(); g.clip();
    for (let i = 0; i < 9; i++) {   // 흑점·쌀알무늬
      const a = h01(i) * TAU + T * .02 * (h01(i + 1) - .5), d = R * .75 * Math.sqrt(h01(i + 2)), r = R * (.12 + .18 * h01(i + 3));
      const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d, sp = g.createRadialGradient(bx, by, 0, bx, by, r);
      sp.addColorStop(0, 'rgba(90,10,0,' + (.25 + .1 * Math.sin(T * .3 + i)) + ')'); sp.addColorStop(1, 'rgba(90,10,0,0)'); g.fillStyle = sp; g.fillRect(bx - r, by - r, r * 2, r * 2);
    }
    g.restore();
    g.fillStyle = 'rgba(20,4,6,.35)'; g.fillRect(0, 0, VW, VH);   // 무대가 묻히지 않게 한 겹 낮춘다
  },
  /** 푸른 성단: 왼쪽 위에 빽빽이 모인 푸른 별 무리와 옅은 성운. 밝은 별은 십자 빛살 */
  cluster(VW, VH, T) {
    const x = VW * .26, y = VH * .2 + sink(VH), R = Math.min(VW, VH) * .3;
    const neb = g.createRadialGradient(x, y, 0, x, y, R * 1.6); neb.addColorStop(0, 'rgba(110,160,255,.2)'); neb.addColorStop(1, 'rgba(110,160,255,0)');
    g.fillStyle = neb; g.fillRect(x - R * 1.6, y - R * 1.6, R * 3.2, R * 3.2);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) {
      const a = h01(i) * TAU, d = R * Math.pow(h01(i + 1), 1.8), sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d * .8, tw = .55 + .45 * Math.sin(T * (1 + h01(i + 2) * 2) + i);
      const big = i < 7, s = big ? 2.2 : .8 + h01(i + 3) * 1.1;
      g.fillStyle = 'rgba(' + (big ? '230,240,255' : '170,200,255') + ',' + (.45 + .5 * tw) + ')'; g.fillRect(sx - s / 2, sy - s / 2, s, s);
      if (big) { const L = 6 + 6 * tw; g.strokeStyle = 'rgba(190,215,255,' + .4 * tw + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx - L, sy); g.lineTo(sx + L, sy); g.moveTo(sx, sy - L); g.lineTo(sx, sy + L); g.stroke(); }
    }
    g.restore();
  },
  /** 초거성: 하늘 위쪽 멀리 눈부신 별 하나가 껍질을 천천히 밀어낸다(퍼져 나가는 고리) */
  flare(VW, VH, T) {
    const x = VW * .5, y = VH * .12 + sink(VH), M = Math.max(VW, VH) * .55;
    const gl = g.createRadialGradient(x, y, 0, x, y, M * .45); gl.addColorStop(0, 'rgba(255,200,230,.3)'); gl.addColorStop(1, 'rgba(255,120,200,0)');
    g.fillStyle = gl; g.fillRect(0, 0, VW, y + M * .45);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const k = ((T * .07 + i / 4) % 1), r = 14 + M * k;
      g.strokeStyle = 'hsla(' + (330 - 30 * k) + ',85%,70%,' + .22 * (1 - k) + ')'; g.lineWidth = 2 + 6 * (1 - k);
      g.beginPath(); g.ellipse(x, y, r, r * .92, .2, 0, TAU); g.stroke();
    }
    g.fillStyle = 'rgba(255,240,250,.9)'; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,220,240,.5)'; g.lineWidth = 1; const L = 22 + 4 * Math.sin(T * 2);
    g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke();
    g.restore();
  },
  /** 강착원반: 오른쪽 위의 블랙홀. 기울어진 원반의 뒤쪽은 구멍 위로 휘어 보이고(중력 렌즈), 앞쪽은 구멍을 가린다. 다가오는 왼쪽이 더 밝다 */
  disk(VW, VH, T) {
    const R = Math.min(VW, VH) * .34, x = VW * .68, y = VH * .2 + sink(VH), tilt = .26, hole = R * .2;
    const halo = g.createRadialGradient(x, y, hole, x, y, R * 1.3); halo.addColorStop(0, 'rgba(255,170,90,.16)'); halo.addColorStop(1, 'rgba(255,120,60,0)');
    g.fillStyle = halo; g.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6);
    const ring = (front) => {
      g.save(); g.beginPath(); g.rect(x - R * 1.2, front ? y : y - R, R * 2.4, R); g.clip();
      g.translate(x, y); g.scale(1, tilt);
      const gr = g.createRadialGradient(0, 0, R * .3, 0, 0, R); gr.addColorStop(0, 'rgba(255,236,200,.85)'); gr.addColorStop(.35, 'rgba(255,160,80,.55)'); gr.addColorStop(1, 'rgba(160,60,140,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.arc(0, 0, R * .3, 0, TAU, true); g.fill();
      const dop = g.createLinearGradient(-R, 0, R, 0); dop.addColorStop(0, 'rgba(255,255,255,.22)'); dop.addColorStop(1, 'rgba(0,0,0,.35)');   // 다가오는 쪽이 밝다
      g.fillStyle = dop; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.arc(0, 0, R * .3, 0, TAU, true); g.fill();
      for (let i = 0; i < 7; i++) { const a = T * (.5 + .1 * i) + i * 1.3, rr = R * (.38 + .45 * h01(i)), sx = Math.cos(a) * rr, sy = Math.sin(a) * rr; if ((sy > 0) !== front) continue; g.fillStyle = 'rgba(255,240,210,.5)'; g.fillRect(sx - 2, sy - 2, 4, 4); }
      g.restore();
    };
    ring(false);
    g.save(); g.globalCompositeOperation = 'lighter';   // 렌즈: 원반 뒤쪽이 구멍 위로 휘어 올라온 호
    g.strokeStyle = 'rgba(255,190,120,.35)'; g.lineWidth = R * .07; g.beginPath(); g.ellipse(x, y, hole * 1.7, hole * 1.45, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.restore();
    g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, hole, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,220,170,.75)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, hole * 1.06, 0, TAU); g.stroke();   // 광자 고리
    ring(true);
  },
  /** 카이퍼 띠: 왼쪽 위 아주 멀리 작은 점이 된 태양과 옅은 황도광 띠, 그 빛을 한쪽만 받는 붉은 얼음덩이들이 천천히 떠간다 */
  kuiper(VW, VH, T) {
    const sx = VW * .16, sy = VH * .12 + sink(VH);
    g.save(); g.translate(sx, sy); g.rotate(.5);   // 황도광: 태양에서 비스듬히 뻗은 옅은 띠
    const zb = g.createLinearGradient(0, -VH * .05, 0, VH * .05); zb.addColorStop(0, 'rgba(255,210,180,0)'); zb.addColorStop(.5, 'rgba(255,210,180,.06)'); zb.addColorStop(1, 'rgba(255,210,180,0)');
    g.fillStyle = zb; g.fillRect(0, -VH * .05, Math.max(VW, VH) * 1.4, VH * .1); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    const gl = g.createRadialGradient(sx, sy, 0, sx, sy, 60); gl.addColorStop(0, 'rgba(255,250,235,.55)'); gl.addColorStop(.2, 'rgba(255,230,200,.16)'); gl.addColorStop(1, 'rgba(255,220,190,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(sx, sy, 60, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,245,230,.4)'; g.lineWidth = 1; const L = 26 + 3 * Math.sin(T * 1.5);
    g.beginPath(); g.moveTo(sx - L, sy); g.lineTo(sx + L, sy); g.moveTo(sx, sy - L * .7); g.lineTo(sx, sy + L * .7); g.stroke();
    g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(sx, sy, 2.4, 0, TAU); g.fill();
    g.restore();
    const m = VW + 120;
    for (let i = 0; i < 13; i++) {   // 얼음덩이: 태양 쪽만 밝다
      const z = .25 + .75 * h01(i + 4), r = 2 + 9 * z * h01(i + 7), x = ((h01(i) * m + T * (3 + 8 * z)) % m) - 60, y = VH * (.08 + .7 * h01(i + 1)) - G.camY * .015 * z % VH;
      const yy = ((y % VH) + VH) % VH, an = Math.atan2(sy - yy, sx - x), ex = 1 + .5 * h01(i + 9);
      g.save(); g.translate(x, yy); g.rotate(h01(i + 2) * TAU + T * .05 * (h01(i + 3) - .5));
      g.fillStyle = 'hsla(' + (8 + 20 * h01(i + 5)) + ',35%,' + (14 + 10 * z) + '%,' + (.5 + .4 * z) + ')'; g.beginPath(); g.ellipse(0, 0, r * ex, r, 0, 0, TAU); g.fill();
      g.rotate(-(h01(i + 2) * TAU + T * .05 * (h01(i + 3) - .5)) + an);
      g.strokeStyle = 'rgba(255,225,205,' + (.25 + .35 * z) + ')'; g.lineWidth = Math.max(1, r * .3); g.beginPath(); g.arc(0, 0, r * .85, -1.1, 1.1); g.stroke();
      g.restore();
    }
  },
  /** 고리 성운: 오른쪽 위 하늘에 비스듬히 걸린 커다란 고리. 안쪽은 청록, 바깥 테는 붉고 가운데에 하얀 왜성 하나 */
  ringneb(VW, VH, T) {
    const x = VW * .7, y = VH * .2 + sink(VH), R = Math.min(VW, VH) * .3;
    g.save(); g.translate(x, y); g.rotate(-.5 + .02 * Math.sin(T * .1)); g.scale(1, .72);
    const halo = g.createRadialGradient(0, 0, R * .9, 0, 0, R * 1.6); halo.addColorStop(0, 'rgba(255,90,90,.1)'); halo.addColorStop(1, 'rgba(255,90,90,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, R * 1.6, 0, TAU); g.fill();
    g.globalCompositeOperation = 'lighter';
    const tor = g.createRadialGradient(0, 0, R * .35, 0, 0, R * 1.05);
    tor.addColorStop(0, 'rgba(60,150,200,.08)'); tor.addColorStop(.45, 'rgba(80,255,220,.2)'); tor.addColorStop(.72, 'rgba(240,250,200,.16)'); tor.addColorStop(.88, 'rgba(255,100,90,.24)'); tor.addColorStop(1, 'rgba(255,80,80,0)');
    g.fillStyle = tor; g.beginPath(); g.arc(0, 0, R * 1.05, 0, TAU); g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const an = i / 70 * TAU + T * .01, ri = R * (.55 + .15 * h01(i)), ro = ri + R * (.18 + .2 * h01(i + 3)), a = .05 + .08 * h01(i + 5);
      g.strokeStyle = i % 3 ? 'rgba(255,130,110,' + a + ')' : 'rgba(140,255,230,' + a + ')'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(Math.cos(an) * ri, Math.sin(an) * ri); g.lineTo(Math.cos(an) * ro, Math.sin(an) * ro); g.stroke();
    }
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(235,255,255,.85)'; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill();
    const cg = g.createRadialGradient(x, y, 0, x, y, 16); cg.addColorStop(0, 'rgba(200,255,250,.35)'); cg.addColorStop(1, 'rgba(200,255,250,0)'); g.fillStyle = cg; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill();
    g.restore();
  },
  /** 청색 거성: 왼쪽 위에서 화면을 채우는 푸른 빛. 별에서 바깥으로 빛살이 흘러나오고 둘레에 R136 성단의 작은 별들 */
  bluegiant(VW, VH, T, hz) {
    const x = VW * .18, y = VH * .1 + sink(VH), M = Math.max(VW, VH);
    const gl = g.createRadialGradient(x, y, 0, x, y, M * .7); gl.addColorStop(0, 'rgba(200,225,255,.38)'); gl.addColorStop(.25, 'rgba(110,160,255,.14)'); gl.addColorStop(1, 'rgba(80,120,255,0)');
    g.fillStyle = gl; g.fillRect(0, 0, VW, VH);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {   // 바깥으로 흐르는 빛살
      const an = h01(i) * TAU, k = (T * (.05 + .04 * h01(i + 1)) + h01(i + 2)) % 1, r0 = 30 + k * M * .8, L = 40 + 90 * h01(i + 3);
      g.strokeStyle = 'rgba(190,215,255,' + .12 * (1 - k) + ')'; g.lineWidth = 1 + 2 * (1 - k);
      g.beginPath(); g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * (r0 + L), y + Math.sin(an) * (r0 + L)); g.stroke();
    }
    for (let i = 0; i < 22; i++) {   // R136 성단
      const a = h01(i + 20) * TAU, d = 50 + 120 * Math.sqrt(h01(i + 21)), sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d * .8, tw = .5 + .5 * Math.sin(T * (1 + h01(i + 22) * 2) + i), s = .8 + 1.4 * h01(i + 23);
      g.fillStyle = 'rgba(200,225,255,' + (.3 + .5 * tw) + ')'; g.fillRect(sx - s / 2, sy - s / 2, s, s);
    }
    const core = g.createRadialGradient(x, y, 0, x, y, 40); core.addColorStop(0, 'rgba(255,255,255,.95)'); core.addColorStop(.3, 'rgba(200,225,255,.5)'); core.addColorStop(1, 'rgba(150,190,255,0)');
    g.fillStyle = core; g.beginPath(); g.arc(x, y, 40, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(220,235,255,.45)'; g.lineWidth = 1.2; const L = 70 + 8 * Math.sin(T * 1.3);
    g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke();
    g.restore();
    spires(VW, VH, T, hz, FAR_SPIRES);   // 멀리 구름 바다에서 솟은 첨탑들
    g.fillStyle = 'rgba(2,6,20,.25)'; g.fillRect(0, 0, VW, VH);   // 무대가 묻히지 않게 한 겹 낮춘다
  },
  /** 가까운 첨탑(청색 항성풍대, 발밑 행성 위에 얹는다): 화면 양옆의 큰 첨탑과 지나가는 층운. 올라갈수록 첨탑 끝이 내려와 발밑으로 지나간다 */
  spires(VW, VH, T, hz) {
    strata(VW, VH, T, hz);
    spires(VW, VH, T, hz, NEAR_SPIRES);
    const fog = g.createLinearGradient(0, VH * .55, 0, VH); fog.addColorStop(0, 'hsla(' + hz[0] + ',40%,72%,0)'); fog.addColorStop(.5, 'hsla(' + hz[0] + ',42%,74%,.22)'); fog.addColorStop(1, 'hsla(' + hz[0] + ',45%,78%,.5)');   // 발밑은 구름 바다에 묻힌다
    g.fillStyle = fog; g.fillRect(0, VH * .55, VW, VH * .45);
  },
  /** 중성자별 쌍성: 오른쪽 위에서 두 점이 서로를 돌고, 그 둘레로 나선 무늬의 중력파 물결이 퍼져 별빛을 살짝 일렁이게 한다 */
  merger(VW, VH, T) {
    const x = VW * .72, y = VH * .16 + sink(VH), a = T * 1.6, d = 9;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {   // 두 팔 나선 물결
      const k = ((T * .08 + i / 5) % 1), r = 20 + k * Math.max(VW, VH) * .7;
      g.strokeStyle = 'rgba(200,170,255,' + .14 * (1 - k) + ')'; g.lineWidth = 2 + 4 * (1 - k);
      for (const sg of [0, Math.PI]) { g.beginPath(); for (let j = 0; j <= 24; j++) { const an = a - k * 6 + sg + j / 24 * Math.PI * .9, rr = r + j * 3; j ? g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * .8) : g.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * .8); } g.stroke(); }
    }
    for (const sg of [1, -1]) {
      const sx = x + Math.cos(a) * d * sg, sy = y + Math.sin(a) * d * sg * .8, gl = g.createRadialGradient(sx, sy, 0, sx, sy, 22);
      gl.addColorStop(0, 'rgba(255,255,255,.9)'); gl.addColorStop(.25, 'rgba(210,190,255,.35)'); gl.addColorStop(1, 'rgba(180,150,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(sx, sy, 22, 0, TAU); g.fill();
    }
    g.restore();
  },
  /** 대마젤란 은하: 비스듬한 막대와 분홍 성운 덩어리(타란툴라)가 하늘을 덮고, 한쪽에 초신성 잔해의 세 고리가 작게 빛난다 */
  magellan(VW, VH, T) {
    const x = VW * .5, y = VH * .2 + sink(VH), L = Math.max(VW, VH) * .5;
    g.save(); g.translate(x, y); g.rotate(-.35);
    const bar = g.createRadialGradient(0, 0, 0, 0, 0, L); bar.addColorStop(0, 'rgba(255,230,240,.16)'); bar.addColorStop(1, 'rgba(255,200,230,0)');
    g.scale(1, .3); g.fillStyle = bar; g.beginPath(); g.arc(0, 0, L, 0, TAU); g.fill(); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {   // 성운 덩어리
      const bx = x + (h01(i) - .5) * L * 1.4, by = y + (h01(i + 1) - .5) * L * .5, r = 30 + 70 * h01(i + 2), gl = g.createRadialGradient(bx, by, 0, bx, by, r);
      gl.addColorStop(0, 'hsla(' + (320 + 30 * h01(i + 3)) + ',80%,65%,' + (.08 + .05 * Math.sin(T * .3 + i)) + ')'); gl.addColorStop(1, 'hsla(330,80%,60%,0)'); g.fillStyle = gl; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill();
    }
    for (let i = 0; i < 90; i++) { const a = h01(i + 30) * TAU, d = L * Math.sqrt(h01(i + 31)), sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d * .35 - Math.cos(a) * d * .25, tw = .5 + .5 * Math.sin(T * (1 + h01(i + 32) * 2) + i); g.fillStyle = 'rgba(255,240,250,' + (.2 + .4 * tw) * h01(i + 33) + ')'; g.fillRect(sx, sy, 1.2, 1.2); }
    const sx = VW * .26, sy = VH * .3 + sink(VH);   // SN 1987A
    g.strokeStyle = 'rgba(255,150,200,.4)'; g.lineWidth = 1; for (const dy of [-6, 6]) { g.beginPath(); g.ellipse(sx, sy + dy, 14, 4, -.3, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(255,230,240,.7)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(sx, sy, 10, 3.5, -.3, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(200,220,255,.9)'; g.beginPath(); g.arc(sx, sy, 1.8, 0, TAU); g.fill();
    g.restore();
  },
  /** 은하 중심: 하늘을 가로지르는 빽빽한 은하수 띠와 그 위의 검은 먼지 줄기, 한가운데가 금빛으로 부푼다 */
  galcenter(VW, VH, T) {
    const y0 = VH * .22 + sink(VH), M = Math.max(VW, VH);
    g.save(); g.translate(VW / 2, y0); g.rotate(-.18);
    const band = g.createLinearGradient(0, -VH * .14, 0, VH * .14); band.addColorStop(0, 'rgba(255,200,130,0)'); band.addColorStop(.5, 'rgba(255,205,140,.2)'); band.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = band; g.fillRect(-M, -VH * .14, M * 2, VH * .28);
    const bulge = g.createRadialGradient(0, 0, 0, 0, 0, M * .3); bulge.addColorStop(0, 'rgba(255,225,170,.35)'); bulge.addColorStop(1, 'rgba(255,190,120,0)');
    g.save(); g.scale(1, .55); g.fillStyle = bulge; g.beginPath(); g.arc(0, 0, M * .3, 0, TAU); g.fill(); g.restore();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 160; i++) { const sx = (h01(i) - .5) * M * 1.6, sy = (h01(i + 1) + h01(i + 2) - 1) * VH * .12, tw = .5 + .5 * Math.sin(T * (1 + 2 * h01(i + 3)) + i); g.fillStyle = 'rgba(255,240,220,' + (.15 + .45 * tw) * h01(i + 4) + ')'; g.fillRect(sx, sy, 1.3, 1.3); }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 5; i++) {   // 먼지 줄기
      g.fillStyle = 'rgba(14,6,2,' + (.35 + .15 * h01(i + 9)) + ')'; g.beginPath();
      const ox = (h01(i + 5) - .5) * M, w = M * (.25 + .3 * h01(i + 6)), oy = (h01(i + 7) - .5) * VH * .05;
      g.ellipse(ox, oy, w, VH * (.008 + .012 * h01(i + 8)), (h01(i + 10) - .5) * .1, 0, TAU); g.fill();
    }
    g.restore();
  },
  /** 잿빛 안개: 가로로 길게 흘러가는 두꺼운 안개 띠 */
  mist(VW, VH, T, hz) {
    for (let i = 0; i < 6; i++) {
      const y = VH * (.08 + .14 * i) + Math.sin(T * .1 + i) * 12 - (G.camY * .02 * (1 + i * .3)) % 60, x = VW * (.5 + .4 * Math.sin(T * .04 + i * 1.9)), w = VW * (.9 + .4 * h01(i)), h = VH * .07;
      g.save(); g.translate(x, y); g.scale(w / h, 1);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, h); gr.addColorStop(0, 'hsla(' + hz[0] + ',' + hz[1] + '%,' + hz[2] + '%,.16)'); gr.addColorStop(1, 'hsla(' + hz[0] + ',' + hz[1] + '%,' + hz[2] + '%,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, h, 0, TAU); g.fill(); g.restore();
    }
  }
};

/** 테마의 하늘 연출 하나를 그린다(하늘 연출 fx 는 발밑 행성 밑, 가까운 연출 near 는 발밑 행성 위). hz: 지금 대기 색 [h,s,l] */
export function drawSkyFx(fx, VW, VH, T, hz) { const f = FX[fx]; if (f) f(VW, VH, T, hz); }
