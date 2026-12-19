/* 장식(이펙트·페인트·기체 장식) 그림: 상품 아이콘과, 디자인 탭 미리보기 둘레의 요소별 기기.
 * 상점 목록(shop-ui.js)·장식 칸(shop-gear-ui.js)·개봉 연출(shop-gear-pop.js)이 같이 쓴다. 기기 그림체는 장비 아이콘(gear-art.js)과 같은 로우폴리 결정 */
import { G, g } from './state.js';
import { TAU } from './util.js';
import { poly } from './gfx.js';
import { GLOW_LEVELS, GEAR_GRADES } from './shop-data.js';
import { SHOP } from './shop.js';
import { colorAt, hslOf } from './cos.js';
import { drawShapeIcon } from './land-fx.js';
import { drawCharge } from './charge-fx.js';
import { faces } from './gear-art.js';
import { stepDebris } from './decor.js';
import { drawTrail2, drawPetal } from './draw-fx2.js';
// 상품 목록은 움직이지 않는 짧은 경로를 한 번만 샘플링한다.
const trailIcons = new Map();
function trailIcon(style) {
  if (!trailIcons.has(style)) {
    const icon = { trail: [], mode: 'free', boost: 1, heat: 0 };
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, x = -30 + t * 56, y = 16 - t * 30 + Math.sin(t * 3.1) * 8;
      icon.trail.push(x, y);
      stepDebris(icon, style, x, y, 1 / 60);
    }
    trailIcons.set(style, icon);
  }
  return trailIcons.get(style);
}
const PETAL_ICON = [[7, 2, 9, 3.6, 345], [12, -3, -9, 4.2, 335], [17, 4, 10, 4.6, 355], [22, -2, -9, 5.2, 340], [26, 6, 6, 4.4, 350]];   // 꼬리 점 · 옆으로 벗어난 정도 · 크기 · 색

const ICON_DEF = { L: { h: 200 } };   // 상품 아이콘의 꼬리 기본 색(하늘색)

/** 상품 아이콘(반지름 12 안팎 기준, k 배): 색은 색 방울, 글로우는 번지는 빛, 모양 상품은 그 모양, 기체 장식은 작은 기체 */
export function drawCosIcon(it, x, y, k = 1) {
  const v = it.v || {};
  g.save(); g.translate(x, y); g.scale(k, k);
  if (it.up === 'glow') { g.shadowColor = '#9fd8ff'; g.shadowBlur = GLOW_LEVELS[Math.max(1, SHOP.up.glow.use)].blur[1] * .8; g.fillStyle = '#e6f6ff'; poly(0, 0, 6, 4); g.fill(); }
  else if (it.slot === 'charge') { g.scale(.36, .36); drawCharge(0, 0, { charge: v, chargecol: null }, 200, .75, G.T); }
  else if (it.slot === 'landshape') drawShapeIcon(g, 0, 0, v.style, 200);
  else if (v.style === 'ghost') { g.strokeStyle = '#d8ecff'; g.lineWidth = 1.2; for (const dx of [-8, -2, 4]) { g.globalAlpha = .4 + (dx + 8) / 24; g.beginPath(); g.moveTo(dx - 3, 0); g.lineTo(dx + 3, 0); g.moveTo(dx, -3); g.lineTo(dx, 3); g.stroke(); } }
  else if (it.slot === 'trail') {   // 꼬리 모양: 짧은 곡선 꼬리를 실제 꼬리 그림(drawTrail2)으로
    const icon = trailIcon(v.style), tr = icon.trail;
    g.scale(.42, .42); drawTrail2(icon, ICON_DEF, v);
    if (v.style === 'petal') for (const [i, dx, dy, s, h] of PETAL_ICON) {   // 꽃잎은 날 때 뿜는 입자라 꼬리 그림에 없다: 줄기 둘레에 흩날리는 꽃잎을 같은 그림(drawPetal)으로
      g.save(); g.globalCompositeOperation = 'lighter'; drawPetal({ x: tr[i * 2] + dx, y: tr[i * 2 + 1] + dy, t: G.T + i * .37, ph: i, spin: 1.2, s, h }, 1); g.restore();
    }
  }
  else if (it.slot === 'pt' && v.duo) { // 다색: 두 색이 함께 있고 경계가 오간다
    const gr = g.createLinearGradient(-11, 0, 11, 0); for (let i = 0; i <= 6; i++) { const c = colorAt(v, 0, G.T, i / 6); gr.addColorStop(i / 6, 'hsl(' + c.h + ',' + c.s + '%,60%)'); }
    g.fillStyle = gr; poly(0, 0, 12, 6); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.stroke();
  }
  else if (v.rb) { const gr = g.createLinearGradient(-11, -11, 11, 11); ['#ff6a6a', '#ffd24a', '#6aff9a', '#6ac8ff', '#c08aff'].forEach((c, i) => gr.addColorStop(i / 4, c)); g.fillStyle = gr; poly(0, 0, 12, 6); g.fill(); }
  else if (v.h != null) { g.fillStyle = hslOf(v, 0, 0, v.s === 0 ? 92 : 62); poly(0, 0, 12, 6); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.stroke(); }
  g.restore();
}

/** 칠한 색(색 값 v)의 대표 색을 #rrggbb 로 (기기를 그 색으로 칠할 때). 다색은 지금 비중의 가운데 색 */
export function paintHex(v, l = 58) {
  const c = colorAt(v, 0, G.T, .5), s = c.s / 100, L = l / 100, a = s * Math.min(L, 1 - L);
  const f = n => { const k = (n + c.h / 30) % 12, v2 = L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v2 * 255).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}

/* ---------- 요소별 기기 (반지름 r, 색 c = #rrggbb) ---------- */
const hexRing = (R, y = 0, sq = 1) => [0, 1, 2, 3, 4, 5].map(i => [Math.cos(-Math.PI / 2 + i * Math.PI / 3) * R, y + Math.sin(-Math.PI / 2 + i * Math.PI / 3) * R * sq]);
/** 육각 받침(모든 기기 공용 바닥): 윗면과 앞 두 면 */
function base(c, r, y = .62, R = .62) {
  const top = hexRing(R, y, .42), dn = top.map(([px, py]) => [px, py + .18]);
  faces(c, [[[top[1], top[2], dn[2], dn[1]], -.35], [[top[2], top[3], dn[3], dn[2]], -.6], [[top[3], top[4], dn[4], dn[3]], -.75], [top, .15]], r, .5);
}
const glowAt = (c, r, x, y, rad, a) => { const gl = g.createRadialGradient(x * r, y * r, 0, x * r, y * r, rad * r); gl.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); gl.addColorStop(1, c + '00'); g.fillStyle = gl; g.beginPath(); g.arc(x * r, y * r, rad * r, 0, TAU); g.fill(); };
const DEV = {
  /** 발광기: 받침 위에 떠서 빛나는 결정 전구 */
  lamp(c, r, T) {
    base(c, r); const fy = -.12 + .05 * Math.sin(T * 2);
    glowAt(c, r, 0, fy, .95, .45 + .15 * Math.sin(T * 3));
    faces(c, [[[[0, fy - .62], [-.36, fy], [0, fy + .08]], .7], [[[0, fy - .62], [0, fy + .08], [.36, fy]], .1], [[[-.36, fy], [0, fy + .5], [0, fy + .08]], -.15], [[[0, fy + .08], [0, fy + .5], [.36, fy]], -.6]], r, .9);
  },
  /** 꼬리 방출기: 비스듬한 분사 노즐에서 잔상 줄기가 흘러나온다 */
  nozzle(c, r, T) {
    base(c, r, .68, .5);
    g.save(); g.rotate(-.5);
    faces(c, [[[[-.3, -.6], [.3, -.6], [.36, -.42], [-.36, -.42]], .55], [[[-.36, -.42], [-.12, -.42], [-.2, .34], [-.5, .34]], .4], [[[-.12, -.42], [.12, -.42], [.2, .34], [-.2, .34]], -.05], [[[.12, -.42], [.36, -.42], [.5, .34], [.2, .34]], -.55]], r, .7);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const k = (T * 1.4 + i / 3) % 1; g.strokeStyle = c + Math.round((1 - k) * 200).toString(16).padStart(2, '0'); g.lineWidth = r * (.16 - .1 * k); g.beginPath(); g.moveTo((i - 1) * .12 * r, (.4 + k * .1) * r); g.lineTo((i - 1) * .2 * r, (.5 + k * .6) * r); g.stroke(); }
    g.restore();
  },
  /** 착지 링 발생기: 넓적한 육각 판에서 고리가 번져 나간다 */
  pad(c, r, T) {
    base(c, r, .3, .78);
    for (let i = 0; i < 2; i++) { const k = (T * .7 + i * .5) % 1; g.strokeStyle = c + Math.round((1 - k) * 230).toString(16).padStart(2, '0'); g.lineWidth = r * .07; g.beginPath(); hexRing(.3 + k * .7, .3, .42).forEach(([px, py], j) => j ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r)); g.closePath(); g.stroke(); }
    faces(c, [[hexRing(.26, .3, .42), .6]], r, .9); glowAt(c, r, 0, .2, .4, .6);
  },
  /** 충전 시계: 팔각 문자판 · 눈금 · 차오르는 호 · 도는 바늘 · 위 꼭지 */
  clock(c, r, T) {
    faces(c, [[[[-.12, -.98], [.12, -.98], [.1, -.8], [-.1, -.8]], .4]], r, .7);
    faces(c, [...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a0 = i * TAU / 8 - Math.PI / 8, a1 = a0 + TAU / 8; return [[[Math.cos(a0) * .82, Math.sin(a0) * .82], [Math.cos(a1) * .82, Math.sin(a1) * .82], [Math.cos(a1) * .66, Math.sin(a1) * .66], [Math.cos(a0) * .66, Math.sin(a0) * .66]], [.1, -.3, -.6, -.7, -.5, -.1, .35, .55][i]]; })], r, .6);
    g.fillStyle = '#0b0e1e'; poly(0, 0, .66 * r, 8, Math.PI / 8); g.fill();
    const f = (T * .6) % 1;
    g.strokeStyle = c; g.lineWidth = r * .1; g.beginPath(); g.arc(0, 0, .5 * r, -Math.PI / 2, -Math.PI / 2 + f * TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; poly(Math.cos(a) * .58 * r, Math.sin(a) * .58 * r, r * (i % 3 ? .025 : .05), 4); g.fill(); }
    const a = -Math.PI / 2 + f * TAU; g.strokeStyle = '#fff'; g.lineWidth = r * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * .42 * r, Math.sin(a) * .42 * r); g.stroke();
    g.fillStyle = c; poly(0, 0, .09 * r, 6); g.fill();
  },
  /** 도색 분무기: 원통 깡통 · 꼭지 · 뿜어지는 색 안개 */
  spray(c, r, T) {
    faces(c, [[[[-.36, -.36], [-.1, -.36], [-.1, .78], [-.36, .78]], .45], [[[-.1, -.36], [.18, -.36], [.18, .78], [-.1, .78]], -.05], [[[.18, -.36], [.4, -.36], [.4, .78], [.18, .78]], -.6],
      [[[-.36, -.36], [.4, -.36], [.24, -.56], [-.2, -.56]], .6], [[[-.08, -.56], [.12, -.56], [.12, -.76], [-.08, -.76]], -.2]], r, .7);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(-.36 * r, .12 * r, .76 * r, .08 * r);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const k = (T * 1.2 + i / 6) % 1, an = -.9 + (i % 3 - 1) * .22; g.fillStyle = c + Math.round((1 - k) * 220).toString(16).padStart(2, '0'); g.beginPath(); g.arc((.14 + Math.cos(an) * k * .75) * r, (-.68 + Math.sin(an) * k * .75) * r, r * (.05 + .07 * k), 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  },
  /** 버너: 받침 위 화구에서 일렁이는 불꽃(열기 불씨가 튄다) */
  burner(c, r, T) {
    base(c, r, .6, .58);
    faces(c, [[[[-.34, .18], [.34, .18], [.26, .4], [-.26, .4]], -.3], [[[-.34, .18], [.34, .18], [.2, .06], [-.2, .06]], .5]], r, .7);
    g.globalCompositeOperation = 'lighter';
    for (const [w, h, al] of [[.36, .95, .35], [.22, .7, .7], [.1, .42, 1]]) {
      const sw = Math.sin(T * 9) * .05, f = g.createLinearGradient(0, .1 * r, 0, (.1 - h) * r); f.addColorStop(0, al === 1 ? '#ffffff' : c); f.addColorStop(1, c + '00');
      g.fillStyle = f; g.globalAlpha = al; g.beginPath(); g.moveTo(-w * r, .12 * r); g.quadraticCurveTo((-w * .4 + sw) * r, (.1 - h * .6) * r, sw * 2 * r, (.1 - h) * r); g.quadraticCurveTo((w * .4 + sw) * r, (.1 - h * .6) * r, w * r, .12 * r); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const k = (T * 1.5 + i / 3) % 1; g.fillStyle = c; poly((i - 1) * .3 * r * (1 + k), (-.1 - k * .7) * r, r * .05 * (1 - k), 4); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  },
  /** 별빛 수집기: 받침 위 접시 안테나가 네 갈래 별빛을 모은다 */
  star(c, r, T) {
    base(c, r, .66, .5);
    faces(c, [[[[-.06, .2], [.06, .2], [.06, .62], [-.06, .62]], -.2], [[[-.7, -.06], [0, .3], [.7, -.06], [0, .1]], -.4], [[[-.7, -.06], [0, .1], [.7, -.06], [0, -.16]], .35]], r, .7);
    const s = .28 + .06 * Math.sin(T * 4), y = -.55;
    glowAt(c, r, 0, y, .6, .5);
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + T * .5, rr = i % 2 ? s * .3 : s; g.lineTo(Math.cos(a) * rr * r, (y + Math.sin(a) * rr) * r); } g.closePath(); g.fill();
    g.strokeStyle = c + '88'; g.lineWidth = r * .03; g.beginPath(); g.moveTo(0, .05 * r); g.lineTo(0, (y + .2) * r); g.stroke();
  }
};
/** 디자인 요소 기기: art(DEVICES 의 art) · 색 c(#rrggbb, 없으면 흐린 기본색) */
export function drawDevice(art, x, y, r, c = '#8b93a8') {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  (DEV[art] || DEV.lamp)(c, r, G.T);
  g.restore();
}

/** 이펙트 티켓: 양옆이 파인 표 · 희귀도 색 그라데이션 · 윗빛 · 점선 절취선 · 별 문장 · (영웅 이상) 지나가는 빛. 중심 x,y · 너비 w · 희귀도 gi */
export function drawTicket(x, y, w, gi) {
  const c = GEAR_GRADES[gi].c, h = w * .58, nr = h * .17, T = G.T;
  const shape = () => { g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, -nr); g.arc(w / 2, 0, nr, -Math.PI / 2, Math.PI / 2, true); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.lineTo(-w / 2, nr); g.arc(-w / 2, 0, nr, Math.PI / 2, -Math.PI / 2, true); g.closePath(); };
  g.save(); g.translate(x, y); g.rotate(-.14);
  g.save(); g.shadowColor = c; g.shadowBlur = w * .18; shape(); const bg = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); bg.addColorStop(0, c); bg.addColorStop(.55, c + 'aa'); bg.addColorStop(1, '#141830'); g.fillStyle = bg; g.fill(); g.restore();
  g.save(); shape(); g.clip();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-w / 2, -h / 2, w, h * .32);
  if (gi >= 3) { const k = ((T * .5) % 1.8) - .4, sx = -w / 2 + k * w; g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(sx, -h / 2); g.lineTo(sx + w * .12, -h / 2); g.lineTo(sx - w * .05, h / 2); g.lineTo(sx - w * .17, h / 2); g.closePath(); g.fill(); }
  g.restore();
  shape(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1, w * .02); g.stroke();
  g.setLineDash([h * .07, h * .07]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, w * .015); g.beginPath(); g.moveTo(w * .2, -h / 2 + 2); g.lineTo(w * .2, h / 2 - 2); g.stroke(); g.setLineDash([]);   // 절취선
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? .45 : 1) * h * .28; g.lineTo(-w * .1 + Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill();   // 별 문장
  g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i <= gi; i++) poly(w * .34, -h * .26 + i * h * .13, h * .05, 4), g.fill();   // 희귀도 점
  g.restore();
}
