/* 보스 몸체 그리기. 보스마다 실루엣과 표정이 다르다.
 * 좌표 원점은 보스 중심, R 은 충돌 반지름(몸통은 이 안에 그리고, 뿔·집게·광선 같은 장식은 밖으로 나가도 된다). */
import { G, g } from './state.js';
import { PI, TAU } from './util.js';
import { drawGen } from './boss-gen.js';
import { drawOpsBoss } from './ops-boss-art.js';
import { icosphere, rotMat, drawMesh, noise3, hslRgb } from './geo3d.js';
import { GFX } from './gfx.js';

const hsl = (h, s, l, a = 1) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')';

/** 몸통 그라데이션을 채운다. path() 가 현재 경로를 만든다 */
function fillBody(R, col, path) {
  const bd = g.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R);
  bd.addColorStop(0, col[0]); bd.addColorStop(.55, col[1]); bd.addColorStop(1, col[2]);
  g.fillStyle = bd; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
  g.beginPath(); path(); g.fill(); g.stroke();
}
const circle = R => () => g.arc(0, 0, R, 0, TAU);

/** 표면: 몸통 안쪽에 천천히 자전하는 다면체 별. 면마다 빛을 받아 은은하게 각이 지고, 몇 군데만 뜨겁게 빛난다. cells 가 클수록 빨리 돈다 */
const STAR_N = icosphere(2).c.map(([x, y, z]) => noise3(x, y, z, 1.7, .3));
function surface(R, h, cells = 6, clip = circle(R)) {
  g.save(); g.beginPath(); clip(); g.clip();
  const hot = [...hslRgb(h + 18, 100, 84), .6, .32], base = [...hslRgb(h + 6, 90, 70), 0, .22];
  if (GFX.v >= 2) drawMesh(icosphere(2), rotMat(G.T * (.06 + cells * .015), .4, .35), 0, 0, R * 1.03, i => STAR_N[i] > .45 ? hot : base, { amb: .25, rim: 0 });
  else for (let i = 0; i < cells; i++) { // 예전 렌더러(?gfx=1): 떠다니는 대류 얼룩
    const a = i * 2.1 + G.T * (.25 + i * .03), r = R * (.3 + .4 * ((i * 37) % 10) / 10);
    g.fillStyle = hsl(h + 14, 100, 78, .28); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r * .9, R * (.18 + .06 * (i % 3)), 0, TAU); g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(R * .35, R * .4, R * 1.05, 0, TAU); g.arc(0, 0, R, 0, TAU, true); g.fill();
  g.restore();
}

/* ---------- 표정 ---------- */
const eye = (x, y, rx, ry, rot, h) => {
  g.fillStyle = 'rgba(20,0,0,.55)'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill();
  g.fillStyle = hsl(h + 30, 100, 80, .9); g.beginPath(); g.ellipse(x, y, rx * .42, ry * .5, 0, 0, TAU); g.fill();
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
    g.fillStyle = hsl(h, 100, 88, .95); g.fillRect(-w * .72, y - R * .045, w * 1.44, R * .09);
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
const face = (name, R, h, state) => { if (state !== 'intro') FACE[name](R, h); };

/** 기체를 쳐다보는 눈알. 흰자·홍채 그라데이션·동공·반사광을 갖추고, open(0~1) 만큼 위아래 눈꺼풀이 열린다.
 * o: { iris 색상, rx/ry 비율, rot 기울기, slit 세로 동공, ring 홍채 무늬 수 } */
function eyeball(b, x, y, r, o = {}) {
  if (b.state === 'intro') return;
  const sh = G.ship, dx = sh ? sh.x - b.x - x : 0, dy = sh ? sh.y - b.y - y : 1, d = Math.hypot(dx, dy) || 1;
  const rx = r * (o.rx || 1), ry = r * (o.ry || 1), open = o.open == null ? 1 : o.open, ih = o.iris == null ? 40 : o.iris;
  g.save(); g.translate(x, y); g.rotate(o.rot || 0);
  g.beginPath(); g.ellipse(0, 0, rx, ry * Math.max(.06, open), 0, 0, TAU); g.save(); g.clip();
  const sc = g.createRadialGradient(-rx * .3, -ry * .3, 0, 0, 0, rx); sc.addColorStop(0, '#ffffff'); sc.addColorStop(1, '#c8cbd8');
  g.fillStyle = sc; g.fillRect(-rx, -ry, rx * 2, ry * 2);
  const k = Math.min(rx, ry) * .38, px = dx / d * k * Math.cos(o.rot || 0) + dy / d * k * Math.sin(o.rot || 0), py = dy / d * k * Math.cos(o.rot || 0) - dx / d * k * Math.sin(o.rot || 0), ir = Math.min(rx, ry) * .62;
  const ig = g.createRadialGradient(px, py, 0, px, py, ir); ig.addColorStop(0, hsl(ih + 20, 100, 72)); ig.addColorStop(.7, hsl(ih, 95, 48)); ig.addColorStop(1, hsl(ih - 10, 90, 22));
  g.fillStyle = ig; g.beginPath(); g.arc(px, py, ir, 0, TAU); g.fill();
  if (o.ring) { g.strokeStyle = hsl(ih + 30, 100, 80, .55); g.lineWidth = ir * .08; for (let i = 0; i < o.ring; i++) { const a = i / o.ring * TAU + G.T * .8; g.beginPath(); g.moveTo(px + Math.cos(a) * ir * .4, py + Math.sin(a) * ir * .4); g.lineTo(px + Math.cos(a) * ir * .9, py + Math.sin(a) * ir * .9); g.stroke(); } }
  g.fillStyle = '#0a0410'; g.beginPath(); if (o.slit) g.ellipse(px, py, ir * .16, ir * .78, 0, 0, TAU); else g.arc(px, py, ir * .42, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(px - ir * .3, py - ir * .35, ir * .2, 0, TAU); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(30,8,20,.75)'; g.lineWidth = Math.max(1.5, r * .12); g.beginPath(); g.ellipse(0, 0, rx, ry * Math.max(.06, open), 0, 0, TAU); g.stroke();
  g.restore();
}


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

  /* ---------- 새 항성 (추가 챕터용 시안) ---------- */
  /** 미라: 밝기가 오르내리는 변광성. 지나온 길에 혜성 같은 긴 꼬리를 남긴다 */
  mira(b, R, h) {
    const t = G.T, v = .5 + .5 * Math.sin(t * 1.1);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const w = R * (.95 - i * .12), L = R * (2.6 + i * .5 + .3 * Math.sin(t * 2 + i)), y0 = -R * .2;
      const gr = g.createLinearGradient(0, y0, 0, y0 - L); gr.addColorStop(0, hsl(h + i * 6, 100, 70, .32)); gr.addColorStop(1, hsl(h + 20, 100, 60, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * .7, y0 - L * .5, Math.sin(t + i) * R * .3, y0 - L); g.quadraticCurveTo(w * .7, y0 - L * .5, w, 0); g.closePath(); g.fill();
    }
    g.globalAlpha = .25 + .45 * v; const hl = g.createRadialGradient(0, 0, R * .8, 0, 0, R * 1.8); hl.addColorStop(0, hsl(h, 100, 70, .8)); hl.addColorStop(1, hsl(h, 100, 60, 0));
    g.fillStyle = hl; g.beginPath(); g.arc(0, 0, R * 1.8, 0, TAU); g.fill(); g.restore();
    fillBody(R, b.d.col, circle(R)); surface(R, h, 5);
    g.fillStyle = 'rgba(20,0,10,' + (.35 * (1 - v)) + ')'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();   // 어두워지는 주기
    for (const sg of [-1, 1]) eyeball(b, sg * R * .34, -R * .08, R * .22, { iris: 340, ry: .8, open: .15 + .85 * v, rot: sg * -.15 });   // 어두워지면 눈이 감긴다
  },
  /** 알타이르: 너무 빨리 돌아 납작해진 별. 적도를 따라 빛줄기가 미끄러지고, 얇은 원반이 몸을 가로지른다 */
  altair(b, R, h) {
    const t = G.T, ob = () => g.ellipse(0, 0, R * 1.18, R * .78, 0, 0, TAU);
    const disk = (from, to) => { for (let i = 0; i < 3; i++) { g.strokeStyle = hsl(h + 5, 100, 88 - i * 8, .7 - i * .18); g.lineWidth = 3.4 - i; g.beginPath(); g.ellipse(0, 0, R * (1.55 + i * .18), R * (.2 + i * .03), 0, from, to); g.stroke(); }
      g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const a = t * 3.2 + i * TAU / 6; if ((Math.sin(a) > 0) === (from === 0)) { g.globalAlpha = .9; g.beginPath(); g.ellipse(Math.cos(a) * R * 1.6, Math.sin(a) * R * .21, R * .09, R * .03, 0, 0, TAU); g.fill(); } } g.globalAlpha = 1; };
    disk(PI, TAU);   // 뒤쪽 원반
    fillBody(R, b.d.col, ob); surface(R, h, 14, ob);
    g.save(); g.beginPath(); ob(); g.clip();   // 적도를 따라 흐르는 빛줄기
    for (let i = 0; i < 7; i++) { const y = (i - 3) * R * .19, w = R * (1.3 - Math.abs(i - 3) * .22), x = ((t * 2.6 * (1 + (i % 2) * .4) + i * .37) % 2 - 1) * R * 1.6;
      const gr = g.createLinearGradient(x - w * .6, 0, x + w * .6, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - w * .6, y - R * .025, w * 1.2, R * .05); }
    g.restore();
    for (const sg of [-1, 1]) eyeball(b, sg * R * .4, -R * .14, R * .2, { iris: 30, rx: 1.35, ry: .62 });   // 납작하게 눌린 눈
    disk(0, PI);   // 앞쪽 원반
  },
  /** 카펠라: 서로 맞닿아 땅콩 모양으로 이어진 두 거성. 목 부분에서 물질이 흐른다 */
  capella(b, R, h) {
    const t = G.T, a = t * .5, d = R * .55, c = Math.cos(a), s = Math.sin(a);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) { const u = (t * .4 + i / 18) % 1, x = (u * 2 - 1) * d * c, y = (u * 2 - 1) * d * s, w = Math.sin(u * PI) * R * .35 * Math.sin(i * 2.7); g.fillStyle = hsl(h + 15, 100, 80, .5 * Math.sin(u * PI)); g.beginPath(); g.arc(x - s * w, y + c * w, R * .06, 0, TAU); g.fill(); }
    g.restore();
    g.save(); g.rotate(a); const nk = g.createLinearGradient(0, -R * .4, 0, R * .4); nk.addColorStop(0, b.d.col[2]); nk.addColorStop(.5, b.d.col[0]); nk.addColorStop(1, b.d.col[2]);
    g.fillStyle = nk; g.beginPath(); g.moveTo(-d, -R * .45); g.quadraticCurveTo(0, -R * .12, d, -R * .5); g.lineTo(d, R * .5); g.quadraticCurveTo(0, R * .12, -d, R * .45); g.closePath(); g.fill(); g.restore();   // 맞닿은 목
    for (const [k, r] of [[-1, R * .62], [1, R * .72]]) { g.save(); g.translate(k * c * d, k * s * d); fillBody(r, b.d.col, circle(r)); surface(r, h, 6); g.restore(); }
    eyeball(b, c * d, s * d, R * .3, { iris: 25, ring: 8 }); eyeball(b, -c * d, -s * d, R * .25, { iris: 200, ring: 8 });   // 두 별이 각자 다른 빛의 외눈으로 기체를 쫓는다
  },
  /** 데네브: 흰 초거성. 뒤로 커다란 빛의 왕관이 천천히 돌고 바깥 고리가 숨 쉰다 */
  deneb(b, R, h) {
    const t = G.T;
    g.save(); g.globalCompositeOperation = 'lighter'; g.rotate(t * .12);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, L = R * (i % 2 ? 1.7 : 2.3) * (1 + .06 * Math.sin(t * 2 + i));
      const gr = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); gr.addColorStop(.35, hsl(h, 80, 92, .6)); gr.addColorStop(1, hsl(h, 100, 80, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(Math.cos(a - .14) * R * .8, Math.sin(a - .14) * R * .8); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + .14) * R * .8, Math.sin(a + .14) * R * .8); g.closePath(); g.fill();
    }
    g.restore();
    for (let i = 0; i < 2; i++) { g.strokeStyle = hsl(h, 70, 90, .35 - i * .12); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * (1.35 + i * .3 + .06 * Math.sin(t * 1.5 + i)), 0, TAU); g.stroke(); }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 4);
    eyeball(b, 0, -R * .18, R * .24, { iris: 205, ry: 1.25, slit: true }); for (const sg of [-1, 1]) eyeball(b, sg * R * .45, -R * .02, R * .15, { iris: 205, ry: 1.2, slit: true, rot: sg * .25 });   // 왕관 아래 세 눈
  },
  /** 스피카: 서로를 끌어당겨 달걀처럼 늘어난 푸른 쌍성. 작은 짝별이 바짝 붙어 돈다 */
  spica(b, R, h) {
    const t = G.T, a = t * 1.4, ex = Math.cos(a), ey = Math.sin(a), egg = () => g.ellipse(0, 0, R, R * .82, a, 0, TAU);
    const cx = ex * R * 1.55, cy = ey * R * 1.55;
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = hsl(h, 100, 80, .35); g.lineWidth = R * .14; g.beginPath(); g.moveTo(ex * R * .9, ey * R * .9); g.lineTo(cx, cy); g.stroke(); g.restore();
    g.strokeStyle = hsl(h, 80, 85, .25); g.lineWidth = 1.5; g.setLineDash([4, 6]); g.beginPath(); g.arc(0, 0, R * 1.55, 0, TAU); g.stroke(); g.setLineDash([]);
    fillBody(R, b.d.col, egg); surface(R, h, 9, egg);
    for (const sg of [-1, 1]) eyeball(b, -ey * sg * R * .32, ex * sg * R * .32, R * .2, { iris: 220, rx: 1.4, ry: .75, rot: a });   // 짝별 쪽으로 늘어난 눈
    g.save(); g.translate(cx, cy); fillBody(R * .3, b.d.col, () => g.ellipse(0, 0, R * .3, R * .26, a, 0, TAU)); g.restore();
  },
  /** 게 펄서: 작고 단단한 중성자별. 등대처럼 도는 두 줄기 빛과 둘러싼 자기장 고리 */
  pulsar(b, R, h) {
    const t = G.T, a = t * 2.6;
    for (let i = 0; i < 3; i++) for (const sg of [-1, 1]) { g.strokeStyle = hsl(h, 90, 75, .35 - i * .08); g.lineWidth = 2; g.beginPath(); g.ellipse(sg * R * (.9 + i * .35), 0, R * (.9 + i * .35), R * (.5 + i * .25), 0, 0, TAU); g.stroke(); }
    g.save(); g.globalCompositeOperation = 'lighter'; g.rotate(a);
    for (const sg of [-1, 1]) { const gr = g.createLinearGradient(0, 0, 0, sg * R * 4); gr.addColorStop(0, hsl(h, 100, 92, .9)); gr.addColorStop(1, hsl(h, 100, 70, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(-R * .12, 0); g.lineTo(-R * .7, sg * R * 4); g.lineTo(R * .7, sg * R * 4); g.lineTo(R * .12, 0); g.closePath(); g.fill(); }
    g.restore();
    const r = R * .7, flick = .85 + .15 * Math.abs(Math.cos(a));
    fillBody(r * flick, b.d.col, circle(r)); surface(r, h, 16);
    eyeball(b, 0, 0, r * .5, { iris: 175, ring: 2 });   // 등대 렌즈 같은 외눈
  },
  /** 볼프-레이에: 바깥 껍질을 불어 날리는 별. 몸 둘레로 흩어지는 가스 덩어리 성운 */
  wolf(b, R, h) {
    const t = G.T;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 28; i++) {
      const u = (t * .12 + i * .37) % 1, a = i * 2.39, r = R * (1.1 + u * 1.6), s = R * (.18 + .2 * u);
      const gr = g.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, s);
      gr.addColorStop(0, hsl(h + (i % 3) * 25 - 20, 100, 72, .8 * (1 - u))); gr.addColorStop(1, hsl(h, 100, 60, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, TAU); g.fill();
    }
    g.restore();
    fillBody(R * .85, b.d.col, circle(R * .85)); surface(R * .85, h, 10);
    if (b.state !== 'intro') for (const sg of [-1, 1]) { eyeball(b, sg * R * .3, -R * .06, R * .18, { iris: 15, ry: .75, rot: sg * .3 });
      g.strokeStyle = hsl(h, 80, 18); g.lineWidth = R * .07; g.lineCap = 'round'; const w = Math.sin(t * 9 + sg) * R * .03; g.beginPath(); g.moveTo(sg * R * .1, -R * .26 + w); g.lineTo(sg * R * .5, -R * .4 - w); g.stroke(); }   // 바람에 치켜 올라간 눈썹
  },
  /** 힌드의 진홍별: 그을음 구름에 반쯤 가려진 짙은 탄소별. 구름 틈으로 붉은 빛이 샌다 */
  hind(b, R, h) {
    const t = G.T;
    fillBody(R, b.d.col, circle(R)); surface(R, h, 4);
    g.save(); g.beginPath(); g.arc(0, 0, R * 1.25, 0, TAU); g.clip();
    for (let i = 0; i < 7; i++) {
      const a = i * .9 + t * (.15 + i * .02), r = R * (.5 + .4 * ((i * 3) % 4) / 4), x = Math.cos(a) * r, y = Math.sin(a) * r * .8, s = R * (.35 + .1 * (i % 3));
      const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(18,4,8,.75)'); gr.addColorStop(1, 'rgba(18,4,8,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    }
    g.restore();
    const bl = Math.min(1, Math.abs(Math.sin(t * .7)) * 3);   // 그을음 틈으로 가끔 깜박이는 두 눈
    for (const sg of [-1, 1]) eyeball(b, sg * R * .3 + R * .08, -R * .05, R * .17, { iris: 0, rx: 1.3, ry: .55, open: bl, slit: true, rot: sg * -.2 });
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
    fillBody(R, b.d.col, star); if (GFX.v >= 2) surface(R, h, 4, star);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(0, 0, R * .5, 0, TAU); g.fill();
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
    fillBody(R, b.d.col, squash); if (GFX.v >= 2) surface(R, h, 12, squash);
    g.save(); g.beginPath(); squash(); g.clip(); g.rotate(-.3);
    const band = g.createLinearGradient(0, -R * .3, 0, R * .3); band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(.5, 'rgba(255,255,255,.55)'); band.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = band; g.fillRect(-R, -R * .3, R * 2, R * .6); g.restore();
    face('slit', R, h, b.state);
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(-.3); g.strokeStyle = 'rgba(190,215,255,' + (.6 - i * .12) + ')'; g.lineWidth = 3 - i * .6; g.beginPath(); g.ellipse(0, 0, R * (1.6 + i * .24), R * (.4 + i * .06), 0, 0, PI); g.stroke(); g.restore(); }
  },

  /** 알데바란: 황소. 굽은 두 뿔과 이글거리는 외눈 */
  bull(b, R, h) {
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const horn = () => { g.beginPath(); g.moveTo(s * R * .62, -R * .62); g.bezierCurveTo(s * R * 1.5, -R * .8, s * R * 2.1, -R * .85, s * R * 1.95, -R * 1.5); };
      g.strokeStyle = '#fff1c8'; g.lineWidth = R * .2; horn(); g.stroke();
      g.strokeStyle = hsl(h, 100, 55, .8); g.lineWidth = R * .08; horn(); g.stroke();
    }
    fillBody(R, b.d.col, circle(R)); surface(R, h, 7); face('cyclops', R, h, b.state);
  },

  /** 안타레스: 전갈. 두 집게와 머리 위로 휘어 감긴 독침 꼬리, 세 개의 눈 */
  pulse(b, R, h) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const wob = Math.sin(G.T * 2.2) * .1;
    for (const s of [-1, 1]) { // 집게
      g.strokeStyle = hsl(h, 80, 30); g.lineWidth = R * .26; g.beginPath(); g.moveTo(s * R * .85, R * .25);
      g.bezierCurveTo(s * R * 1.8, R * (.5 + wob), s * R * 2.1, -R * .3, s * R * 1.55, -R * .8); g.stroke();
      g.strokeStyle = hsl(h, 90, 50, .85); g.lineWidth = R * .1; g.stroke();
      g.fillStyle = hsl(h, 80, 40); g.beginPath(); g.moveTo(s * R * 1.5, -R * .55); g.lineTo(s * R * 1.1, -R * 1.05); g.lineTo(s * R * 1.8, -R * 1.0); g.closePath(); g.fill();
    }
    g.strokeStyle = hsl(h, 80, 30); g.lineWidth = R * .22; g.beginPath(); g.moveTo(0, -R * .9); // 꼬리
    g.bezierCurveTo(-R * .5, -R * 1.75, R * 1.2, -R * 1.9 + wob * R, R * .95, -R * 1.3); g.stroke();
    g.strokeStyle = hsl(h, 90, 50, .85); g.lineWidth = R * .08; g.stroke();
    g.fillStyle = '#ffd0b0'; g.beginPath(); g.moveTo(R * .95, -R * 1.15); g.lineTo(R * .72, -R * 1.6); g.lineTo(R * 1.2, -R * 1.5); g.closePath(); g.fill();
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
