/* 효과 그리기 v2: 빛이 번지는 꼬리·링·파티클(가산 합성)과 반짝이는 별. 예전 렌더러는 draw-world.js 에 그대로 있다 */
import { G, V, g } from './state.js';
import { TAU, clamp, easeOut } from './util.js';
import { ringPath } from './land-fx.js';
import { cfg, shipDef, colorAt, isDuo } from './cos.js';
import { SOLIDS, rotMat, drawMesh } from './geo3d.js';
import { reducedMotion, poly } from './gfx.js';

const GOLD = [255, 214, 92];

/** 기체 꼬리: 넓고 옅은 빛 + 밝은 심지를 겹쳐 그린다 */
export function drawTrail2(s, def, sp) {
  const tr = s.trail, n = tr.length; if (n < 4) return;
  const duo = isDuo(sp), c0 = duo ? null : colorAt(sp, def.L.h, G.T), wm = (s.mode === 'free' ? 5 : 3) * (1 + (s.boost - 1) * .8 + s.heat * .15);
  const st = sp && sp.style, own = STYLES[st], points = s.debris?.points || [];
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
<<<<<<< HEAD
  if (own) { own(tr, n, k => duo ? colorAt(sp, 0, G.T, 1 - k) : c0, wm, points, def.L); g.restore(); return; }
=======
  if (own) { own(tr, n, k => duo ? colorAt(sp, 0, G.T, 1 - k) : c0, wm, points); g.restore(); return; }
>>>>>>> cd4a68f1b66f0d0d5da746b56eccef21e0b782c0
  for (let i = 2; i < n; i += 2) {
    const k = i / n, c = duo ? colorAt(sp, 0, G.T, 1 - k) : c0;   // 다색: 머리 쪽이 색 A, 꼬리 끝이 색 B (경계가 오간다)
    g.strokeStyle = 'hsla(' + c.h + ',' + c.s * .9 + '%,58%,' + k * .2 + ')'; g.lineWidth = 2 + k * wm * 2.6;
    g.beginPath(); g.moveTo(tr[i - 2], tr[i - 1]); g.lineTo(tr[i], tr[i + 1]); g.stroke();
    g.strokeStyle = 'hsla(' + c.h + ',' + c.s * .9 + '%,78%,' + k * .75 + ')'; g.lineWidth = 1 + k * wm;
    g.beginPath(); g.moveTo(tr[i - 2], tr[i - 1]); g.lineTo(tr[i], tr[i + 1]); g.stroke();
  }
  if (st === 'dust') {
    for (const p of points) {
      const i = p.id, k = 1 - p.age / p.life, tw = .5 + .5 * Math.sin(p.age * 9 + i * 1.9), L = (2 + 4.5 * tw) * (.4 + k), c = duo ? colorAt(sp, 0, G.T, 1 - k) : c0;
      g.fillStyle = 'hsla(' + (c.h + i * 3) % 360 + ',100%,85%,' + k * tw + ')';
      g.beginPath(); glintPath(p.x + Math.sin(i * 7) * (4 + p.age * 12), p.y + Math.cos(i * 5) * (4 + p.age * 12), L, L * .16); g.fill();
    }
  }
  g.restore();
}

/* 꼬리 모양 상품(shop-data trail_*). tr 은 [x, y, …] 꼬리 끝 → 머리, col(k) 는 그 자리 색 {h, s}, wm 은 굵기 배율 */
const hsl = (c, l, a, dh = 0) => 'hsla(' + ((c.h + dh) % 360 + 360) % 360 + ',' + c.s + '%,' + l + '%,' + a + ')';
/** 점 i 의 진행 방향에 수직인 단위 벡터 */
function normal(tr, i) { const dx = tr[i] - tr[i - 2], dy = tr[i + 1] - tr[i - 1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; }
/** 0~1 사이 고정 난수 (같은 i·씨앗이면 같은 값) */
const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** 꼬리 끝에서 머리로 폭 hw(k)(반폭)로 굵어지는 한 덩어리 띠를 꼬리 방향 그라디언트(stops [[위치, 색]…])로 채운다.
 * 머리 끝은 반원으로 둥글게 닫는다(직사각형처럼 뚝 끊기지 않게) */
function taper(tr, n, hw, stops) {
  const L = [], R = [];
  for (let i = 2; i < n; i += 2) { const w = hw(i / n), [nx, ny] = normal(tr, i); L.push([tr[i] + nx * w, tr[i + 1] + ny * w]); R.push([tr[i] - nx * w, tr[i + 1] - ny * w]); }
  const gr = g.createLinearGradient(tr[0], tr[1], tr[n - 2], tr[n - 1]); for (const [o, c] of stops) gr.addColorStop(o, c);
  const hx = tr[n - 2], hy = tr[n - 1], ad = Math.atan2(hy - tr[n - 3], hx - tr[n - 4]), hwH = hw((n - 2) / n);
  g.fillStyle = gr; g.beginPath(); L.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y));
  g.arc(hx, hy, hwH, ad + Math.PI / 2, ad - Math.PI / 2, true);   // 머리: 진행 방향으로 둥근 끝
  R.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill();
}
/** 네 갈래 빛살(긴 둘·짧은 둘, 끝이 뾰족하다)을 지금 경로에 더한다. L 긴 갈래 길이 · w 밑동 반폭 · rot 회전 */
export function glintPath(x, y, L, w, rot = 0) {
  for (let i = 0; i < 4; i++) {
    const an = rot + i * TAU / 4, l = i % 2 ? L * .62 : L, ca = Math.cos(an), sa = Math.sin(an);
    g.moveTo(x - sa * w, y + ca * w); g.lineTo(x + ca * l, y + sa * l); g.lineTo(x + sa * w, y - ca * w); g.closePath();
  }
}
// 칸마다 따로 움직이는 대신 한 조각의 중심을 기준으로 배치한다.
const fragments = ['111/010/010', '100/110/011', '101/111', '010/111/010',
  '1100/0111', '111/101/100', '011/110/100', '110/111/010'].map(shape => {
  const rows = shape.split('/'), cells = [];
  rows.forEach((row, y) => [...row].forEach((bit, x) => {
    if (bit === '1') cells.push([x - (row.length - 1) / 2, y - (rows.length - 1) / 2]);
  }));
  return cells;
});

function glassTile(h, sat, flash) {
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'hsl(' + h + ',' + sat + '%,32%)'; g.fillRect(-.49, -.49, .98, .98);
  g.fillStyle = 'hsl(' + h + ',' + sat + '%,' + (54 + flash * 43) + '%)'; g.fillRect(-.43, -.43, .86, .77);
  g.fillStyle = '#ffffffad'; g.fillRect(-.42, -.43, .84, .13); g.fillRect(-.42, -.3, .11, .48);
  g.fillStyle = '#ffffff45'; g.beginPath(); g.moveTo(-.3, -.3); g.lineTo(.38, -.3); g.lineTo(-.3, .25); g.fill();
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'hsla(' + h + ',' + sat + '%,58%,.11)'; g.fillRect(-.75, -.75, 1.5, 1.5);
}

// 세 칸 폭의 조각 쌍이 서로 다른 높이에서 맞물린다. 가운데 홈은 마지막까지 모든 줄에 남긴다.
const seams = [[2, 3, 2], [3, 2, 1], [2, 1, 3], [2, 0, 2], [1, 3, 2], [1, 2, 3], [3, 2, 3]];
export function drawBlockFinish(b, shakeX) {
  if (cfg().trail?.style !== 'tetris') return;
  const lock = 1.83, rows = 5, cols = seams.length * 3;
  const still = reducedMotion(), hull = shipDef().L, sat = (hull.hs ?? 1) * 94;
  const size = V.VW / ((1 + G.zoom) * G.vz * cols);
  g.save();
  g.translate(G.camX - shakeX, b.y); g.scale(size, size);
  for (let row = 0; row < rows; row++) {
    const clear = b.st - lock - .19 - row * .06;
    if (clear >= .30) continue;
    const fade = clamp(clear / .30, 0, 1), y = (rows - 1) / 2 - row;
    for (let col = 0; col < cols; col++) {
      const group = Math.floor(col / 3), distance = Math.abs(group - (seams.length - 1) / 2);
      const upper = row >= seams[group][col % 3], last = upper && !distance;
      const land = last ? lock : (upper ? 1.55 : .95) - distance * .18;
      const dt = b.st - land, fall = last ? .40 : .31, x = col - (cols - 1) / 2;
      if (last && dt < 0 && b.st >= 1.37) {
        g.fillStyle = 'rgba(6,10,28,.84)'; g.fillRect(x - .5, y - .5, 1, 1);
        g.strokeStyle = '#ffeba8'; g.lineWidth = .055; g.strokeRect(x - .44, y - .44, .88, .88);
      }
      if (dt <= -fall) continue;
      const drop = Math.max(0, -dt / fall);
      g.save();
      g.translate(x, y - (still ? 0 : 6 * drop * drop));
      g.scale(1, still ? 1 : 1 - fade * fade);
      g.globalAlpha *= (1 - fade) * Math.min(1, (1 - drop) * 4);
      const flash = still ? 0 : Math.max(0, 1 - Math.abs(clear) / .12, 1 - Math.abs(dt) / .09);
      glassTile(hull.h + 9 * Math.sin(group * 2) + (upper ? 10 : -10), sat, flash);
      g.restore();
    }
    if (!still && clear > 0) {
      g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,245,211,' + (1 - fade) + ')';
      const front = cols / 2 * easeOut(fade);
      g.fillRect(-cols / 2, y - .075, cols, .15);
      g.beginPath(); glintPath(front, y, 1.65, .16); glintPath(-front, y, 1.65, .16); g.fill();
      g.restore();
    }
  }
  g.restore();
}

const STYLES = {
  /** 각 잔해는 생성 지점에서 두 조각으로 맞물리고, 완성된 줄을 따라 빛이 지나간다. */
  tetris(tr, n, col, wm, points, hull) {
    const c = col(1);
    taper(tr, n, k => k * wm * 1.6, [[0, hsl(c, 50, 0)], [1, hsl(c, 56, .32)]]);
    taper(tr, n, k => k * wm * .36, [[0, hsl(c, 70, 0)], [1, hsl(c, 85, .94)]]);
    for (const p of points) {
      const u = p.age / p.life, id = p.id, side = id % 2 ? 1 : -1;
      const gap = Math.max(0, 1 - u / .44) ** 2, burst = Math.max(0, (u - .6) / .4);
      const offset = side * (5 + 11 * u), size = 5.6 + wm * .48;
      const hue = hull.h + 6 * Math.sin(id), sat = 94 * (hull.hs ?? 1);
      g.save();
      g.translate(p.x + p.nx * offset, p.y + p.ny * offset);
      g.rotate(side * (.6 * gap + .16 * Math.sin(id) + .4 * burst));
      g.scale(size, size);
      const alpha = g.globalAlpha * Math.min(1, u * 9) * (1 - burst);
      const cells = fragments[id % fragments.length];
      for (let j = 0; j < cells.length; j++) {
        const [x, y] = cells[j], split = x < 0 || (!x && y < 0) ? -1 : 1;
        const h = hue + split * 10;
        const flash = Math.max(0, 1 - Math.abs(u - .51 - x * .055) * 13);
        const drift = burst * burst;
        g.save();
        g.translate(x + split * gap * .6 + drift * (rnd(id, j) - .5) * 5,
          y - split * gap * 1.35 + drift * (y * 4 + rnd(j, id)));
        g.rotate(split * drift * 2);
        const r = 1 - burst * .8;
        g.scale(r, r);
        g.globalAlpha = alpha;
        glassTile(h, sat, flash);
        if (flash && j < 3) {
          g.fillStyle = 'rgba(220,250,255,' + flash + ')';
          g.beginPath(); glintPath(0, .5, 2.3 * flash, .16); g.fill();
        }
        g.restore();
      }
      g.restore();
    }
  },
  /** 리본: 폭이 사인으로 뒤집히며 꼬이는 넓은 띠. 앞면(밝음)·뒷면(어두움)이 번갈아 보인다 */
  ribbon(tr, n, col, wm) {
    for (let i = 4; i < n; i += 2) {
      const k = i / n, k0 = (i - 2) / n, c = col(k), w = t => (4 + t * wm * 3) * Math.sin(G.T * 5 - t * 9) * Math.min(1, (1 - t) * n / 20, t * n / 10);   // 머리·꼬리 끝에서 가늘게 모인다(뚝 끊기지 않게)
      const [ax, ay] = normal(tr, i - 2), [bx, by] = normal(tr, i), w0 = w(k0), w1 = w(k);
      g.fillStyle = hsl(c, w1 * w0 < 0 ? 85 : w1 > 0 ? 70 : 48, k * .55);
      g.beginPath(); g.moveTo(tr[i - 2] + ax * w0, tr[i - 1] + ay * w0); g.lineTo(tr[i] + bx * w1, tr[i + 1] + by * w1); g.lineTo(tr[i] - bx * w1, tr[i + 1] - by * w1); g.lineTo(tr[i - 2] - ax * w0, tr[i - 1] - ay * w0); g.closePath(); g.fill();
    }
    g.strokeStyle = hsl(col(1), 92, .8); g.lineWidth = 1.2; g.beginPath();   // 가운데 솔기
    for (let i = 0; i < n; i += 2) i ? g.lineTo(tr[i], tr[i + 1]) : g.moveTo(tr[i], tr[i + 1]);
    g.stroke();
  },
  /** 번개: 꼬리를 따라 지그재그로 꺾인 빛. 1/14초마다 모양이 바뀌고 가지가 갈라진다 */
  bolt(tr, n, col, wm) {
    const seed = Math.floor(G.T * 14), pts = [];
    for (let i = 2; i < n; i += 4) { const [nx, ny] = normal(tr, i), o = (rnd(i, seed) - .5) * (10 + wm * 4) * (i / n + .3); pts.push([tr[i] + nx * o, tr[i + 1] + ny * o, i / n]); }
    const zig = (list, w, l, a) => {   // 한 경로로 그려 꺾인 자리에 빛이 겹치지 않게. 꼬리 끝으로 갈수록 옅게(그라디언트)
      const A = list[0], B = list[list.length - 1], gr = g.createLinearGradient(A[0], A[1], B[0], B[1]);
      gr.addColorStop(0, hsl(col(A[2]), l, a * A[2])); gr.addColorStop(1, hsl(col(B[2]), l, a * B[2]));
      g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); list.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    };
    g.lineCap = 'round'; g.lineJoin = 'round';
    zig(pts, 3 + wm * 1.6, 65, .2); zig(pts, 2.6, 78, .95); zig(pts, 1.2, 97, 1);
    for (let j = 1; j < pts.length - 1; j += 2) if (rnd(j, seed + 7) < .6) {   // 가지
      const [x, y, k] = pts[j], a = rnd(j, seed + 3) * TAU, L = 10 + 14 * rnd(j, seed + 5);
      zig([[x, y, k], [x + Math.cos(a) * L * .5 + 4, y + Math.sin(a) * L * .5 - 3, k], [x + Math.cos(a) * L, y + Math.sin(a) * L, k * .7]], 1.6, 85, .9);
    }
  },
  /** 혜성: 머리 쪽이 굵고 하얗게 타오르고, 뒤로 얼음 조각(작은 마름모)이 흩어지며 돈다 */
  comet(tr, n, col, wm, points) {
    for (const [sc, l, a] of [[2.6, 60, .3], [1, 88, .9]]) taper(tr, n, k => (1 + k * k * wm * 3.4) * sc / 2, [[0, hsl(col(0), l, 0)], [1, hsl(col(1), l, a)]]);
    const hx = tr[n - 2], hy = tr[n - 1], R = 7 + wm * 2.2, hg = g.createRadialGradient(hx, hy, 0, hx, hy, R * 2);
    hg.addColorStop(0, 'rgba(255,255,255,.95)'); hg.addColorStop(.3, hsl(col(1), 80, .55)); hg.addColorStop(1, hsl(col(1), 60, 0));
    g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, R * 2, 0, TAU); g.fill();
    for (const p of points) {
      const i = p.id, k = 1 - p.age / p.life, d = (rnd(i, 1) - .5) * (1 - k) * 60;
      const x = p.x + p.nx * d, y = p.y + p.ny * d, s = (1.2 + 2.4 * rnd(i, 2)) * (.5 + k), a = p.age * (2 + rnd(i, 3) * 4) + i;
      g.fillStyle = 'hsla(' + (190 + rnd(i, 4) * 30) + ',90%,' + (78 + 18 * Math.sin(p.age * 6 + i)) + '%,' + k * .95 + ')';
      g.beginPath(); g.moveTo(x + Math.cos(a) * s * 1.6, y + Math.sin(a) * s * 1.6); g.lineTo(x + Math.cos(a + 1.57) * s * .6, y + Math.sin(a + 1.57) * s * .6); g.lineTo(x - Math.cos(a) * s * 1.6, y - Math.sin(a) * s * 1.6); g.lineTo(x - Math.cos(a + 1.57) * s * .6, y - Math.sin(a + 1.57) * s * .6); g.closePath(); g.fill();
    }
  },
  /** 음표: 가는 오선 같은 꼬리 위로 음표(♪ 한 개·♫ 두 개)가 떠오르며 흔들리다 사라진다 */
  note(tr, n, col, wm, points) {
    for (let l = -1; l <= 1; l++) {   // 오선 세 줄
      g.strokeStyle = hsl(col(1), 80, .3); g.lineWidth = 1; g.beginPath();
      for (let i = 2; i < n; i += 2) { const [nx, ny] = normal(tr, i), o = l * (2 + i / n * wm * .9); i > 2 ? g.lineTo(tr[i] + nx * o, tr[i + 1] + ny * o) : g.moveTo(tr[i] + nx * o, tr[i + 1] + ny * o); }
      g.stroke();
    }
    const head = (x, y, s) => { g.beginPath(); g.ellipse(x, y, s * 1.25, s * .9, -.45, 0, TAU); g.fill(); };
    for (const p of points) {
      const i = p.id, k = 1 - p.age / p.life, c = col(k), s = 3 + k * 2.2;
      const x = p.x + Math.sin(p.age * 3 + i) * 3, y = p.y - (1 - k) * 26, two = i % 2;
      g.fillStyle = hsl(c, 82, k); g.strokeStyle = g.fillStyle; g.lineWidth = s * .45;
      g.save(); g.translate(x, y); g.rotate(Math.sin(p.age * 4 + i) * .25);
<<<<<<< HEAD
      // 머리를 채울 때 경로가 초기화되므로 두 머리를 모두 그린 뒤 줄기를 긋는다.
      head(0, 0, s);
      if (two) head(s * 3.4, -s * .5, s);
      g.beginPath(); g.moveTo(s * 1.1, 0); g.lineTo(s * 1.1, -s * 4.2);
      if (two) {
        g.moveTo(s * 4.5, -s * .5); g.lineTo(s * 4.5, -s * 4.7); g.stroke();
        g.lineWidth = s * .9; g.beginPath(); g.moveTo(s * 1.1, -s * 4.2); g.lineTo(s * 4.5, -s * 4.7);
      } else g.quadraticCurveTo(s * 2.8, -s * 3, s * 2.4, -s * 1.6);
=======
      head(0, 0, s); g.beginPath(); g.moveTo(s * 1.1, 0); g.lineTo(s * 1.1, -s * 4.2);
      if (two) { head(s * 3.4, -s * .5, s); g.moveTo(s * 4.5, -s * .5); g.lineTo(s * 4.5, -s * 4.7); g.stroke(); g.lineWidth = s * .9; g.beginPath(); g.moveTo(s * 1.1, -s * 4.2); g.lineTo(s * 4.5, -s * 4.7); }
      else g.quadraticCurveTo(s * 2.8, -s * 3, s * 2.4, -s * 1.6);
>>>>>>> cd4a68f1b66f0d0d5da746b56eccef21e0b782c0
      g.stroke(); g.restore();
    }
  },
  /** 꽃잎: 가는 줄기만 그린다. 꽃잎은 기체가 날며 뿜는 입자다(decor.js TRAIL_EMIT.petal → drawPetal) */
  petal(tr, n, col) {
    const gr = g.createLinearGradient(tr[0], tr[1], tr[n - 2], tr[n - 1]); gr.addColorStop(0, hsl(col(0), 85, 0)); gr.addColorStop(1, hsl(col(1), 85, .5));
    g.strokeStyle = gr; g.lineWidth = 1.4; g.beginPath();
    for (let i = 0; i < n; i += 2) i ? g.lineTo(tr[i], tr[i + 1]) : g.moveTo(tr[i], tr[i + 1]);
    g.stroke();
  },
  /** 오로라: 꼬리 위로 세로 빛 커튼이 일렁이고, 색이 초록 → 하늘 → 보라로 흐른다 */
  aurora(tr, n, col, wm) {
    g.lineCap = 'butt';
    for (let i = 2; i < n; i += 2) {
      const k = i / n, h = 18 + (14 + wm * 4) * (.5 + .5 * Math.sin(G.T * 3 + i * .35)) * (.4 + k), hue = 140 + 120 * (.5 + .5 * Math.sin(G.T * .8 + i * .08)), x = tr[i], y = tr[i + 1];
      const gr = g.createLinearGradient(x, y, x, y - h); gr.addColorStop(0, 'hsla(' + hue + ',95%,68%,' + (.15 + k * .6) + ')'); gr.addColorStop(1, 'hsla(' + (hue + 40) + ',90%,60%,0)');
      g.strokeStyle = gr; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + Math.sin(G.T * 2 + i * .2) * 3, y - h); g.stroke();
    }
    g.lineCap = 'round'; g.strokeStyle = 'hsla(150,90%,80%,.8)'; g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i < n; i += 2) i ? g.lineTo(tr[i], tr[i + 1]) : g.moveTo(tr[i], tr[i + 1]);
    g.stroke();
  },
  /** 은하수(신화): 남보라 성운 띠 속에 여러 색 별이 반짝이며 흐르고, 가운데 금빛 심, 머리에는 금빛 두 팔 나선이 돈다. 띠 가장자리에서 가끔 별똥이 떨어져 나간다 */
  galaxy(tr, n, col, wm, points) {
    const hue = (G.T * 25) % 360, W = k => (2 + k * (6 + wm * 2.6));
    taper(tr, n, k => W(k) * 1.9, [[0, 'hsla(' + (250 + hue * .1) + ',80%,40%,0)'], [.5, 'hsla(' + (265 + 20 * Math.sin(G.T)) + ',85%,45%,.28)'], [1, 'hsla(' + (215 + 20 * Math.sin(G.T * 1.3)) + ',90%,55%,.42)']]);
    taper(tr, n, k => W(k), [[0, 'hsla(300,90%,60%,0)'], [.6, 'hsla(' + (290 + 30 * Math.sin(G.T * .7)) + ',90%,62%,.35)'], [1, 'hsla(200,100%,75%,.6)']]);
    taper(tr, n, k => .6 + k * 1.6, [[0, 'rgba(255,230,160,0)'], [1, 'rgba(255,240,200,.95)']]);   // 금빛 심
    for (const p of points) {
      const i = p.id, k = 1 - p.age / p.life, o = (rnd(i, 1) - .5) * (30 + 25 * p.age);
      const tw = .5 + .5 * Math.sin(p.age * (5 + rnd(i, 9) * 6) + i), x = p.x + p.nx * o, y = p.y + p.ny * o;
      const s = (.5 + rnd(i, 3) * 1.4) * (.5 + k) * (.6 + tw * .6);
      g.fillStyle = 'hsla(' + [48, 200, 320, 0][(rnd(i, 5) * 4) | 0] + ',' + (rnd(i, 5) > .75 ? 0 : 100) + '%,88%,' + k * (.4 + .6 * tw) + ')'; poly(x, y, s * 1.4, 4); g.fill();
      if (tw > .9 && k > .3) { g.fillStyle = 'rgba(255,255,255,' + k * .8 + ')'; g.beginPath(); glintPath(x, y, s * 4, s * .5); g.fill(); }
    }
    for (const { id, x: sx, y: sy, nx, ny, age, life } of points) {
      if (id % 5) continue;
      const ph = age / life, sd = rnd(id, 22) < .5 ? -1 : 1, d0 = 12 + ph * 28;
      const x = sx + nx * d0 * sd, y = sy + ny * d0 * sd;
      g.strokeStyle = 'rgba(255,236,180,' + (1 - ph) * .8 + ')'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - nx * sd * 7, y - ny * sd * 7); g.stroke();
    }
    const hx = tr[n - 2], hy = tr[n - 1];   // 머리의 금빛 두 팔 나선
    for (let arm = 0; arm < 2; arm++) for (let q = 0; q < 9; q++) {
      const t = q / 9, a = G.T * 4 + arm * Math.PI + t * 5, r = 4 + t * (14 + wm * 2);
      g.fillStyle = 'hsla(' + (44 + t * 10) + ',100%,' + (88 - t * 25) + '%,' + (1 - t) * .9 + ')'; g.beginPath(); g.arc(hx + Math.cos(a) * r, hy + Math.sin(a) * r * .8, (1 - t) * 2.6 + .6, 0, TAU); g.fill();
    }
    const hg = g.createRadialGradient(hx, hy, 0, hx, hy, 12 + wm * 2); hg.addColorStop(0, 'rgba(255,250,230,.9)'); hg.addColorStop(.4, 'hsla(' + (260 + hue * .2) + ',90%,70%,.35)'); hg.addColorStop(1, 'hsla(260,90%,60%,0)');
    g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, 12 + wm * 2, 0, TAU); g.fill();
  },
  /** 글리치: 빨강·하늘 두 겹으로 어긋난 꼬리와, 꼬리를 따라 튀는 네모 화소. 1/10초마다 어긋남이 바뀐다.
   *  겹과 심은 꼬리 끝에서 머리로 굵어지고 진해진다(taper) */
  glitch(tr, n, col, wm, points) {
    const seed = Math.floor(G.T * 10);
    for (const [dx, dy, h] of [[-2.5, 0, 350], [2.5, 1, 185]]) {
      const sh = tr.slice(0, n);
      for (let i = 0; i < n; i += 2) { const jump = rnd(i >> 3, seed) < .2 ? (rnd(i >> 3, seed + 1) - .5) * 14 * (.3 + .7 * i / n) : 0; sh[i] += dx + jump; sh[i + 1] += dy; }
      taper(sh, n, k => .8 + (1.3 + wm * .7) * Math.pow(k, .7), [[0, 'hsla(' + h + ',100%,60%,.18)'], [.5, 'hsla(' + h + ',100%,60%,.45)'], [1, 'hsla(' + h + ',100%,60%,.6)']]);
    }
    const c = col(1);
    taper(tr, n, k => .45 + .75 * k, [[0, hsl(c, 92, .3)], [1, hsl(c, 92, .9)]]);
    for (const p of points) {
      const i = p.id, k = 1 - p.age / p.life, q = 2.5 + Math.floor(rnd(i, 3) * 3) * 2 * (.5 + k);
      const spread = 14 + 28 * p.age;
      const x = Math.round((p.x + (rnd(i, 4) - .5) * spread) / 2) * 2, y = Math.round((p.y + (rnd(i, 5) - .5) * spread) / 2) * 2;
      g.fillStyle = rnd(i, 6) < .12 ? 'rgba(255,255,255,' + k * .8 + ')' : hsl(col(k), 65, k * .9, rnd(i, 7) < .5 ? 160 : 0);
      g.fillRect(x - q / 2, y - q / 2, q * (rnd(i, 8) < .25 ? 2.5 : 1), q);
    }
  }
};

/** 금화 입자(황금 상선 장식): 빙글 도는 동전 */
export function drawCoin(p, a) {
  const w = .25 + .75 * Math.abs(Math.cos(p.t * 12 + p.ph)), r = p.s;
  g.globalAlpha = a; g.fillStyle = '#ffd24a'; g.strokeStyle = '#fff3b0'; g.lineWidth = 1;
  g.beginPath(); g.ellipse(p.x, p.y, r * w, r, 0, 0, TAU); g.fill(); g.stroke();
}

/** 꽃잎 입자: 끝이 뾰족한 타원이 돌고 뒤집히며(납작해지며) 떨어진다 */
export function drawPetal(p, a) {
  const fl = Math.abs(Math.cos(p.t * 4 + p.ph)), s = p.s;
  g.save(); g.translate(p.x, p.y); g.rotate(p.ph + p.t * p.spin); g.scale(1, .35 + .65 * fl);
  g.globalAlpha = Math.min(1, a * 1.6); g.fillStyle = 'hsl(' + p.h + ',90%,' + (74 + 14 * fl) + '%)';
  g.beginPath(); g.moveTo(-s * 1.6, 0); g.quadraticCurveTo(0, -s, s * 1.6, 0); g.quadraticCurveTo(0, s, -s * 1.6, 0); g.fill(); g.restore();
}

/** 링·파티클(글자는 제외). 상점 미리보기는 자기 목록을 넘긴다 */
export function drawFxLayers2(fxr = G.fxr, parts = G.parts) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
  for (const f of fxr) {
    if (f.t < 0) continue;   // 지연 중인 링
    const k = f.t / f.dur, r = f.r0 + (f.r1 - f.r0) * easeOut(k), lw = f.w * (1 - k * .6);
    g.strokeStyle = f.c; ringPath(g, f, r);
    if (f.fill) { g.globalAlpha = (1 - k) * f.fill; g.fillStyle = f.c; g.fill(); }
    g.globalAlpha = (1 - k) * .3; g.lineWidth = lw * 2.8; g.stroke();
    g.globalAlpha = 1 - k; g.lineWidth = lw; g.stroke();
  }
  for (const p of parts) {
    const a = 1 - p.t / p.l; g.fillStyle = p.c; g.strokeStyle = p.c;
    if (p.coin) { drawCoin(p, a); continue; }
    if (p.petal) { drawPetal(p, a); continue; }
    if (p.line) { g.globalAlpha = a; g.lineWidth = p.s * .6; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .05, p.y - p.vy * .05); g.stroke(); continue; }
    const sz = p.s || 3;
    g.globalAlpha = a * .22; g.beginPath(); g.arc(p.x, p.y, sz * 1.7, 0, TAU); g.fill();
    g.globalAlpha = a; g.beginPath(); g.arc(p.x, p.y, sz * .6, 0, TAU); g.fill();
  }
  g.restore(); g.globalAlpha = 1;
}

/** 별(수집품): 번지는 빛과 돌아가는 네 갈래 빛살(끝으로 갈수록 가늘고 옅어진다) */
export function drawStar2(t) {
  const T = G.T, r = 5 + 1.5 * Math.sin(T * 5 + t.ph), x = t.x, y = t.y;
  const gl = g.createRadialGradient(x, y, 0, x, y, r * 3.2); gl.addColorStop(0, 'rgba(255,226,122,.5)'); gl.addColorStop(1, 'rgba(255,226,122,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3.2, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
  // 자전하는 쌍뿔 결정: 면마다 빛을 받아 금빛이 번쩍인다
  drawMesh(SOLIDS.gem, rotMat(T * 2.2 + t.ph, .25, .3), x, y, r * 1.05, () => GOLD, { amb: .35, rim: .6, edge: 'rgba(255,250,220,.75)', ew: .7 });
  // 빛살: 가운데가 밝고 끝으로 갈수록 가늘고 옅어지는 네 갈래(긴 둘·짧은 둘)
  const L = r * 2.3, w = r * .16, a = .45 + .25 * Math.sin(T * 7 + t.ph), rl = g.createRadialGradient(0, 0, 0, 0, 0, L);
  rl.addColorStop(0, 'rgba(255,250,225,' + a + ')'); rl.addColorStop(.35, 'rgba(255,235,170,' + a * .45 + ')'); rl.addColorStop(1, 'rgba(255,226,122,0)');
  g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; g.fillStyle = rl; g.beginPath(); glintPath(0, 0, L, w, T * .9 + t.ph); g.fill(); g.restore();
}
