/* 동료 위성 그림(장비 '위성' 칸): 종류 여섯 × 등급마다 달라지는 장식.
 *   종류(shop-data.js GEAR_SLOTS sat.kinds): 0 수집 드론 · 1 방패 위성 · 2 포탑 위성 · 3 탐사 위성 · 4 산소 위성 · 5 채굴 위성
 *   등급: 일반은 바랜 강철빛(S), 우수부터 제 빛깔, 희귀부터 부품이 하나 늘고(t 1), 전설부터 한 번 더(t 2). 영웅부터 기울어진 궤도 고리, 전설은 등급 빛 후광, 신화는 무지갯빛 고리와 별빛
 * drawSat(k, gi, R, T, o) 는 (0, 0) 에 반지름 R 쯤으로 그린다. o.aim 포탑이 겨누는 각 · o.ready 방패 충전(0~1) · o.heat 포탑 발사 직후(1 → 0) */
import { g } from './state.js';
import { TAU } from './util.js';
import { poly } from './gfx.js';
import { GEAR_GRADES } from './shop-data.js';

const hsl = (h, s, l, a = 1) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')';
/** 금속 구: 왼쪽 위가 밝다 */
function sphere(x, y, r, h, s = 30, l = 55) {
  const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
  gr.addColorStop(0, hsl(h, s, Math.min(96, l + 38))); gr.addColorStop(.45, hsl(h, s, l)); gr.addColorStop(1, hsl(h, s + 10, l * .32));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
/** 둥근 빛 */
function glow(x, y, r, c, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c.replace(/[\d.]+\)$/, a + ')')); gr.addColorStop(1, c.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
/** 태양 전지판: 짙은 남색 칸 + 은 테 + 비스듬한 광택. (x, y) 왼쪽 위, w×h, 칸 nx×ny */
function panel(x, y, w, h, nx, ny, T, u) {
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#2b4f9a'); gr.addColorStop(.5, '#152a63'); gr.addColorStop(1, '#0b1638');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(150,190,255,.35)'; g.lineWidth = Math.max(.4, u * .03); g.beginPath();
  for (let i = 1; i < nx; i++) { g.moveTo(x + w * i / nx, y); g.lineTo(x + w * i / nx, y + h); }
  for (let j = 1; j < ny; j++) { g.moveTo(x, y + h * j / ny); g.lineTo(x + w, y + h * j / ny); }
  g.stroke();
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const k = ((T * .4) % 2) - .5, sx = x + k * w * 2; g.fillStyle = 'rgba(200,225,255,.18)';
  g.beginPath(); g.moveTo(sx, y); g.lineTo(sx + w * .25, y); g.lineTo(sx + w * .05, y + h); g.lineTo(sx - w * .2, y + h); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = '#c9d3e6'; g.lineWidth = Math.max(.5, u * .045); g.strokeRect(x, y, w, h);
}
/** 끝이 뾰족한 초승달 조각(방패 꽃잎): 각 a0 ~ a1, 바깥 r1 · 안 r0 */
function crescent(a0, a1, r0, r1) {
  const am = (a0 + a1) / 2;
  g.beginPath(); g.moveTo(Math.cos(a0) * (r0 + r1) / 2, Math.sin(a0) * (r0 + r1) / 2);
  g.quadraticCurveTo(Math.cos(am) * r1 * 1.08, Math.sin(am) * r1 * 1.08, Math.cos(a1) * (r0 + r1) / 2, Math.sin(a1) * (r0 + r1) / 2);
  g.quadraticCurveTo(Math.cos(am) * r0 * .98, Math.sin(am) * r0 * .98, Math.cos(a0) * (r0 + r1) / 2, Math.sin(a0) * (r0 + r1) / 2);
  g.closePath();
}

/* ---------- 종류별 몸 ---------- */
const KIND = [
  // 0 수집 드론: 청록 금속 구 위의 말굽 자석. 두 극 사이로 끌림 장이 흐르고, 희귀부터 양옆 추진기, 전설부터 금빛 자석과 두 번째 장
  (u, t, T, o, S) => {
    const h = 172;
    if (t >= 1) for (const sx of [-1, 1]) { g.fillStyle = '#5d6b78'; g.beginPath(); g.ellipse(sx * u * .62, u * .22, u * .16, u * .1, 0, 0, TAU); g.fill(); glow(sx * u * .8, u * .22, u * .2, hsl(h, 100, 70, 1), .7); }
    sphere(0, u * .2, u * .48, h, 45 * S, 50);
    g.strokeStyle = 'rgba(0,30,30,.45)'; g.lineWidth = u * .04; g.beginPath(); g.ellipse(0, u * .2, u * .48, u * .14, 0, 0, Math.PI); g.stroke();   // 적도선
    const gold = t >= 2, mg = g.createLinearGradient(-u * .4, 0, u * .4, 0);
    mg.addColorStop(0, gold ? '#8a5a12' : hsl(357, 65 * S, 33)); mg.addColorStop(.45, gold ? '#ffe39a' : hsl(5, 100 * S, 68)); mg.addColorStop(1, gold ? '#6b420c' : hsl(356, 70 * S, 24));
    g.lineCap = 'butt'; g.strokeStyle = mg; g.lineWidth = u * .22;
    g.beginPath(); g.moveTo(-u * .3, -u * .82); g.lineTo(-u * .3, -u * .32); g.arc(0, -u * .32, u * .3, Math.PI, 0, true); g.lineTo(u * .3, -u * .82); g.stroke();
    const tg = g.createLinearGradient(-u * .4, 0, u * .4, 0); tg.addColorStop(0, '#8b96a8'); tg.addColorStop(.45, '#f4f8ff'); tg.addColorStop(1, '#6d7686');   // 은빛 극
    g.strokeStyle = tg; g.beginPath(); g.moveTo(-u * .3, -u * .95); g.lineTo(-u * .3, -u * .74); g.moveTo(u * .3, -u * .95); g.lineTo(u * .3, -u * .74); g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < (t >= 2 ? 3 : 2); i++) {   // 끌림 장: 두 극을 잇는 호가 위로 번져 나간다
      const q = (T * .8 + i / 3) % 1, rr = u * (.3 + q * .5);
      g.strokeStyle = hsl(h, 100, 72, .7 * (1 - q)); g.lineWidth = u * .05 * (1 - q) + u * .01;
      g.beginPath(); g.ellipse(0, -u * .95, rr, rr * .7, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    }
    for (let i = 0; i < 2 + t; i++) { const q = (T * 1.1 + i / (2 + t)) % 1, a = -Math.PI / 2 + (i - (1 + t) / 2) * .55, d = u * (1.25 - q * 1.05); g.fillStyle = hsl(50, 100, 82, Math.sin(q * Math.PI)); poly(Math.cos(a) * d, -u * .95 + Math.sin(a) * d * .8, u * .07, 4, Math.PI / 4); g.fill(); }   // 끌려오는 별 부스러기: 위에서 두 극 사이로 빨려 든다
    g.restore();
  },
  // 1 방패 위성: 육각 판 위 빛나는 방출석, 둘레를 도는 끝이 뾰족한 방패 꽃잎(희귀 4 · 전설 5장). 충전이 덜 됐으면 꽃잎이 흐리다
  (u, t, T, o, S) => {
    const h = 205, rd = o.ready == null ? 1 : o.ready, n = 3 + t, rot = T * .6;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const a = rot + i * TAU / n, sp = TAU / n * .62;
      crescent(a - sp / 2, a + sp / 2, u * .78, u * 1.02);
      const cg = g.createRadialGradient(0, 0, u * .7, 0, 0, u * 1.05); cg.addColorStop(0, hsl(h, 100 * S, 60, .15 + .35 * rd)); cg.addColorStop(1, hsl(h, 100 * S, 82, .3 + .6 * rd));
      g.fillStyle = cg; g.fill();
    }
    g.restore();
    const hg = g.createLinearGradient(-u * .5, -u * .5, u * .5, u * .5); hg.addColorStop(0, '#e9f1ff'); hg.addColorStop(.4, '#8aa0bd'); hg.addColorStop(1, '#2b3850');
    g.fillStyle = hg; poly(0, 0, u * .58, 6, Math.PI / 6); g.fill();
    g.fillStyle = '#1b2638'; poly(0, 0, u * .44, 6, Math.PI / 6); g.fill();   // 한 단 낮은 안쪽 판
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = u * .03; poly(0, 0, u * .44, 6, Math.PI / 6); g.stroke();
    if (t >= 1) { g.strokeStyle = hsl(h, 100, 75, .6); g.lineWidth = u * .025; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * TAU / 6; g.beginPath(); g.moveTo(Math.cos(a) * u * .46, Math.sin(a) * u * .46); g.lineTo(Math.cos(a) * u * .56, Math.sin(a) * u * .56); g.stroke(); } }   // 모서리 방출구
    glow(0, 0, u * .5, hsl(h, 100 * S, 70, 1), .35 + .5 * rd);
    g.fillStyle = hsl(h, 100 * S, 72 + 18 * rd); poly(0, 0, u * .2, 4, T * 1.4); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)'; poly(-u * .04, -u * .05, u * .07, 4, T * 1.4); g.fill();
  },
  // 2 포탑 위성: 붉은 장갑 선체 위에 겨누는 포신(희귀부터 쌍포신, 전설부터 포신을 감은 빛나는 코일) · 위아래 작은 전지판
  (u, t, T, o, S) => {
    const h = 6, heat = o.heat || 0;
    g.save(); g.rotate(o.aim == null ? -Math.PI / 5 : o.aim);
    for (const sy of [-1, 1]) { g.strokeStyle = '#9aa4b4'; g.lineWidth = u * .05; g.beginPath(); g.moveTo(-u * .12, sy * u * .3); g.lineTo(-u * .12, sy * u * .5); g.stroke(); panel(-u * .38, sy > 0 ? u * .5 : -u * .9, u * .52, u * .4, 3, 2, T, u); }
    const bs = t >= 1 ? [-u * .1, u * .1] : [0];
    for (const by of bs) {   // 포신: 밝은 윗면 · 어두운 아랫면 · 끝의 포구
      const bg = g.createLinearGradient(0, by - u * .07, 0, by + u * .07); bg.addColorStop(0, '#e6ebf3'); bg.addColorStop(.5, '#7d8696'); bg.addColorStop(1, '#3a404c');
      g.fillStyle = bg; g.fillRect(u * .2, by - u * .065, u * .9, u * .13);
      g.fillStyle = '#2a2f38'; g.fillRect(u * 1.02, by - u * .085, u * .12, u * .17);
      if (heat > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(u * 1.16, by, u * .45 * heat + u * .1, hsl(h + 20, 100, 65, 1), heat); g.restore(); }
    }
    if (t >= 2) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = u * (.45 + i * .18); g.strokeStyle = hsl(h + 25, 100, 65, .55 + .35 * Math.sin(T * 8 - i)); g.lineWidth = u * .05; g.beginPath(); g.ellipse(x, 0, u * .05, u * .2, 0, 0, TAU); g.stroke(); } g.restore(); }
    const hg = g.createRadialGradient(-u * .15, -u * .15, u * .05, 0, 0, u * .55); hg.addColorStop(0, hsl(h, 100 * S, 88)); hg.addColorStop(.4, hsl(h, 70 * S, 48)); hg.addColorStop(1, hsl(h, 70 * S, 16));
    g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0, u * .48, u * .36, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(30,0,0,.5)'; g.lineWidth = u * .035; g.beginPath(); g.ellipse(0, 0, u * .3, u * .36, 0, -Math.PI / 2, Math.PI / 2); g.stroke();   // 장갑 이음
    g.fillStyle = '#1a1d24'; g.beginPath(); g.arc(-u * .18, 0, u * .11, 0, TAU); g.fill();   // 조준경
    g.fillStyle = hsl(h + 30, 100, 65 + 25 * heat); g.beginPath(); g.arc(-u * .18, 0, u * .055, 0, TAU); g.fill();
    g.restore();
  },
  // 3 탐사 위성: 금박 몸통 · 양 날개 태양 전지판(희귀부터 두 쌍) · 위의 접시 안테나(전설부터 큰 접시와 보조 안테나) · 깜빡이는 송신등
  (u, t, T, o, S) => {
    const segs = t >= 1 ? 2 : 1, pw = u * .42, ph = u * (t >= 1 ? .5 : .42);
    g.strokeStyle = '#b9c2d2'; g.lineWidth = u * .05; g.beginPath(); g.moveTo(-u * .3, 0); g.lineTo(-u * .48, 0); g.moveTo(u * .3, 0); g.lineTo(u * .48, 0); g.stroke();
    for (const sx of [-1, 1]) for (let i = 0; i < segs; i++) { const x0 = sx > 0 ? u * .48 + i * (pw + u * .05) : -u * .48 - (i + 1) * pw - i * u * .05; panel(x0, -ph / 2, pw, ph, 3, 2, T + i * .3, u); }
    const bg = g.createLinearGradient(-u * .3, -u * .3, u * .3, u * .3); bg.addColorStop(0, hsl(48, 100 * S, 85)); bg.addColorStop(.35, hsl(41, 72 * S, 59)); bg.addColorStop(.65, hsl(36, 63 * S, 44)); bg.addColorStop(1, hsl(36, 72 * S, 25));
    g.fillStyle = bg; g.fillRect(-u * .3, -u * .3, u * .6, u * .6);
    g.strokeStyle = 'rgba(90,55,10,.55)'; g.lineWidth = u * .025; g.beginPath(); g.moveTo(-u * .3, -u * .05); g.lineTo(-u * .05, u * .12); g.lineTo(u * .3, -u * .1); g.moveTo(-u * .12, -u * .3); g.lineTo(u * .04, -u * .02); g.lineTo(-u * .02, u * .3); g.stroke();   // 금박 주름
    g.strokeStyle = 'rgba(255,245,210,.7)'; g.lineWidth = u * .03; g.strokeRect(-u * .3, -u * .3, u * .6, u * .6);
    const dr = u * (t >= 2 ? .4 : .3), dy = -u * .3 - dr * .45;   // 접시 안테나
    g.strokeStyle = '#c4ccd8'; g.lineWidth = u * .05; g.beginPath(); g.moveTo(0, -u * .3); g.lineTo(0, dy); g.stroke();
    const dg = g.createLinearGradient(-dr, 0, dr, 0); dg.addColorStop(0, '#ffffff'); dg.addColorStop(.6, '#b6bfcc'); dg.addColorStop(1, '#6d7686');
    g.fillStyle = dg; g.beginPath(); g.ellipse(0, dy, dr, dr * .45, 0, Math.PI, 0); g.quadraticCurveTo(0, dy + dr * .25, -dr, dy); g.fill();
    g.strokeStyle = '#e8edf5'; g.lineWidth = u * .03; g.beginPath(); g.moveTo(0, dy); g.lineTo(0, dy - dr * .7); g.stroke();
    if (t >= 2) { g.strokeStyle = '#c4ccd8'; g.lineWidth = u * .025; g.beginPath(); g.moveTo(u * .3, u * .25); g.lineTo(u * .6, u * .62); g.stroke(); }
    const on = (T * 1.5) % 1 < .5, bx = t >= 2 ? u * .6 : 0, by = t >= 2 ? u * .62 : dy - dr * .7;
    g.save(); g.globalCompositeOperation = 'lighter'; glow(bx, by, u * .22, on ? 'hsla(130,100%,65%,1)' : 'hsla(0,100%,60%,1)', on ? .9 : .5); g.restore();
  },
  // 4 산소 위성: 유리 구 안에서 산소 방울이 오르고, 아래에 출렁이는 산소 액, 은빛 적도 띠(희귀부터 양옆 탱크, 전설부터 위 밸브 관)
  (u, t, T, o, S) => {
    const h = 252, R = u * .58;
    if (t >= 1) for (const sx of [-1, 1]) { const tg = g.createLinearGradient(0, -u * .25, 0, u * .25); tg.addColorStop(0, '#f2f4fa'); tg.addColorStop(.5, '#9aa3b6'); tg.addColorStop(1, '#4c5466'); g.fillStyle = tg; g.beginPath(); g.ellipse(sx * u * .7, u * .05, u * .14, u * .26, 0, 0, TAU); g.fill(); g.fillStyle = hsl(h, 80, 70); g.fillRect(sx * u * .7 - u * .14, u * .02, u * .28, u * .05); }
    if (t >= 2) { g.strokeStyle = '#d6dbe6'; g.lineWidth = u * .08; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -R); g.lineTo(0, -R - u * .2); g.stroke(); g.fillStyle = hsl(h, 90, 72); g.beginPath(); g.arc(0, -R - u * .24, u * .08, 0, TAU); g.fill(); }
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    g.fillStyle = 'rgba(20,18,50,.55)'; g.fillRect(-R, -R, R * 2, R * 2);
    const lv = u * .08, lg = g.createLinearGradient(0, lv, 0, R); lg.addColorStop(0, hsl(h, 90 * S, 70, .85)); lg.addColorStop(1, hsl(h, 90 * S, 35, .9));   // 출렁이는 산소 액
    g.fillStyle = lg; g.beginPath(); g.moveTo(-R, R); for (let i = 0; i <= 12; i++) { const x = -R + i / 12 * R * 2; g.lineTo(x, lv + Math.sin(T * 3 + i * .8) * u * .04); } g.lineTo(R, R); g.closePath(); g.fill();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4 + t * 2; i++) { const q = (T * (.35 + i * .04) + i * .37) % 1, x = Math.sin(i * 2.3 + T * 1.5) * R * .5, y = R * .8 - q * R * 1.6, br = u * (.04 + (i % 3) * .025); g.strokeStyle = hsl(h, 100, 88, .85 * Math.sin(q * Math.PI)); g.lineWidth = u * .025; g.beginPath(); g.arc(x, y, br, 0, TAU); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(220,230,255,.55)'; g.lineWidth = u * .035; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = u * .05; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R * .78, Math.PI * 1.15, Math.PI * 1.45); g.stroke();   // 유리 반사
    const eg = g.createLinearGradient(0, -u * .1, 0, u * .12); eg.addColorStop(0, '#f6f8ff'); eg.addColorStop(.5, '#a4adc0'); eg.addColorStop(1, '#505a70');
    g.strokeStyle = eg; g.lineWidth = u * .1; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, 0, R * 1.02, u * .14, 0, .05, Math.PI - .05); g.stroke();   // 적도 띠(앞쪽 반)
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = u * .025; g.beginPath(); g.ellipse(0, -u * .03, R * .98, u * .12, 0, .3, Math.PI - .3); g.stroke();
  },
  // 5 채굴 위성: 각진 바위 덩이에 박힌 빛나는 자홍 결정(희귀부터 하나 더, 전설부터 큰 결정 셋)과 도는 굴착 팔
  (u, t, T, o, S) => {
    const h = 312, V = [[0, -.58], [.38, -.46], [.6, -.08], [.5, .34], [.14, .56], [-.3, .5], [-.58, .16], [-.55, -.26], [-.26, -.52]];
    g.save(); g.rotate(-.6); g.strokeStyle = '#9aa3b2'; g.lineWidth = u * .09; g.lineCap = 'round'; g.beginPath(); g.moveTo(-u * .3, u * .3); g.lineTo(-u * .62, u * .62); g.stroke();   // 굴착 팔과 도는 송곳
    g.translate(-u * .7, u * .7); g.rotate(Math.PI / 4);
    const dg = g.createLinearGradient(-u * .12, 0, u * .12, 0); dg.addColorStop(0, '#5b6270'); dg.addColorStop(.5, '#e7ebf2'); dg.addColorStop(1, '#4a505c');
    g.fillStyle = dg; g.beginPath(); g.moveTo(-u * .13, 0); g.lineTo(u * .13, 0); g.lineTo(0, u * .34); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,44,52,.7)'; g.lineWidth = u * .02; for (let i = 0; i < 3; i++) { const y = ((T * 2 + i / 3) % 1) * u * .3; g.beginPath(); g.moveTo(-u * .13 * (1 - y / (u * .34)), y); g.lineTo(u * .13 * (1 - y / (u * .34)), y + u * .04); g.stroke(); }
    g.restore();
    const rg = g.createLinearGradient(-u * .5, -u * .5, u * .5, u * .5); rg.addColorStop(0, '#a89a8c'); rg.addColorStop(.5, '#5e544b'); rg.addColorStop(1, '#221d1a');
    g.fillStyle = rg; g.beginPath(); V.forEach(([x, y], i) => i ? g.lineTo(x * u, y * u) : g.moveTo(x * u, y * u)); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(V[2][0] * u, V[2][1] * u); g.lineTo(V[3][0] * u, V[3][1] * u); g.lineTo(V[4][0] * u, V[4][1] * u); g.lineTo(0, u * .05); g.closePath(); g.fill();   // 바위 면 그늘
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(V[8][0] * u, V[8][1] * u); g.lineTo(V[0][0] * u, V[0][1] * u); g.lineTo(V[1][0] * u, V[1][1] * u); g.lineTo(0, -u * .1); g.closePath(); g.fill();
    const C = [[.05, -.3, .32, -.25], [.3, .05, .26, .5], [-.22, -.05, .22, -1.1], [.1, .25, .36, 1.2]].slice(0, 2 + t);
    g.save(); g.globalCompositeOperation = 'lighter'; glow(0, -u * .1, u * .8, hsl(h, 100 * S, 65, 1), .25 + .1 * Math.sin(T * 3)); g.restore();
    for (const [x, y, L, a] of C) {   // 결정: 두 면의 밝기로 각이 보인다
      g.save(); g.translate(x * u, y * u); g.rotate(a); const w = L * u * .32, l = L * u * (t >= 2 ? 1.15 : 1);
      g.fillStyle = hsl(h, 90 * S, 82); g.beginPath(); g.moveTo(0, -l); g.lineTo(w, -l * .25); g.lineTo(0, l * .2); g.closePath(); g.fill();
      g.fillStyle = hsl(h, 85 * S, 52); g.beginPath(); g.moveTo(0, -l); g.lineTo(-w, -l * .25); g.lineTo(0, l * .2); g.closePath(); g.fill();
      g.restore();
    }
  }
];

/** 영웅부터 기울어진 궤도 고리: 뒤쪽 반은 몸 뒤, 앞쪽 반과 구슬은 몸 앞 */
function orbit(u, c, T, front) {
  g.save(); g.rotate(-.35); g.strokeStyle = c; g.globalAlpha = .55; g.lineWidth = u * .045;
  g.beginPath(); g.ellipse(0, 0, u * 1.3, u * .36, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); g.stroke();
  const a = T * 1.6, bz = Math.sin(a);
  if (front === bz > 0) { g.globalAlpha = 1; g.fillStyle = '#fff'; g.shadowColor = c; g.shadowBlur = u * .5; g.beginPath(); g.arc(Math.cos(a) * u * 1.3, bz * u * .36, u * .07, 0, TAU); g.fill(); }
  g.restore();
}
export function drawSat(k, gi, R, T, o = {}) {
  const u = R, t = gi >= 4 ? 2 : gi >= 2 ? 1 : 0, c = GEAR_GRADES[gi].c;
  g.save(); g.lineJoin = 'round';
  if (gi >= 4) { g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 0, u * 1.6, 'rgba(' + parseInt(c.slice(1, 3), 16) + ',' + parseInt(c.slice(3, 5), 16) + ',' + parseInt(c.slice(5, 7), 16) + ',1)', .28 + .08 * Math.sin(T * 2.4)); g.restore(); }
  if (gi >= 5) {   // 신화: 무지갯빛 고리가 돌고 별빛이 반짝인다
    g.save(); g.globalCompositeOperation = 'lighter'; const a = T * 1.2, rg = g.createLinearGradient(Math.cos(a) * u * 1.5, Math.sin(a) * u * 1.5, -Math.cos(a) * u * 1.5, -Math.sin(a) * u * 1.5);
    ['#ff5c8a', '#ffd36a', '#7dffd0', '#8ab4ff', '#e08aff'].forEach((cc, i, A) => rg.addColorStop(i / (A.length - 1), cc));
    g.strokeStyle = rg; g.globalAlpha = .7; g.lineWidth = u * .06; g.beginPath(); g.arc(0, 0, u * 1.45, 0, TAU); g.stroke();
    for (let i = 0; i < 4; i++) { const q = (T * .7 + i / 4) % 1, an = i * 1.9 + T * .3; g.globalAlpha = Math.sin(q * Math.PI); g.fillStyle = '#fff'; poly(Math.cos(an) * u * 1.45, Math.sin(an) * u * 1.45, u * .09, 4, Math.PI / 4); g.fill(); }
    g.restore();
  }
  if (gi >= 3) orbit(u, c, T, false);
  KIND[k](u, t, T, o, gi ? 1 : .3);
  if (gi >= 3) orbit(u, c, T, true);
  g.restore();
}
