/* 무한 모드 스킬 그림: 스킬 문장(아이콘) · 스킬 선택 화면 · HUD 칸 · 날아가는 스킬 효과(G.sk).
 * 문장의 행성은 실제 행성 그림(draw-planet2.js)을, 기체는 지금 기체 그림(ship-art.js)을 그대로 쓴다 */
import { G, V, g } from './state.js';
import { PI, TAU, FONT, clamp, easeOut } from './util.js';
import { SKILLS, SKILL_MAX, SKILL_SLOTS, skillVals, skillDesc, skillHsl } from './skills-data.js';
import { SHIPS } from './ships.js';
import { drawShip, SHIP_SC } from './ship-art.js';
import { drawPlanet2 } from './draw-planet2.js';
import { cut, txt, chip, chipWidth, telemetry, reducedMotion } from './gfx.js';

/** 칩(gfx.chip)은 #rrggbb 색을 받는다 */
function hex(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0');
  return '#' + f(0) + f(8) + f(4);
}
export const skillHex = (id, l = 68) => hex(SKILLS[id].hue, 92, l);

/* ---------- 문장(아이콘) ---------- */
const fakes = {};
/** 문장 속 행성: 실제 로우폴리 행성 그림을 쓴다(지형·색·자전·빛) */
function fakePlanet(key, hue, skin, R, x, y, ph) {
  const p = fakes[key] || (fakes[key] = { i: 0, t: 'n', hue, skin, z: 'normal', ph, R, cap: 0, born: 1, sq: 0, pulse: 0, seen: true, dead: false });
  p.x = x; p.y = y; p.R = R; return p;
}
const glow = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function spike(x, y, r, a, col) {   // 4갈래 빛살
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col;
  for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, -r * .12); g.lineTo(r, 0); g.lineTo(0, r * .12); g.closePath(); g.fill(); }
  g.restore();
}
function star5(x, y, r, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
/** 곡선 꼬리: pts 를 따라 뒤로 갈수록 가늘고 옅게 */
function tail(pts, col, w) {
  for (let i = 2; i < pts.length; i += 2) {
    const u = i / pts.length; g.strokeStyle = col(u); g.lineWidth = w * u;
    g.beginPath(); g.moveTo(pts[i - 2], pts[i - 1]); g.lineTo(pts[i], pts[i + 1]); g.stroke();
  }
}
/** 문장 속 기체: 지금 기체 그림을 작게 */
function iconShip(x, y, a, len, T) {
  const d = SHIPS[G.shipId] || SHIPS.base;
  g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = 'rgba(255,255,255,.5)'; g.shadowBlur = 4; drawShip(g, d, .8, T, len / 26 / SHIP_SC[d.t]); g.restore();
}
const curPts = (f, n) => { const a = []; for (let i = 0; i <= n; i++) { const [x, y] = f(i / n); a.push(x, y); } return a; };

const ICON = {
  hurl(r, T) {   // 뽑힌 행성이 휘어 날아가 붉은 보스별에 부딪힌다
    const u = (T * .55) % 1, e = u * u * (1.6 - .6 * u), bx = r * .4, by = -r * .38;
    const at = k => { const sx = -r * .5, sy = r * .48, cx = -r * .55, cy = -r * .45; return [(1 - k) * (1 - k) * sx + 2 * (1 - k) * k * cx + k * k * bx, (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * cy + k * k * by]; };
    const sr = r * .34, sb = g.createRadialGradient(bx - sr * .3, by - sr * .3, sr * .1, bx, by, sr);   // 보스별: 붉은 거성
    sb.addColorStop(0, '#fff1d0'); sb.addColorStop(.35, '#ff9a4a'); sb.addColorStop(.8, '#c8321e'); sb.addColorStop(1, '#5a0c10');
    g.globalCompositeOperation = 'lighter'; glow(bx, by, sr * 2, 'rgba(255,80,40,.45)');
    for (let i = 0; i < 7; i++) { const a = T * .4 + i * TAU / 7, l = sr * (1.25 + .25 * Math.sin(T * 3 + i * 2)); g.strokeStyle = 'rgba(255,140,80,.5)'; g.lineWidth = r * .03; g.beginPath(); g.moveTo(bx + Math.cos(a) * sr * .95, by + Math.sin(a) * sr * .95); g.quadraticCurveTo(bx + Math.cos(a + .25) * l, by + Math.sin(a + .25) * l, bx + Math.cos(a + .5) * sr * .95, by + Math.sin(a + .5) * sr * .95); g.stroke(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = sb; g.beginPath(); g.arc(bx, by, sr, 0, TAU); g.fill();
    g.globalCompositeOperation = 'lighter';
    const pts = curPts(k => at(Math.max(0, e - .5) + k * Math.min(e, .5)), 14);
    g.lineCap = 'round'; tail(pts, k => 'hsla(28,100%,' + (50 + 25 * k) + '%,' + .75 * k + ')', r * .4); tail(pts, k => 'rgba(255,240,210,' + .6 * k + ')', r * .12); g.lineCap = 'butt';
    g.globalCompositeOperation = 'source-over';
    const [px, py] = at(e), hit = u > .86;
    const p = fakePlanet('hurl', 200, 'sea', r * (.32 - .06 * e), px, py, .7); p.spin = T * 5;
    if (!hit) drawPlanet2(p);
    else { const k = (u - .86) / .14; g.globalCompositeOperation = 'lighter'; glow(bx, by, r * (.3 + .5 * k), 'rgba(255,230,200,' + (1 - k) + ')'); spike(bx, by, r * (.5 + .4 * k), .4, 'rgba(255,240,220,' + (1 - k) + ')'); g.globalCompositeOperation = 'source-over'; }
    p.spin = 0;
  },
  bend(r, T) {   // 곧게 날던 궤적이 한 점에서 꺾여 행성으로
    const kx = -r * .08, ky = r * .1, tx = r * .42, ty = -r * .4;
    const p = fakePlanet('bend', 190, 'sea', r * .24, tx, ty, 2.1); drawPlanet2(p);
    g.setLineDash([r * .07, r * .07]); g.lineDashOffset = -T * r * .6; g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + r * .75, ky + r * .1); g.stroke(); g.setLineDash([]);   // 꺾지 않았으면 갔을 길
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    tail(curPts(k => [-r * .78 + (kx + r * .78) * k, r * .66 + (ky - r * .66) * k], 10), k => 'hsla(190,100%,70%,' + .7 * k + ')', r * .14);
    const u = (T * .8) % 1, L = Math.hypot(tx - kx, ty - ky) - r * .34, a1 = Math.atan2(ty - ky, tx - kx);
    tail(curPts(k => [kx + Math.cos(a1) * L * k * Math.min(1, u * 1.6), ky + Math.sin(a1) * L * k * Math.min(1, u * 1.6)], 8), k => 'hsla(190,100%,' + (70 + 25 * k) + '%,' + k + ')', r * .16);
    glow(kx, ky, r * .34, 'rgba(120,230,255,.75)'); spike(kx, ky, r * (.42 + .06 * Math.sin(T * 6)), T * .5, 'rgba(220,250,255,.95)');
    g.lineCap = 'butt'; g.globalCompositeOperation = 'source-over';
    const f = Math.min(1, u * 1.6), sx = kx + Math.cos(a1) * L * f, sy = ky + Math.sin(a1) * L * f;
    iconShip(sx, sy, a1, r * .3, T);
  },
  summon(r, T) {   // 흩어진 조각이 소용돌이치며 모여 행성이 응결한다
    const u = (T * .45) % 1, b = easeOut(clamp((u - .35) / .4, 0, 1)), fade = u > .9 ? 1 - (u - .9) / .1 : 1;
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) {
      const k = (u * 1.4 + i / 22) % 1, a = i * 2.4 + k * 3.2, rr = r * (.85 - .62 * k);
      g.fillStyle = i % 3 ? 'hsla(140,100%,72%,' + (1 - k) * .9 + ')' : 'rgba(255,255,255,' + (1 - k) + ')';
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr, s = r * (.05 * (1 - k) + .015);
      g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.fill();
    }
    g.setLineDash([r * .08, r * .06]); g.lineDashOffset = T * r * .4; g.strokeStyle = 'hsla(140,100%,70%,' + (.25 + .5 * b) * fade + ')'; g.lineWidth = 1.3;
    g.beginPath(); g.arc(0, 0, r * (.62 + .1 * (1 - b)), 0, TAU); g.stroke(); g.setLineDash([]);
    glow(0, 0, r * .55, 'hsla(140,100%,60%,' + .45 * fade + ')');
    g.globalCompositeOperation = 'source-over';
    if (b > .02) { g.save(); g.globalAlpha *= fade; drawPlanet2(fakePlanet('summon', 120, 'sea', r * .34 * b, 0, 0, 3.3)); g.restore(); }
  },
  nova(r, T) {   // 별 하나가 터지며 두 겹 충격파가 퍼지고 작은 별들을 끌어 모은다
    const u = (T * .6) % 1;
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 2; j++) {
      const k = (u + j * .5) % 1, rr = r * (.18 + .7 * easeOut(k));
      g.strokeStyle = 'hsla(' + (30 + 20 * (1 - k)) + ',100%,' + (55 + 15 * (1 - k)) + '%,' + (1 - k) * .9 + ')'; g.lineWidth = r * .07 * (1 - k) + 1;
      g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + j + T * .3; g.strokeStyle = 'rgba(255,250,230,' + (1 - k) * .7 + ')'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, rr * 1.06, a, a + .35); g.stroke(); }
    }
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 1, k = (u * 1.3 + i / 7) % 1, rr = r * (.86 - .5 * k); star5(Math.cos(a) * rr, Math.sin(a) * rr, r * .07 * (1 - k * .6), 'hsla(52,100%,75%,' + (1 - k) + ')'); }
    glow(0, 0, r * .55, 'rgba(255,170,40,.55)');
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + T * .2, l = r * (i % 2 ? .3 : .5) * (1 + .1 * Math.sin(T * 6 + i)); g.fillStyle = i % 2 ? 'rgba(255,170,60,.7)' : 'rgba(255,220,120,.85)'; g.beginPath(); g.moveTo(Math.cos(a - .1) * r * .1, Math.sin(a - .1) * r * .1); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + .1) * r * .1, Math.sin(a + .1) * r * .1); g.fill(); }
    glow(0, 0, r * .2, 'rgba(255,250,225,1)');
    g.globalCompositeOperation = 'source-over';
  },
  swarm(r, T) {   // 위성탄 세 발이 휘며 한 표적으로 모인다
    const tx = r * .38, ty = -r * .34;
    g.strokeStyle = 'hsla(300,100%,78%,.85)'; g.lineWidth = 1.4;
    g.beginPath(); g.arc(tx, ty, r * .17, 0, TAU); g.stroke();
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + T; g.beginPath(); g.moveTo(tx + Math.cos(a) * r * .1, ty + Math.sin(a) * r * .1); g.lineTo(tx + Math.cos(a) * r * .26, ty + Math.sin(a) * r * .26); g.stroke(); }
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const u = (T * .7 + i / 3) % 1, sx = -r * .62, sy = r * .5, cx = sx + Math.cos(-PI * .1 + (i - 1) * 1.1) * r * .9, cy = sy + Math.sin(-PI * .1 + (i - 1) * 1.1) * r * .9 - r * .3;
      const at = k => [(1 - k) * (1 - k) * sx + 2 * (1 - k) * k * cx + k * k * tx, (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * cy + k * k * ty];
      tail(curPts(k => at(Math.max(0, u - .35) + k * Math.min(u, .35)), 10), k => 'hsla(300,100%,' + (65 + 25 * k) + '%,' + k * .9 + ')', r * .1);
      const [x, y] = at(u), [x2, y2] = at(Math.max(0, u - .02)), a = Math.atan2(y - y2, x - x2);
      glow(x, y, r * .16, 'hsla(300,100%,70%,.8)');
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r * .09, 0); g.lineTo(0, r * .045); g.lineTo(-r * .05, 0); g.lineTo(0, -r * .045); g.closePath(); g.fill();
      g.fillStyle = 'hsla(300,90%,70%,1)'; g.fillRect(-r * .035, -r * .1, r * .03, r * .2); g.restore();
    }
    const p = (T * .7) % (1 / 3) * 3; glow(tx, ty, r * (.18 + .2 * p), 'hsla(300,100%,80%,' + (1 - p) * .6 + ')');
    g.lineCap = 'butt'; g.globalCompositeOperation = 'source-over';
    iconShip(-r * .56, r * .46, -PI * .3, r * .28, T);
  },
  lance(r, T) {   // 다면체 결정 창이 중력 고리를 꿰며 대각선으로
    const a = -PI / 4, u = (T * .9) % 1, off = (u - .5) * r * .5;
    g.save(); g.rotate(a); g.translate(off, 0);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const k = (u * 2 + i / 3) % 1, x = -r * .65 + k * r * .9; g.strokeStyle = 'hsla(262,100%,78%,' + Math.sin(k * PI) * .8 + ')'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, 0, r * .07, r * (.3 - .12 * k), 0, 0, TAU); g.stroke(); }
    const sl = g.createLinearGradient(-r * 1.1, 0, -r * .2, 0); sl.addColorStop(0, 'hsla(262,100%,60%,0)'); sl.addColorStop(1, 'hsla(262,100%,75%,.8)');
    g.fillStyle = sl; g.beginPath(); g.moveTo(-r * 1.1, -r * .07); g.lineTo(-r * .2, -r * .03); g.lineTo(-r * .2, r * .03); g.lineTo(-r * 1.1, r * .07); g.fill();
    glow(r * .55, 0, r * .3, 'rgba(200,170,255,.7)');
    g.globalCompositeOperation = 'source-over';
    const F = [[r * .82, 0], [r * .22, -r * .15], [-r * .36, -r * .07], [-r * .46, 0], [-r * .36, r * .07], [r * .22, r * .15]];
    const face = (i, j, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0 + r * .1, 0); g.lineTo(F[i][0], F[i][1]); g.lineTo(F[j][0], F[j][1]); g.closePath(); g.fill(); };
    face(0, 1, 'hsl(262,80%,88%)'); face(1, 2, 'hsl(262,60%,70%)'); face(2, 3, 'hsl(262,55%,55%)');
    face(3, 4, 'hsl(262,60%,36%)'); face(4, 5, 'hsl(262,65%,46%)'); face(5, 0, 'hsl(262,70%,62%)');
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .8; g.beginPath(); g.moveTo(F[3][0], 0); g.lineTo(F[0][0], 0); g.stroke();
    g.globalCompositeOperation = 'lighter'; spike(r * .78, 0, r * .28, T * 2, 'rgba(240,230,255,.9)'); g.globalCompositeOperation = 'source-over';
    g.restore();
  },
};
/** 스킬 문장: 반지름 r 의 원 안에 움직이는 그림. dim 은 재사용 대기 중(흐리게) */
export function drawSkillIcon(id, x, y, r, T = G.T, dim = 0) {
  const h = SKILLS[id].hue;
  g.save(); g.translate(x, y);
  const bg = g.createRadialGradient(0, -r * .3, r * .1, 0, 0, r);
  bg.addColorStop(0, 'hsla(' + h + ',60%,22%,1)'); bg.addColorStop(1, 'hsla(' + h + ',70%,7%,1)');
  g.fillStyle = bg; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, r - 1, 0, TAU); g.clip();
  for (let i = 0; i < 9; i++) { const a = i * 2.39996, d = r * (.25 + .7 * ((i * .618) % 1)); g.fillStyle = 'rgba(255,255,255,' + (.15 + .25 * ((i * .37) % 1)) + ')'; g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.2, 1.2); }
  ICON[id](r, reducedMotion() ? 1.3 : T);
  if (dim) { g.fillStyle = 'rgba(4,6,14,' + .62 * dim + ')'; g.fillRect(-r, -r, r * 2, r * 2); }
  g.restore();
  g.strokeStyle = 'hsla(' + h + ',95%,70%,.9)'; g.lineWidth = Math.max(1.2, r * .05); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.strokeStyle = 'hsla(' + h + ',95%,80%,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r + 3, -PI * .8, -PI * .2); g.stroke(); g.beginPath(); g.arc(0, 0, r + 3, PI * .2, PI * .8); g.stroke();
  g.restore();
}

/** 단계 눈금 5칸: lv 까지 채우고, next 칸은 깜빡인다 */
function pips(x, y, lv, next, id, w = 10, h = 5) {
  for (let i = 0; i < SKILL_MAX; i++) {
    const px = x + i * (w + 3); cut(px, y, w, h, 2);
    if (i < lv) { g.fillStyle = skillHsl(id, 64); g.fill(); }
    else if (i === next - 1) { g.fillStyle = skillHsl(id, 72, .45 + .45 * Math.sin(G.T * 6)); g.fill(); }
    else { g.fillStyle = 'rgba(255,255,255,.1)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.stroke(); }
  }
}
function wrap(s, maxW, size, wt = 500) {
  g.font = wt + ' ' + size + 'px ' + FONT; const out = []; let line = '';
  for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}

/* ---------- 스킬 선택 화면 ---------- */
export const SKL = { w: 372, h: 128, gap: 8, head: 132 };
function enter(i) {
  if (reducedMotion()) return;
  const p = easeOut((G.pickT - i * .06) / .27); g.globalAlpha *= p; g.translate(0, (1 - p) * 16);
}
/** 지닌 스킬 칸(최대 2): 선택 화면 위쪽 */
function slots(cx, y) {
  const w = 168, gap = 10, x0 = cx - w - gap / 2;
  for (let i = 0; i < SKILL_SLOTS; i++) {
    const k = G.skills[i], x = x0 + i * (w + gap);
    cut(x, y, w, 48, 9);
    if (!k) { g.fillStyle = 'rgba(255,255,255,.03)'; g.fill(); g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]); txt('빈 칸', x + w / 2, y + 29, 12, 'rgba(255,255,255,.35)', 'center', 700); continue; }
    g.fillStyle = 'rgba(16,18,36,.9)'; g.fill(); g.strokeStyle = skillHsl(k.id, 60, .55); g.lineWidth = 1.2; g.stroke();
    drawSkillIcon(k.id, x + 24, y + 24, 16);
    txt(SKILLS[k.id].n, x + 48, y + 21, 13, '#fff', 'left', 800);
    pips(x + 48, y + 30, k.lv, 0, k.id, 9, 4);
    telemetry('Lv' + k.lv, x + w - 10, y + 21, 11, skillHex(k.id), 'right');
  }
}
export function drawSkillPick() {
  const { top, rects } = skillLayout(), cx = V.VW / 2;
  txt('스킬', cx, top + 22, 22, '#fff', 'center', 900);
  txt(G.skills.length < SKILL_SLOTS ? '한 판에 둘까지 · 최대 Lv ' + SKILL_MAX : '지닌 스킬 강화', cx, top + 42, 12, 'rgba(255,226,122,.85)', 'center', 700);
  slots(cx, top + 60);
  G.skillOpts.forEach((o, i) => {
    const r = rects[i], id = o.id, d = SKILLS[id], col = skillHsl(id, 64), nw = o.lv === 1;
    g.save(); enter(i);
    cut(r.x, r.y, r.w, r.h, 14); g.fillStyle = 'rgba(22,24,48,.96)'; g.fill();
    g.save(); g.clip();
    const bg = g.createLinearGradient(r.x, 0, r.x + 150, 0); bg.addColorStop(0, skillHsl(id, 50, .26)); bg.addColorStop(1, skillHsl(id, 50, 0)); g.fillStyle = bg; g.fillRect(r.x, r.y, 150, r.h);
    g.restore();
    g.strokeStyle = col; g.lineWidth = 2; cut(r.x, r.y, r.w, r.h, 14); g.stroke();
    drawSkillIcon(id, r.x + 54, r.y + r.h / 2, 38, G.T + i * .37);
    telemetry(String(i + 1), r.x + 12, r.y + 18, 12, '#aabcc6', 'left');
    const tx = r.x + 106;
    txt(d.n, tx, r.y + 28, 18, '#fff', 'left', 800);
    const badge = nw ? 'NEW' : 'Lv ' + (o.lv - 1) + ' → ' + o.lv, bw = chipWidth(badge, 11);
    chip(badge, r.x + r.w - 12 - bw, r.y + 27, nw ? '#ffe27a' : skillHex(id, 72));
    chip(d.when, tx, r.y + 50, skillHex(id));
    const lines = wrap(skillDesc(id, o.lv), r.w - (tx - r.x) - 14, 12);
    lines.slice(0, 2).forEach((s, j) => txt(s, tx, r.y + 74 + j * 16, 12, 'rgba(255,255,255,.72)', 'left', 500));
    pips(tx, r.y + r.h - 18, o.lv - 1, o.lv, id, 22, 6);
    g.restore();
  });
}
export function skillLayout() {
  const n = G.skillOpts.length, total = SKL.head + n * SKL.h + (n - 1) * SKL.gap, top = Math.max(14, (V.VH - total) / 2);
  const rects = []; for (let i = 0; i < n; i++) rects.push({ x: V.VW / 2 - SKL.w / 2, y: top + SKL.head + i * (SKL.h + SKL.gap), w: SKL.w, h: SKL.h });
  return { top, rects };
}

/* ---------- HUD: 왼쪽 아래 스킬 칸 ---------- */
export function drawSkillHud() {
  if (!G.skills.length || (G.st !== 'play' && G.st !== 'pick')) return;
  const r = 19, y = V.VH - (G.boss ? 94 : 36);   // 보스전은 산소 게이지 위
  G.skills.forEach((k, i) => {
    const x = V.OX + 32 + i * 50, L = skillVals(k.id, k.lv), cd = k.cd > 0 ? k.cd / (k.full || 1) : 0;
    if (k.fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, r, x, y, r + 16 * k.fl + 6); gr.addColorStop(0, skillHsl(k.id, 70, .7 * k.fl)); gr.addColorStop(1, skillHsl(k.id, 70, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r + 22, 0, TAU); g.fill(); g.restore(); }
    drawSkillIcon(k.id, x, y, r * (1 + .15 * k.fl), G.T, cd ? .8 : 0);
    if (cd) {   // 재사용 대기: 시계 방향으로 걷히는 그림자 + 남은 초
      g.fillStyle = 'rgba(4,6,14,.45)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -PI / 2, -PI / 2 + TAU * cd); g.closePath(); g.fill();
      telemetry(k.cd < 10 ? k.cd.toFixed(1) : String(Math.ceil(k.cd)), x, y + 5, 13, '#fff');
    }
    if (k.id === 'nova') {   // 다음 충격파까지: 보스전은 연속 타격, 평소엔 콤보
      const n = G.boss ? L.every : L.every + 3, f = ((G.boss ? G.bcombo : G.combo) % n) / n;
      g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 4, 0, TAU); g.stroke();
      if (f) { g.strokeStyle = skillHsl('nova', 66); g.beginPath(); g.arc(x, y, r + 4, -PI / 2, -PI / 2 + TAU * f); g.stroke(); }
    }
    for (let j = 0; j < SKILL_MAX; j++) { g.fillStyle = j < k.lv ? skillHsl(k.id, 70) : 'rgba(255,255,255,.18)'; g.fillRect(x - 13 + j * 5.6, y + r + 6, 4, 3); }
  });
}

/* ---------- 날아가는 스킬 효과(월드 좌표) ---------- */
const DRAW = {
  throw(o) {   // 행성 자체는 행성 목록이 그린다. 여기는 꼬리
    if (o.t < 0 || o.pts.length < 4) return;
    const p = o.p, pts = o.pts.slice();   // 행성 몸에 덮이는 꼬리 끝은 버린다(꼬리는 행성 위에 그려진다)
    while (pts.length > 4 && Math.hypot(pts[pts.length - 2] - p.x, pts[pts.length - 1] - p.y) < p.R * .9) pts.length -= 2;
    g.lineCap = 'round'; tail(pts, k => 'hsla(' + SKILLS.hurl.hue + ',100%,' + (45 + 20 * k) + '%,' + .5 * k + ')', p.R * 1.4);
    tail(pts, k => 'hsla(' + (SKILLS.hurl.hue + 15) + ',100%,75%,' + .35 * k + ')', p.R * .45); g.lineCap = 'butt';
  },
  shot(o) {
    if (o.t < 0) return;
    g.lineCap = 'round'; tail(o.pts, k => skillHsl('swarm', 60 + 25 * k, k * .9), 5); g.lineCap = 'butt';
    const a = Math.atan2(o.vy, o.vx);
    const gr = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, 14); gr.addColorStop(0, skillHsl('swarm', 80, .9)); gr.addColorStop(1, skillHsl('swarm', 60, 0)); g.fillStyle = gr; g.beginPath(); g.arc(o.x, o.y, 14, 0, TAU); g.fill();
    g.save(); g.translate(o.x, o.y); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(7, 0); g.lineTo(0, 3.5); g.lineTo(-4, 0); g.lineTo(0, -3.5); g.closePath(); g.fill();
    g.fillStyle = skillHsl('swarm', 70); g.fillRect(-2.5, -7, 2, 14); g.restore();
  },
  wave(o) {
    const u = Math.min(1, o.t / o.dur), r = o.R * (1 - Math.pow(1 - u, 3)), f = o.t > o.dur ? 1 - (o.t - o.dur) / .35 : 1;
    const band = 26 + 30 * (1 - u), r0 = Math.max(0, r - band);   // 퍼지는 띠: 안쪽은 비고 가장자리만 금빛
    const gr = g.createRadialGradient(o.x, o.y, r0, o.x, o.y, r);
    gr.addColorStop(0, 'hsla(30,100%,50%,0)'); gr.addColorStop(.7, 'hsla(36,100%,55%,' + .28 * f + ')'); gr.addColorStop(1, 'hsla(48,100%,68%,' + .55 * f + ')');
    g.fillStyle = gr; g.beginPath(); g.arc(o.x, o.y, r, 0, TAU); g.arc(o.x, o.y, r0, 0, TAU, true); g.fill();
    g.strokeStyle = 'hsla(46,100%,72%,' + .75 * f + ')'; g.lineWidth = 2.5 * f + .5; g.beginPath(); g.arc(o.x, o.y, r, 0, TAU); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + o.x * .01 + u * .6; g.strokeStyle = 'hsla(' + (i % 2 ? 30 : 52) + ',100%,66%,' + .7 * f + ')'; g.lineWidth = 2; g.beginPath(); g.arc(o.x, o.y, r + 7, a, a + .22); g.stroke(); }
    if (u < .5) { const c = 1 - u * 2; const cg = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, 50 * c + 10); cg.addColorStop(0, 'rgba(255,250,225,' + c + ')'); cg.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = cg; g.beginPath(); g.arc(o.x, o.y, 50 * c + 10, 0, TAU); g.fill(); }
  },
  lance(o) {
    const f = o.t < .9 ? 1 : 1 - (o.t - .9) / .4, dx = Math.cos(o.a), dy = Math.sin(o.a), nx = -dy, ny = dx, w = o.w;
    const sl = g.createLinearGradient(o.x0, o.y0, o.x, o.y); sl.addColorStop(0, skillHsl('lance', 60, 0)); sl.addColorStop(1, skillHsl('lance', 75, .55 * f));
    g.fillStyle = sl; g.beginPath(); g.moveTo(o.x0, o.y0); g.lineTo(o.x + nx * w * .6, o.y + ny * w * .6); g.lineTo(o.x - nx * w * .6, o.y - ny * w * .6); g.closePath(); g.fill();
    if (o.t >= .9) return;
    for (let i = 1; i <= 3; i++) { const bx = o.x - dx * i * 34, by = o.y - dy * i * 34; g.strokeStyle = skillHsl('lance', 80, .7 / i); g.lineWidth = 1.5; g.beginPath(); g.ellipse(bx, by, w * .5, w * (1.6 - i * .2), o.a, 0, TAU); g.stroke(); }
    const L = w * 5, F = [[L, 0], [L * .25, -w], [-L * .45, -w * .5], [-L * .55, 0], [-L * .45, w * .5], [L * .25, w]], cs = [88, 70, 52, 34, 46, 62];
    g.save(); g.translate(o.x, o.y); g.rotate(o.a);
    for (let i = 0; i < 6; i++) { const A = F[i], B = F[(i + 1) % 6]; g.fillStyle = 'hsl(262,70%,' + cs[i] + '%)'; g.beginPath(); g.moveTo(L * .1, 0); g.lineTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.closePath(); g.fill(); }
    const gr = g.createRadialGradient(L, 0, 0, L, 0, w * 3); gr.addColorStop(0, 'rgba(240,230,255,.9)'); gr.addColorStop(1, 'rgba(200,170,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(L, 0, w * 3, 0, TAU); g.fill();
    g.restore();
  },
  kink(o) {   // 꺾인 자리: 빛살 + 원래 갔을 길(점선)
    const f = 1 - o.t / .6, c = skillHsl('bend', 75, f);
    g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,' + .35 * f + ')'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x + Math.cos(o.a0) * 90, o.y + Math.sin(o.a0) * 90); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(o.x, o.y); g.rotate(o.t * 3); g.fillStyle = c;
    for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, -3); g.lineTo(26 * f + 8, 0); g.lineTo(0, 3); g.closePath(); g.fill(); }
    g.restore();
    const a = Math.atan2(o.ty - o.y, o.tx - o.x), L = Math.hypot(o.tx - o.x, o.ty - o.y);   // 새 길: 꺾인 자리에서 목표까지 빛줄기
    const lg = g.createLinearGradient(o.x, o.y, o.tx, o.ty); lg.addColorStop(0, skillHsl('bend', 80, .8 * f)); lg.addColorStop(1, skillHsl('bend', 70, 0));
    g.strokeStyle = lg; g.lineWidth = 3; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x + Math.cos(a) * L * .85, o.y + Math.sin(a) * L * .85); g.stroke();
    g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(o.tx, o.ty, 22 + 30 * (1 - f), 0, TAU); g.stroke();
  },
  form(o) {   // 소환: 포획 범위가 조여들며 행성이 응결
    const f = 1 - o.t / .6;
    g.strokeStyle = skillHsl('summon', 72, .8 * f); g.lineWidth = 2; g.setLineDash([8, 6]); g.lineDashOffset = -o.t * 60;
    g.beginPath(); g.arc(o.x, o.y, o.cap * (1 + f * .6), 0, TAU); g.stroke(); g.setLineDash([]);
    const gr = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.R * 2.4); gr.addColorStop(0, skillHsl('summon', 80, .6 * f)); gr.addColorStop(1, skillHsl('summon', 60, 0)); g.fillStyle = gr; g.beginPath(); g.arc(o.x, o.y, o.R * 2.4, 0, TAU); g.fill();
  },
  shell(o) {   // 무너진 소환 행성의 껍질 조각
    const f = 1 - o.t / .6;
    for (let i = 0; i < 9; i++) {
      const a = i * TAU / 9 + o.hue, d = o.R * (.6 + 1.6 * (1 - f)), x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d, s = o.R * .32 * f;
      g.fillStyle = 'hsla(' + o.hue + ',60%,' + (40 + i % 3 * 12) + '%,' + f + ')';
      g.beginPath(); g.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.lineTo(x + Math.cos(a + 2.2) * s * .7, y + Math.sin(a + 2.2) * s * .7); g.lineTo(x + Math.cos(a - 2.1) * s * .8, y + Math.sin(a - 2.1) * s * .8); g.closePath(); g.fill();
    }
  },
};
export function drawSkillWorld() {
  if (!G.sk.length) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const o of G.sk) if (o.k !== 'shell' && o.k !== 'lance') DRAW[o.k](o);
  g.globalCompositeOperation = 'source-over';
  for (const o of G.sk) if (o.k === 'shell' || o.k === 'lance') DRAW[o.k](o);
  g.restore();
}
