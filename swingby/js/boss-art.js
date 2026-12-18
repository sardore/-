/* 보스 몸체 그리기. 보스마다 실루엣과 표정이 다르다.
 * 좌표 원점은 보스 중심, R 은 충돌 반지름(몸통은 이 안에 그리고, 뿔·집게·광선 같은 장식은 밖으로 나가도 된다). */
import { G, g } from './state.js';
import { PI, TAU, kepler } from './util.js';
import { drawGen } from './boss-gen.js';
import { drawOpsBoss } from './ops-boss-art.js';
import { drawPolestar } from './draw-polar.js';
import { drawCapella, drawSheliak, drawRednova } from './boss-art-dance.js';
import { drawNgc6611, drawPillars } from './boss-art-eagle.js';
import { hsl } from './gfx.js';


/** 몸통 그라데이션을 채운다. path() 가 현재 경로를 만든다.
 *  왼쪽 위에서 빛을 받는 공: 바탕 그라데이션 → 그늘진 쪽(오른쪽 아래) 어둡게 → 가장자리 둘레의 얇은 빛 테 → 몸 색의 가는 윤곽 */
export function fillBody(R, col, path) {
  const bd = g.createRadialGradient(-R * .32, -R * .38, R * .05, -R * .08, -R * .1, R * 1.12);
  bd.addColorStop(0, col[0]); bd.addColorStop(.5, col[1]); bd.addColorStop(1, col[2]);
  g.fillStyle = bd; g.beginPath(); path(); g.fill();
  g.save(); g.clip();
  const sh = g.createLinearGradient(-R * .7, -R * .7, R, R);   // 그늘
  sh.addColorStop(0, 'rgba(0,0,20,0)'); sh.addColorStop(.55, 'rgba(0,0,20,0)'); sh.addColorStop(1, 'rgba(0,0,20,.38)');
  g.fillStyle = sh; g.fillRect(-R * 1.6, -R * 1.6, R * 3.2, R * 3.2);
  g.globalCompositeOperation = 'lighter';   // 가장자리 빛 테(빛을 받는 쪽이 더 밝다)
  const rim = g.createRadialGradient(R * .12, R * .14, R * .7, 0, 0, R * 1.04);
  rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(.8, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(255,255,255,.3)');
  g.fillStyle = rim; g.fillRect(-R * 1.6, -R * 1.6, R * 3.2, R * 3.2);
  g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = col[0]; g.globalAlpha = .45; g.lineWidth = 1.2; g.beginPath(); path(); g.stroke(); g.restore();
}
export const circle = R => () => g.arc(0, 0, R, 0, TAU);
/** hsl(...) 색을 밝게(윤기) */
const lighten = c => c.replace(/hsla?\((\S+?),\s*(\S+?)%,\s*(\S+?)%/, (m, a, b, l) => 'hsla(' + a + ',' + b + '%,' + Math.min(95, +l + 28) + '%');
/** 삼차 베지어 곡선 위의 점 f(t) */
export const bez = (a, b, c, d) => t => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
/** 끝으로 갈수록 가늘어지는 둥근 팔다리(뿔·집게·꼬리·촉수): 곡선 f(t) 를 따라 w0 → w1 굵기로, 어두운 테 · 몸 색 · 빛 받는 쪽 윤기 세 겹.
 *  col(t) 는 t(0 뿌리 → 1 끝)마다의 몸 색 */
export function limb(f, w0, w1, col, n = 22) {
  const P = []; for (let i = 0; i <= n; i++) P.push(f(i / n));
  const pass = (wk, c, dx, dy) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, w = (w0 + (w1 - w0) * t) * wk; if (w <= .2) continue; g.strokeStyle = c(t); g.lineWidth = w; g.beginPath(); g.moveTo(P[i][0] + dx, P[i][1] + dy); g.lineTo(P[i + 1][0] + dx, P[i + 1][1] + dy); g.stroke(); } };
  g.save(); g.lineCap = 'round';
  pass(1.25, () => '#120810', 0, 0);   // 테(조각이 겹쳐도 얼룩지지 않게 세 겹 모두 불투명)
  pass(1, col, 0, 0);                  // 몸
  const hw = Math.max(w0, w1); pass(.3, t => lighten(col(t)), -hw * .14, -hw * .16);   // 윤기
  g.restore();
}

/* 표면 무늬: 쌀알 같은 대류 세포 · 밝은 백반 · 작은 흑점을 회색으로 그린 띠(가로로 이어지는 한 바퀴). 몸 색 위에 overlay 로 얹어 색은 보스마다 그대로 두고 결만 준다 */
const TW = 512, TH = 160, TEX = [], SPH = {};
function granTex(k) {
  if (TEX[k]) return TEX[k];
  const c = document.createElement('canvas'); c.width = TW * 2; c.height = TH; const x = c.getContext('2d');
  let sd = 9301 + k * 4973; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  x.fillStyle = '#808080'; x.fillRect(0, 0, TW, TH);
  const blob = (cx, cy, r, col, a, sx = 1) => { for (const ox of [-TW, 0, TW]) { const gr = x.createRadialGradient(cx + ox, cy, 0, cx + ox, cy, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); x.save(); x.translate(cx + ox, cy); x.scale(sx, 1); x.translate(-cx - ox, -cy); x.fillStyle = gr; x.fillRect(cx + ox - r, cy - r, r * 2, r * 2); x.restore(); } };
  for (let i = 0; i < 26; i++) blob(rn() * TW, rn() * TH, 26 + rn() * 30, 'rgba(40,40,40,A)', .22, 1.6);   // 큰 대류 무늬(어두운 골)
  for (let i = 0; i < 420; i++) blob(rn() * TW, rn() * TH, 4 + rn() * 7, 'rgba(225,225,225,A)', .32);       // 쌀알 세포
  for (let i = 0; i < 14; i++) blob(rn() * TW, TH * (.15 + rn() * .7), 10 + rn() * 14, 'rgba(255,255,255,A)', .4, 2.2);   // 백반
  for (let i = 0; i < 4; i++) { const cx = rn() * TW, cy = TH * (.3 + rn() * .4), r = 3 + rn() * 4; blob(cx, cy, r * 2.4, 'rgba(50,50,50,A)', .45); blob(cx, cy, r, 'rgba(10,10,10,A)', .7); }   // 흑점(반그림자 + 본그림자)
  x.drawImage(c, 0, 0, TW, TH, TW, 0, TW, TH);   // 한 바퀴를 두 번 이어 두어 감아 돌릴 때 끊기지 않게
  return (TEX[k] = c);
}
/** 표면: 몸통 안쪽에서 천천히 자전하는 별의 결. 띠를 공에 감듯 가장자리로 갈수록 좁혀 그린다(세로 띠 조각마다 경도 → 띠 가로 자리).
 *  cells 가 클수록 빨리 돈다. 끝으로 가장자리를 어둡게(주연 감광) 해 공처럼 보이게 한다 */
export function surface(R, h, cells = 6, clip = circle(R)) {
  const tex = granTex(((h % 360) + 360) % 360 % 5), N = 16, off = ((G.T * (.06 + cells * .015) / TAU * TW) % TW + TW) % TW;
  g.save(); g.beginPath(); clip(); g.clip();
  const S = SPH.c || (SPH.c = document.createElement('canvas')), sx = S.getContext('2d'), Z = 256;   // 공에 감은 결을 먼저 한 장으로 만든 뒤 한 번만 얹는다(조각 이음매가 겹쳐 줄이 생기지 않게)
  if (S.width !== Z) { S.width = S.height = Z; }
  sx.clearRect(0, 0, Z, Z);
  for (let i = 0; i < N; i++) {
    const xa = -1 + 2 * i / N, xb = xa + 2 / N, la = Math.asin(Math.max(-1, xa)), lb = Math.asin(Math.min(1, xb));
    const ua = TW / 2 + off + la / TAU * TW, ub = TW / 2 + off + lb / TAU * TW;   // 앞쪽 반 바퀴만 보인다
    sx.drawImage(tex, ua - TW / 2, 0, Math.max(.5, ub - ua), TH, (xa + 1) / 2 * Z - .5, 0, (xb - xa) / 2 * Z + 1, Z);
  }
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = .62; g.drawImage(S, -R, -R * 1.05, R * 2, R * 2.1);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const lm = g.createRadialGradient(-R * .1, -R * .12, R * .45, 0, 0, R * 1.02);   // 주연 감광
  lm.addColorStop(0, 'rgba(0,0,10,0)'); lm.addColorStop(.75, 'rgba(0,0,10,.12)'); lm.addColorStop(1, 'rgba(0,0,10,.42)');
  g.fillStyle = lm; g.fillRect(-R * 1.6, -R * 1.6, R * 3.2, R * 3.2);
  g.globalCompositeOperation = 'lighter';   // 빛을 받는 쪽의 부드러운 광택
  const sp = g.createRadialGradient(-R * .36, -R * .42, 0, -R * .36, -R * .42, R * .55);
  sp.addColorStop(0, hsl(h + 20, 100, 92, .32)); sp.addColorStop(1, hsl(h, 100, 80, 0));
  g.fillStyle = sp; g.fillRect(-R, -R, R * 2, R * 2);
  g.restore();
}

/* ---------- 표정 ---------- */
const eye = (x, y, rx, ry, rot, h) => {
  g.fillStyle = 'rgba(20,0,0,.55)'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill();
  g.fillStyle = hsl(h + 30, 100, 80, .9); g.beginPath(); g.ellipse(x, y, rx * .42, ry * .5, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - rx * .22, y - ry * .3, Math.min(rx, ry) * .2, 0, TAU); g.fill();   // 눈빛
};
const FACE = {
  /** 화난 두 눈 */
  angry(R, h) { for (const s of [-1, 1]) eye(s * R * .34, -R * .12, R * .17, R * .1, s * .35, h); },
  /** 큰 외눈. 세로 동공 */
  cyclops(R, h) {
    const x = 0, y = -R * .05, w = R * .46, hh = R * .3;
    const gl = g.createRadialGradient(x, y, 0, x, y, w * 1.5); gl.addColorStop(0, hsl(h, 100, 70, .5)); gl.addColorStop(1, hsl(h, 100, 60, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, w * 1.5, 0, TAU); g.fill();
    g.fillStyle = 'rgba(25,4,0,.7)'; g.beginPath(); g.ellipse(x, y, w, hh, 0, 0, TAU); g.fill();
    g.fillStyle = hsl(h + 18, 100, 62, .95); g.beginPath(); g.ellipse(x, y, w * .72, hh * .78, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a0400'; g.beginPath(); g.ellipse(x, y, w * .13, hh * .72, 0, 0, TAU); g.fill();
  },
  /** 눈 세 개 */
  tri(R, h) { eye(0, -R * .3, R * .15, R * .1, 0, h); for (const s of [-1, 1]) eye(s * R * .38, R * .04, R * .14, R * .09, s * .5, h); },
  /** 가로로 빛나는 바이저 */
  visor(R, h) {
    const w = R * .62, y = -R * .06;
    g.fillStyle = 'rgba(0,10,30,.6)'; g.beginPath(); g.moveTo(-w, y); g.lineTo(-w * .8, y - R * .13); g.lineTo(w * .8, y - R * .13); g.lineTo(w, y); g.lineTo(w * .8, y + R * .1); g.lineTo(-w * .8, y + R * .1); g.closePath(); g.fill();
    const vg = g.createLinearGradient(-w, 0, w, 0); vg.addColorStop(0, hsl(h, 100, 70, 0)); vg.addColorStop(.25, hsl(h, 100, 85, .95)); vg.addColorStop(.5, '#ffffff'); vg.addColorStop(.75, hsl(h, 100, 85, .95)); vg.addColorStop(1, hsl(h, 100, 70, 0));
    g.save(); g.shadowColor = hsl(h, 100, 75); g.shadowBlur = R * .25; g.fillStyle = vg; g.beginPath(); g.ellipse(0, y - R * .01, w * .78, R * .045, 0, 0, TAU); g.fill(); g.restore();   // 빛줄기: 가운데가 하얗고 양끝은 스러진다
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(-w * .7, y - R * .11); g.lineTo(w * .2, y - R * .11); g.lineTo(w * .05, y - R * .07); g.lineTo(-w * .74, y - R * .07); g.closePath(); g.fill();   // 유리 윗면 반사
  },
  /** 반짝이는 별 모양 눈 */
  spark(R, h) {
    for (const s of [-1, 1]) {
      const x = s * R * .32, y = -R * .1, r = R * .16 * (1 + .12 * Math.sin(G.T * 5));
      g.fillStyle = hsl(h, 100, 92, .95); g.beginPath();
      g.moveTo(x, y - r); g.lineTo(x + r * .28, y - r * .28); g.lineTo(x + r, y); g.lineTo(x + r * .28, y + r * .28);
      g.lineTo(x, y + r); g.lineTo(x - r * .28, y + r * .28); g.lineTo(x - r, y); g.lineTo(x - r * .28, y - r * .28); g.closePath(); g.fill();
    }
  },
  /** 각진 사선 눈 */
  angular(R, h) {
    for (const s of [-1, 1]) {
      g.fillStyle = 'rgba(0,8,30,.65)'; g.beginPath(); g.moveTo(s * R * .12, -R * .18); g.lineTo(s * R * .6, -R * .3); g.lineTo(s * R * .5, R * .02); g.lineTo(s * R * .16, -R * .02); g.closePath(); g.fill();
      g.fillStyle = hsl(h, 100, 86, .95); g.beginPath(); g.moveTo(s * R * .2, -R * .14); g.lineTo(s * R * .48, -R * .22); g.lineTo(s * R * .42, -R * .06); g.closePath(); g.fill();
    }
  },
  /** 나선 홍채 외눈 */
  swirl(R, h) {
    const r = R * .34, t = G.T;
    g.fillStyle = 'rgba(30,10,0,.6)'; g.beginPath(); g.arc(0, -R * .04, r, 0, TAU); g.fill();
    g.strokeStyle = hsl(h + 10, 100, 80, .95); g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.4 + t * 2.2, rr = r * .12 + r * .8 * i / 40; i ? g.lineTo(Math.cos(a) * rr, -R * .04 + Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, -R * .04 + Math.sin(a) * rr); }
    g.stroke();
  },
  /** 크기가 다른 비대칭 눈 */
  uneven(R, h) { eye(-R * .3, -R * .14, R * .2, R * .13, -.3, h); eye(R * .36, -R * .02, R * .1, R * .06, .4, h); },
  /** 세로로 길게 째진 두 눈 */
  slit(R, h) { for (const s of [-1, 1]) eye(s * R * .3, -R * .1, R * .07, R * .22, s * .12, h); }
};
export const face = (name, R, h, state) => { if (state !== 'intro') FACE[name](R, h); };

/* ---------- 보스별 몸 ---------- */
const ART = {
  /** 태양(튜토리얼 보스): 눈부신 원반, 일렁이는 코로나와 홍염, 천천히 흐르는 흑점. 표정은 없다 */
  sun(b, R, h) {
    const T = G.T;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { // 코로나 광선
      const a = i / 16 * TAU + T * .16, L = R * (1.5 + .22 * Math.sin(T * 2.1 + i * 1.7)), w = .1 + .03 * Math.sin(T * 3 + i);
      const gr = g.createLinearGradient(Math.cos(a) * R * .9, Math.sin(a) * R * .9, Math.cos(a) * L, Math.sin(a) * L);
      gr.addColorStop(0, 'rgba(255,214,110,.55)'); gr.addColorStop(1, 'rgba(255,150,40,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(Math.cos(a - w) * R * .9, Math.sin(a - w) * R * .9); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + w) * R * .9, Math.sin(a + w) * R * .9); g.closePath(); g.fill();
    }
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { // 홍염: 가장자리에서 솟았다 가라앉는 불꽃 고리
      const a = i * 1.7 + T * .22, k = .5 + .5 * Math.sin(T * 1.3 + i * 2.1), r0 = R * .98, r1 = R * (1.12 + .24 * k);
      g.strokeStyle = 'rgba(255,120,40,' + (.35 + .3 * k) + ')'; g.lineWidth = 3 + 2 * k;
      g.beginPath(); g.arc(Math.cos(a) * (r0 + r1) / 2 * .98, Math.sin(a) * (r0 + r1) / 2 * .98, R * (.2 + .12 * k), a + PI * .55, a + PI * 1.45); g.stroke();
    }
    g.restore();
    fillBody(R, b.d.col, circle(R));
    surface(R, h, 9);
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();   // 흑점
    for (const [x, y, r, sp] of [[-.35, -.2, .13, .6], [.28, .3, .1, -.5], [.05, -.52, .08, .8]]) {
      const a = T * .12 * sp, cx = Math.cos(a) * (x * R) - Math.sin(a) * (y * R), cy = Math.sin(a) * (x * R) + Math.cos(a) * (y * R);
      g.fillStyle = 'rgba(120,40,0,.55)'; g.beginPath(); g.ellipse(cx, cy, R * r, R * r * .8, a, 0, TAU); g.fill();
      g.fillStyle = 'rgba(60,15,0,.5)'; g.beginPath(); g.ellipse(cx, cy, R * r * .55, R * r * .45, a, 0, TAU); g.fill();
    }
    g.restore();
  },
  /** 프록시마: 작고 둥근 붉은 별. 사방으로 뻗은 짧은 광선, 가끔 길게 튀는 플레어 */
  dwarf(b, R, h) {
    const t = G.T;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + t * .25, L = R * (1.18 + .2 * Math.sin(t * 2.2 + i * 1.9) + (i % 5 === 0 ? .28 * Math.max(0, Math.sin(t * 3 + i)) : 0));
      g.strokeStyle = hsl(h, 100, 70, .55); g.lineWidth = 4; g.beginPath(); g.moveTo(Math.cos(a) * R * .96, Math.sin(a) * R * .96); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 6); face('angry', R, h, b.state);
  },

  /** 시리우스: 뾰족한 4각 별 몸. 중심의 밝은 핵에 바이저, 십자 회절 광선, 곁을 도는 동반성 */
  spike(b, R, h) {
    const t = G.T, star = () => {
      for (let i = 0; i <= 64; i++) {
        const a = i / 64 * TAU, r = R * (.64 + .36 * Math.pow(Math.abs(Math.cos(2 * (a - t * .15))), 2));
        i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
    };
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4 + t * .15, L = R * (3 + .3 * Math.sin(t * 2 + i));
      const lg = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); lg.addColorStop(0, 'rgba(255,255,255,.9)'); lg.addColorStop(1, 'rgba(160,220,255,0)');
      g.strokeStyle = lg; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke();
    }
    fillBody(R, b.d.col, star); surface(R, h, 4, star);
    { const cg = g.createRadialGradient(0, 0, 0, 0, 0, R * .62); cg.addColorStop(0, 'rgba(255,255,255,.7)'); cg.addColorStop(.5, hsl(h, 100, 90, .3)); cg.addColorStop(1, hsl(h, 100, 80, 0)); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = cg; g.beginPath(); g.arc(0, 0, R * .62, 0, TAU); g.fill(); g.restore(); }   // 핵의 빛
    face('visor', R, h, b.state);
    const ca = t * 1.3; g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(ca) * R * 1.9, Math.sin(ca) * R * .95, 5, 0, TAU); g.fill();
  },

  /** 베가: 빠른 자전으로 납작해진 몸, 밝은 적도대, 극에서 뿜는 제트, 파편 고리 */
  ring(b, R, h) {
    const squash = () => g.ellipse(0, 0, R, R * .8, -.3, 0, TAU);
    g.save(); g.rotate(-.3);
    for (const sg of [-1, 1]) {
      const jl = g.createLinearGradient(0, 0, 0, sg * R * 2.1); jl.addColorStop(0, hsl(h, 100, 85, .7)); jl.addColorStop(1, hsl(h, 100, 70, 0));
      g.fillStyle = jl; g.beginPath(); g.moveTo(-R * .16, sg * R * .7); g.lineTo(R * .16, sg * R * .7); g.lineTo(0, sg * R * 2.1); g.closePath(); g.fill();
    }
    g.restore();
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(-.3); g.strokeStyle = 'rgba(190,215,255,' + (.5 - i * .1) + ')'; g.lineWidth = 3 - i * .6; g.beginPath(); g.ellipse(0, 0, R * (1.6 + i * .24), R * (.4 + i * .06), 0, PI, TAU); g.stroke(); g.restore(); }
    fillBody(R, b.d.col, squash); surface(R, h, 12, squash);
    g.save(); g.beginPath(); squash(); g.clip(); g.rotate(-.3);
    const band = g.createLinearGradient(0, -R * .3, 0, R * .3); band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(.5, 'rgba(255,255,255,.55)'); band.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = band; g.fillRect(-R, -R * .3, R * 2, R * .6); g.restore();
    face('slit', R, h, b.state);
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(-.3); g.strokeStyle = 'rgba(190,215,255,' + (.6 - i * .12) + ')'; g.lineWidth = 3 - i * .6; g.beginPath(); g.ellipse(0, 0, R * (1.6 + i * .24), R * (.4 + i * .06), 0, 0, PI); g.stroke(); g.restore(); }
  },

  /** 알데바란: 황소. 굽은 두 뿔과 이글거리는 외눈 */
  bull(b, R, h) {
    g.lineCap = 'round';
    for (const s of [-1, 1]) {   // 뿌리는 몸 색, 끝으로 갈수록 상아색. 마디 결을 몇 줄 두른다
      const f = bez([s * R * .55, -R * .6], [s * R * 1.5, -R * .8], [s * R * 2.1, -R * .85], [s * R * 1.95, -R * 1.5]);
      limb(f, R * .3, R * .05, t => hsl(h + 10 + t * 20, 70 - t * 30, 40 + t * 48));
      g.strokeStyle = 'rgba(60,30,10,.35)'; g.lineWidth = 1.2;
      for (let i = 1; i < 5; i++) { const t = i * .16, [x, y] = f(t), [x2, y2] = f(t + .02), w = R * (.3 - .25 * t) * .5, nx = -(y2 - y), ny = x2 - x, l = Math.hypot(nx, ny) || 1; g.beginPath(); g.moveTo(x + nx / l * w, y + ny / l * w); g.lineTo(x - nx / l * w, y - ny / l * w); g.stroke(); }
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 7); face('cyclops', R, h, b.state);
  },

  /** 안타레스: 전갈. 두 집게와 머리 위로 휘어 감긴 독침 꼬리, 세 개의 눈 */
  pulse(b, R, h) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const wob = Math.sin(G.T * 2.2) * .1;
    const shell = t => hsl(h, 75, 26 + t * 16);
    for (const s of [-1, 1]) { // 집게: 팔 → 굵은 집게손 → 벌렸다 오므리는 두 손가락
      const arm = bez([s * R * .8, R * .25], [s * R * 1.7, R * (.5 + wob)], [s * R * 2.05, -R * .1], [s * R * 1.6, -R * .62]);
      limb(arm, R * .26, R * .2, shell);
      const [ex, ey] = arm(1), [px, py] = arm(.94), a = Math.atan2(ey - py, ex - px), op = .32 + .16 * Math.sin(G.T * 2.6 + s);
      limb(bez([ex - Math.cos(a) * R * .12, ey - Math.sin(a) * R * .12], [ex, ey], [ex, ey], [ex + Math.cos(a) * R * .14, ey + Math.sin(a) * R * .14]), R * .36, R * .3, () => hsl(h, 75, 36), 6);   // 집게손
      for (const k of [-1, 1]) {
        const b0 = a + k * op, L = R * .62;
        limb(bez([ex, ey], [ex + Math.cos(b0) * L * .5, ey + Math.sin(b0) * L * .5], [ex + Math.cos(b0 - k * .5) * L, ey + Math.sin(b0 - k * .5) * L], [ex + Math.cos(b0 - k * 1.1) * L * 1.05, ey + Math.sin(b0 - k * 1.1) * L * 1.05]), R * .2, R * .03, t => hsl(h, 75, 34 + t * 30), 12);
      }
    }
    const tail = bez([0, -R * .85], [-R * .55, -R * 1.8], [R * 1.25, -R * 1.95 + wob * R], [R * .95, -R * 1.3]);   // 꼬리: 마디가 굵었다 가늘어지고 끝에 독침
    limb(tail, R * .24, R * .13, shell);
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 1; i < 7; i++) { const [x, y] = tail(i / 7); g.beginPath(); g.arc(x, y, R * (.12 - i * .007), 0, TAU); g.fill(); }
    const [tx, ty] = tail(1), [qx, qy] = tail(.95), ta = Math.atan2(ty - qy, tx - qx);
    limb(bez([tx, ty], [tx + Math.cos(ta) * R * .25, ty + Math.sin(ta) * R * .25], [tx + Math.cos(ta + 1) * R * .38, ty + Math.sin(ta + 1) * R * .38], [tx + Math.cos(ta + 1.9) * R * .42, ty + Math.sin(ta + 1.9) * R * .42]), R * .14, R * .01, t => hsl(h + 25 * t, 90, 45 + t * 40), 12);
    fillBody(R, b.d.col, circle(R)); surface(R, h, 6); face('tri', R, h, b.state);
  },

  /** 베텔게우스: 일그러진 덩어리. 갈라진 틈의 불빛, 흩어지는 껍질 조각, 한쪽으로 뿜는 분출 */
  super(b, R, h) {
    const t = G.T, lump = () => {
      for (let i = 0; i <= 48; i++) {
        const a = i / 48 * TAU, r = R * (1 + .09 * Math.sin(a * 3 + t * 1.6) + .06 * Math.sin(a * 5 - t * 2.3) + .05 * Math.sin(a * 2 + 1));
        i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
    };
    const pl = g.createRadialGradient(R * .6, -R * .6, R * .2, R * 1.5, -R * 1.5, R * 1.6); pl.addColorStop(0, hsl(h + 10, 100, 65, .55)); pl.addColorStop(1, hsl(h, 100, 55, 0));
    g.fillStyle = pl; g.beginPath(); g.arc(R * 1.5, -R * 1.5, R * 1.7, 0, TAU); g.fill();
    for (let i = 0; i < 7; i++) { // 껍질 조각
      const a = i * TAU / 7 + t * .25, r = R * (1.55 + .15 * Math.sin(t * 1.3 + i)); g.strokeStyle = hsl(h, 90, 60, .55); g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, r, a, a + .22); g.stroke();
    }
    fillBody(R, b.d.col, lump); surface(R, h, 7, lump);
    g.save(); g.beginPath(); lump(); g.clip(); g.strokeStyle = hsl(h + 25, 100, 70, .8); g.lineWidth = 2; g.lineCap = 'round'; // 갈라진 틈
    const cr = [[-.7, .2, -.2, -.1, .3, .25, .75, -.05], [-.3, -.75, -.1, -.35, -.35, 0, -.15, .55], [.1, .7, .35, .35, .6, .2, .85, .4]];
    for (const c of cr) { g.beginPath(); g.moveTo(c[0] * R, c[1] * R); g.lineTo(c[2] * R, c[3] * R); g.lineTo(c[4] * R, c[5] * R); g.lineTo(c[6] * R, c[7] * R); g.stroke(); }
    g.restore(); face('uneven', R, h, b.state);
  },

  /** 아크투루스: 소용돌이 몸. 회전하는 나선 팔과 최면 같은 눈 */
  swirl(b, R, h) {
    const t = G.T; g.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      for (let i = 0; i <= 36; i++) {
        const f = i / 36, a = k * PI / 2 + t * .6 + f * 3.4, r = R * (.9 + f * 1.15);
        i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.strokeStyle = hsl(h + 6, 100, 68, .55); g.lineWidth = 7; g.stroke(); g.strokeStyle = hsl(h, 100, 85, .5); g.lineWidth = 2.5; g.stroke();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 7); face('swirl', R, h, b.state);
  },

  /** 폴라리스: 나침반 별. 북쪽 광선이 가장 길고 두 동반성이 궤도를 돈다 */
  twin(b, R, h) {
    const t = G.T;
    for (let i = 0; i < 4; i++) { // 북(i=0)이 가장 길다
      const a = -PI / 2 + i * PI / 2, L = R * (i === 0 ? 3.1 : 2.1) * (1 + .05 * Math.sin(t * 3 + i)), wd = R * .17, ux = Math.cos(a), uy = Math.sin(a);
      const lg = g.createLinearGradient(0, 0, ux * L, uy * L); lg.addColorStop(0, 'rgba(255,255,255,.95)'); lg.addColorStop(1, hsl(h, 100, 75, 0));
      g.fillStyle = lg; g.beginPath(); g.moveTo(-uy * wd, ux * wd); g.lineTo(ux * L, uy * L); g.lineTo(uy * wd, -ux * wd); g.closePath(); g.fill();
    }
    for (let i = 0; i < 2; i++) {
      const rx = R * (1.9 + i * .7), ry = rx * .45, a = t * (1.7 - i * .5) + i * 2.4, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      g.strokeStyle = 'rgba(255,245,170,.22)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke();
      const cg = g.createRadialGradient(x, y, 0, x, y, R * .4); cg.addColorStop(0, 'rgba(255,255,255,.95)'); cg.addColorStop(.35, hsl(h + 8, 100, 75, .7)); cg.addColorStop(1, hsl(h, 100, 60, 0));
      g.fillStyle = cg; g.beginPath(); g.arc(x, y, R * .4, 0, TAU); g.fill();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 5); face('spark', R, h, b.state);
  },

  /** 북극성(북극성 항구): 별의 일주 궤적 · 천측 고리 · 북쪽이 가장 긴 빛살 · 두 동반성(draw-polar.js) */
  polestar: drawPolestar,
  /** 쌍성의 춤(6B): 카펠라(두 별) · 셸리악 · V1309 전갈자리(boss-art-dance.js) */
  capella: drawCapella, sheliak: drawSheliak, rednova: drawRednova,
  ngc6611: drawNgc6611, pillars: drawPillars,   // 독수리 성운(boss-art-eagle.js)

  /** 리겔: 푸른 결정. 육각 몸통과 꼭짓점에서 뻗는 여섯 광선 */
  hex(b, R, h) {
    const t = G.T, poly = (r, rot) => () => { for (let i = 0; i < 6; i++) { const a = rot + i * PI / 3; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
    for (let i = 0; i < 6; i++) {
      const a = -PI / 2 + i * PI / 3 + t * .1, L = R * (2.7 + .25 * Math.sin(t * 2 + i)), ux = Math.cos(a), uy = Math.sin(a), wd = R * .12;
      const lg = g.createLinearGradient(0, 0, ux * L, uy * L); lg.addColorStop(0, 'rgba(255,255,255,.9)'); lg.addColorStop(1, hsl(h, 100, 78, 0));
      g.fillStyle = lg; g.beginPath(); g.moveTo(-uy * wd, ux * wd); g.lineTo(ux * L, uy * L); g.lineTo(uy * wd, -ux * wd); g.closePath(); g.fill();
    }
    fillBody(R, b.d.col, poly(R, -PI / 2));
    g.save(); g.beginPath(); poly(R, -PI / 2)(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.5; // 결정 면
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = -PI / 2 + i * PI / 3; g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.stroke();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); poly(R * .55, -PI / 2)(); g.fill(); g.restore();
    face('angular', R, h, b.state);
  },

  /** 에타 카리나: 위아래로 부풀어 오른 쌍엽 성운 사이의 불안정한 핵 */
  eta(b, R, h) {
    const t = G.T;
    for (const sg of [-1, 1]) {
      const cy = sg * R * (1.85 + .08 * Math.sin(t * 1.4)), lg = g.createRadialGradient(0, cy, R * .1, 0, cy, R * 1.2);
      lg.addColorStop(0, hsl(h + 14, 100, 72, .6)); lg.addColorStop(1, hsl(h, 100, 55, 0));
      g.fillStyle = lg; g.beginPath(); g.ellipse(0, cy, R * .82, R * 1.15, 0, 0, TAU); g.fill();
      g.strokeStyle = hsl(h + 14, 100, 78, .35); g.lineWidth = 2; // 엽을 감싼 필라멘트
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * R * .1, sg * R * .9); g.quadraticCurveTo(i * R * .5, sg * R * 1.7, i * R * .22, sg * R * 2.6); g.stroke(); }
    }
    const rock = () => {
      for (let i = 0; i <= 40; i++) {
        const a = i / 40 * TAU, r = R * (1 + .07 * Math.sin(a * 3 + t * 1.6) + .05 * Math.sin(a * 5 - t * 2.3));
        i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
    };
    fillBody(R, b.d.col, rock); surface(R, h, 6, rock);
    g.strokeStyle = hsl(h + 20, 100, 78, .6); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, R * 1.5, R * .22, 0, 0, TAU); g.stroke(); // 적도 먼지 띠
    face('cyclops', R, h, b.state);
  },

  /** 포식성 그롬(독 행성 지대): 촉수를 늘어뜨린 녹색 괴수 행성. 눈 셋과 이빨 가득한 큰 입 */
  devour(b, R, h) {
    const t = G.T, sh = G.ship;
    for (let i = 0; i < 9; i++) { // 둘레에서 꿈틀대는 촉수
      const a = i / 9 * TAU + .35, w = Math.sin(t * 2.4 + i * 1.7) * R * .24, L = R * (.55 + .14 * (i % 3)), ca = Math.cos(a), sa = Math.sin(a);
      const ex = ca * (R + L) - sa * w * .7, ey = sa * (R + L) + ca * w * .7;
      g.strokeStyle = hsl(h, 70, 30); g.lineWidth = R * .15; g.beginPath(); g.moveTo(ca * R * .85, sa * R * .85); g.quadraticCurveTo(ca * (R + L * .55) - sa * w, sa * (R + L * .55) + ca * w, ex, ey); g.stroke();
      g.fillStyle = hsl(h + 25, 80, 62, .9); g.beginPath(); g.arc(ex, ey, R * .07, 0, TAU); g.fill();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 7);
    for (let i = 0; i < 6; i++) { // 표면의 혹
      const a = i * 1.1 + .4, r = R * (.62 + .2 * ((i * 5) % 3) / 3);
      g.fillStyle = hsl(h + 20, 60, 30, .55); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r * .9 + R * .1, R * (.06 + (i % 2) * .03), 0, TAU); g.fill();
    }
    const open = b.state === 'intro' ? .3 : .55 + .3 * Math.sin(t * 2.2) + (b.cast > 0 ? .25 : 0), mw = R * .72, mh = R * .46 * Math.min(1, open), my = R * .3;
    g.fillStyle = '#18040c'; g.beginPath(); g.ellipse(0, my, mw, mh, 0, 0, TAU); g.fill();
    g.fillStyle = hsl(335, 70, 46); g.beginPath(); g.ellipse(0, my + mh * .4, mw * .5, mh * .55, 0, 0, PI); g.fill();
    g.fillStyle = '#f2f6dc'; g.strokeStyle = '#223014'; g.lineWidth = 1;
    for (let i = 0; i < 7; i++) { const x = (i - 3) * mw * .29, tw = mw * .1; for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(x - tw, my + sg * mh * .86); g.lineTo(x, my + sg * (mh * .86 - Math.min(mh * .9, R * .26))); g.lineTo(x + tw, my + sg * mh * .86); g.closePath(); g.fill(); g.stroke(); } }
    for (const [ex, ey, er] of [[-R * .4, -R * .38, R * .17], [0, -R * .56, R * .21], [R * .4, -R * .38, R * .17]]) { // 눈 셋: 기체를 쫓는다
      const dx = sh.x - b.x - ex, dy = sh.y - b.y - ey, d = Math.hypot(dx, dy) || 1, k = er * .32;
      g.fillStyle = '#f2ffe0'; g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill(); g.strokeStyle = hsl(h, 80, 14); g.lineWidth = 2; g.stroke();
      g.fillStyle = hsl(h + 70, 90, 52); g.beginPath(); g.arc(ex + dx / d * k, ey + dy / d * k, er * .58, 0, TAU); g.fill();
      g.fillStyle = '#10051a'; g.beginPath(); g.arc(ex + dx / d * k, ey + dy / d * k, er * .3, 0, TAU); g.fill();
    }
  },

  /* ---------- 스테이지 보스: 표정은 보스마다 하나씩, 흰자 없는 단순한 선·점으로 ---------- */

  /** 알비레오: 큰 금빛 별 곁을 작은 푸른 별이 돈다. 금빛 별은 웃는 눈(^ ^), 푸른 별은 동그란 점 눈 */
  double(b, R, h) {
    const t = G.T, a = t * .9, bx = Math.cos(a) * R * 1.55, by = Math.sin(a) * R * .5, br = R * .42, front = Math.sin(a) > 0;
    const blue = () => {
      const gl = g.createRadialGradient(bx, by, 0, bx, by, br * 2.2); gl.addColorStop(0, 'rgba(150,200,255,.55)'); gl.addColorStop(1, 'rgba(90,140,255,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(bx, by, br * 2.2, 0, TAU); g.fill();
      const bd = g.createRadialGradient(bx - br * .3, by - br * .35, br * .1, bx, by, br); bd.addColorStop(0, '#ffffff'); bd.addColorStop(.55, '#8ec0ff'); bd.addColorStop(1, '#2a58c8');
      g.fillStyle = bd; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
      if (b.state !== 'intro') { g.fillStyle = '#0c1a48'; for (const sg of [-1, 1]) { g.beginPath(); g.arc(bx + sg * br * .32, by - br * .05, br * .12, 0, TAU); g.fill(); } }
    };
    g.strokeStyle = 'rgba(255,230,160,.2)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, R * 1.55, R * .5, 0, 0, TAU); g.stroke();
    if (!front) blue();
    fillBody(R, b.d.col, circle(R)); surface(R, h, 5);
    if (b.state !== 'intro') {
      g.strokeStyle = '#5a2c00'; g.lineWidth = R * .07; g.lineCap = 'round';
      for (const sg of [-1, 1]) { g.beginPath(); g.arc(sg * R * .3, -R * .02, R * .13, PI * 1.15, PI * 1.85); g.stroke(); }
      g.fillStyle = 'rgba(255,120,80,.35)'; for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(sg * R * .5, R * .22, R * .12, R * .07, 0, 0, TAU); g.fill(); }
    }
    if (front) blue();
  },

  /** 미라: 둥근 장밋빛 별이 위쪽으로 길게 흩날리는 혜성 꼬리를 끈다. 몸이 천천히 부풀었다 줄고, 졸린 반달 눈 */
  mira(b, R, h) {
    const t = G.T, pul = 1 + .05 * Math.sin(t * 1.6), r = R * pul;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { // 꼬리: 오른쪽 위로 휘어 흩어진다
      const off = (i - 2) * .16, L = R * (3.2 + .4 * Math.sin(t * 1.3 + i)), sway = Math.sin(t * .9 + i) * R * .25;
      const lg = g.createLinearGradient(0, 0, R * 1.4, -L); lg.addColorStop(0, hsl(h, 100, 72, .5 - Math.abs(off))); lg.addColorStop(1, hsl(h + 20, 100, 70, 0));
      g.strokeStyle = lg; g.lineWidth = R * (.5 - Math.abs(off) * .9);
      g.beginPath(); g.moveTo(off * R * 1.6, -R * .3); g.quadraticCurveTo(R * .3 + off * R + sway, -L * .5, R * 1.4 + off * R * 2, -L); g.stroke();
    }
    g.restore();
    fillBody(r, b.d.col, circle(r)); surface(r, h, 5);
    if (b.state !== 'intro') {
      g.fillStyle = '#4a0a1e';
      for (const sg of [-1, 1]) { g.beginPath(); g.arc(sg * r * .3, -r * .06, r * .13, 0, PI); g.closePath(); g.fill(); }
      g.strokeStyle = '#4a0a1e'; g.lineWidth = r * .05; g.beginPath(); g.arc(0, r * .2, r * .08, .2, PI - .2); g.stroke();
    }
  },

  /** 데네브: 새하얀 별이 양옆으로 깃털 같은 빛의 날개를 펼친다. 날개는 천천히 오르내린다. 작고 둥근 점 눈과 작은 부리 */
  swan(b, R, h) {
    const t = G.T, flap = Math.sin(t * 1.4) * .14;
    for (const sg of [-1, 1]) for (let i = 0; i < 6; i++) {
      const a = -PI / 2 + sg * (PI * .34 + i * .19 + flap), L = R * (2.5 - i * .22);
      const ux = Math.cos(a), uy = Math.sin(a), wd = R * .2;
      const lg = g.createLinearGradient(0, 0, ux * L, uy * L); lg.addColorStop(0, 'rgba(255,255,255,.75)'); lg.addColorStop(1, hsl(h, 100, 82, 0));
      g.fillStyle = lg; g.beginPath(); g.moveTo(-uy * wd * .4, ux * wd * .4); g.quadraticCurveTo(ux * L * .6 - uy * wd, uy * L * .6 + ux * wd, ux * L, uy * L); g.lineTo(uy * wd * .4, -ux * wd * .4); g.closePath(); g.fill();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 4);
    if (b.state !== 'intro') {
      g.fillStyle = '#10304a'; for (const sg of [-1, 1]) { g.beginPath(); g.arc(sg * R * .26, -R * .12, R * .085, 0, TAU); g.fill(); }
      g.fillStyle = '#ffb04a'; g.beginPath(); g.moveTo(-R * .09, R * .04); g.lineTo(R * .09, R * .04); g.lineTo(0, R * .17); g.closePath(); g.fill();
    }
  },

  /** 알골: 푸른 흰 별 앞을 어두운 짝별이 지나가며 별빛을 가린다. 한쪽 눈은 감고 한쪽 눈은 뜬 윙크 */
  eclipse(b, R, h) {
    const t = G.T, a = t * .7, cx = Math.cos(a) * R * 1.25, cy = Math.sin(a) * R * .28, cr = R * .55, front = Math.sin(a) > 0;
    const dark = () => {
      const dg = g.createRadialGradient(cx - cr * .3, cy - cr * .3, cr * .1, cx, cy, cr); dg.addColorStop(0, '#3a3450'); dg.addColorStop(1, '#0c0a18');
      g.fillStyle = dg; g.beginPath(); g.arc(cx, cy, cr, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(200,210,255,.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, cr, -PI * .9, -PI * .2); g.stroke();
    };
    if (!front) dark();
    fillBody(R, b.d.col, circle(R)); surface(R, h, 5);
    if (front) { // 짝별이 앞을 지날 때 그만큼 어두워진다
      const k = Math.max(0, 1 - Math.abs(cx) / (R * 1.1));
      g.fillStyle = 'rgba(10,12,40,' + (.45 * k) + ')'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    }
    if (b.state !== 'intro') {
      g.fillStyle = '#141c5a'; g.beginPath(); g.ellipse(-R * .3, -R * .1, R * .1, R * .13, 0, 0, TAU); g.fill();
      g.strokeStyle = '#141c5a'; g.lineWidth = R * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(R * .18, -R * .1); g.lineTo(R * .42, -R * .1); g.stroke();
    }
    if (front) dark();
  },

  /** 북쪽왕관자리 R: 노란 별 둘레를 몽글몽글한 그을음 구름이 맴돈다. 콜록이는 동그란 입, > < 로 질끈 감은 눈 */
  soot(b, R, h) {
    const t = G.T;
    const puff = (x, y, r, a) => { g.fillStyle = 'rgba(70,64,52,' + a + ')'; for (const [dx, dy, k] of [[0, 0, 1], [-.7, .2, .7], [.7, .25, .75], [.1, -.55, .65]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, r * k, 0, TAU); g.fill(); } };
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .3, d = R * (1.35 + .12 * Math.sin(t + i)); puff(Math.cos(a) * d, Math.sin(a) * d * .8, R * .26, .7); }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 5);
    puff(R * .55, R * .55, R * .2, .55);   // 몸에 묻은 그을음
    if (b.state !== 'intro') {
      g.strokeStyle = '#4a3a00'; g.lineWidth = R * .07; g.lineCap = 'round';
      for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * R * .42, -R * .26); g.lineTo(sg * R * .24, -R * .14); g.lineTo(sg * R * .42, -R * .02); g.stroke(); }
      const m = .6 + .4 * Math.abs(Math.sin(t * 3));
      g.fillStyle = '#4a3a00'; g.beginPath(); g.ellipse(0, R * .24, R * .1, R * .1 * m, 0, 0, TAU); g.fill();
    }
  },

  /** WR 104: 뜨거운 보랏빛 별에서 주황 먼지 알갱이들이 바람개비 모양 나선으로 풀려 나간다. 일자로 다문 진지한 눈 */
  pinwheel(b, R, h) {
    const t = G.T;
    for (let i = 0; i < 70; i++) { // 먼지 나선: 점이 바깥으로 갈수록 커지고 흐려진다
      const f = i / 70, a = -t * .8 + f * TAU * 1.6, r = R * (1.05 + f * 1.6), s = R * (.05 + f * .09);
      g.fillStyle = 'rgba(255,' + (150 + f * 60 | 0) + ',90,' + (.85 - f * .6) + ')'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, TAU); g.fill();
      g.beginPath(); g.arc(Math.cos(a + PI) * r, Math.sin(a + PI) * r, s * .8, 0, TAU); g.fill();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 9);
    if (b.state !== 'intro') {
      g.fillStyle = '#2a0a5a'; for (const sg of [-1, 1]) g.fillRect(sg * R * .3 - R * .14, -R * .14, R * .28, R * .09);
    }
  },

  /** 가넷 별: 팔각으로 깎은 석류석. 면마다 밝기가 다르고 꼭짓점에서 반짝임이 돈다. 마름모 눈 */
  garnet(b, R, h) {
    const t = G.T, oct = r => () => { for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
    fillBody(R, b.d.col, oct(R));
    g.save(); g.beginPath(); oct(R)(); g.clip();
    for (let i = 0; i < 8; i++) { // 바깥 면: 빛이 도는 쪽이 밝다
      const a0 = PI / 8 + i * PI / 4, a1 = a0 + PI / 4, k = .5 + .5 * Math.cos((a0 + PI / 8) - t * .8);
      g.fillStyle = 'rgba(255,' + (180 + 60 * k | 0) + ',' + (200 + 40 * k | 0) + ',' + (.05 + .3 * k) + ')';
      g.beginPath(); g.moveTo(Math.cos(a0) * R, Math.sin(a0) * R); g.lineTo(Math.cos(a1) * R, Math.sin(a1) * R); g.lineTo(Math.cos(a1) * R * .55, Math.sin(a1) * R * .55); g.lineTo(Math.cos(a0) * R * .55, Math.sin(a0) * R * .55); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(255,220,230,.35)'; g.lineWidth = 1.5; g.beginPath(); oct(R * .55)(); g.stroke();
    g.restore();
    for (let i = 0; i < 2; i++) { // 꼭짓점 반짝임
      const a = PI / 8 + ((t * 1.2 + i * 4) | 0) % 8 * PI / 4, x = Math.cos(a) * R, y = Math.sin(a) * R, k = 1 - (t * 1.2 + i * 4) % 1, r = R * .35 * k;
      g.fillStyle = 'rgba(255,255,255,' + (.9 * k) + ')'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .2, y); g.lineTo(x, y + r); g.lineTo(x - r * .2, y); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y + r * .2); g.lineTo(x + r, y); g.lineTo(x, y - r * .2); g.closePath(); g.fill();
    }
    if (b.state !== 'intro') {
      g.fillStyle = '#3a0010'; for (const sg of [-1, 1]) { const x = sg * R * .28, y = -R * .08, w = R * .09, hh = R * .14; g.beginPath(); g.moveTo(x, y - hh); g.lineTo(x + w, y); g.lineTo(x, y + hh); g.lineTo(x - w, y); g.closePath(); g.fill(); }
    }
  },

  /** 플레이아데스: 푸른 성운 안개 속에 작은 별 여섯이 둘러서 있고, 가운데 가장 큰 별이 웃는다 */
  cluster(b, R, h) {
    const t = G.T;
    const neb = g.createRadialGradient(0, 0, R * .2, 0, 0, R * 2.1); neb.addColorStop(0, hsl(h, 100, 75, .35)); neb.addColorStop(1, hsl(h, 100, 60, 0));
    g.fillStyle = neb; g.beginPath(); g.arc(0, 0, R * 2.1, 0, TAU); g.fill();
    const mini = (x, y, r) => {
      const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.4); gl.addColorStop(0, 'rgba(255,255,255,.9)'); gl.addColorStop(.3, hsl(h, 100, 80, .5)); gl.addColorStop(1, hsl(h, 100, 70, 0));
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - r * 2, y); g.lineTo(x + r * 2, y); g.moveTo(x, y - r * 2); g.lineTo(x, y + r * 2); g.stroke();
    };
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .25, d = R * (1.45 + .12 * Math.sin(t * 1.5 + i * 2)); mini(Math.cos(a) * d, Math.sin(a) * d * .85, R * (.12 + (i % 3) * .03)); }
    const r = R * .72;
    fillBody(r, b.d.col, circle(r)); surface(r, h, 6);
    if (b.state !== 'intro') {
      g.strokeStyle = '#0a1e5a'; g.lineWidth = r * .08; g.lineCap = 'round';
      for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * r * .3, -r * .22); g.lineTo(sg * r * .3, -r * .02); g.stroke(); }
      g.beginPath(); g.arc(0, r * .15, r * .18, .3, PI - .3); g.stroke();
    }
  },

  /** 스피카: 서로 당겨 달걀처럼 늘어난 푸른 별 두 개가 붙어 돈다. 각자 가로로 긴 타원 눈 */
  egg(b, R, h) {
    const t = G.T, a = t * .6, d = R * .62, rx = R * .62, ry = R * .54;
    g.strokeStyle = hsl(h, 100, 85, .3); g.lineWidth = R * .12; g.beginPath(); g.moveTo(Math.cos(a) * d * .3, Math.sin(a) * d * .3); g.lineTo(-Math.cos(a) * d * .3, -Math.sin(a) * d * .3); g.stroke();
    for (const sg of [1, -1]) {
      const x = sg * Math.cos(a) * d, y = sg * Math.sin(a) * d * .55, rot = a + (sg < 0 ? PI : 0), sc = sg > 0 ? 1 : .82;
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc);
      const shape = () => { for (let i = 0; i <= 40; i++) { const th = i / 40 * TAU, c = Math.cos(th), px = rx * c * (c > 0 ? 1.08 : .95), py = ry * Math.sin(th) * (1 - .12 * c); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); };   // 짝 쪽(+x)으로 갸름해진 달걀(양 끝 모두 둥글다)
      fillBody(R * .66, sg > 0 ? b.d.col : ['#ffffff', '#c8d8ff', '#5a70d0'], shape);
      surface(R * .66, h, 5, shape);
      g.restore();
      if (b.state !== 'intro') { g.fillStyle = '#0e1a5a'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x + e * R * .17 * sc, y - R * .06 * sc, R * .08 * sc, R * .045 * sc, 0, 0, TAU); g.fill(); } }
    }
  },

  /** 게 펄서: 작고 단단한 청록 핵에서 두 줄기 빛이 등대처럼 돌고, 둘레엔 초신성 잔해의 실 같은 필라멘트가 엉켜 있다. 가는 일자 눈 */
  pulsar(b, R, h) {
    const t = G.T;
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { // 잔해 필라멘트
      const a0 = i / 9 * TAU + .3, r0 = R * (1.5 + (i % 3) * .25);
      g.strokeStyle = 'hsla(' + (i % 2 ? 20 : 190) + ',100%,70%,.35)'; g.lineWidth = 2;
      g.beginPath(); g.arc(Math.cos(a0) * R * .3, Math.sin(a0) * R * .3, r0, a0 + Math.sin(t * .5 + i) * .1, a0 + .9 + Math.sin(t * .5 + i) * .1); g.stroke();
    }
    const a = t * 3.2;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const sg of [0, PI]) { // 등대 빛
      const ux = Math.cos(a + sg), uy = Math.sin(a + sg), L = R * 3.4, wd = R * .55;
      const lg = g.createLinearGradient(0, 0, ux * L, uy * L); lg.addColorStop(0, hsl(h, 100, 90, .85)); lg.addColorStop(1, hsl(h, 100, 70, 0));
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.lineTo(ux * L - uy * wd, uy * L + ux * wd); g.lineTo(ux * L + uy * wd, uy * L - ux * wd); g.closePath(); g.fill();
    }
    g.restore();
    const r = R * (.82 + .06 * Math.max(0, Math.sin(t * 12)));
    fillBody(r, b.d.col, circle(r)); surface(r, h, 12);
    if (b.state !== 'intro') { g.fillStyle = '#033a3a'; for (const sg of [-1, 1]) g.fillRect(sg * r * .3 - r * .15, -r * .1, r * .3, r * .07); }
  },

  /** 시그너스 X-1: 커다란 푸른 초거성의 가스가 곁의 작은 블랙홀 원반으로 나선을 그리며 흘러 들어간다. 걱정스러운 팔자 눈썹과 점 눈 */
  feeder(b, R, h) {
    const t = G.T, hx = R * 1.75, hy = R * .55;
    g.save(); g.translate(hx, hy); // 블랙홀과 강착 원반
    for (let i = 0; i < 3; i++) { g.strokeStyle = 'hsla(' + (30 - i * 8) + ',100%,' + (75 - i * 10) + '%,' + (.8 - i * .2) + ')'; g.lineWidth = 4 - i; g.beginPath(); g.ellipse(0, 0, R * (.55 + i * .14), R * (.17 + i * .05), -.25, 0, TAU); g.stroke(); }
    g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, R * .24, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,220,160,.9)'; g.lineWidth = 1.5; g.stroke();
    g.restore();
    g.lineCap = 'round';
    for (let k = 0; k < 14; k++) { // 흘러 들어가는 가스 알갱이
      const f = ((k / 14 + t * .25) % 1), x = R * .8 + (hx - R * .8) * f + Math.cos(f * TAU * 1.5) * R * .25 * (1 - f), y = -R * .1 + (hy + R * .1) * f + Math.sin(f * TAU * 1.5) * R * .2 * (1 - f);
      g.fillStyle = 'hsla(' + (h - f * 170) + ',100%,75%,' + (.85 - f * .4) + ')'; g.beginPath(); g.arc(x, y, R * (.1 - f * .06), 0, TAU); g.fill();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 4);
    if (b.state !== 'intro') {
      g.strokeStyle = '#0a1a50'; g.lineWidth = R * .055;
      for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * R * .16, -R * .32); g.lineTo(sg * R * .44, -R * .24); g.stroke(); }
      g.fillStyle = '#0a1a50'; for (const sg of [-1, 1]) { g.beginPath(); g.arc(sg * R * .3, -R * .1, R * .075, 0, TAU); g.fill(); }
      g.beginPath(); g.ellipse(0, R * .2, R * .06, R * .045, 0, 0, TAU); g.fill();
    }
  },

  /** 마그네타: 작고 무거운 자홍 별. 양 극에서 자기력선 고리들이 크게 휘어 나오고 그 위를 전하가 달린다. 치켜 올라간 눈썹과 작은 점 눈 */
  magnetar(b, R, h) {
    const t = G.T;
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) { // 쌍극 자기력선: 위 극에서 나와 아래 극으로
      const w = R * (1.1 + i * .55), path = () => { g.beginPath(); g.moveTo(0, -R * .85); g.bezierCurveTo(sg * w * 1.35, -R * (1.4 + i * .3), sg * w * 1.35, R * (1.4 + i * .3), 0, R * .85); };
      g.strokeStyle = hsl(h, 100, 78, .7 - i * .12); g.lineWidth = 2.6; path(); g.stroke();
      const f = (t * .6 + i * .27 + (sg > 0 ? .5 : 0)) % 1, u = 1 - f;   // 전하 한 알
      const px = 3 * u * f * (u + f) * sg * w * 1.35, py = u * u * u * -R * .85 + 3 * u * u * f * -R * (1.4 + i * .3) + 3 * u * f * f * R * (1.4 + i * .3) + f * f * f * R * .85;
      g.fillStyle = hsl(h + 30, 100, 88, .9); g.beginPath(); g.arc(px, py, 2.6, 0, TAU); g.fill();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 10);
    if (Math.sin(t * 7) > .7) { g.strokeStyle = 'rgba(255,230,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-R * .5, -R * .6); g.lineTo(-R * .2, -R * .3); g.lineTo(-R * .35, -R * .1); g.lineTo(0, R * .2); g.stroke(); }   // 표면 균열 번개
    if (b.state !== 'intro') {
      g.strokeStyle = '#3a0050'; g.lineWidth = R * .07;
      for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * R * .14, -R * .2); g.lineTo(sg * R * .46, -R * .34); g.stroke(); }
      g.fillStyle = '#3a0050'; for (const sg of [-1, 1]) { g.beginPath(); g.arc(sg * R * .3, -R * .06, R * .08, 0, TAU); g.fill(); }
    }
  },

  /** 아로코스: 목으로 붙은 붉은 얼음덩이 둘(접촉 쌍성). 천천히 까딱이며 구르고, 분노하면 빙글빙글 돈다(b.roll: star-deep.js 분노가 돌린 각). 덩이마다 감은 듯한 아치 눈 하나 */
  snowman(b, R, h) {
    const t = G.T;
    const ro = (b.roll || 0) + Math.sin(t * .7) * .28, c = Math.cos(ro), s = Math.sin(ro);
    const L = [{ x: c * R * .3, y: s * R * .3, rx: R * .64, ry: R * .54 }, { x: -c * R * .58, y: -s * R * .58, rx: R * .44, ry: R * .38 }];
    const halo = g.createRadialGradient(0, 0, R * .5, 0, 0, R * 1.5); halo.addColorStop(0, 'rgba(200,230,255,.16)'); halo.addColorStop(1, 'rgba(200,230,255,0)');   // 서리 기운
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, R * 1.5, 0, TAU); g.fill();
    for (let i = 0; i < 10; i++) { const an = i * 2.4 + t * .3, d = R * (1.1 + .25 * Math.sin(t + i)); g.fillStyle = 'rgba(230,245,255,' + (.35 + .3 * Math.sin(t * 3 + i)) + ')'; g.fillRect(Math.cos(an) * d - 1, Math.sin(an) * d - 1, 2, 2); }   // 둘레에 떠도는 얼음 가루
    const lobe = q => () => g.ellipse(q.x, q.y, q.rx, q.ry, ro, 0, TAU);
    g.fillStyle = b.d.col[2]; g.beginPath(); g.ellipse(-c * R * .14, -s * R * .14, R * .22, R * .3, ro, 0, TAU); g.fill();   // 목
    for (const q of L.slice().reverse()) {
      fillBody(R, b.d.col, lobe(q));
      g.save(); g.beginPath(); lobe(q)(); g.clip();
      g.fillStyle = 'rgba(70,20,14,.35)';   // 크레이터
      for (let i = 0; i < 4; i++) { const an = ro + i * 1.7 + q.rx, d = q.rx * (.25 + .15 * i); g.beginPath(); g.ellipse(q.x + Math.cos(an) * d, q.y + Math.sin(an) * d * .8, q.rx * .14, q.rx * .1, an, 0, TAU); g.fill(); }
      const sh = g.createLinearGradient(q.x - c * q.rx, q.y - s * q.rx, q.x + c * q.rx, q.y + s * q.rx); sh.addColorStop(0, 'rgba(0,0,0,.25)'); sh.addColorStop(.5, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(q.x - q.rx, q.y - q.rx, q.rx * 2, q.rx * 2);
      g.restore();
      g.strokeStyle = 'rgba(220,240,255,.55)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(q.x, q.y, q.rx, q.ry, ro, PI * 1.05, PI * 1.75); g.stroke();   // 위쪽 서리 테
    }
    if (b.state !== 'intro') {   // 덩이마다 감은 듯 둥근 아치 눈 하나
      g.strokeStyle = '#2a0a06'; g.lineCap = 'round';
      for (const q of L) { const w = q.rx * .3; g.lineWidth = q.rx * .11; g.beginPath(); g.arc(q.x, q.y + w * .35, w, PI * 1.15, PI * 1.85); g.stroke(); }
    }
  },

  /** 고리 성운 M57: 하얀 왜성 둘레의 두꺼운 가스 고리. 안쪽은 청록, 바깥 테는 붉고 가는 필라멘트 결이 천천히 돈다. 작은 속 빈 고리 눈 */
  nebula(b, R, h) {
    const t = G.T, tilt = .84, r0 = R * .58, r1 = R * 1.08;
    const out = g.createRadialGradient(0, 0, r1 * .9, 0, 0, R * 1.6); out.addColorStop(0, 'rgba(255,90,80,.18)'); out.addColorStop(1, 'rgba(255,90,80,0)');   // 바깥 붉은 헤일로
    g.fillStyle = out; g.beginPath(); g.arc(0, 0, R * 1.6, 0, TAU); g.fill();
    g.save(); g.rotate(.35); g.scale(1, tilt);
    g.fillStyle = 'rgba(40,120,160,.22)'; g.beginPath(); g.arc(0, 0, r0, 0, TAU); g.fill();   // 가운데 옅은 푸른 공동
    g.globalCompositeOperation = 'lighter';
    const tor = g.createRadialGradient(0, 0, r0 * .9, 0, 0, r1);
    tor.addColorStop(0, 'rgba(80,255,220,0)'); tor.addColorStop(.2, 'rgba(90,255,220,.55)'); tor.addColorStop(.55, 'rgba(230,255,200,.45)'); tor.addColorStop(.82, 'rgba(255,110,90,.6)'); tor.addColorStop(1, 'rgba(255,80,80,0)');
    g.fillStyle = tor; g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, r0 * .9, 0, TAU, true); g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < 54; i++) {   // 필라멘트 결: 반지름 방향으로 짧게, 천천히 돈다
      const an = i / 54 * TAU + t * .05 + Math.sin(i * 7.3) * .05, a = .18 + .22 * (.5 + .5 * Math.sin(i * 3.7 + t * .8)), ri = r0 + (r1 - r0) * (.1 + .3 * ((i * .61) % 1)), ro = ri + (r1 - r0) * (.35 + .25 * ((i * .37) % 1));
      g.strokeStyle = i % 3 ? 'rgba(255,140,120,' + a + ')' : 'rgba(150,255,230,' + a + ')'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(Math.cos(an) * ri, Math.sin(an) * ri); g.lineTo(Math.cos(an + .02) * ro, Math.sin(an + .02) * ro); g.stroke();
    }
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(255,220,210,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r1 * .96, 0, TAU); g.stroke();
    g.restore();
    const rc = R * .4, pul = 1 + .05 * Math.sin(t * 4);   // 하얀 왜성
    const gl = g.createRadialGradient(0, 0, 0, 0, 0, rc * 2.2); gl.addColorStop(0, 'rgba(220,255,250,.6)'); gl.addColorStop(1, 'rgba(160,255,240,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, rc * 2.2, 0, TAU); g.fill();
    fillBody(rc * pul, b.d.col, circle(rc * pul)); surface(rc * pul, h, 6);
    if (b.state !== 'intro') { g.strokeStyle = '#0a3a36'; g.lineWidth = rc * .1; for (const sg of [-1, 1]) { g.beginPath(); g.arc(sg * rc * .36, -rc * .1, rc * .15, 0, TAU); g.stroke(); } }   // 속 빈 고리 눈
  },

  /** R136a1: 알려진 가장 무거운 푸른 별. 표면에서 바깥으로 쏟아지는 항성풍 줄기와 떨어져 나가는 껍질 고리. 바람에 찡그린 꺾쇠 눈 */
  blue(b, R, h) {
    const t = G.T;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < 2; i++) { const k = (t * .25 + i * .5) % 1; g.strokeStyle = hsl(h, 100, 80, .3 * (1 - k)); g.lineWidth = 3 * (1 - k) + 1; g.beginPath(); g.arc(0, 0, R * (1.05 + k * 1.3), 0, TAU); g.stroke(); }   // 떨어져 나가는 껍질
    for (let i = 0; i < 40; i++) {   // 항성풍 줄기
      const an = i / 40 * TAU + Math.sin(i * 12.9) * .08, k = (t * (.7 + .3 * ((i * .53) % 1)) + i * .37) % 1, r0 = R * (1 + k * 1.1), L = R * (.18 + .25 * (1 - k));
      g.strokeStyle = hsl(h - 10 + (i % 3) * 8, 100, 85, .5 * (1 - k)); g.lineWidth = 1.5 + (1 - k) * 1.5;
      g.beginPath(); g.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); g.lineTo(Math.cos(an) * (r0 + L), Math.sin(an) * (r0 + L)); g.stroke();
    }
    const co = g.createRadialGradient(0, 0, R * .8, 0, 0, R * 1.5); co.addColorStop(0, hsl(h, 100, 85, .45)); co.addColorStop(1, hsl(h, 100, 70, 0)); g.fillStyle = co; g.beginPath(); g.arc(0, 0, R * 1.5, 0, TAU); g.fill();
    g.restore();
    fillBody(R, b.d.col, circle(R)); surface(R, h, 8);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * .97, PI * 1.1, PI * 1.6); g.stroke();
    if (b.state !== 'intro') {
      g.strokeStyle = '#0a1a5a'; g.lineWidth = R * .07; g.lineJoin = 'round';
      for (const sg of [-1, 1]) { const x = sg * R * .3, y = -R * .1, w = R * .13; g.beginPath(); g.moveTo(x - sg * w, y - w * .9); g.lineTo(x + sg * w * .6, y); g.lineTo(x - sg * w, y + w * .9); g.stroke(); }   // 꺾쇠 눈 > <
      g.lineJoin = 'miter';
    }
  },

  /** GW170817: 서로를 빠르게 도는 두 중성자별. 둘 사이로 조석 물질이 늘어지고 둘레로 중력파 물결이 퍼진다. 세로 막대 눈.
   *  중력파 패턴 중에는 그 각(b.gwA)으로 돌고, 첫 분노(킬로노바, b.merged) 뒤에는 금빛 껍질을 두른 한 덩이가 된다 */
  merger(b, R, h) {
    const t = G.T;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const k = (t * .5 + i / 3) % 1; g.strokeStyle = hsl(h, 100, 80, .28 * (1 - k)); g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, R * (1 + k * 1.4), R * (.85 + k * 1.2), b.gwA || t * 2, 0, TAU); g.stroke(); }   // 중력파 물결
    g.restore();
    const bars = (x, y, r) => { if (b.state === 'intro') return; g.fillStyle = '#2a0a5a'; for (const sg of [-1, 1]) g.fillRect(x + sg * r * .32 - r * .07, y - r * .3, r * .14, r * .42); };
    if (b.merged) {
      const gl = g.createRadialGradient(0, 0, R * .4, 0, 0, R * 1.7); gl.addColorStop(0, 'rgba(255,210,90,.55)'); gl.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, R * 1.7, 0, TAU); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) { const an = i / 18 * TAU + t * .2, r0 = R * (1.05 + .1 * Math.sin(t * 3 + i)); g.fillStyle = 'rgba(255,220,120,' + (.4 + .3 * Math.sin(t * 5 + i)) + ')'; g.beginPath(); g.arc(Math.cos(an) * r0, Math.sin(an) * r0, R * .06, 0, TAU); g.fill(); }   // 금빛 r-과정 알갱이
      g.restore();
      fillBody(R * .8, b.d.col, circle(R * .8)); surface(R * .8, h, 12); bars(0, -R * .05, R * .8); return;
    }
    const a = b.gwA != null ? b.gwA : t * 2.4, d = R * .5, r = R * .44, c = Math.cos(a), s = Math.sin(a);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';   // 조석 다리: 두 별 사이로 늘어진 물질
    g.strokeStyle = hsl(h + 20, 100, 80, .45); g.lineWidth = r * .5; g.beginPath(); g.moveTo(c * d, s * d); g.quadraticCurveTo(-s * d * .6, c * d * .6, -c * d, -s * d); g.stroke();
    g.restore();
    for (const sg of [1, -1]) { g.save(); g.translate(sg * c * d, sg * s * d); fillBody(r, b.d.col, circle(r)); surface(r, h, 14); bars(0, 0, r); g.restore(); }
  },

  /** SN 1987A: 푸른 잔해 둘레의 세 고리. 적도 고리에는 충격파가 부딪혀 빛나는 진주(핫스폿)가 박혀 있고, 위아래로 옅은 바깥 고리 둘(모래시계). 마름모 눈 */
  sn87(b, R, h) {
    const t = G.T, tilt = -.28, ring = (y, rx, ry, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(0, y, rx, ry, tilt, 0, TAU); g.stroke(); };
    ring(-R * .62, R * 1.3, R * .36, 'rgba(255,120,160,.32)', 2); ring(R * .62, R * 1.3, R * .36, 'rgba(255,120,160,.32)', 2);   // 바깥 두 고리
    const beads = front => {   // 적도 고리의 진주: 뒤쪽 반은 잔해 뒤에, 앞쪽 반은 앞에
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const an = i / 26 * TAU + t * .15, ex = Math.cos(an) * R * 1.12, ey = Math.sin(an) * R * .4, x = ex * Math.cos(tilt) - ey * Math.sin(tilt), y = ex * Math.sin(tilt) + ey * Math.cos(tilt);
        if ((Math.sin(an) > 0) !== front) continue;
        const k = .55 + .45 * Math.sin(t * 3 + i * 1.7), r = R * (.06 + .03 * k);
        const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.6); gl.addColorStop(0, 'rgba(255,250,240,' + k + ')'); gl.addColorStop(.4, hsl(h, 100, 75, .7 * k)); gl.addColorStop(1, hsl(h, 100, 70, 0));
        g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.6, 0, TAU); g.fill();
      }
      g.restore();
    };
    ring(0, R * 1.12, R * .4, hsl(h, 80, 70, .35), 3); beads(false);
    const rc = R * .56, gl = g.createRadialGradient(0, 0, rc * .5, 0, 0, rc * 2); gl.addColorStop(0, 'rgba(160,200,255,.4)'); gl.addColorStop(1, 'rgba(160,200,255,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, rc * 2, 0, TAU); g.fill();
    fillBody(rc, ['#ffffff', '#b8d0ff', '#3a4ab8'], circle(rc)); surface(rc, 220, 8);
    if (b.state !== 'intro') { g.fillStyle = '#1a1050'; for (const sg of [-1, 1]) { const x = sg * rc * .34, y = -rc * .08, w = rc * .13; g.beginPath(); g.moveTo(x, y - w * 1.3); g.lineTo(x + w, y); g.lineTo(x, y + w * 1.3); g.lineTo(x - w, y); g.closePath(); g.fill(); } }   // 마름모 눈
    beads(true);
  },

  /** 궁수자리 A*: 은하 중심의 블랙홀. 검은 그림자 둘레로 한쪽이 더 밝은 주황 빛 고리(사건의 지평선 망원경 사진처럼)와 가는 광자 고리, 둘레를 S 별들이 길쭉한 타원으로 돈다. 그림자 위에 겹줄로 빛나는 눈 */
  sgra(b, R, h) {
    const t = G.T, sh = R * .62;
    for (let i = 0; i < 4; i++) {   // S 별(장식)
      const e = .7 + i * .05, a = R * (1.1 + i * .22), w = i * 1.6 + .4, M = t * (1.2 - i * .2) + i * 2, E = kepler(M, e), x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
      g.strokeStyle = 'rgba(255,220,180,.12)'; g.lineWidth = 1; g.save(); g.rotate(w); g.beginPath(); g.ellipse(-a * e, 0, a, a * Math.sqrt(1 - e * e), 0, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(255,250,235,.9)'; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); g.restore();
    }
    g.save(); g.globalCompositeOperation = 'lighter';
    const rot = t * .15;
    for (let i = 0; i < 48; i++) {   // 빛 고리: 아래 왼쪽이 밝다(도플러 빔), 덩어리가 깜빡이며 돈다
      const an = i / 48 * TAU + rot, bright = .55 + .45 * Math.cos(an - rot - 2.2), fl = .75 + .25 * Math.sin(t * 4 + i * 2.3);
      const x = Math.cos(an) * R * .86, y = Math.sin(an) * R * .86, gl = g.createRadialGradient(x, y, 0, x, y, R * .3);
      gl.addColorStop(0, hsl(h + 10 * bright, 100, 50 + 25 * bright, .32 * bright * fl)); gl.addColorStop(1, hsl(h, 100, 50, 0));
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, R * .3, 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(255,236,200,.85)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, sh * 1.06, 0, TAU); g.stroke();   // 광자 고리
    g.restore();
    g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, sh, 0, TAU); g.fill();
    if (b.state !== 'intro') {   // 겹줄 눈 = =
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = hsl(h + 10, 100, 70, .95); g.lineWidth = sh * .07; g.lineCap = 'round';
      for (const sg of [-1, 1]) for (const dy of [-1, 1]) { const x = sg * sh * .36, y = -sh * .12 + dy * sh * .07; g.beginPath(); g.moveTo(x - sh * .14, y); g.lineTo(x + sh * .14, y); g.stroke(); }
      g.restore();
    }
  }
};

/** 보스 몸을 그린다. 호출 전에 보스 중심으로 translate/scale 되어 있어야 한다 */
export function drawBossBody(b) {
  if (b.d.ship) { drawOpsBoss(b); return; }   // 블랙쉽 모드의 적 함선
  if (b.d.look) { drawGen(b); return; }   // 무한 모드 보스: 조합형 외형
  g.lineCap = 'round';
  (ART[b.d.kind] || ART.dwarf)(b, b.R, b.d.hue);
  g.lineCap = 'butt';
}
