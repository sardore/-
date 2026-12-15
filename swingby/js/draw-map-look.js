/* 성도 노드의 상징 천체: 후반 스테이지 몇 곳은 지대 행성 대신 그 지대를 나타내는 천체로 그린다(map-ui.js drawNode).
 * 지대 키(MAP[].zone)로 고르고, 없는 지대는 지금처럼 지대 행성이다. 별 몸체는 행성과 같은 로우폴리 구(geo3d.js)이고 스스로 빛난다.
 * 새 파일인 이유: 성도 그림 중 행성(draw-planet2.js)·보스(draw-boss.js) 어느 쪽도 이 천체들을 그리지 않는다. */
import { g } from './state.js';
import { TAU, PI } from './util.js';
import { icosphere, rotMat, rot, drawMesh, drawBand, hslRgb, noise3 } from './geo3d.js';
import { hsl, circlePath } from './gfx.js';

const BALL = icosphere(1);
/** 노드 행성보다 크게 그린다(이름 줄은 map-ui.js 가 LOOK_DROP 만큼 내린다) */
export const LOOK_SCALE = 1.3, LOOK_DROP = 10;

/** 빛무리 */
function glow(x, y, r, h, s, l, a) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, hsl(h, s, l, a)); f.addColorStop(1, hsl(h, s, l, 0));
  g.globalCompositeOperation = 'lighter'; g.fillStyle = f; circlePath(x, y, r); g.fill(); g.globalCompositeOperation = 'source-over';
}
/** 기울어진 타원 빛무리(rx·ry, 기울기 a) */
function oval(x, y, rx, ry, a, h, s, l, al) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, ry / rx);
  const f = g.createRadialGradient(0, 0, 0, 0, 0, rx); f.addColorStop(0, hsl(h, s, l, al)); f.addColorStop(1, hsl(h, s, l, 0));
  g.globalCompositeOperation = 'lighter'; g.fillStyle = f; circlePath(0, 0, rx); g.fill(); g.restore();
}
/** 스스로 빛나는 로우폴리 별. spot 이 있으면 면마다 잡음으로 반점이 진다 */
function starBall(x, y, R, T, sp, h, s, l, spot = 0) {
  const c0 = hslRgb(h, s, l), c1 = hslRgb(h + 8, s, l * .9);
  drawMesh(BALL, rotMat(T * sp, .35, -.2), x, y, R, i => {
    const c = BALL.c[i], n = spot ? noise3(c[0] * 2.2, c[1] * 2.2, c[2] * 2.2, 7, .4) : 0;
    return [...(n > .3 ? c1 : c0), .62];
  }, { amb: .5, rim: .1, seam: true });
}
/** 가늘고 긴 빛살(마름모) */
function spike(x, y, a, len, w, col) {
  const c = Math.cos(a), s = Math.sin(a);
  g.fillStyle = col; g.beginPath(); g.moveTo(x + c * len, y + s * len); g.lineTo(x - s * w, y + c * w); g.lineTo(x - c * len, y - s * len); g.lineTo(x + s * w, y - c * w); g.closePath(); g.fill();
}
/** 원반 위의 점(r, a)을 화면으로. [x, y, 깊이] */
const onDisk = (M, x, y, r, a) => { const q = rot(M, [Math.cos(a) * r, 0, Math.sin(a) * r]); return [x + q[0], y + q[1], q[2]]; };
/** 원반 위 호를 꼬리 쪽으로 흐려지게: 앞머리 a1, 길이 len */
function trail(M, x, y, r, a1, len, h, s, l, al, w) {
  const n = 14; g.lineCap = 'round'; g.lineWidth = w;
  for (let i = 0; i < n; i++) {
    const p = onDisk(M, x, y, r, a1 - len * i / n), q = onDisk(M, x, y, r, a1 - len * (i + 1) / n);
    g.strokeStyle = hsl(h, s, l, al * (1 - i / n)); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
  }
  g.lineCap = 'butt';
}
/** 점마다 고정된 0~1 값 */
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** 반짝이는 작은 별 */
function twinkle(x, y, r, a, col) { const o = g.globalAlpha; g.globalAlpha = o * a; spike(x, y, 0, r, r * .18, col); spike(x, y, PI / 2, r, r * .18, col); g.globalAlpha = o; }

const LOOKS = {
  /** 고리 성운: 하얀 중심별을 청록 속껍질·붉은 겉껍질이 비스듬한 고리로 감싸고, 껍질에 가스 가닥이 결로 뻗는다 */
  ringneb(x, y, R, T) {
    const M = rotMat(T * .05, -.35, .9), pl = .5 + .5 * Math.sin(T * 1.4);
    glow(x, y, R * 1.35, 356, 60, 50, .18);
    const layer = front => {
      drawBand(M, x, y, R * .9, R * 1.16, 56, front, l => hsl(354, 78, 50 + 14 * l, front ? .34 : .22));
      drawBand(M, x, y, R * .74, R * .98, 56, front, l => hsl(20, 85, 60 + 10 * l, front ? .26 : .16));
      drawBand(M, x, y, R * .46, R * .8, 56, front, l => hsl(170, 80, 58 + 18 * l, front ? .42 : .28));
      g.globalCompositeOperation = 'lighter'; g.lineWidth = 1;   // 가스 가닥: 안에서 밖으로 뻗는 짧은 결
      for (let i = 0; i < 64; i++) {
        const a = i / 64 * TAU + rnd(i) * .08, p = onDisk(M, x, y, R * (.5 + .2 * rnd(i + 64)), a), q = onDisk(M, x, y, R * (.95 + .2 * rnd(i + 128)), a);
        if ((p[2] > 0) !== front) continue;
        const k = g.createLinearGradient(p[0], p[1], q[0], q[1]); k.addColorStop(0, hsl(168, 90, 75, .35)); k.addColorStop(1, hsl(356, 90, 65, 0));
        g.strokeStyle = k; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    };
    layer(false);
    glow(x, y, R * .6, 178, 80, 78, .3 + .15 * pl);
    starBall(x, y, R * .16, T, .5, 195, 30, 94);
    glow(x, y, R * .3, 200, 60, 95, .5);
    layer(true);
  },
  /** 초거성의 끝: 반점 진 붉은 초거성, 가장자리에서 솟는 홍염 고리와 떨어져 나가는 불티 */
  flare(x, y, R, T) {
    glow(x, y, R * 1.55, 18, 95, 52, .42);
    starBall(x, y, R * .8, T, .1, 16, 88, 58, 1);
    glow(x, y, R * .95, 30, 100, 60, .22);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = -PI / 2 + (i - 1) * 1.2 + .15 * Math.sin(T * .4 + i), w = .3, k = .5 + .5 * Math.sin(T * 1.3 + i * 2.1), hh = R * (1.1 + .16 * k);
      const ax = x + Math.cos(a - w) * R * .78, ay = y + Math.sin(a - w) * R * .78, bx = x + Math.cos(a + w) * R * .78, by = y + Math.sin(a + w) * R * .78;
      const cx = x + Math.cos(a) * hh * 1.25, cy = y + Math.sin(a) * hh * 1.25;
      for (const [lw, al, l] of [[6, .14, 55], [3, .35, 62], [1.2, .7, 80]]) { // 넓고 흐린 겉불 → 밝은 심지
        g.strokeStyle = hsl(28, 100, l, al * (.55 + .45 * k)); g.lineWidth = lw; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(cx, cy, bx, by); g.stroke();
      }
    }
    for (let i = 0; i < 10; i++) { // 불티: 바깥으로 흩어지며 꺼진다
      const k = (T * .35 + rnd(i)) % 1, a = rnd(i + 20) * TAU, r = R * (.85 + .7 * k);
      g.fillStyle = hsl(36, 100, 70, .7 * (1 - k)); circlePath(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.3 * (1 - k) + .4); g.fill();
    }
    g.lineCap = 'butt'; g.globalCompositeOperation = 'source-over';
  },
  /** 중성자별 쌍성: 작은 두 별이 서로를 돌며 가스 다리로 이어지고, 극에서 빛줄기를 뿜고, 중력파가 번져 나간다 */
  neutron(x, y, R, T) {
    const M = rotMat(0, .3, 1.0), a = T * 2.2;
    for (let i = 0; i < 4; i++) {
      const k = (T * .4 + i / 4) % 1;
      g.strokeStyle = hsl(275, 80, 75, .45 * (1 - k) * Math.min(1, k * 5)); g.lineWidth = 1.6 - k; g.beginPath();
      for (let j = 0; j <= 48; j++) { const p = onDisk(M, x, y, R * (.45 + .8 * k), j / 48 * TAU); j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
      g.stroke();
    }
    glow(x, y, R * .95, 280, 70, 62, .32);
    const st = [0, PI].map(o => onDisk(M, x, y, R * .4, a + o));
    trail(M, x, y, R * .4, a, 1.6, 270, 90, 80, .5, 2.2); trail(M, x, y, R * .4, a + PI, 1.6, 270, 90, 80, .5, 2.2);
    g.globalCompositeOperation = 'lighter';
    const br = g.createLinearGradient(st[0][0], st[0][1], st[1][0], st[1][1]); br.addColorStop(0, hsl(280, 90, 80, .5)); br.addColorStop(.5, hsl(300, 90, 70, .15)); br.addColorStop(1, hsl(280, 90, 80, .5));
    g.strokeStyle = br; g.lineWidth = 3; g.beginPath(); g.moveTo(st[0][0], st[0][1]); g.lineTo(st[1][0], st[1][1]); g.stroke();
    const up = rot(M, [0, -1, 0]), ja = Math.atan2(up[1], up[0]);   // 원반에 수직인 빛줄기
    for (const p of st) for (const s of [1, -1]) spike(p[0] + Math.cos(ja) * s * R * .3, p[1] + Math.sin(ja) * s * R * .3, ja, R * .32, R * .035, hsl(200, 100, 85, .55));
    g.globalCompositeOperation = 'source-over';
    for (const p of st.sort((p, q) => p[2] - q[2])) { glow(p[0], p[1], R * .45, 270, 80, 75, .5); starBall(p[0], p[1], R * .17, T, 1.5, 265, 40, 92); }
  },
  /** 북극성 항구: 여덟 갈래 빛살을 두른 금빛 북극성, 둘레를 도는 정박 고리와 신호등, 꼬리가 흐려지는 별자취 */
  harbor(x, y, R, T) {
    const D = rotMat(0, 0, -PI / 2);   // 별자취: 정면으로 본 원
    for (let i = 0; i < 4; i++) trail(D, x, y, R * (.98 + i * .12), -T * (.22 - i * .03) + rnd(i) * TAU, 1.2 + rnd(i + 7), 48, 60, 82, .3 - i * .05, 1.6 - i * .2);
    glow(x, y, R * 1.25, 46, 90, 62, .35);
    const M = rotMat(T * .3, -.25, 1.12);   // 정박 고리: 마디 사이가 끊긴 금속 띠 + 마디마다 신호등
    const ring = front => {
      for (let i = 0; i < 8; i++) {
        const a0 = i / 8 * TAU + .07, a1 = (i + 1) / 8 * TAU - .07, mid = onDisk(M, x, y, R, (a0 + a1) / 2);
        if ((mid[2] > 0) !== front) continue;
        g.beginPath();
        for (let j = 0; j <= 6; j++) { const p = onDisk(M, x, y, R * .9, a0 + (a1 - a0) * j / 6); j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
        for (let j = 6; j >= 0; j--) { const p = onDisk(M, x, y, R * 1.02, a0 + (a1 - a0) * j / 6); g.lineTo(p[0], p[1]); }
        g.closePath(); g.fillStyle = front ? 'rgba(230,214,170,.85)' : 'rgba(120,108,80,.55)'; g.fill();
        g.strokeStyle = front ? 'rgba(255,240,200,.6)' : 'rgba(255,240,200,.2)'; g.lineWidth = .7; g.stroke();
        const b = onDisk(M, x, y, R * 1.08, a0 - .07), on = Math.sin(T * 3 - i * .8) > .3;
        if (front && on) glow(b[0], b[1], R * .16, i % 2 ? 190 : 48, 100, 70, .9);
        g.fillStyle = on ? (i % 2 ? '#bff2ff' : '#fff0b0') : 'rgba(255,255,255,.3)'; circlePath(b[0], b[1], 1.4); g.fill();
      }
    };
    ring(false);
    const pl = .88 + .12 * Math.sin(T * 2.4);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) spike(x, y, i * PI / 2, R * (i % 2 ? .95 : 1.3) * pl, R * .06, hsl(50, 100, 86, .8));
    for (let i = 0; i < 4; i++) spike(x, y, PI / 4 + i * PI / 2, R * .55 * pl, R * .04, hsl(46, 100, 80, .5));
    g.globalCompositeOperation = 'source-over';
    glow(x, y, R * .6, 50, 100, 80, .5);
    starBall(x, y, R * .3, T, .4, 48, 85, 80);
    ring(true);
  },
  /** 대마젤란 은하: 기울어진 막대 둘레로 별 구름이 돌고, 분홍빛 별 탄생 구역(독거미 성운)이 빛난다 */
  magellan(x, y, R, T) {
    const M = rotMat(T * .06, -.45, .95), ba = rot(M, [1, 0, 0]), bang = Math.atan2(ba[1], ba[0]);
    oval(x, y, R * 1.25, R * .7, bang, 260, 40, 55, .22);
    oval(x, y, R * .95, R * .28, bang, 40, 50, 82, .45);   // 막대
    for (let i = 0; i < 150; i++) {
      const bar = i < 60, u = rnd(i) * 2 - 1, v = rnd(i + 150) * 2 - 1, ar = rnd(i + 300) * TAU, rr = Math.sqrt(rnd(i + 450)) * R * 1.05;
      const q = rot(M, bar ? [u * R * .95, 0, v * R * .2] : [Math.cos(ar) * rr, 0, Math.sin(ar) * rr * .85]), b = .55 + .45 * Math.sin(T * 2 + i);
      const s = rnd(i + 600) > .9 ? 2.2 : 1.3;
      g.fillStyle = hsl(i % 6 ? 215 : 38, 50, 86, (.35 + .45 * b) * (bar ? 1 : .8)); g.fillRect(x + q[0] - s / 2, y + q[1] - s / 2, s, s);
    }
    for (let i = 0; i < 5; i++) {
      const big = i === 0, q = rot(M, big ? [R * .45, 0, R * .3] : [(rnd(i + 700) * 2 - 1) * R * .8, 0, (rnd(i + 730) * 2 - 1) * R * .55]);
      glow(x + q[0], y + q[1], R * (big ? .3 : .14 + .08 * rnd(i + 760)), 330, 95, 64, big ? .65 : .45);
      if (big) glow(x + q[0], y + q[1], R * .14, 340, 60, 92, .8);
    }
    for (let i = 0; i < 3; i++) { const q = rot(M, [(rnd(i + 800) * 2 - 1) * R, 0, (rnd(i + 830) * 2 - 1) * R * .6]); twinkle(x + q[0], y + q[1], R * .14, .5 + .5 * Math.sin(T * 2.5 + i * 2), 'rgba(220,235,255,.9)'); }
  },
  /** 은하 중심: 금빛 팽대부를 먼지띠가 가로지르고, 두 갈래 나선팔이 별 구름과 함께 돈다 */
  galcenter(x, y, R, T) {
    const M = rotMat(0, .3, 1.05), sp = T * .25, ax = rot(M, [1, 0, 0]), ang = Math.atan2(ax[1], ax[0]);
    oval(x, y, R * 1.3, R * .62, ang, 30, 70, 55, .25);
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 9; i++) { // 팔을 따라 번진 빛
        const t = i / 9, p = onDisk(M, x, y, R * (.3 + .85 * t), sp + arm * PI + t * 4.2);
        glow(p[0], p[1], R * (.3 - .14 * t), t < .4 ? 36 : 215, 70, 66, .22);
      }
      for (let i = 0; i < 90; i++) {
        const t = i / 90, a = sp + arm * PI + t * 4.2 + (rnd(i + arm * 90) - .5) * .4;
        const p = onDisk(M, x, y, R * (.28 + .9 * t) + (rnd(i + 199 + arm * 90) - .5) * R * .12, a), s = rnd(i + 400) > .88 ? 2.4 : 1.5;
        g.fillStyle = hsl(t < .4 ? 38 : 212, t < .4 ? 80 : 55, 84, .85 - .45 * t); g.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
      }
    }
    glow(x, y, R * .7, 36, 95, 62, .6);
    starBall(x, y, R * .22, T, .6, 38, 90, 82);
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(1, .12);   // 팽대부 앞을 지나는 먼지띠
    const d = g.createRadialGradient(0, R * .5, 0, 0, R * .5, R * .75); d.addColorStop(0, 'rgba(30,14,6,.55)'); d.addColorStop(1, 'rgba(30,14,6,0)');
    g.fillStyle = d; circlePath(0, R * .5, R * .75); g.fill(); g.restore();
    twinkle(x, y, R * .5, .6 + .2 * Math.sin(T * 3), 'rgba(255,240,210,.7)');
  }
};

/** 그 지대에 상징 천체가 있는가 */
export const hasLook = zone => !!LOOKS[zone];
/** 상징 천체를 (x, y)에 그린다. R 은 노드 행성 반지름 */
export function drawLook(zone, x, y, R, T) { LOOKS[zone](x, y, R * LOOK_SCALE, T); }
