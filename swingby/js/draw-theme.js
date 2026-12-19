/* 스테이지 테마의 하늘 연출: 하늘 그라데이션 바로 위, 구름·발밑 행성 아래에 그린다(draw-backdrop.js 가 부른다).
 * 연출 이름은 data.js THEMES 의 fx. 모두 무대(행성·보스)보다 어둡고 옅게, 화면 좌표로 그린다.
 * 멀리 있는 천체(거성·성단·초거성·강착원반)는 위로 올라갈수록 아주 조금 가라앉는다(sink). */
import { G, g } from './state.js';
import { TAU, h01 } from './util.js';
import { spires, FAR_SPIRES, NEAR, pillarField, FAR_PILLARS } from './draw-theme-near.js';
import { harborSky, pier } from './draw-polar.js';
import { binarySky, abyss } from './draw-theme-deep.js';
import { sprite, FR, CELL, KBO_FROM } from './debris-art.js';


/** 먼 천체가 가라앉는 양 */
const sink = VH => Math.min(VH * .1, Math.max(0, -G.camY) * .002);


const FX = {
  binary: binarySky, abyss,   // 쌍성의 춤 · 무한 모드의 심연(draw-theme-deep.js)
  harbor: harborSky, pier,   // 북극성 항구: 천구의 북극을 도는 별 궤적 · 항구 신호 돛대(draw-polar.js)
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
  /** 초거성: 하늘 위쪽 멀리 부풀어 오른 붉은 별. 일렁이는 대기층 둘레로 홍염이 솟고, 밀어낸 가스 껍질이 옅은 구름 띠가 되어 퍼진다 */
  flare(VW, VH, T) {
    const x = VW * .5, y = VH * .12 + sink(VH), M = Math.max(VW, VH) * .55, R = Math.min(VW, VH) * .09;
    const gl = g.createRadialGradient(x, y, R, x, y, M * .6); gl.addColorStop(0, 'rgba(255,150,200,.26)'); gl.addColorStop(.4, 'rgba(220,90,170,.08)'); gl.addColorStop(1, 'rgba(255,120,200,0)');
    g.fillStyle = gl; g.fillRect(0, 0, VW, y + M * .6);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {   // 밀려난 껍질: 선이 아니라 안팎이 흐린 가스 띠
      const k = ((T * .05 + i / 4) % 1), r = R * 1.4 + M * k, w = R * (.5 + 1.6 * k), a = .14 * Math.sin(k * Math.PI);
      const sh = g.createRadialGradient(x, y, Math.max(0, r - w), x, y, r + w);
      sh.addColorStop(0, 'rgba(255,120,190,0)'); sh.addColorStop(.55, 'hsla(' + (335 - 35 * k) + ',80%,62%,' + a + ')'); sh.addColorStop(1, 'rgba(255,120,190,0)');
      g.fillStyle = sh; g.beginPath(); g.arc(x, y, r + w, 0, TAU); g.fill();
    }
    for (let i = 0; i < 7; i++) {   // 홍염: 표면에서 솟았다 가라앉는 빛 혀
      const an = h01(i + 20) * TAU + .15 * Math.sin(T * .3 + i), h = R * (.35 + .55 * h01(i + 21)) * (.6 + .4 * Math.sin(T * (.4 + .3 * h01(i + 22)) + i * 2)), bw = R * (.12 + .1 * h01(i + 23));
      const cx = Math.cos(an), sy = Math.sin(an), px = -sy, py = cx, bx = x + cx * R * .92, by = y + sy * R * .92, tx = x + cx * (R + h), ty = y + sy * (R + h);
      const pg = g.createLinearGradient(bx, by, tx, ty); pg.addColorStop(0, 'rgba(255,190,150,.55)'); pg.addColorStop(1, 'rgba(255,90,160,0)');
      g.fillStyle = pg; g.beginPath(); g.moveTo(bx + px * bw, by + py * bw);
      g.quadraticCurveTo(tx + px * bw * 1.6, ty + py * bw * 1.6, tx, ty); g.quadraticCurveTo(tx - px * bw * .4, ty - py * bw * .4, bx - px * bw, by - py * bw); g.closePath(); g.fill();
    }
    g.restore();
    const body = g.createRadialGradient(x - R * .3, y - R * .3, R * .1, x, y, R);   // 별 몸통: 가장자리로 갈수록 어둡고 붉다(주연 감광)
    body.addColorStop(0, 'rgba(255,236,220,.95)'); body.addColorStop(.55, 'rgba(255,150,120,.9)'); body.addColorStop(.9, 'rgba(200,60,90,.85)'); body.addColorStop(1, 'rgba(150,30,80,0)');
    g.save(); g.globalAlpha = .55; g.fillStyle = body; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.restore();   // 멀리 있는 별: 무대 행성과 헷갈리지 않게 반쯤 비친다
    g.save(); g.beginPath(); g.arc(x, y, R * .95, 0, TAU); g.clip(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {   // 대류 세포: 몇 개의 거대한 얼룩이 느리게 밝아졌다 어두워진다
      const an = h01(i + 40) * TAU + T * .02, d = R * .6 * Math.sqrt(h01(i + 41)), cx = x + Math.cos(an) * d, cy = y + Math.sin(an) * d, rr = R * (.25 + .2 * h01(i + 42)), a = .1 + .1 * Math.sin(T * (.3 + .2 * h01(i + 43)) + i);
      const cg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); cg.addColorStop(0, 'rgba(255,230,190,' + a + ')'); cg.addColorStop(1, 'rgba(255,200,160,0)'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.fill();
    }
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
    const fno = Math.floor(T * 60), H = VH + 160;
    for (let i = 0; i < 26; i++) {   // 아주 먼 천체: 태양 빛을 받은 붉은 점
      const x = ((h01(i + 300) * VW + T * 1.5) % VW + VW) % VW, y = (((h01(i + 301) * H - G.camY * .008) % H) + H) % H - 80, a = .18 + .3 * h01(i + 302);
      g.fillStyle = 'rgba(255,' + (170 + 40 * h01(i + 303) | 0) + ',150,' + a + ')'; g.fillRect(x, y, 1.4, 1.4);
    }
    for (let i = 0; i < 14; i++) {   // 카이퍼 띠 천체(debris-art.js 의 입체 모형): 멀수록 작고 흐리고 느리다. 빛은 왼쪽 위 태양에서
      const z = i < 7 ? 0 : i < 11 ? 1 : 2, vi = KBO_FROM + Math.floor(h01(i + 310) * 4), spr = sprite(vi, fno); if (!spr) continue;
      const S = [12, 22, 40][z] * (.7 + .6 * h01(i + 311)) / .36, mw = VW + S, y = (((h01(i + 312) * H - G.camY * [.01, .025, .05][z] - T * [1, 2, 4][z]) % H) + H) % H - 80;
      const x = ((h01(i + 313) * mw + T * [2, 4, 8][z]) % mw + mw) % mw - S / 2, fr = Math.floor((((h01(i + 314) + T * (.01 + .02 * h01(i + 315))) % 1) + 1) % 1 * FR) % FR;
      g.globalAlpha = [.45, .62, .78][z]; g.drawImage(spr, fr * CELL, 0, CELL, CELL, x - S / 2, y - S / 2, S, S);
    }
    g.globalAlpha = 1;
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
  /** 중성자별 쌍성: 오른쪽 위에서 두 점이 서로를 돌고, 그 둘레로 두 팔 나선의 중력파 물결(가장자리가 흐린 빛 띠)이 퍼지며, 앞서 튕겨 나간 킬로노바 먼지구름이 붉게 남아 있다 */
  merger(VW, VH, T) {
    const x = VW * .72, y = VH * .16 + sink(VH), a = T * 1.6, d = 9, M = Math.max(VW, VH);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {   // 킬로노바 잔해 구름
      const an = h01(i + 60) * TAU + T * .01, dd = M * (.08 + .14 * h01(i + 61)), cx = x + Math.cos(an) * dd, cy = y + Math.sin(an) * dd * .8, r = M * (.06 + .07 * h01(i + 62));
      const cg = g.createRadialGradient(cx, cy, 0, cx, cy, r); cg.addColorStop(0, 'hsla(' + (i % 2 ? 15 : 285) + ',75%,55%,.07)'); cg.addColorStop(1, 'hsla(300,70%,50%,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    }
    for (let i = 0; i < 4; i++) {   // 두 팔 나선 물결: 끝으로 갈수록 가늘고 흐린 띠를 면으로 채운다
      const k = ((T * .07 + i / 4) % 1), r0 = 18 + k * M * .55, al = .2 * Math.sin(Math.min(1, k * 1.4) * Math.PI) + .02, W = 4 + 14 * k, N = 20;
      for (const sg of [0, Math.PI]) {
        const pt = (j, o) => { const u = j / N, an = a - k * 5 + sg + u * Math.PI * 1.1, rr = r0 + u * M * .09 + o * W * Math.sin(u * Math.PI); return [x + Math.cos(an) * rr, y + Math.sin(an) * rr * .8]; };
        const [ax, ay] = pt(0, 0), [ex, ey] = pt(N, 0), lg = g.createLinearGradient(ax, ay, ex, ey);
        lg.addColorStop(0, 'rgba(225,200,255,' + al + ')'); lg.addColorStop(.6, 'rgba(170,150,255,' + al * .6 + ')'); lg.addColorStop(1, 'rgba(140,120,255,0)');
        g.fillStyle = lg; g.beginPath();
        for (let j = 0; j <= N; j++) { const [px, py] = pt(j, 1); j ? g.lineTo(px, py) : g.moveTo(px, py); }
        for (let j = N; j >= 0; j--) { const [px, py] = pt(j, -1); g.lineTo(px, py); }
        g.closePath(); g.fill();
      }
    }
    const hal = g.createRadialGradient(x, y, 0, x, y, 60); hal.addColorStop(0, 'rgba(200,180,255,.3)'); hal.addColorStop(1, 'rgba(160,140,255,0)');
    g.fillStyle = hal; g.beginPath(); g.arc(x, y, 60, 0, TAU); g.fill();
    for (const sg of [1, -1]) {
      const sx = x + Math.cos(a) * d * sg, sy = y + Math.sin(a) * d * sg * .8, gl = g.createRadialGradient(sx, sy, 0, sx, sy, 22);
      gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(.2, 'rgba(210,190,255,.4)'); gl.addColorStop(1, 'rgba(180,150,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(sx, sy, 22, 0, TAU); g.fill();
      const bm = g.createLinearGradient(sx, sy - 40, sx, sy + 40); bm.addColorStop(0, 'rgba(190,220,255,0)'); bm.addColorStop(.5, 'rgba(210,230,255,.35)'); bm.addColorStop(1, 'rgba(190,220,255,0)');   // 자기극 빛줄기
      g.save(); g.translate(sx, sy); g.rotate(a * 2 * sg); g.fillStyle = bm; g.beginPath(); g.moveTo(0, 0); g.lineTo(-3, -40); g.lineTo(3, -40); g.closePath(); g.moveTo(0, 0); g.lineTo(-3, 40); g.lineTo(3, 40); g.closePath(); g.fill(); g.restore();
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
  /** 독수리 성운: 오른쪽 위의 젊은 별 무리(NGC 6611)가 화면을 금빛으로 채우고, 별바람이 바깥으로 흘러나와 가스를 깎는다.
   *  멀리 붉은 가스 바다에서 창조의 기둥들이 솟아 있다(가까운 기둥은 near 'eaglePillars', draw-theme-near.js) */
  eagle(VW, VH, T, hz) {
    const x = VW * .8, y = VH * .1 + sink(VH), M = Math.max(VW, VH);
    const gl = g.createRadialGradient(x, y, 0, x, y, M * .75); gl.addColorStop(0, 'rgba(255,236,200,.36)'); gl.addColorStop(.22, 'rgba(255,160,90,.16)'); gl.addColorStop(.6, 'rgba(220,70,40,.06)'); gl.addColorStop(1, 'rgba(200,60,40,0)');
    g.fillStyle = gl; g.fillRect(0, 0, VW, VH);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {   // 깎여 나가는 가스 덩이: 별 무리 쪽이 밝다
      const an = 1.7 + 1.6 * h01(i + 700), d = M * (.25 + .35 * h01(i + 701)), cx = x + Math.cos(an) * d, cy = y + Math.sin(an) * d * .9, r = M * (.12 + .12 * h01(i + 702));
      const cg = g.createRadialGradient(cx + (x - cx) * .15, cy + (y - cy) * .15, 0, cx, cy, r); cg.addColorStop(0, 'hsla(' + (14 + 22 * h01(i + 703)) + ',90%,58%,' + (.08 + .03 * Math.sin(T * .3 + i)) + ')'); cg.addColorStop(1, 'hsla(10,90%,50%,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    }
    for (let i = 0; i < 18; i++) {   // 별바람: 별 무리에서 밀려 나가는 가스 자락(길쭉한 빛 구름이 바깥으로 흐르며 옅어진다)
      const an = h01(i + 710) * TAU, k = (T * (.03 + .02 * h01(i + 711)) + h01(i + 712)) % 1, d = 40 + k * M * .8, L = M * (.08 + .07 * h01(i + 713)) * (.6 + k);
      const al = .1 * Math.sin(k * Math.PI);
      g.save(); g.translate(x + Math.cos(an) * d, y + Math.sin(an) * d); g.rotate(an); g.scale(1, .32);
      const wg = g.createRadialGradient(0, 0, 0, 0, 0, L); wg.addColorStop(0, 'rgba(255,214,160,' + al + ')'); wg.addColorStop(1, 'rgba(255,170,110,0)');
      g.fillStyle = wg; g.beginPath(); g.arc(0, 0, L, 0, TAU); g.fill(); g.restore();
    }
    for (let i = 0; i < 26; i++) {   // NGC 6611: 푸르고 흰 젊은 별들
      const a = h01(i + 720) * TAU, d = 44 + 120 * Math.sqrt(h01(i + 721)), sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d * .8, tw = .5 + .5 * Math.sin(T * (1 + h01(i + 722) * 2) + i), s = .8 + 1.5 * h01(i + 723);
      g.fillStyle = i % 4 ? 'rgba(220,235,255,' + (.3 + .5 * tw) + ')' : 'rgba(255,236,200,' + (.3 + .5 * tw) + ')'; g.fillRect(sx - s / 2, sy - s / 2, s, s);
    }
    const core = g.createRadialGradient(x, y, 0, x, y, 42); core.addColorStop(0, 'rgba(255,255,255,.95)'); core.addColorStop(.3, 'rgba(255,226,190,.5)'); core.addColorStop(1, 'rgba(255,190,140,0)');
    g.fillStyle = core; g.beginPath(); g.arc(x, y, 42, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,240,220,.45)'; g.lineWidth = 1.2; const L = 70 + 8 * Math.sin(T * 1.3);
    g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke();
    g.restore();
    pillarField(VW, VH, T, hz, FAR_PILLARS);   // 멀리 가스 바다에서 솟은 기둥들
    g.fillStyle = 'rgba(16,4,2,.25)'; g.fillRect(0, 0, VW, VH);   // 무대가 묻히지 않게 한 겹 낮춘다
  },
  /** 시리우스 쌍성계: 오른쪽 위에서 눈부신 시리우스 A — 망원경 사진처럼 겹겹의 빛무리 고리 · 네 갈래 회절 빛살 · 렌즈 반사 고리.
   *  그 곁의 기울어진 궤도를 작고 날카로운 백색 왜성(시리우스 B)이 돈다. 멀리 비스듬한 은하수 띠와 먼지 줄,
   *  시리우스 빛을 받아 푸르게 빛나는 반사 성운 자락이 천천히 흐르고, 큰개자리의 별들이 옅은 선으로 이어진다(시리우스가 개의 심장).
   *  위에서 아래로 항성풍 빛줄기가 흘러내린다(필드의 draft 와 같은 쪽) */
  sirius(VW, VH, T, hz) {
    const x = VW * .74, y = VH * .12 + sink(VH), M = Math.max(VW, VH);
    const gl = g.createRadialGradient(x, y, 0, x, y, M * .8); gl.addColorStop(0, 'rgba(225,240,255,.4)'); gl.addColorStop(.2, 'rgba(140,190,255,.15)'); gl.addColorStop(.6, 'rgba(70,120,230,.05)'); gl.addColorStop(1, 'rgba(60,100,220,0)');
    g.fillStyle = gl; g.fillRect(0, 0, VW, VH);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    g.save(); g.translate(VW * .5, VH * .55); g.rotate(-.62);   // 은하수 띠: 비스듬한 옅은 빛 띠 · 가운데 먼지 줄 · 촘촘한 잔별
    const band = g.createLinearGradient(0, -M * .2, 0, M * .2); band.addColorStop(0, 'rgba(150,180,255,0)'); band.addColorStop(.35, 'rgba(170,195,255,.07)'); band.addColorStop(.5, 'rgba(200,215,255,.1)'); band.addColorStop(.65, 'rgba(170,195,255,.07)'); band.addColorStop(1, 'rgba(150,180,255,0)');
    g.fillStyle = band; g.fillRect(-M, -M * .2, M * 2, M * .4);
    for (let i = 0; i < 160; i++) { const u = h01(i + 900) * 2 - 1, v = (h01(i + 901) + h01(i + 902) + h01(i + 903) - 1.5) * .22, tw = .5 + .5 * Math.sin(T * (1 + 2 * h01(i + 904)) + i); g.fillStyle = 'rgba(215,228,255,' + (.12 + .25 * tw * h01(i + 905)) + ')'; const sz = .6 + 1.1 * h01(i + 906); g.fillRect(u * M - sz / 2, v * M - sz / 2, sz, sz); }
    g.restore();
    g.save(); g.translate(VW * .5, VH * .55); g.rotate(-.62); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) { const u = (i / 8 - .5) * M * 1.6, w = M * (.05 + .05 * h01(i + 920)), dg = g.createRadialGradient(u, M * .01 * Math.sin(i * 1.7), 0, u, 0, w); dg.addColorStop(0, 'rgba(4,8,24,.28)'); dg.addColorStop(1, 'rgba(4,8,24,0)'); g.fillStyle = dg; g.save(); g.scale(1, .35); g.beginPath(); g.arc(u, 0, w, 0, TAU); g.fill(); g.restore(); }   // 먼지 줄
    g.restore();
    for (let i = 0; i < 6; i++) {   // 반사 성운: 시리우스 빛을 받은 푸른 가스 자락이 천천히 흐른다(별 쪽 가장자리가 밝다)
      const cx = VW * (h01(i + 930) * 1.1 - .05) + Math.sin(T * .05 + i) * 20, cy = VH * (.2 + .6 * h01(i + 931)) + Math.cos(T * .04 + i * 2) * 14, r = M * (.16 + .14 * h01(i + 932)), rot = h01(i + 933) * Math.PI;
      g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(1, .38);
      const ng = g.createRadialGradient(0, 0, 0, 0, 0, r); ng.addColorStop(0, 'hsla(' + (205 + 15 * h01(i + 934)) + ',90%,70%,.07)'); ng.addColorStop(.6, 'hsla(215,90%,60%,.03)'); ng.addColorStop(1, 'hsla(215,90%,60%,0)');
      g.fillStyle = ng; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore();
    }
    const CMA = [[0, 0, 1], [-.3, .06, .5], [.11, -.13, .35], [.05, -.27, .3], [.03, .42, .55], [-.06, .58, .6], [.21, .52, .45], [-.25, .63, .4], [-.12, .25, .3]];   // 큰개자리: 시리우스(0) · 미르잠 · 무리페인 · 머리 · 웨젠 · 아드하라 · 알루드라 · 푸루드 · 허리
    const LINES = [[3, 2], [2, 0], [0, 1], [0, 8], [8, 4], [4, 5], [4, 6], [5, 7]], at = k => [x + CMA[k][0] * VW * 1.05, y + CMA[k][1] * VH * .95];
    g.strokeStyle = 'rgba(200,220,255,.09)'; g.lineWidth = 1; g.setLineDash([3, 5]); g.beginPath();
    for (const [a, c] of LINES) { const [x0, y0] = at(a), [x1, y1] = at(c), d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, p0 = a ? 8 : 60, p1 = c ? 8 : 60; g.moveTo(x0 + ux * p0, y0 + uy * p0); g.lineTo(x1 - ux * p1, y1 - uy * p1); }
    g.stroke(); g.setLineDash([]);
    for (let k = 1; k < CMA.length; k++) { const [sx, sy] = at(k), tw = .75 + .25 * Math.sin(T * (1.3 + k * .37) + k), r = 2 + 6 * CMA[k][2]; const sg = g.createRadialGradient(sx, sy, 0, sx, sy, r * 2.2); sg.addColorStop(0, 'rgba(240,246,255,' + .8 * tw + ')'); sg.addColorStop(.3, 'rgba(190,215,255,' + .25 * tw + ')'); sg.addColorStop(1, 'rgba(180,210,255,0)'); g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, r * 2.2, 0, TAU); g.fill(); }
    for (let i = 0; i < 34; i++) {   // 항성풍: 위에서 아래로 흘러내리는 가는 빛줄기
      const sx = h01(i + 800) * VW, k = (T * (.12 + .08 * h01(i + 801)) + h01(i + 802)) % 1, sy = -60 + k * (VH + 120), L = 30 + 70 * h01(i + 803), al = .07 * Math.sin(k * Math.PI);
      const lg = g.createLinearGradient(sx, sy - L, sx, sy); lg.addColorStop(0, 'rgba(190,220,255,0)'); lg.addColorStop(1, 'rgba(200,228,255,' + al + ')');
      g.strokeStyle = lg; g.lineWidth = .8 + 1.2 * h01(i + 804); g.beginPath(); g.moveTo(sx, sy - L); g.lineTo(sx, sy); g.stroke();
    }
    for (let i = 1; i <= 5; i++) {   // 빛무리 고리: 안쪽부터 옅어진다
      const r = 46 * i + 6 * Math.sin(T * .4 + i);
      g.strokeStyle = 'rgba(200,226,255,' + (.12 / i + .02) + ')'; g.lineWidth = 6 / i + 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    }
    const sp = .06 * Math.sin(T * .15);
    for (let i = 0; i < 4; i++) {   // 회절 빛살: 길고 가늘게, 끝으로 갈수록 옅어진다. 곁에 무지개 번짐
      const a = i * Math.PI / 2 + Math.PI / 4 + sp, L = M * (.46 + .04 * Math.sin(T * 1.1 + i)), ux = Math.cos(a), uy = Math.sin(a), w = 3.4;
      const lg = g.createLinearGradient(x, y, x + ux * L, y + uy * L); lg.addColorStop(0, 'rgba(255,255,255,.6)'); lg.addColorStop(.25, 'rgba(200,228,255,.2)'); lg.addColorStop(1, 'rgba(160,200,255,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(x - uy * w, y + ux * w); g.lineTo(x + ux * L, y + uy * L); g.lineTo(x + uy * w, y - ux * w); g.closePath(); g.fill();
      for (const [hh, o] of [[0, -1], [210, 1]]) { g.strokeStyle = 'hsla(' + hh + ',100%,70%,.06)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - uy * w * 2.2 * o, y + ux * w * 2.2 * o); g.lineTo(x + ux * L * .45 - uy * w * 2.2 * o, y + uy * L * .45 + ux * w * 2.2 * o); g.stroke(); }
    }
    const core = g.createRadialGradient(x, y, 0, x, y, 56); core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(.25, 'rgba(225,240,255,.7)'); core.addColorStop(1, 'rgba(160,200,255,0)');
    g.fillStyle = core; g.beginPath(); g.arc(x, y, 56, 0, TAU); g.fill();
    const fx = VW / 2 - x, fy = VH / 2 - y;   // 렌즈 반사: 별에서 화면 가운데를 지나는 줄 위의 옅은 육각 고리들
    for (const [u, r, hh, a] of [[.55, 14, 200, .07], [.95, 26, 180, .05], [1.35, 9, 40, .06], [1.7, 40, 220, .035]]) {
      const px = x + fx * u, py = y + fy * u; g.strokeStyle = 'hsla(' + hh + ',80%,75%,' + a * 2 + ')'; g.fillStyle = 'hsla(' + hh + ',80%,70%,' + a + ')'; g.lineWidth = 1;
      g.beginPath(); for (let k = 0; k <= 6; k++) { const an = k / 6 * TAU + .3; k ? g.lineTo(px + Math.cos(an) * r, py + Math.sin(an) * r) : g.moveTo(px + Math.cos(an) * r, py + Math.sin(an) * r); } g.fill(); g.stroke();
    }
    const oa = T * .05 + 2.4, rot = -.35;   // 시리우스 B: 기울어진 타원 궤도, 지나온 자리에 옅은 빛 꼬리
    const orb = (an, R0) => { const ex = Math.cos(an) * 150 * R0, ey = Math.sin(an) * 60 * R0; return [x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot)]; };
    g.strokeStyle = 'rgba(190,215,255,.07)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 150, 60, rot, 0, TAU); g.stroke();
    for (let k = 0; k < 20; k++) { const [ax, ay] = orb(oa - k * .02, 1), [bx2, by2] = orb(oa - (k + 1) * .02, 1); g.strokeStyle = 'rgba(220,236,255,' + .25 * (1 - k / 20) + ')'; g.lineWidth = 2 * (1 - k / 20) + .4; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx2, by2); g.stroke(); }
    const [bx, by] = orb(oa, 1), tw = .85 + .15 * Math.sin(T * 5);
    const bg = g.createRadialGradient(bx, by, 0, bx, by, 16); bg.addColorStop(0, 'rgba(255,255,255,' + tw + ')'); bg.addColorStop(.3, 'rgba(215,235,255,.4)'); bg.addColorStop(1, 'rgba(180,215,255,0)');
    g.fillStyle = bg; g.beginPath(); g.arc(bx, by, 16, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(225,240,255,' + .35 * tw + ')'; g.lineWidth = 1; g.beginPath(); g.arc(bx, by, 9, 0, TAU); g.stroke();   // 휘어진 빛의 고리
    g.strokeStyle = 'rgba(235,245,255,' + .5 * tw + ')'; g.beginPath(); g.moveTo(bx - 14, by); g.lineTo(bx + 14, by); g.moveTo(bx, by - 14); g.lineTo(bx, by + 14); g.stroke();
    g.restore();
    g.fillStyle = 'rgba(2,6,22,.25)'; g.fillRect(0, 0, VW, VH);   // 무대가 묻히지 않게 한 겹 낮춘다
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
export function drawSkyFx(fx, VW, VH, T, hz) { const f = FX[fx] || NEAR[fx]; if (f) f(VW, VH, T, hz); }
