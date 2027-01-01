/* 새해 착지 링. 시계 반지름 100 기준으로 그린다. 한 항목의 시간만으로
 * 시계와 세 발의 불꽃을 함께 진행해 미리보기와 실제 착지 시점이 일치한다. */
import { TAU, clamp, easeOut, smooth, h01 } from './util.js';

const MIDNIGHT = .40, LIFE = 1.48;
const unit = x => clamp(x, 0, 1);
export const newYearRing = (x, y, R, cap) => ({
  x, y, shape: 'newyear', t: 0, dur: LIFE, r0: R, r1: cap * .85
});

function arc(g, r, width, color, a = 0, b = TAU) {
  g.beginPath(); g.arc(0, 0, r, a, b); g.lineWidth = width; g.strokeStyle = color; g.stroke();
}
function star(g, x, y, r, color) {
  g.beginPath(); g.moveTo(x, y - r);
  g.quadraticCurveTo(x + .09*r, y - .12*r, x + .8*r, y);
  g.quadraticCurveTo(x + .09*r, y + .12*r, x, y + r);
  g.quadraticCurveTo(x - .09*r, y + .12*r, x - .8*r, y);
  g.quadraticCurveTo(x - .09*r, y - .12*r, x, y - r);
  g.fillStyle = color; g.fill();
}
function halo(g, x, y, r, color) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color + 'cf'); light.addColorStop(.3, color + '50'); light.addColorStop(1, color + '00');
  g.fillStyle = light; g.fillRect(x-r, y-r, 2*r, 2*r);
}
function gold(g) {
  const c = g.createLinearGradient(-56, -88, 56, 88);
  c.addColorStop(0, '#fffacd'); c.addColorStop(.23, '#ffc046'); c.addColorStop(.45, '#fff3ae');
  c.addColorStop(.62, '#e78529'); c.addColorStop(.84, '#ffe794'); c.addColorStop(1, '#ffa740');
  return c;
}

// 바깥은 금테와 사방의 보석, 안쪽은 행성을 가리지 않는 투명한 유리판.
function dial(g, angle, icon) {
  const metal = gold(g), glass = g.createRadialGradient(0, 0, 0, 0, 0, 101);
  glass.addColorStop(0, icon ? '#254878' : '#10163d00');
  glass.addColorStop(.55, icon ? '#10204f' : '#11153c00');
  glass.addColorStop(.81, icon ? '#0b1238' : '#13205872');
  glass.addColorStop(1, icon ? '#28579b' : '#051439ba');
  g.fillStyle = glass; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.fill();
  arc(g, 98, icon ? 14 : 6, '#643018'); arc(g, 98, icon ? 10 : 3.5, metal);
  arc(g, 90, icon ? 2.4 : 1.2, '#fff2b4');
  g.save();
  for (let i = 0; i < 12; i++) {
    if (i % 3) {
      g.fillStyle = '#ffe697';
      g.beginPath(); g.moveTo(0,-85); g.lineTo(icon ? 4 : 2.6,-79); g.lineTo(0,-67); g.lineTo(icon ? -4 : -2.6,-79); g.fill();
    } else {
      g.fillStyle = '#ffdb79';
      g.beginPath(); g.moveTo(0,-117); g.lineTo(10,-98); g.lineTo(0,-78); g.lineTo(-10,-98); g.fill();
      g.fillStyle = '#fcffff';
      g.beginPath(); g.moveTo(0,-114); g.lineTo(0,-98); g.lineTo(-9,-98); g.fill();
      star(g, 0,-98, 8, '#1bbfff');
    }
    if (!icon) {
      for (let j = 1; j <= 4; j++) {
        const a = j * TAU / 60;
        g.fillStyle = '#b9e7ff'; g.fillRect(85*Math.sin(a)-1, -85*Math.cos(a)-1, 2, 2);
      }
    }
    g.rotate(TAU/12);
  }
  g.restore();
  for (let i = 0; i < 4; i++) {
    const a = TAU*i/4;
    arc(g, 106, icon ? 3 : 1.4, metal, a + .16, a + 1.41);
    star(g, 75*Math.cos(a+TAU/8), 75*Math.sin(a+TAU/8), icon ? 10 : 5, '#ffe5a0');
  }
  // 두 바늘의 끝이 12시에서 포개진다.
  g.save();
  for (let i = 0; i < 2; i++) {
    if (i) g.rotate(angle);
    const w = icon ? 6.5 : 3.4, length = i ? 76 : 56;
    g.beginPath(); g.moveTo(0, -length); g.lineTo(w, -length*.66); g.lineTo(w*.45, 12);
    g.lineTo(-w*.45, 12); g.lineTo(-w, -length*.66); g.closePath();
    g.lineWidth = icon ? 3 : 1.5; g.strokeStyle = '#68361d'; g.stroke();
    g.fillStyle = i ? '#fffada' : '#ffc455'; g.fill();
  }
  g.restore();
  g.fillStyle = '#132351'; g.beginPath(); g.arc(0,0,icon ? 10 : 5,0,TAU); g.fill();
  arc(g, icon ? 10 : 5, icon ? 5 : 2.5, metal);
}

// 상점의 작은 칸에서도 윤곽이 보이도록 눈금 수를 줄이고 윗부분에 금빛 별을 올린다.
export function drawNewYearIcon(g, x, y) {
  g.save(); g.translate(x,y + 1); g.scale(.112,.112);
  dial(g, -.94, true);
  halo(g, 0,-108, 49, '#ffae20'); star(g, 0,-108, 40, '#ffd552'); star(g, 0,-108, 26, '#fffef0');
  star(g, 88,-78, 23, '#a0faff'); star(g, 110,-54, 10, '#fffedf');
  star(g, -89,66, 20, '#ffdab2');
  g.restore();
}

// 발사 위치·시간 차·크기·불꽃과 심지 색. 렌더링 중에는 게임 난수를 소비하지 않는다.
const SHOW = [
  [0, -107, 0, 70, '#ffae32', '#fff6ac'],
  [-105, -32, .105, 56, '#fa5484', '#ffdbb5'],
  [103, -12, .195, 59, '#29bfff', '#acfff6']
];
const RAYS = SHOW.map((_, n) => Array.from({ length: 24 }, (_, i) => {
  const a = TAU * (i + h01(i) * .28) / 24 + n * .29, speed = (.78 + .3*h01(i+15)) * (i%2 ? .66 : 1);
  return { x: Math.cos(a)*speed, y: Math.sin(a)*speed, life: .72 + .27*h01(i+94) };
}));

function fireworks(g, elapsed, low) {
  for (let n = 0; n < SHOW.length; n++) {
    const [x, y, delay, size, color, core] = SHOW[n], rays = RAYS[n];
    const t = (elapsed - delay) / .88;
    if (t < 0 || t >= 1) continue;
    g.save(); g.translate(x, y); g.scale(size/60, size/60);
    g.globalAlpha = unit(1-t*3.2);
    if (t < .32) { halo(g, 0, 0, 47, color); star(g, 0, 0, 34, core); }
    // 처음에는 빠르게 퍼지고, 속도가 줄면서 중력에 따라 아래로 휜다.
    const d = 60 * (1 - Math.exp(-4*t)), drop = 43*t*t;
    const past = Math.max(0, t - .16), d0 = 60 * (1 - Math.exp(-4*past)), drop0 = 43*past*past;
    // 한 발의 잔광은 경로 하나로 묶어 그린다.
    if (!low && t < .72) {
      g.globalAlpha = .42 * (1 - t / .72);
      g.strokeStyle = color; g.lineWidth = 3.6; g.beginPath();
      for (const v of rays) {
        g.moveTo(v.x*d0*.52, v.y*d0*.52 + drop0*.52);
        g.quadraticCurveTo(v.x*d0, v.y*d0 + drop0, v.x*d, v.y*d + drop);
      }
      g.stroke();
    }
    for (let i = 0; i < rays.length; i += low ? 2 : 1) {
      const v = rays[i], k = t / v.life;
      if (k >= 1) continue;
      const px = v.x*d, py = v.y*d + drop, a = 1 - k*k;
      g.globalAlpha = a;
      g.beginPath(); g.moveTo(v.x*d0, v.y*d0 + drop0);
      g.quadraticCurveTo(v.x*d, v.y*d + drop0, px, py);
      g.lineWidth = 2.35 - k; g.strokeStyle = color; g.stroke();
      const glint = 1.6 + 1.1*Math.sin(i*7 + t*36);
      g.fillStyle = core;
      if (!(i % 4)) star(g, px, py, 2 + glint*1.8, core);
      else g.fillRect(px-1, py-1, 2.2, 2.2);
      if (!low && t > .13 && i % 2 === 0) {
        g.globalAlpha = a * .72;
        g.fillRect(v.x*d0*.84, v.y*d0*.84 + drop0, glint, glint);
      }
    }
    g.restore();
  }
}

export function drawNewYear(g, f, reduced, low) {
  const t = f.t, u = unit(t/MIDNIGHT), elapsed = t - MIDNIGHT;
  const r = reduced ? f.r1 : f.r0 + (f.r1-f.r0)*easeOut(u);
  g.save(); g.translate(f.x, f.y); g.scale(r/100, r/100);
  g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
  g.globalAlpha = unit(t/.08) * (1 - smooth(unit((t-.51)/.58)));
  if (g.globalAlpha > 0) dial(g, reduced ? 0 : -1.38*(1-smooth(u)), false);
  if (!reduced) {
    g.globalCompositeOperation = 'lighter';
    if (elapsed > 0 && elapsed < .5) {
      const p = elapsed/.5;
      g.globalAlpha = .76*(1-p)*(1-p);
      arc(g, 102 + 50*easeOut(p), 2.1, '#ffca61');
    }
    const shine = unit(1 - Math.abs(elapsed)/.25);
    g.globalAlpha = shine;
    if (shine > 0) { halo(g, 0, -100, 55, '#ffaf36'); star(g, 0, -100, 40*shine, '#fff5b7'); }
    fireworks(g, elapsed, low);
  }
  g.restore();
}
