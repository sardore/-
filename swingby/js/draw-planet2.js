/* 행성 그리기 v2: 면마다 빛을 받는 로우폴리 3D 구가 기울어진 축으로 자전한다(geo3d.js). 대기 테두리, 구름층, 가스행성 고리의 앞뒤.
 * 예전 렌더러(draw-planet.js)는 그대로 있고, 죽은(부서진) 행성 표시는 그쪽을 쓴다. */
import { G, g } from './state.js';
import { PI, TAU, easeOut } from './util.js';
import { capOf } from './stats.js';
import { hash, drawPlanet } from './draw-planet.js';
import { icosphere, rotMat, drawMesh, drawBand, noise3, hslRgb } from './geo3d.js';
import { drawOpsPlanet } from './ops-planet-art.js';
import { OPS_PLANET_TYPES } from './ops-data.js';

const hsl = (h, s, l, a) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

/** 행성마다 한 번 만드는 3D 모양: 기울기·자전 속도·면마다 바탕색(자전해도 무늬가 면에 붙어 돈다) */
function geo(p) {
  if (p.geo) return p.geo;
  const t = p.t, h = p.hue, seed = p.ph * 7.13, rock = t === 'a';
  const mesh = rock ? roughMesh(p) : icosphere(t === 'm' ? 3 : 2);
  const cols = mesh.c.map(([cx, cy, cz], i) => {
    const n = noise3(cx, cy, cz, seed, t === 'n' ? .35 : 1), n2 = noise3(cx * 2.1, cy * 2.1, cz * 2.1, seed + 9);
    switch (t) {
      case 'n': {   // 바다·대륙·극지방 얼음
        if (Math.abs(cy) > .9 + .05 * n2) return [...hslRgb(h, 25, 92)];
        return n > .18 ? [...hslRgb(h + 120 + 16 * n2, 46, 44 + 9 * n2)] : [...hslRgb(h, 76, 42 + 10 * n)];   // 대륙은 바다의 보색 쪽
      }
      case 'g': {   // 위도를 따라 흔들리는 줄무늬
        const b = Math.sin(cy * 11 + n * 1.6), st = Math.abs(cy - .3) < .07 && Math.abs(Math.atan2(cz, cx) - 1) < .3;
        return st ? [...hslRgb(h - 22, 90, 56)] : [...hslRgb(h + (b > 0 ? 6 : -8), b > 0 ? 90 : 78, b > 0 ? 74 + 5 * n2 : 58 + 6 * n2)];
      }
      case 'r': {   // 스스로 빛나는 적색왜성: 뜨거운 세포와 어두운 흑점
        const hot = n + .4 * n2;
        return hot > .5 ? [255, 236, 190, .85] : hot > -.1 ? [...hslRgb(14 + 10 * n2, 100, 58), .72] : [...hslRgb(4, 92, 34), .55];
      }
      case 'm': {   // 거대 암석: 크레이터 자리는 어둡게, 테두리는 밝게
        const cr = noise3(cx * 2.6, cy * 2.6, cz * 2.6, seed + 3);
        return cr > .55 ? [...hslRgb(h, 22, 26)] : cr > .42 ? [...hslRgb(h, 30, 64)] : [...hslRgb(h + 6 * n, 32, 44 + 6 * n2)];
      }
      default:      // 소행성
        return [...hslRgb(h + 8 * n, 34, 40 + 10 * n2 + (i % 3) * 3)];
    }
  });
  const clouds = t === 'n' ? mesh.c.map(([cx, cy, cz]) => noise3(cx * 1.4, cy * 2.2, cz * 1.4, seed + 21, .4) > .5) : null;
  return (p.geo = { mesh, cols, clouds, tilt: (hash(p, 3) - .5) * .9, lean: .25 + hash(p, 4) * .35, sp: (t === 'g' ? .32 : t === 'r' ? .2 : t === 'a' ? .9 : .42) * (hash(p, 5) < .5 ? -1 : 1) });
}
/** 소행성: 꼭짓점을 행성마다 다르게 안팎으로 밀어 낸 울퉁불퉁한 다면체 */
function roughMesh(p) {
  const b = icosphere(1), v = b.v.map((q, i) => { const k = .72 + .45 * hash(p, i + 100); return [q[0] * k, q[1] * k * .85, q[2] * k]; });
  return { v, f: b.f, c: b.c };
}
const CLOUD = [255, 255, 255, 0, .42];

/** 가스행성 고리: 기울어진 띠 두 겹. front=false 는 본체 뒤쪽 절반 */
function gasRing(p, R, M, front) {
  const h = p.hue;
  drawBand(M, p.x, p.y, R * 1.32, R * 1.62, 48, front, (i, a, l) => hsl(h + (i % 2 ? 6 : -4), 60, 50 + 30 * l, front ? .78 : .5));
  drawBand(M, p.x, p.y, R * 1.68, R * 1.86, 48, front, (i, a, l) => hsl(h + 20, 70, 62 + 26 * l, front ? .55 : .32));
}

export function drawPlanet2(p) {
  if (p.dead) { drawPlanet(p); return; }
  const s = G.ship, cur = s.mode === 'orb' && s.p === p, cr = capOf(p), T = G.T, h = p.hue, t = p.t;
  const sc = easeOut(p.born) * (1 + .12 * Math.sin(p.sq * PI * 2) * p.sq), R = p.R * sc, x = p.x, y = p.y;
  // 포획 범위: 점선 + 지금 도는 행성은 안쪽이 살짝 차오른다
  g.setLineDash([5, 7]); g.lineDashOffset = -T * 14; g.lineWidth = t === 'm' ? 2 : 1.5;
  g.strokeStyle = hsl(h, 85, 70, (cur ? .55 : p.seen ? .16 : .34) + p.pulse * .4); circle(x, y, cr); g.stroke(); g.setLineDash([]);
  { // 포획 링 위를 도는 세 개의 쐐기 표식
    const ta = (cur ? .85 : p.seen ? .25 : .55) + p.pulse * .4, ro = T * (cur ? .9 : .3) + p.ph;
    g.fillStyle = hsl(h, 90, 78, ta);
    for (let k = 0; k < 3; k++) {
      const a = ro + k * TAU / 3, ca = Math.cos(a), sa = Math.sin(a), w = 3.5, d = 6;
      g.beginPath(); g.moveTo(x + ca * (cr - d), y + sa * (cr - d)); g.lineTo(x + ca * cr - sa * w, y + sa * cr + ca * w); g.lineTo(x + ca * (cr + 3), y + sa * (cr + 3)); g.lineTo(x + ca * cr + sa * w, y + sa * cr - ca * w); g.closePath(); g.fill();
    }
  }
  if (cur) { const f = g.createRadialGradient(x, y, R, x, y, cr); f.addColorStop(0, hsl(h, 90, 65, 0)); f.addColorStop(1, hsl(h, 90, 65, .1)); g.fillStyle = f; circle(x, y, cr); g.fill(); }
  if (R < 2) return;                    // 막 생겨나는 중
  // 빛무리 + 대기 테두리
  const gl = g.createRadialGradient(x, y, R * .6, x, y, R * 2.1);
  gl.addColorStop(0, hsl(h, 90, 60, (t === 'm' ? .2 : .32) + p.pulse * .4)); gl.addColorStop(1, hsl(h, 90, 60, 0)); g.fillStyle = gl; circle(x, y, R * 2.1); g.fill();
  if (t !== 'a') {
    const at = g.createRadialGradient(x, y, R * .86, x, y, R * 1.25);
    at.addColorStop(0, hsl(h, 90, 75, 0)); at.addColorStop(.42, hsl(h, 90, 72, t === 'r' ? .55 : t === 'm' ? .2 : .42)); at.addColorStop(1, hsl(h, 90, 70, 0));
    g.globalCompositeOperation = 'lighter'; g.fillStyle = at; circle(x, y, R * 1.25); g.fill(); g.globalCompositeOperation = 'source-over';
  }
  if (OPS_PLANET_TYPES.includes(t)) { drawOpsPlanet(p, R); return; }   // 블랙쉽 전용 행성은 본체를 따로 그린다
  const G3 = geo(p), M = rotMat(T * G3.sp + p.ph, G3.tilt, G3.lean);
  const RM = rotMat(0, G3.tilt * .6 - .3, .38);   // 고리는 자전하지 않는다
  if (t === 'g') gasRing(p, R, RM, false);
  // 본체: 면마다 빛을 받는 로우폴리 구. 적색왜성은 스스로 빛나서 어두운 면이 거의 없다
  if (t !== 'a') { g.fillStyle = hsl(h, 50, t === 'r' ? 30 : 8); circle(x, y, R * .995); g.fill(); }   // 면 경계선이 될 바탕
  drawMesh(G3.mesh, M, x, y, R, i => G3.cols[i], { sort: t === 'a', amb: t === 'r' ? .55 : .22, rim: t === 'r' ? .2 : .5 });
  if (G3.clouds) { // 구름층: 본체보다 조금 크고 조금 빠르게 돈다
    const CM = rotMat(T * G3.sp * 1.6 + p.ph * 2, G3.tilt, G3.lean);
    drawMesh(G3.mesh, CM, x, y, R * 1.045, i => G3.clouds[i] ? CLOUD : null, { amb: .35, rim: .2 });
  }
  if (t === 'a') { // 균열: 떠나면 부서진다는 표시
    g.strokeStyle = 'rgba(255,235,200,.6)'; g.lineWidth = 1.2; g.beginPath();
    g.moveTo(x - R * .5, y - R * .3); g.lineTo(x, y + R * .05); g.lineTo(x + R * .45, y - R * .35); g.moveTo(x, y + R * .05); g.lineTo(x + R * .1, y + R * .6); g.stroke();
  } else { // 빛 쪽 가장자리의 얇은 대기 테두리
    g.strokeStyle = hsl(h, 90, 88, t === 'r' ? .3 : .5); g.lineWidth = Math.max(1, R * .04); g.beginPath(); g.arc(x, y, R * 1.01, PI * .95, PI * 1.6); g.stroke();
  }
  if (t === 'g') gasRing(p, R, RM, true);
  if (t === 'r') { // 코로나가 맥동한다
    const pl = .5 + .5 * Math.sin(T * 9 + p.ph), co = g.createRadialGradient(x, y, R, x, y, R * (1.7 + .25 * pl));
    co.addColorStop(0, 'rgba(255,120,90,' + (.3 + .2 * pl) + ')'); co.addColorStop(1, 'rgba(255,120,90,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = co; circle(x, y, R * 2); g.fill(); g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(255,120,90,' + (.35 + .3 * Math.sin(T * 9 + p.ph)) + ')'; g.lineWidth = 2; circle(x, y, R + 4 + 2 * Math.sin(T * 9 + p.ph)); g.stroke();
  }
}
