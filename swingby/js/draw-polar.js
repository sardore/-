/* 북극성 항구 그리기(장치는 polar.js)
 *   drawPolestar  북극성 본체: 별의 일주 궤적, 항해용 천측 고리(아스트롤라베), 북쪽이 가장 긴 여덟 갈래 빛살, 두 동반성
 *   drawPoleAura  밝음·어둠 행성의 빛무리(밝음은 금빛 코로나와 십자 반짝임, 어둠은 빛을 먹는 어둑한 무리와 보랏빛 테두리)
 *   beamColumn    북극광: 가장자리를 세로로 태우는 빛기둥(보스전의 sidebeam 존과 항로 개입이 같이 쓴다)
 *   drawPoleWorld 항로 개입: 화면 위에 걸린 북극성, 북극광, 별똥 낙하 예고, 극 반전 예고 · 극야의 등대 빛
 *   polarNight    흑백 극야: 화면 전체를 흑백으로 바꾸고 대비를 끌어올린 뒤, 등불·밝은 행성·등대 빛만 남기고 어둠으로 덮는다
 *   harborSky · pier  하늘 연출(THEMES '9'): 천구의 북극을 도는 별 궤적 · 화면 양옆의 항구 신호 돛대 */
import { G, g } from './state.js';
import { PI, TAU, clamp, h01 } from './util.js';
import { fs, capOf } from './stats.js';
import { viewTop, viewBot } from './camera.js';
import { POLE, beamW, isPole, flipLeft } from './polar.js';
import { surface, face } from './boss-art.js';
import { hsl, disc, ring } from './gfx.js';


/* ---------- 북극성 본체 ---------- */
/** 원점이 별 중심. b 는 보스(항로 개입 때 화면 위에 걸린 북극성은 흉내 낸 객체) */
export function drawPolestar(b, R, h) {
  const t = G.T, fl = b.state === 'flee' ? clamp((b.st - POLE.flee.shake) / POLE.flee.rise, 0, 1) : 0;
  g.save(); g.globalCompositeOperation = 'lighter';
  if (fl > 0) {   // 솟아오르는 꼬리
    const L = R * (3 + 9 * fl), lg = g.createLinearGradient(0, 0, 0, L);
    lg.addColorStop(0, 'rgba(255,250,225,.85)'); lg.addColorStop(.4, hsl(h, 100, 70, .35)); lg.addColorStop(1, hsl(h, 100, 60, 0));
    g.fillStyle = lg; g.beginPath(); g.moveTo(-R * .7, 0); g.lineTo(R * .7, 0); g.lineTo(R * .15, L); g.lineTo(-R * .15, L); g.closePath(); g.fill();
  }
  for (let i = 0; i < 9; i++) {   // 별의 일주 궤적: 바깥 궤적일수록 느리고, 꼬리 쪽으로 옅어진다
    const r = R * (1.6 + i * .27), a0 = t * (.55 / (1 + i * .3)) + i * 2.1, len = .55 + (i % 3) * .3, hue = i % 3 === 1 ? 205 : 48, al = .34 * (1 - i / 11);
    for (let k = 1; k <= 8; k++) { g.strokeStyle = hsl(hue, 90, 82, al * k / 8); g.lineWidth = 1 + k * .14; g.beginPath(); g.arc(0, 0, r, a0 + len * (k - 1) / 8, a0 + len * k / 8); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,' + (.5 + .4 * al) + ')'; disc(Math.cos(a0 + len) * r, Math.sin(a0 + len) * r, 1.5 + (i % 2));
  }
  const rr = R * 1.3, rot = t * .12;   // 천측 고리: 눈금이 천천히 돌고 북쪽 바늘은 늘 위를 가리킨다
  g.strokeStyle = 'rgba(255,232,160,.55)'; g.lineWidth = 1.6; ring(0, 0, rr);
  g.strokeStyle = 'rgba(255,232,160,.22)'; g.lineWidth = 1; ring(0, 0, rr * .92);
  g.strokeStyle = 'rgba(255,236,170,.6)'; g.beginPath();
  for (let i = 0; i < 36; i++) { const a = rot + i * TAU / 36, L = i % 9 === 0 ? R * .2 : i % 3 === 0 ? R * .1 : R * .05, c = Math.cos(a), s = Math.sin(a); g.moveTo(c * rr, s * rr); g.lineTo(c * (rr + L), s * (rr + L)); }
  g.stroke();
  g.fillStyle = 'rgba(255,240,190,.9)'; g.beginPath(); g.moveTo(0, -rr - R * .46); g.lineTo(-R * .1, -rr - R * .1); g.lineTo(R * .1, -rr - R * .1); g.closePath(); g.fill();
  const LEN = [4.6, 2.5, 3, 2.5];   // 여덟 갈래 빛살: 북쪽이 가장 길다
  for (let i = 0; i < 8; i++) {
    const a = -PI / 2 + i * PI / 4, card = i % 2 === 0, L = R * (card ? LEN[i / 2] : 1.5) * (1 + .07 * Math.sin(t * 3.1 + i * 1.7)), wd = R * (card ? .13 : .07), ux = Math.cos(a), uy = Math.sin(a);
    const lg = g.createLinearGradient(0, 0, ux * L, uy * L); lg.addColorStop(0, 'rgba(255,255,255,.95)'); lg.addColorStop(.35, hsl(h + 4, 100, 82, .5)); lg.addColorStop(1, hsl(h, 100, 70, 0));
    g.fillStyle = lg; g.beginPath(); g.moveTo(-uy * wd, ux * wd); g.lineTo(ux * L, uy * L); g.lineTo(uy * wd, -ux * wd); g.closePath(); g.fill();
  }
  const comp = [[R * 1.12, .34, t * 2.3, R * .17, 200], [R * 2.55, .42, t * .5 + 1, R * .23, 215]], front = [];   // 동반성 Ab(바짝 붙어 돈다) · B
  for (const [rx, k, a, r, hu] of comp) { const x = Math.cos(a) * rx, y = Math.sin(a) * rx * k; if (Math.sin(a) > 0) front.push([x, y, r, hu]); else star(x, y, r, hu); }
  const core = g.createRadialGradient(0, 0, R * .4, 0, 0, R * 1.9); core.addColorStop(0, 'rgba(255,252,235,.7)'); core.addColorStop(1, hsl(h, 100, 70, 0));
  g.fillStyle = core; disc(0, 0, R * 1.9);
  g.restore();
  const bd = g.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R);
  bd.addColorStop(0, b.d ? b.d.col[0] : '#fff'); bd.addColorStop(.55, b.d ? b.d.col[1] : '#fff3c4'); bd.addColorStop(1, b.d ? b.d.col[2] : '#c89a38');
  g.fillStyle = bd; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.stroke();
  surface(R, h, 4);
  if (b.d) face('spark', R, h, b.state);
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y, r, hu] of front) star(x, y, r, hu); g.restore();
}
/** 작은 동반성 */
function star(x, y, r, hu) {
  const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.6); gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(.3, hsl(hu, 90, 80, .7)); gl.addColorStop(1, hsl(hu, 90, 70, 0));
  g.fillStyle = gl; disc(x, y, r * 2.6);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - r * 2.2, y); g.lineTo(x + r * 2.2, y); g.moveTo(x, y - r * 2.2); g.lineTo(x, y + r * 2.2); g.stroke();
}

/* ---------- 밝음·어둠 행성의 빛무리 ---------- */
/** 본체보다 먼저(뒤에) 그린다. a: 모인 정도(잔해일수록 옅다) */
export function drawPoleAura(p, x, y, R) {
  const m = p.gm, a = .25 + .75 * m.a, t = G.T + p.ph * 3;
  if (m.pole === 0) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const co = g.createRadialGradient(x, y, R * .7, x, y, R * 3);
    co.addColorStop(0, 'rgba(255,240,190,' + .42 * a + ')'); co.addColorStop(.4, 'rgba(255,214,120,' + .14 * a + ')'); co.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = co; disc(x, y, R * 3);
    const L = R * (2.1 + .2 * Math.sin(t * 2.4)), r0 = t * .25;
    g.strokeStyle = 'rgba(255,248,220,' + .5 * a + ')'; g.lineWidth = 1.2; g.beginPath();
    for (let i = 0; i < 4; i++) { const an = r0 + i * PI / 2, c = Math.cos(an), s = Math.sin(an); g.moveTo(x + c * R * 1.05, y + s * R * 1.05); g.lineTo(x + c * L, y + s * L); }
    g.stroke(); g.restore();
  } else {
    const co = g.createRadialGradient(x, y, R * .9, x, y, R * 2.5);   // 빛을 먹는 어둑한 무리
    co.addColorStop(0, 'rgba(6,0,18,' + .6 * a + ')'); co.addColorStop(1, 'rgba(6,0,18,0)');
    g.fillStyle = co; disc(x, y, R * 2.5);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(170,120,255,' + (.35 + .2 * Math.sin(t * 3)) * a + ')'; g.lineWidth = Math.max(1, R * .07); g.beginPath(); g.arc(x, y, R * 1.1, t * .6, t * .6 + PI * 1.3); g.stroke();
    g.restore();
    g.fillStyle = 'rgba(8,0,20,' + .9 * a + ')'; g.strokeStyle = 'rgba(190,150,255,' + .7 * a + ')'; g.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const an = -t * .8 + i * TAU / 3, d = R * (1.55 + .12 * Math.sin(t * 2 + i)), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * .6; g.beginPath(); g.arc(px, py, R * .1, 0, TAU); g.fill(); g.stroke(); }
  }
  const P = G.pole;
  if (P && P.flipWarn > 0) {   // 극 반전 예고: 반은 희고 반은 검은 고리가 돈다
    const k = 1 - P.flipWarn / POLE.flip.warn, rr = R * (1.9 - .6 * k), an = G.T * 6;
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, rr, an, an + PI); g.stroke();
    g.strokeStyle = 'rgba(10,0,30,.95)'; g.beginPath(); g.arc(x, y, rr, an + PI, an + TAU); g.stroke();
  } else if (flipLeft() > 0) { g.strokeStyle = 'rgba(235,225,255,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R * 1.45, -PI / 2, -PI / 2 + TAU * flipLeft()); g.stroke(); }
}

/* ---------- 북극광 빛기둥 ---------- */
/** x0~x1 를 yT~yB 동안 태운다. on: 켜진 세기(0 이면 예고), warn: 예고 진행(0~1), sd: 왼쪽(-1)·오른쪽(1) 가장자리 */
export function beamColumn(x0, x1, yT, yB, on, warn, sd) {
  const t = G.T, w = x1 - x0, inner = sd < 0 ? x1 : x0;
  g.save();
  if (on <= 0) {
    const bl = .5 + .5 * Math.sin(t * (18 + warn * 22));
    g.fillStyle = 'rgba(255,244,200,' + (.05 + .1 * warn + .05 * bl) + ')'; g.fillRect(x0, yT, w, yB - yT);
    g.globalCompositeOperation = 'lighter';
    const cw = w * warn;   // 바깥 벽에서 안쪽으로 차오르는 충전
    const cg = g.createLinearGradient(sd < 0 ? x0 : x1, 0, sd < 0 ? x0 + cw : x1 - cw, 0); cg.addColorStop(0, 'rgba(255,246,210,.35)'); cg.addColorStop(1, 'rgba(255,246,210,0)');
    g.fillStyle = cg; g.fillRect(sd < 0 ? x0 : x1 - cw, yT, cw, yB - yT);
    g.strokeStyle = 'rgba(255,255,255,' + (.45 + .55 * bl) + ')'; g.lineWidth = 2 + 2 * warn; g.setLineDash([14, 10]); g.lineDashOffset = -t * 160;
    g.beginPath(); g.moveTo(inner, yT); g.lineTo(inner, yB); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(255,240,190,' + (.35 + .4 * bl) + ')';   // 바깥을 가리키는 화살 줄
    const step = 120, y0 = yT + ((t * 90) % step);
    for (let y = y0; y < yB; y += step) { const ax = inner - sd * 10; g.beginPath(); g.moveTo(ax, y - 9); g.lineTo(ax + sd * 14, y); g.lineTo(ax, y + 9); g.closePath(); g.fill(); }
    g.restore(); return;
  }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = on;
  const sp = Math.min(70, w * .6), gl = g.createLinearGradient(inner, 0, inner - sd * sp, 0);   // 안쪽으로 번지는 빛
  gl.addColorStop(0, 'rgba(255,226,150,.3)'); gl.addColorStop(1, 'rgba(255,226,150,0)');
  g.fillStyle = gl; g.fillRect(sd < 0 ? inner : inner - sp, yT, sp, yB - yT);
  const cg = g.createLinearGradient(x0, 0, x1, 0);
  const hot = sd < 0 ? [.18, .62] : [.62, .18];   // 바깥 벽 쪽이 가장 뜨겁고 안쪽 가장자리로 갈수록 옅다
  cg.addColorStop(0, 'rgba(255,214,120,' + hot[0] + ')'); cg.addColorStop(.5, 'rgba(255,240,200,.42)'); cg.addColorStop(1, 'rgba(255,214,120,' + hot[1] + ')');
  g.fillStyle = cg; g.fillRect(x0, yT, w, yB - yT);
  g.strokeStyle = 'rgba(255,250,235,.4)'; g.lineWidth = 1.5;   // 아래로 쏟아지는 빛결
  for (let i = 0; i < 9; i++) { const x = x0 + w * (.08 + .84 * h01(i * 3 + (sd > 0 ? 50 : 0))); g.setLineDash([40 + 60 * h01(i + 9), 30 + 50 * h01(i + 19)]); g.lineDashOffset = -t * (900 + 400 * h01(i + 29)); g.beginPath(); g.moveTo(x, yT); g.lineTo(x, yB); g.stroke(); }
  g.setLineDash([]);
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); g.moveTo(inner, yT); g.lineTo(inner, yB); g.stroke();
  g.fillStyle = '#fff';
  for (let i = 0; i < 10; i++) { const y = yT + (yB - yT) * h01(Math.floor(t * 14) * 10 + i + (sd > 0 ? 3 : 0)); disc(inner + sd * -1 * 4 * h01(i + t), y, 1.5 + 1.5 * h01(i * 7 + Math.floor(t * 9))); }
  g.restore();
}
/** 보스전의 sidebeam 존(boss-attacks.js 의 띠 존)을 빛기둥으로 그린다 */
export function drawSideZone(h) {
  const t = h.t, t1 = h.delay + h.fuse, t2 = t1 + h.blast, sd = h.x < G.w / 2 ? -1 : 1;
  const x0 = h.x - h.w, x1 = h.x + h.w, yT = h.y - h.hh, yB = h.y + h.hh;
  if (t < h.delay) return;
  if (t < t1) beamColumn(x0, x1, yT, yB, 0, (t - h.delay) / h.fuse, sd);
  else if (t < t2) beamColumn(x0, x1, yT, yB, clamp(Math.min((t - t1) / .1, (t2 - t) / .25), 0, 1), 1, sd);
  else { const k = 1 - (t - t2) / h.fade; if (k > 0) { g.fillStyle = 'rgba(255,240,190,' + .12 * k + ')'; g.fillRect(x0, yT, x1 - x0, yB - yT); } }
}

/* ---------- 항로 개입 · 극야의 등대 ---------- */
const FAKE = { state: 'fight', st: 0, d: null };
/** 극야의 등대 빛: 하늘 위(달아난 북극성)에서 내려와 좌우로 천천히 훑는다. 꼭짓점·각도·반각 */
export const lighthouse = () => ({ x: G.w / 2, y: viewTop() - 90 * fs(), a: PI / 2 + .62 * Math.sin(G.T * .45), half: .17 });
function wedge(L, r) { g.beginPath(); g.moveTo(L.x, L.y); g.arc(L.x, L.y, r, L.a - L.half, L.a + L.half); g.closePath(); }

/** 월드 좌표(카메라 변환 안)에서 부른다 */
export function drawPoleWorld() {
  const P = G.pole; if (!P) return;
  const fk = fs(), top = viewTop(), bot = viewBot();
  if (P.bwA > .01) {   // 등대 빛줄기(흑백으로 바뀌어도 빛기둥으로 보인다)
    const L = lighthouse(), r = (bot - L.y) * 1.3, lg = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, r);
    lg.addColorStop(0, 'rgba(255,250,230,' + .32 * P.bwA + ')'); lg.addColorStop(1, 'rgba(255,250,230,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; wedge(L, r); g.fill(); g.restore();
  }
  if (P.midA <= .01) return;
  const a = P.midA, R = 34 * fk, sx = G.w / 2 + Math.sin(G.T * .35) * G.w * .08, sy = top + 118 * fk / G.vz;   // HUD 아래에 걸린다   // 화면 위에 걸린 북극성
  for (const m of P.beams) {
    const w = beamW(), x0 = m.sd < 0 ? 0 : G.w - w, x1 = x0 + w, on = m.st === 'on' ? clamp(Math.min(m.t / .12, (POLE.beam.on - m.t) / .3), 0, 1) : 0;
    beamColumn(x0, x1, top - 40, bot + 40, on, m.st === 'warn' ? m.t / POLE.beam.warn : 1, m.sd);
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,240,190,' + (on ? .7 : .25 + .3 * Math.sin(G.T * 20)) + ')'; g.lineWidth = on ? 6 : 2;   // 북극성에서 기둥 머리로 이어진 빛
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo((sx + (x0 + x1) / 2) / 2, top - 30 * fk, (x0 + x1) / 2, top); g.stroke(); g.restore();
  }
  g.save(); g.globalAlpha = a; g.translate(sx, sy); FAKE.st = 0; drawPolestar(FAKE, R, 48); g.restore();
  for (const f of P.falls) {   // 별똥 낙하 예고: 조여 드는 원 + 북극성에서 떨어지는 별
    const k = clamp(f.t / POLE.fall.fuse, 0, 1);
    if (f.t < 0) continue;
    if (!f.hit) {
      const bl = .5 + .5 * Math.sin(G.T * (20 + k * 20));
      g.fillStyle = 'rgba(255,236,170,' + (.08 + .12 * k) + ')'; disc(f.x, f.y, f.r);
      g.strokeStyle = 'rgba(255,255,255,' + (.5 + .5 * bl) + ')'; g.lineWidth = 2 + 2 * k; ring(f.x, f.y, f.r);
      g.strokeStyle = 'rgba(255,220,130,' + (1 - k) + ')'; g.lineWidth = 2.5; ring(f.x, f.y, f.r * (1.8 - .8 * k));
      const e = k * k * k, hx = sx + (f.x - sx) * e, hy = sy + (f.y - sy) * e, dx = f.x - sx, dy = f.y - sy, dl = Math.hypot(dx, dy) || 1, tl = 60 * fk;
      g.save(); g.globalCompositeOperation = 'lighter';
      const tg = g.createLinearGradient(hx, hy, hx - dx / dl * tl, hy - dy / dl * tl); tg.addColorStop(0, 'rgba(255,255,255,.95)'); tg.addColorStop(1, 'rgba(255,220,130,0)');
      g.strokeStyle = tg; g.lineWidth = 4; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - dx / dl * tl, hy - dy / dl * tl); g.stroke();
      g.fillStyle = '#fff'; disc(hx, hy, 3.5); g.restore();
    } else {
      const q = clamp((f.t - POLE.fall.fuse) / (POLE.fall.blast + .5), 0, 1);
      g.save(); g.globalCompositeOperation = 'lighter';
      const rg = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (1 + .4 * q)); rg.addColorStop(0, 'rgba(255,255,255,' + (1 - q) + ')'); rg.addColorStop(.5, 'rgba(255,214,120,' + .7 * (1 - q) + ')'); rg.addColorStop(1, 'rgba(255,200,90,0)');
      g.fillStyle = rg; disc(f.x, f.y, f.r * (1 + .4 * q)); g.restore();
    }
  }
}

/* ---------- 흑백 극야 ---------- */
const off = () => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; };
let CP = null, MK = null;
/** 카메라 변환 안에서 부른다(빛의 위치를 월드 좌표로 그리려고). 끝나면 같은 변환으로 돌아온다 */
export function polarNight() {
  const P = G.pole, a = P.bwA, cv = g.canvas, W = cv.width, H = cv.height, tf = g.getTransform();
  if (!CP) { CP = off(); MK = off(); }
  for (const o of [CP, MK]) if (o.c.width !== W || o.c.height !== H) { o.c.width = W; o.c.height = H; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'saturation'; g.globalAlpha = a; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);   // 흑백
  g.globalCompositeOperation = 'overlay';   // 자기 자신과 겹쳐 대비를 두 번 끌어올린다: 회색이 사라지고 흑과 백으로 갈린다
  for (let i = 0; i < 2; i++) { CP.x.globalCompositeOperation = 'copy'; CP.x.drawImage(cv, 0, 0); g.drawImage(CP.c, 0, 0); }
  const m = MK.x;   // 어둠: 빛이 닿는 곳만 지운다
  m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'copy'; m.fillStyle = 'rgba(0,0,0,' + .93 * a + ')'; m.fillRect(0, 0, W, H);
  m.setTransform(tf); m.globalCompositeOperation = 'destination-out';
  const fk = fs(), s = G.ship, light = (x, y, r, k) => { const rg = m.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(0,0,0,' + k + ')'); rg.addColorStop(.55, 'rgba(0,0,0,' + k * .7 + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = rg; m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill(); };
  light(s.x, s.y, (165 + 10 * Math.sin(G.T * 3)) * fk, 1);   // 기체의 등불
  if (s.mode === 'orb') light(s.p.x, s.p.y, capOf(s.p) * 1.15, .8);
  const top = viewTop() - 100, bot = viewBot() + 100;
  for (const p of G.planets) {
    if (p.y < top || p.y > bot || p.dead) continue;
    if (isPole(p) && p.gm.pole === 0) light(p.x, p.y, p.R * (2.6 + .9 * p.gm.a), .55 + .45 * p.gm.a);   // 밝은 행성은 스스로 빛난다
  }
  for (const t of G.stars) if (!t.got && t.y > top && t.y < bot) light(t.x, t.y, 22 * fk, .9);
  const L = lighthouse(), r = (bot - L.y) * 1.3, lg = m.createRadialGradient(L.x, L.y, 0, L.x, L.y, r);
  lg.addColorStop(0, 'rgba(0,0,0,.95)'); lg.addColorStop(.7, 'rgba(0,0,0,.75)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
  m.fillStyle = lg; m.beginPath(); m.moveTo(L.x, L.y); m.arc(L.x, L.y, r, L.a - L.half, L.a + L.half); m.closePath(); m.fill();
  m.beginPath(); m.moveTo(L.x, L.y); m.arc(L.x, L.y, r, L.a - L.half * 1.6, L.a + L.half * 1.6); m.closePath(); m.globalAlpha = .35; m.fill(); m.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(MK.c, 0, 0);
  g.restore();
  // 어둠 속 어두운 행성: 흰 윤곽선과 포획 범위만 희미하게 떠오른다(실루엣)
  g.save(); g.globalAlpha = a;
  for (const p of G.planets) {
    if (p.y < top || p.y > bot || p.dead || !isPole(p) || p.gm.pole !== 1) continue;
    const k = p.gm.a;
    g.strokeStyle = 'rgba(255,255,255,' + (.25 + .5 * k) + ')'; g.lineWidth = 1.6; ring(p.x, p.y, p.R * (1.02 + .25 * (1 - k)));
    if (k > .8) { g.setLineDash([4, 8]); g.lineDashOffset = -G.T * 12; g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; ring(p.x, p.y, capOf(p)); g.setLineDash([]); }
  }
  g.restore();
}

/* ---------- 하늘 연출(THEMES '9') ---------- */
/** 천구의 북극을 도는 별 궤적. 북극성이 달아나 있거나 보스전 중이면 하늘의 북극성 자리는 비어 있다 */
export function harborSky(VW, VH, T) {
  const px = VW * .5, py = VH * .1 - Math.min(VH * .08, Math.max(0, -G.camY) * .0015), rot = T * .02;
  g.save(); g.globalCompositeOperation = 'lighter';
  const hz = g.createRadialGradient(px, py, 0, px, py, Math.max(VW, VH) * .7);   // 북극 둘레의 옅은 하늘빛
  hz.addColorStop(0, 'rgba(120,150,220,.12)'); hz.addColorStop(.5, 'rgba(80,100,180,.05)'); hz.addColorStop(1, 'rgba(60,80,160,0)');
  g.fillStyle = hz; g.fillRect(0, 0, VW, VH);
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {   // 별 궤적: 꼬리는 가늘고 흐리게, 머리로 갈수록 굵고 밝아지며 끝에 별이 빛난다
    const r = 22 + i * Math.max(VW, VH) * .024 + 10 * h01(i + 3), a0 = h01(i) * TAU + rot * (1 + .3 * h01(i + 7)), len = .3 + .5 * h01(i + 50);
    const c = h01(i + 90), hue = c < .2 ? 32 : c < .55 ? 215 : 0, sat = c < .55 ? 80 : 0, al = .12 + .22 * h01(i + 70), w = .8 + 1.4 * h01(i + 30);
    for (let s = 0; s < 6; s++) { const u = (s + 1) / 6; g.strokeStyle = hsl(hue, sat, 84, al * u * u); g.lineWidth = w * (.4 + .6 * u); g.beginPath(); g.arc(px, py, r, a0 + len * s / 6, a0 + len * (s + 1) / 6 + .004); g.stroke(); }
    const hx = px + Math.cos(a0 + len) * r, hy = py + Math.sin(a0 + len) * r, hr = 3 + 4 * w * h01(i + 31), sg = g.createRadialGradient(hx, hy, 0, hx, hy, hr);
    sg.addColorStop(0, hsl(hue, sat * .5, 96, Math.min(1, al * 2.6))); sg.addColorStop(1, hsl(hue, sat, 80, 0)); g.fillStyle = sg; disc(hx, hy, hr);
  }
  const P = G.pole, gone = G.boss ? 1 : P && (P.bw || P.mid) ? 1 : 0;
  if (!gone) {
    const tw = .8 + .2 * Math.sin(T * 2.3), gl = g.createRadialGradient(px, py, 0, px, py, 34);
    gl.addColorStop(0, 'rgba(255,252,235,' + .9 * tw + ')'); gl.addColorStop(.25, 'rgba(255,230,160,.35)'); gl.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = gl; disc(px, py, 34);
    g.strokeStyle = 'rgba(255,250,230,' + .55 * tw + ')'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, py - 46); g.lineTo(px, py + 30); g.moveTo(px - 26, py); g.lineTo(px + 26, py); g.stroke();
  }
  g.restore();
}
/** 화면 양옆의 항구 신호 돛대: 올라간 만큼 시차로 내려오고, 꼭대기 등이 차례로 깜빡인다 */
/* ---------- 항구 신호 돛대: 화면 양옆에서 올라가는 만큼 시차로 내려오는 격자 탑 ----------
 *  돛대마다 길이가 정해져 있어 위에서 들어와 아래로 빠져나간다(갑자기 생기거나 사라지지 않는다). 개수 제한도 없다.
 *  두 다리 · X 가새 · 층마다 발판과 창 불빛 · 가운데(북극성) 쪽 다리에 받는 푸른 빛 · 꼭대기 등명기와 도는 빛줄기 · 계류 팔과 처진 줄의 표지등 */
const PIER = { z: .3, gap: .62, H: [1.1, 1.6], w: [9, 14], fade: .28 };   // 시차 · 돛대 사이 높이(VH 배) · 길이(VH 배) · 꼭대기 반폭 · 아래로 흐려지는 길이(길이 배)
export function pier(VW, VH, T) {
  const up = Math.max(0, -G.camY) * PIER.z, step = PIER.gap * VH;
  const j0 = Math.max(0, Math.floor((up - VH * (PIER.H[1] + .6)) / step)), j1 = Math.ceil((up + VH) / step) + 1;
  g.save();
  for (let j = j0; j <= j1; j++) {
    const r = k => h01(j * 7 + 130 + k), top = VH * (.1 + .4 * r(0)) - j * step + up, H = VH * (PIER.H[0] + (PIER.H[1] - PIER.H[0]) * r(3));
    if (top > VH + 40 || top + H < -40) continue;
    const left = j % 2 === 1, x = left ? VW * (.04 + .08 * r(1)) : VW * (.96 - .08 * r(1)), w = PIER.w[0] + (PIER.w[1] - PIER.w[0]) * r(2);
    mast(x, top, H, w, left ? 1 : -1, T, j, r);
  }
  g.restore();
}
/** 돛대 하나. inw: 화면 가운데 쪽(+1 오른쪽) */
function mast(x, top, H, w, inw, T, j, r) {
  const bot = top + H, wb = w * 2.4, fadeY = bot - H * PIER.fade;
  const legX = (s, y) => x + s * (w * .45 + (wb - w * .45) * (y - top) / H);   // 다리 위치(s -1 왼쪽 · +1 오른쪽)
  const al = y => y < fadeY ? 1 : Math.max(0, 1 - (y - fadeY) / (bot - fadeY));   // 아래 끝은 항구 안개에 묻힌다
  const dark = a => 'rgba(7,11,26,' + a + ')';
  // 몸통 실루엣(두 다리 사이를 옅게 채워 덩어리감을 준다)
  const body = g.createLinearGradient(0, top, 0, bot); body.addColorStop(0, dark(.55)); body.addColorStop(1 - PIER.fade, dark(.55)); body.addColorStop(1, dark(0));
  g.fillStyle = body; g.beginPath(); g.moveTo(legX(-1, top), top); g.lineTo(legX(1, top), top); g.lineTo(legX(1, bot), bot); g.lineTo(legX(-1, bot), bot); g.closePath(); g.fill();
  // X 가새: 아래로 갈수록 칸이 커진다
  g.lineWidth = 1; g.lineCap = 'round';
  for (let y = top + w * 1.2, i = 0; y < bot && i < 80; i++) {
    const sp = w * (1.8 + 2.2 * (y - top) / H), y2 = Math.min(bot, y + sp), a = al(y) * .9;
    if (a <= 0) break;
    g.strokeStyle = dark(a); g.beginPath();
    g.moveTo(legX(-1, y), y); g.lineTo(legX(1, y2), y2); g.moveTo(legX(1, y), y); g.lineTo(legX(-1, y2), y2);
    g.moveTo(legX(-1, y), y); g.lineTo(legX(1, y), y); g.stroke();
    y = y2;
  }
  // 다리: 바깥은 어둡고, 가운데(북극성) 쪽 다리는 위에서 받는 푸른 빛이 모서리에 남는다
  for (const s of [-1, 1]) {
    const lit = s === inw, lg = g.createLinearGradient(0, top, 0, bot);
    lg.addColorStop(0, lit ? 'rgba(170,200,255,.75)' : dark(1)); lg.addColorStop(.55, lit ? 'rgba(110,140,210,.3)' : dark(.95)); lg.addColorStop(1, lit ? 'rgba(110,140,210,0)' : dark(0));
    g.strokeStyle = lg; g.lineWidth = lit ? 1.4 : 2.4; g.beginPath(); g.moveTo(legX(s, top), top); g.lineTo(legX(s, bot), bot); g.stroke();
  }
  // 층마다 발판과 창 불빛
  for (let k = 1; k <= 3; k++) {
    const y = top + H * (.16 + .19 * k + .05 * r(10 + k)), a = al(y); if (a <= .05) continue;
    const xl = legX(-1, y) - 4, xr = legX(1, y) + 4;
    g.fillStyle = dark(.95 * a); g.fillRect(xl, y - 2, xr - xl, 3);
    g.strokeStyle = dark(.8 * a); g.lineWidth = 1; g.beginPath(); g.moveTo(xl, y - 7); g.lineTo(xr, y - 7); for (let u = 0; u <= 4; u++) { const ux = xl + (xr - xl) * u / 4; g.moveTo(ux, y - 7); g.lineTo(ux, y - 2); } g.stroke();
    g.globalCompositeOperation = 'lighter';
    for (let u = 0; u < 3; u++) {
      const on = h01(j * 31 + k * 5 + u) > .35, fl = .75 + .25 * Math.sin(T * (1.3 + u) + j + k);
      if (!on) continue;
      const wx = xl + (xr - xl) * (u + 1) / 4;
      g.fillStyle = 'rgba(255,205,120,' + .55 * a * fl + ')'; g.fillRect(wx - 1.2, y + 3, 2.4, 3);
    }
    g.globalCompositeOperation = 'source-over';
  }
  // 계류 팔과 처진 줄: 가운데 쪽으로 뻗어 줄에 붉은 표지등이 매달린다
  const ay = top + w * 3.2, ax0 = legX(inw, ay), L = w * (6 + 3 * r(20)), ax1 = ax0 + inw * L;
  g.strokeStyle = dark(1); g.lineWidth = 2.2; g.beginPath(); g.moveTo(ax0, ay); g.lineTo(ax1, ay); g.moveTo(ax0, ay + w * 1.6); g.lineTo(ax0 + inw * L * .45, ay); g.stroke();
  const sag = w * 2.4, cx = (ax0 + ax1) / 2, cy = ay + sag;
  g.strokeStyle = 'rgba(60,72,110,.7)'; g.lineWidth = .8; g.beginPath(); g.moveTo(ax1, ay); g.quadraticCurveTo(cx, cy + sag, legX(inw, ay + w * 5), ay + w * 5); g.stroke();
  g.globalCompositeOperation = 'lighter';
  for (let u = 1; u <= 3; u++) {
    const t = u / 4, px = (1 - t) * (1 - t) * ax1 + 2 * t * (1 - t) * cx + t * t * legX(inw, ay + w * 5), py = (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * (cy + sag) + t * t * (ay + w * 5);
    const bl = .5 + .5 * Math.sin(T * 2 - u * 1.1 + j), gl = g.createRadialGradient(px, py, 0, px, py, 4.5);
    gl.addColorStop(0, 'rgba(255,120,90,' + (.35 + .55 * bl) + ')'); gl.addColorStop(1, 'rgba(255,70,50,0)');
    g.fillStyle = gl; disc(px, py, 4.5);
  }
  g.globalCompositeOperation = 'source-over';
  // 꼭대기 등명기: 안테나 · 지붕 · 등롱
  const ly = top - w * .9;
  g.fillStyle = dark(1); g.fillRect(x - w * .6, top - w * .5, w * 1.2, w * .5);
  g.beginPath(); g.moveTo(x - w * .7, ly - w * .5); g.lineTo(x + w * .7, ly - w * .5); g.lineTo(x, ly - w * 1.3); g.closePath(); g.fill();
  g.strokeStyle = dark(1); g.lineWidth = 1; g.beginPath(); g.moveTo(x, ly - w * 1.3); g.lineTo(x, ly - w * 3.2); g.stroke();
  const bl = Math.pow(.5 + .5 * Math.sin(T * 2.2 - j * .9), 2);
  g.globalCompositeOperation = 'lighter';
  // 도는 빛줄기: 등롱에서 가운데 쪽으로 쓸고 지나간다
  const ba = (inw > 0 ? 0 : PI) + Math.sin(T * .7 + j * 1.3) * .5, BL = w * 26, bw = .09;
  const bg = g.createRadialGradient(x, ly, 0, x, ly, BL); bg.addColorStop(0, 'rgba(255,235,180,.28)'); bg.addColorStop(.4, 'rgba(255,215,140,.08)'); bg.addColorStop(1, 'rgba(255,215,140,0)');
  g.fillStyle = bg; g.beginPath(); g.moveTo(x, ly); g.arc(x, ly, BL, ba - bw, ba + bw); g.closePath(); g.fill();
  const gl = g.createRadialGradient(x, ly, 0, x, ly, w * 4.5);
  gl.addColorStop(0, 'rgba(255,248,220,' + (.55 + .45 * bl) + ')'); gl.addColorStop(.25, 'rgba(255,210,120,' + (.25 + .3 * bl) + ')'); gl.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = gl; disc(x, ly, w * 4.5);
  g.fillStyle = 'rgba(255,230,170,' + (.12 + .18 * bl) + ')'; g.fillRect(x - w * 4.5, ly - .6, w * 9, 1.2);   // 가로 빛 번짐
  const tip = .5 + .5 * Math.sin(T * 4 + j * 2.3);   // 안테나 끝 붉은 항공등
  g.fillStyle = 'rgba(255,90,70,' + (.3 + .7 * tip) + ')'; disc(x, ly - w * 3.2, 1.6);
  g.globalCompositeOperation = 'source-over';
}
