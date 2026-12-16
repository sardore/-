/* 지대 전용 기믹 그리기(zone-gim.js). 행성 뒤: 항성풍 줄기·모래 돌풍 띠·중력 렌즈·충격파·분화 예고와 용암 줄기. 행성 앞: 떠 있는 결정.
 * 얼음 조각 행성의 본체는 행성 그림(draw-planet2.js)이 그린다 */
import { G, g } from './state.js';
import { TAU, PI, clamp, frac } from './util.js';
import { GIM, FIELD } from './data.js';
import { gimOf, ventPhase, fieldHere, rippleNow, veilAt } from './zone-gim.js';
import { fs, timeMul } from './stats.js';
import { SOLIDS, rotMat, drawMesh, hslRgb } from './geo3d.js';
import { drawMaze } from './draw-maze.js';

const h1 = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);
const lighter = fn => { g.globalCompositeOperation = 'lighter'; fn(); g.globalCompositeOperation = 'source-over'; };

/** 행성보다 먼저 그리는 기믹 */
export function drawGimBack(top, bot) {
  const fk = fieldHere(); if (FIELD_DRAW[fk]) FIELD_DRAW[fk](top, bot);   // 지대 전체에 늘 걸리는 효과(보스전에서는 멎는다)
  if (G.maze) drawMaze(top, bot);   // 베일 성운 미궁의 필라멘트 벽(draw-maze.js)
  for (const o of G.gim) {
    if (o.k === 'gust' && o.y > top - 90 && o.y < bot + 90) drawGust(o);
    else if (o.k === 'wave' && o.y - o.r < bot && o.y + o.r > top) drawWave(o);
  }
  for (const h of G.holes) if (gimOf(h.z) === 'lens' && h.y > top - 200 && h.y < bot + 200) drawLens(h);
  for (const p of G.planets) {
    if (!p.gm || p.dead || p.y < top - 200 || p.y > bot + 200) continue;
    if (p.gm.k === 'vent') drawVent(p, p.gm);
    else if (p.gm.k === 'flare') drawFlareWarn(p, p.gm);
  }
}
/** 행성 위에 그리는 기믹 */
export function drawGimFront(top, bot) {
  if (fieldHere() === 'veil') drawVeil(top, bot);
  for (const o of G.gim) if (o.k === 'prism' && o.y > top - 60 && o.y < bot + 60) drawPrism(o);
}

/* ---------- 지대 전체에 늘 걸리는 효과: 글자 없이 그림으로만 보인다(맥동은 행성의 포획 고리가 숨 쉬는 것으로 보인다) ---------- */
const FIELD_DRAW = { draft: drawDraft, ripple: drawRipple, stream: drawStream, dilate: drawDilate };
/* 중력파: 오른쪽 위에서 퍼지는 두 겹 파면 */
function drawRipple() {
  const o = rippleNow(), f = fs(), c = FIELD.ripple, fade = 1 - o.r / (c.per * c.v * f);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [dr, w, a] of [[0, c.w * f * 2, .07], [0, 2.5 * f, .4], [-c.w * f * .8, 1.5 * f, .18]]) {
    if (o.r + dr <= 0) continue;
    g.strokeStyle = 'rgba(200,170,255,' + a * fade + ')'; g.lineWidth = w; g.beginPath(); g.arc(o.x, o.y, o.r + dr, Math.PI * .45, Math.PI * 1.1); g.stroke();
  }
  g.restore();
}
/* 별 흐름: 흘러가는 별 조각 뒤로 가는 빛 꼬리 */
function drawStream(top, bot) {
  const f = fs(), c = FIELD.stream;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const t of G.stars) {
    if (t.got || t.y < top - 20 || t.y > bot + 20) continue;
    const dir = Math.floor(t.y / (c.band * f)) % 2 ? 1 : -1, L = 26 * f, gr = g.createLinearGradient(t.x - dir * L, t.y, t.x, t.y);
    gr.addColorStop(0, 'rgba(255,220,150,0)'); gr.addColorStop(1, 'rgba(255,225,160,.35)');
    g.strokeStyle = gr; g.lineWidth = 2.2 * f; g.beginPath(); g.moveTo(t.x - dir * L, t.y); g.lineTo(t.x - dir * 5 * f, t.y); g.stroke();
  }
  g.restore();
}
/* 중력 시간 지연: 행성 둘레의 눈금 고리가 그 행성의 시간만큼 돈다. 빠른 행성은 따뜻한 색, 느린 행성은 차가운 색 */
function drawDilate(top, bot) {
  const T = G.T, f = fs(), [a0, a1] = FIELD.dilate.tf;
  g.save(); g.lineCap = 'round';
  for (const p of G.planets) {
    if (p.dead || p.y < top - 120 || p.y > bot + 120) continue;
    const m = timeMul(p); if (m === 1) continue;
    const u = (m - a0) / (a1 - a0), r = p.R + 9 * f, rot = T * m * 1.6, col = 'hsla(' + (250 - 220 * u) + ',90%,75%,';
    for (let i = 0; i < 12; i++) {
      const a = rot + i / 12 * TAU, big = i % 3 === 0, r2 = r + (big ? 6 : 3.5) * f;
      g.strokeStyle = col + (big ? .5 : .25) + ')'; g.lineWidth = (big ? 1.8 : 1.1) * f;
      g.beginPath(); g.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.lineTo(p.x + Math.cos(a) * r2, p.y + Math.sin(a) * r2); g.stroke();
    }
  }
  g.restore();
}
/* 성운 장막: 행성 앞을 덮는 짙은 가스. 기체가 다가가면 걷힌다 */
function drawVeil(top, bot) {
  const c = FIELD.veil, f = fs(), s = G.ship, T = G.T, gp = c.gap * f;
  for (let i = Math.floor((top - 220 * f) / gp); i <= Math.ceil((bot + 220 * f) / gp); i++) {
    const v = veilAt(i), d = Math.hypot(s.x - v.x, s.y - v.y) - v.R * .4, k = clamp((d - c.clear * f) / ((c.see - c.clear) * f), 0, 1);
    if (k <= .02) continue;
    for (let j = 0; j < 8; j++) {   // 뭉게 덩이 여럿이 천천히 일렁인다
      const a = j / 8 * TAU + T * .05 * (j % 2 ? 1 : -1) + i, x = v.x + Math.cos(a) * v.R * .4, y = v.y + Math.sin(a) * v.R * .3, R = v.R * (.55 + .2 * h1(i + 60, j));
      const gl = g.createRadialGradient(x - R * .25, y - R * .3, R * .1, x, y, R);
      gl.addColorStop(0, 'rgba(150,62,112,' + .78 * k + ')'); gl.addColorStop(.55, 'rgba(78,22,62,' + .8 * k + ')'); gl.addColorStop(1, 'rgba(46,10,38,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    }
    const rim = g.createRadialGradient(v.x - v.R * .4, v.y - v.R * .5, 0, v.x - v.R * .4, v.y - v.R * .5, v.R * .7);   // 빛 받는 가장자리
    rim.addColorStop(0, 'rgba(255,180,220,' + .2 * k + ')'); rim.addColorStop(1, 'rgba(255,150,210,0)');
    g.fillStyle = rim; g.beginPath(); g.arc(v.x - v.R * .4, v.y - v.R * .5, v.R * .7, 0, TAU); g.fill();
  }
}

/* ---------- 항성풍: 위에서 내리꽂히는 가는 빛줄기. 머리(아래쪽)가 밝고 꼬리는 사라진다 ---------- */
function drawDraft(top, bot) {
  const T = G.T, f = fs(), W = G.w, span = bot - top + 240 * f;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let j = 0; j < 34; j++) {
    const len = (50 + 110 * h1(j, 3)) * f, sp = (520 + 380 * h1(j, 5)) * f, x = W * h1(j, 1) + Math.sin(T * .8 + j) * 6 * f;
    const y = top - 120 * f + frac(h1(j, 7) + T * sp / span) * span, a = .1 + .16 * h1(j, 9);
    const gr = g.createLinearGradient(x, y - len, x, y); gr.addColorStop(0, 'rgba(200,225,255,0)'); gr.addColorStop(1, 'rgba(225,240,255,' + a + ')');
    g.strokeStyle = gr; g.lineWidth = .8 + 1.6 * h1(j, 11); g.beginPath(); g.moveTo(x - 4 * f, y - len); g.lineTo(x, y); g.stroke();
  }
  g.restore();
}

/* ---------- 모래 돌풍: 띠 가운데가 짙은 모래빛, 흘러가는 모래 줄과 방향 갈매기표 ---------- */
function drawGust(o) {
  const T = G.T, f = fs(), W = G.w, d = o.dir;
  const bg = g.createLinearGradient(0, o.y - o.h, 0, o.y + o.h);
  bg.addColorStop(0, 'rgba(240,180,100,0)'); bg.addColorStop(.5, 'rgba(255,196,120,.22)'); bg.addColorStop(1, 'rgba(240,180,100,0)');
  g.fillStyle = bg; g.fillRect(0, o.y - o.h, W, o.h * 2);
  g.lineCap = 'round';
  for (let j = 0, n = Math.round(o.h / f / 2.4); j < n; j++) {
    const v = h1(j, o.ph) - .5, yy = o.y + v * 1.8 * o.h, len = (26 + 54 * h1(j, 3)) * f, sp = (160 + 140 * h1(j, 5)) * f;
    const span = W + len * 2, pos = frac(h1(j, 7) + T * sp / span) * span - len, x = d > 0 ? pos : W - pos;
    const a = .85 * (1 - Math.abs(v) * 1.6);
    if (a <= 0) continue;
    const gr = g.createLinearGradient(x, yy, x - d * len, yy);
    gr.addColorStop(0, 'rgba(255,226,170,' + a + ')'); gr.addColorStop(1, 'rgba(255,226,170,0)');
    g.strokeStyle = gr; g.lineWidth = 1.2 + 2 * h1(j, 9); g.beginPath(); g.moveTo(x, yy); g.lineTo(x - d * len, yy); g.stroke();
  }
  // 갈매기표 셋이 흐르는 방향으로 깜빡이며 지나간다
  g.strokeStyle = 'rgba(255,226,170,.75)'; g.lineWidth = 2.6 * f; g.lineJoin = 'miter';
  for (let i = 0; i < 3; i++) {
    const k = frac(T * .6 + i / 3), cx = d > 0 ? k * W : (1 - k) * W, a = Math.sin(k * PI);
    g.globalAlpha = a * .8; g.beginPath(); g.moveTo(cx - d * 7 * f, o.y - 9 * f); g.lineTo(cx + d * 4 * f, o.y); g.lineTo(cx - d * 7 * f, o.y + 9 * f); g.stroke();
  }
  g.globalAlpha = 1;
}

/* ---------- 중력 렌즈: 휘어 보이는 빛의 고리와 빨려 드는 빛 알갱이, 당기는 범위의 옅은 테 ---------- */
function drawLens(h) {
  const T = G.T, R = GIM.lens.R * fs();
  g.setLineDash([2, 10]); g.lineDashOffset = T * 20; g.strokeStyle = 'rgba(190,150,255,.22)'; g.lineWidth = 1.2;
  g.beginPath(); g.arc(h.x, h.y, R, 0, TAU); g.stroke(); g.setLineDash([]);
  lighter(() => {
    const er = h.r * 2.3;
    for (let k = 0; k < 4; k++) { // 아인슈타인 고리: 밝기가 고르지 않은 호 넷이 천천히 돈다
      const a0 = T * .5 + k * TAU / 4, w = .9 + .5 * Math.sin(T * 1.3 + k);
      g.strokeStyle = 'rgba(225,200,255,' + (.5 + .3 * Math.sin(T * 2 + k * 1.7)) + ')'; g.lineWidth = 2.2;
      g.beginPath(); g.ellipse(h.x, h.y, er, er * .92, .3, a0, a0 + w); g.stroke();
    }
    for (let i = 0; i < 16; i++) { // 빨려 드는 빛 알갱이: 바깥에서 나선을 그리며 안으로
      const u = frac(T * .28 + i / 16), r = R * (1 - u) + h.r, a = i * 2.4 + u * 5.5;
      g.fillStyle = 'rgba(200,170,255,' + (.15 + .55 * u) + ')'; g.beginPath(); g.arc(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, 1 + u * 1.6, 0, TAU); g.fill();
    }
  });
}

/* ---------- 충격파: 뜨거운 바깥 테와 흰 안쪽 테가 퍼지며 옅어진다 ---------- */
function drawWave(o) {
  const k = clamp(o.t / GIM.flare.life, 0, 1), a = 1 - k;
  lighter(() => {
    g.strokeStyle = 'rgba(255,120,70,' + .55 * a + ')'; g.lineWidth = 3 + 7 * a; g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,240,210,' + .7 * a + ')'; g.lineWidth = 1.4; g.beginPath(); g.arc(o.x, o.y, o.r - 2, 0, TAU); g.stroke();
  });
}
/** 충격파 직전: 적색왜성 둘레에 고리가 조여 든다 */
function drawFlareWarn(p, m) {
  const c = GIM.flare, k = (m.t - (c.per - c.warn)) / c.warn; if (k < 0) return;
  lighter(() => {
    g.strokeStyle = 'rgba(255,150,90,' + (.2 + .5 * k) + ')'; g.lineWidth = 1.5 + 2 * k;
    g.beginPath(); g.arc(p.x, p.y, p.R * (2.4 - 1.2 * k), 0, TAU); g.stroke();
  });
}

/* ---------- 분화구: 표면의 화구 표시, 예고(깜빡이는 부채꼴 테), 분출(용암 줄기) ---------- */
function drawVent(p, m) {
  const c = GIM.vent, ph = ventPhase(m), f = fs(), a = m.ang, L = c.len * f, R = p.R, T = G.T;
  const ox = p.x + Math.cos(a) * R, oy = p.y + Math.sin(a) * R;
  const wedge = (r0, r1, h) => { g.beginPath(); g.arc(p.x, p.y, r1, a - h, a + h); g.arc(p.x, p.y, r0, a + h, a - h, true); g.closePath(); };
  if (ph.st === 'warn') {
    const fl = .5 + .5 * Math.sin(T * (14 + ph.k * 20));
    g.fillStyle = 'rgba(255,90,40,' + (.05 + .1 * ph.k) + ')'; wedge(R, R + L, c.half); g.fill();
    g.setLineDash([5, 5]); g.lineDashOffset = -T * 40; g.strokeStyle = 'rgba(255,140,80,' + (.35 + .45 * fl) + ')'; g.lineWidth = 1.6; wedge(R, R + L * ph.k, c.half); g.stroke(); g.setLineDash([]);
  } else if (ph.st === 'on') drawLavaJet(p, a, L, ph.k, T);
  // 화구: 표면의 삼각 틈이 예고에 맞춰 달아오른다
  const glow = ph.st === 'idle' ? .35 + .15 * Math.sin(T * 3 + p.ph) : ph.st === 'warn' ? .5 + .5 * ph.k : 1;
  const nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, s = R * .26;
  lighter(() => {
    const vg = g.createRadialGradient(ox, oy, 0, ox, oy, s * 3); vg.addColorStop(0, 'rgba(255,150,60,' + .6 * glow + ')'); vg.addColorStop(1, 'rgba(255,90,30,0)');
    g.fillStyle = vg; g.beginPath(); g.arc(ox, oy, s * 3, 0, TAU); g.fill();
  });
  g.fillStyle = 'rgba(255,' + (120 + 100 * glow | 0) + ',60,' + (.6 + .4 * glow) + ')';
  g.beginPath(); g.moveTo(ox - nx * s * .9 + tx * s, oy - ny * s * .9 + ty * s); g.lineTo(ox + nx * s * .3, oy + ny * s * .3); g.lineTo(ox - nx * s * .9 - tx * s, oy - ny * s * .9 - ty * s); g.closePath(); g.fill();
}

/* 분출: 끝으로 갈수록 가늘어지는 일렁이는 용암 기둥. 흰 심 → 주황 → 검붉은 가장자리, 덩어리와 불티가 흘러나간다 */
function drawLavaJet(p, a, L, k, T) {
  const e = Math.sin(clamp(k, 0, 1) * PI), len = L * (.55 + .45 * Math.min(1, k * 3)), R = p.R, f = fs();
  const nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, ox = p.x + nx * R, oy = p.y + ny * R;
  const at = (d, w) => [ox + nx * d + tx * w, oy + ny * d + ty * w];
  const wid = d => { const u = d / len; return (R * .2 + (R + d) * Math.sin(GIM.vent.half) * .62 * Math.min(1, u * 2.2)) * (1 - u * u * .85); };
  const body = (sc, wob) => {
    const N = 18, L1 = [], R1 = [];
    for (let i = 0; i <= N; i++) {
      const d = len * i / N, w = wid(d) * sc, n = Math.sin(d * .05 - T * 17) * .5 + Math.sin(d * .11 + T * 11 + p.i) * .5;
      const off = n * wob * w * (i / N), sw = 1 + .16 * Math.sin(d * .09 - T * 23);
      L1.push(at(d, off + w * sw)); R1.push(at(d, off - w * sw));
    }
    g.beginPath(); g.moveTo(L1[0][0], L1[0][1]);
    for (const q of L1) g.lineTo(q[0], q[1]);
    for (let i = R1.length - 1; i >= 0; i--) g.lineTo(R1[i][0], R1[i][1]);
    g.closePath();
  };
  const grad = (stops) => { const gr = g.createLinearGradient(ox, oy, ox + nx * len, oy + ny * len); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; };
  lighter(() => {
    // 열기: 기둥 둘레의 넓고 옅은 빛
    g.fillStyle = grad([[0, 'rgba(255,110,40,' + .22 * e + ')'], [.6, 'rgba(255,70,25,' + .1 * e + ')'], [1, 'rgba(255,50,20,0)']]);
    body(1.9, .5); g.fill();
    // 몸통
    g.fillStyle = grad([[0, 'rgba(255,170,70,' + .75 * e + ')'], [.45, 'rgba(255,105,35,' + .55 * e + ')'], [.85, 'rgba(200,45,20,' + .25 * e + ')'], [1, 'rgba(160,30,15,0)']]);
    body(1, .35); g.fill();
    // 흰 심
    g.fillStyle = grad([[0, 'rgba(255,250,225,' + .9 * e + ')'], [.35, 'rgba(255,220,140,' + .6 * e + ')'], [.75, 'rgba(255,150,60,0)']]);
    body(.38, .6); g.fill();
    // 흘러나가는 용암 덩어리
    for (let i = 0; i < 11; i++) {
      const u = frac(T * 1.7 + h1(i, 3)), d = len * u * .95, w = wid(d);
      const [bx, by] = at(d, (h1(i, 5) - .5) * w * 1.3 + Math.sin(T * 9 + i) * w * .2), r = w * (.35 + .3 * h1(i, 6)) * (1 - u * .6), al = e * Math.sin(u * PI) * .45;
      const bg = g.createRadialGradient(bx, by, 0, bx, by, r);
      bg.addColorStop(0, 'rgba(255,215,130,' + al + ')'); bg.addColorStop(.6, 'rgba(255,110,40,' + al * .5 + ')'); bg.addColorStop(1, 'rgba(220,50,20,0)');
      g.fillStyle = bg; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill();
    }
    // 불티: 기둥에서 떨어져 나가며 휘어 식는다
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const u = frac(T * 1.1 + h1(i, 11)), d0 = len * (.15 + .6 * h1(i, 12)), sd = h1(i, 13) > .5 ? 1 : -1;
      const d = d0 + len * .35 * u, side = sd * (wid(d0) * .6 + 26 * f * u + 18 * f * u * u);
      const [x1, y1] = at(d, side), [x0, y0] = at(d - 9 * f, side - sd * 5 * f), al = e * (1 - u) * .8;
      g.strokeStyle = 'rgba(255,' + (190 - 90 * u | 0) + ',' + (110 - 70 * u | 0) + ',' + al + ')'; g.lineWidth = 1.6 * f * (1 - u * .5);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    g.lineCap = 'butt';
    // 화구 입술: 솟구치는 순간의 뜨거운 웅덩이
    const mg = g.createRadialGradient(ox, oy, 0, ox, oy, R * .55);
    mg.addColorStop(0, 'rgba(255,245,210,' + .7 * e + ')'); mg.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = mg; g.beginPath(); g.arc(ox, oy, R * .55, 0, TAU); g.fill();
  });
}

/* ---------- 결정: 길쭉한 쌍뿔 결정이 돌고, 면마다 무지개빛이 흐른다. 맞으면 번쩍이며 스펙트럼이 갈라진다 ---------- */
const PRISM = { v: SOLIDS.gem.v.map(([x, y, z]) => [x * 1.15, y * 1.2, z * 1.15]), f: SOLIDS.gem.f };
function drawPrism(o) {
  const T = G.T, r = o.r, x = o.x, y = o.y + Math.sin(T * 1.6 + o.rot) * 2;
  lighter(() => {
    const gl = g.createRadialGradient(x, y, 0, x, y, r * 3.2);
    gl.addColorStop(0, 'rgba(170,200,255,' + (.35 + .5 * o.fl) + ')'); gl.addColorStop(1, 'rgba(170,200,255,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3.2, 0, TAU); g.fill();
  });
  const M = rotMat(o.rot, .35, .15);
  drawMesh(PRISM, M, x, y, r, i => [...hslRgb((T * 40 + i * 30) % 360, 70, 72 + 18 * o.fl), .25 + .5 * o.fl], { amb: .35, rim: .5, edge: 'rgba(255,255,255,.8)', ew: 1 });
  if (o.fl > 0) lighter(() => { // 갈라지는 스펙트럼
    const a = Math.atan2(G.ship.vy, G.ship.vx);
    for (let i = 0; i < 6; i++) {
      const b = a + (i - 2.5) * .09, L = r * (3 + 4 * (1 - o.fl));
      g.strokeStyle = 'hsla(' + (i * 60) + ',100%,70%,' + .7 * o.fl + ')'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke();
    }
  });
  // 곁을 도는 작은 조각 둘
  for (let i = 0; i < 2; i++) {
    const a = T * 1.4 + i * PI, sx = x + Math.cos(a) * r * 1.9, sy = y + Math.sin(a) * r * .7;
    drawMesh(SOLIDS.gem, rotMat(T * 3 + i, .3, .2), sx, sy, r * .28, () => [...hslRgb(210 + i * 60, 60, 80), .3], { amb: .4, rim: .5, edge: 'rgba(255,255,255,.6)', ew: .6 });
  }
}
