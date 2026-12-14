/* 베텔게우스 외피 탈출(escape.js)의 그림: 외피, 용암 회랑(빛나는 길·용암 잔해 벽), 목적지 표시 */
import { G, g } from './state.js';
import { TAU, W0, clamp, hexA, easeOut } from './util.js';
import { ATK } from './data.js';
import { fs } from './stats.js';
import { viewTop, viewBot, viewL, viewR, viewW, arenaH } from './camera.js';
import { ESC } from './escape.js';
import { roughMesh } from './draw-planet2.js';
import { rotMat, drawMesh, noise3, lit } from './geo3d.js';

const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

/** 부풀어 오른 붉은 외피: 일렁이는 가장자리, 안쪽에서 끓는 대류 세포, 밝은 테두리 */
export function drawEnvelope(x, y, r0, r) {
  if (r <= r0 + 2) return;
  const T = G.T, fk = fs();
  const path = () => { g.beginPath(); for (let i = 0; i <= 72; i++) { const an = i / 72 * TAU, rr = r * (1 + .022 * Math.sin(an * 5 + T * 2) + .014 * Math.sin(an * 9 - T * 3)); i ? g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : g.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); };
  const gl = g.createRadialGradient(x, y, r0, x, y, r);
  gl.addColorStop(0, 'rgba(255,90,30,0)'); gl.addColorStop(.55, 'rgba(255,100,40,.16)'); gl.addColorStop(.92, 'rgba(255,140,60,.32)'); gl.addColorStop(1, 'rgba(255,210,140,.5)');
  g.fillStyle = gl; path(); g.fill();
  g.save(); path(); g.clip(); g.globalCompositeOperation = 'lighter';   // 대류 세포: 외피 안에서 끓는 큰 쌀알 무늬
  for (let i = 0; i < 30; i++) {
    const hs = Math.sin(i * 91.7) * 43758.5, f = hs - Math.floor(hs), an = i * 2.4 + T * .05 * (i % 2 ? 1 : -1), rr = r0 + (r - r0) * (.15 + .8 * f), cr = (16 + 14 * f) * fk * (r / (r0 + 200 * fk));
    g.fillStyle = 'rgba(255,170,80,' + (.06 + .05 * Math.sin(T * 2 + i)) + ')'; disc(x + Math.cos(an) * rr, y + Math.sin(an) * rr, cr);
  }
  g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,140,60,.2)'; g.lineWidth = 14 * fk; path(); g.stroke(); g.strokeStyle = 'rgba(255,220,160,.75)'; g.lineWidth = 2.5; path(); g.stroke(); g.restore();
}

/* ---------- 용암 잔해 덩어리: 소행성(draw-planet2.js roughMesh)과 같은 울퉁불퉁한 다면체를 현무암 빛으로 그린다 ----------
 * 모양은 ROCKS 가지만 만들어 돌려 쓰고, 면마다 잡음이 낮은 곳은 스스로 빛나는 용암이다 */
const ROCKS = 8, BASALT = [[96, 62, 54], [70, 44, 40]], MAGMA = [[214, 74, 30, .5], [255, 140, 56, .8]];
/** 막다른 길을 두른 덩어리는 터지기 직전처럼 달아올라 있다: 용암 면이 훨씬 많고 겉도 붉다(어느 길이 막혔는지 알려 주는 단서) */
const HOT = { cut: [-.12, .08], basalt: [[124, 56, 44], [96, 40, 34]] };
const rockGeo = [];
function rockShape(v, hot) {
  const key = v + (hot ? ROCKS : 0);
  if (rockGeo[key]) return rockGeo[key];
  const mesh = roughMesh({ ph: v * 1.37 + .21 }), seed = v * 2.1 + 1, [c1, c0] = hot ? HOT.cut : [-.5, -.36], B = hot ? HOT.basalt : BASALT;
  const cols = mesh.c.map(([x, y, z]) => { const n = noise3(x, y, z, seed, .3); return n < c1 ? MAGMA[1] : n < c0 ? MAGMA[0] : n > .15 ? B[1] : B[0]; });
  return (rockGeo[key] = { mesh, cols });
}
function drawRock(c, ch) {
  const R = rockShape(ch.v % ROCKS, ch.d >= 0);
  drawMesh(R.mesh, rotMat(ch.a, ch.a * .7 - 1, .3 + (ch.a % 1)), ch.x, ch.y, ch.r, i => R.cols[i], { sort: true, amb: .3, rim: .3, seam: true, ctx: c });
}

/* ---------- 미리 그린 벽 조각 ---------- */
const TILE = 400, PAD = 60, TS = .9;   // 조각 높이(월드) · 덩어리가 조각 밖으로 삐져나오는 여유 · 해상도(월드 1 = TS 픽셀)
function wallTile(e, i) {
  const tiles = e.tiles || (e.tiles = []), old = tiles[i], y0 = e.yTop + i * TILE;
  const j0 = Math.max(0, Math.floor((y0 - e.yTop - PAD) / e.c) - 1), j1 = Math.min(e.rows.length - 1, Math.ceil((y0 - e.yTop + TILE + PAD) / e.c) + 1);
  let ver = 0; for (let j = j0; j <= j1; j++) ver += e.rowVer[j] || 0;
  if (old && old.ver === ver) return old;
  const cv = old || document.createElement('canvas');
  cv.width = Math.ceil((G.w + PAD * 2) * TS); cv.height = Math.ceil((TILE + PAD * 2) * TS); cv.ver = ver;
  const c = cv.getContext('2d');
  c.setTransform(TS, 0, 0, TS, PAD * TS, (PAD - y0) * TS);
  for (let j = j0; j <= j1; j++) for (const ch of e.rows[j]) {
    if (ch.dead) continue;
    drawRock(c, ch);
  }
  tiles[i] = cv; return cv;
}

/* ---------- 월드: 행성 아래 ---------- */
export function drawEscapeBack(b) {
  const e = b.esc; if (!e || e.ph === 'out') return;
  const top = viewTop() - 80, bot = viewBot() + 80, T = G.T;
  if (e.ph === 'intro') { drawEnvelope(b.x, b.y, b.hr, e.env); return; }
  const fk = fs(), hw = ESC.hw * fk;
  // 길 바닥: 본 길은 목적지 쪽으로 빛 알갱이가 흘러 올라가고, 막다른 길은 터지기 직전처럼 붉게 맥박친다(단서)
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  const ribbon = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let on = false; for (const p of pts) { if (p.y < top - hw || p.y > bot + hw) { on = false; continue; } on ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); on = true; } g.stroke(); };
  const vis = pts => pts.filter(p => p.y > top - hw * 2 && p.y < bot + hw * 2);
  const main = vis(e.line);
  ribbon(main, hw * 2, 'rgba(255,80,30,.07)'); ribbon(main, hw * 1.1, 'rgba(255,130,60,.05)');
  for (const d of e.decoys) {
    if (d.boom) continue;
    const pts = []; for (let y = d.yF; y >= d.yE; y -= 36 * fk) pts.push({ x: d.D(y), y });
    const v = vis(pts), pul = .5 + .5 * Math.sin(T * 5 + d.id * 2);
    ribbon(v, hw * 1.8, 'rgba(255,40,20,' + (.05 + .09 * pul) + ')'); ribbon(v, hw * .9, 'rgba(255,60,30,' + (.03 + .07 * pul) + ')');
  }
  const gap = 64 * fk, off = (T * 150 * fk) % gap;   // 본 길의 흐름
  for (let y = Math.floor(bot / gap) * gap - off; y > Math.max(top, e.yG); y -= gap) {
    const x = e.X(y), a = .35 + .25 * Math.sin(y * .05 + T * 3), gl = g.createRadialGradient(x, y, 0, x, y, 12 * fk);
    gl.addColorStop(0, 'rgba(255,236,190,' + a + ')'); gl.addColorStop(1, 'rgba(255,150,70,0)');
    g.fillStyle = gl; disc(x, y, 12 * fk);
    g.strokeStyle = 'rgba(255,200,140,' + a * .6 + ')'; g.lineWidth = 2.4 * fk; g.beginPath(); g.moveTo(x, y); g.lineTo(e.X(y + 22 * fk), y + 22 * fk); g.stroke();
  }
  g.restore();
  // 벽: 세로 TILE 마다 미리 그려 둔 그림을 깐다(덩어리가 수천 개라 매 프레임 그릴 수 없다). 막다른 길이 무너져 e.ver 가 바뀌면 보이는 조각만 다시 그린다
  const t0 = Math.max(0, Math.floor((top - e.yTop) / TILE)), t1 = Math.floor((bot - e.yTop) / TILE);
  g.save(); g.globalAlpha = .93 + .07 * Math.sin(T * 2.2);
  for (let i = t0; i <= t1; i++) { const tl = wallTile(e, i); g.drawImage(tl, -PAD, e.yTop + i * TILE - PAD, tl.width / TS, tl.height / TS); }
  g.restore();
  // 아래에서 차오르는 외피: 쫓아오는 보스의 몸
  drawEnvelope(b.x, b.y, b.hr, b.hr * 2.5);
  const H = arenaH(), lg = g.createLinearGradient(0, G.arenaBot - H * .28, 0, G.arenaBot + 40);
  lg.addColorStop(0, 'rgba(255,60,20,0)'); lg.addColorStop(1, 'rgba(255,90,30,.32)');
  g.fillStyle = lg; g.fillRect(-G.w, G.arenaBot - H * .28, G.w * 3, H * .28 + 80);
}

/* ---------- 월드: 맨 앞 (목적지 표시) ---------- */
export function drawEscapeFront(b) {
  const e = b.esc; if (!e || e.ph === 'out' || !e.goal) return;
  const p = e.goal, T = G.T, fk = fs(), c = ATK.swell.c, pul = .5 + .5 * Math.sin(T * 5);
  drawRush(b, e);
  if (e.decoys) for (const d of e.decoys) if (d.boom) for (const q of d.chain) if (q.done) drawBlast(q.x, q.y, d.bt - q.at, ESC.hw * fk, q.at * 37 + d.id);
  if (e.ph === 'intro' && e.t > 2.75) return;   // 위로 날아가 사라진 뒤
  const au = g.createRadialGradient(p.x, p.y, p.R * .8, p.x, p.y, p.R * 3.4);
  au.addColorStop(0, hexA('#ff4a3a', .55 + .2 * pul)); au.addColorStop(1, hexA('#ff4a3a', 0));
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = au; disc(p.x, p.y, p.R * 3.4); g.restore();
  g.strokeStyle = hexA('#ff6a5a', .6 + .4 * pul); g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, p.R + 10 * fk + 6 * pul, 0, TAU); g.stroke();
  const top = viewTop();
  if (p.y > top + 70 * fk) { // 보이면: 위에서 내려 꽂는 화살표
    arrowDown(p.x, p.y - p.R - 34 * fk - 8 * Math.abs(Math.sin(T * 4)) * fk, c);
  } else { // 화면 위로 벗어났으면: 위쪽 가장자리에 방향 표시
    const x = clamp(p.x, viewL() + 40 * fk, viewR() - 40 * fk), y = top + 110 * viewW() / W0 + 4 * Math.sin(T * 5) * fk;   // 위쪽 진행 막대 아래
    g.fillStyle = hexA('#ff5a4a', .9); g.beginPath(); g.moveTo(x, y - 16 * fk); g.lineTo(x + 14 * fk, y + 6 * fk); g.lineTo(x - 14 * fk, y + 6 * fk); g.closePath(); g.fill();
  }
}
/** 화면을 위에서 아래로 쏟아져 내리는 불티 줄기: 위로 치고 올라가는 속도감. 화면 기준이라 상태 없이 시각만으로 자리를 정한다(창이 올라가는 속도 b.sv 만큼 더 빠르다) */
const RUSH = { n: 44, sp: [620, 1300], len: [50, 150] };
function drawRush(b, e) {
  const on = e.ph === 'run' ? 1 : clamp((e.t - ESC.fly[0]) / (ESC.fly[1] - ESC.fly[0]), 0, 1); if (!on) return;
  const T = G.T, fk = fs(), top = viewTop(), Hv = viewBot() - top, L = viewL(), w = viewW(), boost = Math.max(0, b.sv || 0) * 2;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = 0; i < RUSH.n; i++) {
    const h = k => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    const len = (RUSH.len[0] + (RUSH.len[1] - RUSH.len[0]) * h(2)) * fk, sp = RUSH.sp[0] + (RUSH.sp[1] - RUSH.sp[0]) * h(1) + boost;
    const y = top + ((h(3) * (Hv + len) + T * sp) % (Hv + len)) - len, x = L + h(4) * w + Math.sin(T * .7 + i) * 6 * fk;
    const near = h(5), a = on * (.16 + .34 * near), gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, 'rgba(255,120,50,0)'); gr.addColorStop(1, near > .75 ? 'rgba(255,236,200,' + a + ')' : 'rgba(255,150,70,' + a + ')');
    g.strokeStyle = gr; g.lineWidth = (.8 + 1.8 * near) * fk; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len); g.stroke();
  }
  g.restore();
}

/** 막다른 길의 폭발 한 번(a: 터진 뒤 지난 초, R: 크기). 흩어지는 연기 → 불덩이 → 충격파 → 로우폴리 파편 순서로 겹친다 */
const BLAST = { life: 1.5, smoke: 6, shards: 7 };
function drawBlast(x, y, a, R, seed) {
  if (a < 0 || a > BLAST.life) return;
  const h = k => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ex = easeOut(a / .5), fo = 1 - clamp((a - .35) / (BLAST.life - .35), 0, 1);
  for (let i = 0; i < BLAST.smoke; i++) { // 연기: 가장 오래 남고 천천히 부풀며 떠오른다
    const an = h(i) * TAU, d = R * (.25 + .55 * h(i + 9)) * ex, r = R * (.3 + .25 * h(i + 5)) * (.6 + .8 * ex);
    const sx = x + Math.cos(an) * d, sy = y + Math.sin(an) * d - a * 26, sg = g.createRadialGradient(sx, sy - r * .3, r * .1, sx, sy, r);
    sg.addColorStop(0, 'rgba(120,52,36,' + .32 * fo + ')'); sg.addColorStop(1, 'rgba(40,16,14,0)');
    g.fillStyle = sg; disc(sx, sy, r);
  }
  g.save(); g.globalCompositeOperation = 'lighter';
  const fb = clamp(1 - a / .9, 0, 1);
  if (fb > 0) { // 불덩이
    const r = R * (.45 + .85 * ex), gl = g.createRadialGradient(x, y, 0, x, y, r);
    gl.addColorStop(0, 'rgba(255,255,240,' + fb + ')'); gl.addColorStop(.3, 'rgba(255,214,120,' + .9 * fb + ')'); gl.addColorStop(.65, 'rgba(255,100,36,' + .6 * fb + ')'); gl.addColorStop(1, 'rgba(200,40,20,0)');
    g.fillStyle = gl; disc(x, y, r);
  }
  const sw = clamp(a / .4, 0, 1);
  if (sw < 1) { g.strokeStyle = 'rgba(255,240,210,' + (1 - sw) + ')'; g.lineWidth = 4 * (1 - sw) + 1; g.beginPath(); g.arc(x, y, R * (.3 + 1.3 * easeOut(sw)), 0, TAU); g.stroke(); }   // 충격파
  g.restore();
  const sf = clamp(1 - (a - .7) / .6, 0, 1);
  if (sf > 0) for (let i = 0; i < BLAST.shards; i++) { // 파편: 벽과 같은 현무암 조각이 달아오른 모서리를 달고 날아간다
    const an = h(i + 20) * TAU, d = R * (.2 + 1.3 * h(i + 30)) * easeOut(a / .9), sz = R * (.08 + .1 * h(i + 40)), rt = a * (4 + 6 * h(i + 50)) + h(i) * TAU;
    const px = x + Math.cos(an) * d, py = y + Math.sin(an) * d + a * a * 40;
    g.globalAlpha = sf; g.fillStyle = lit(MAGMA[i % 2], .7 + .4 * Math.cos(rt)); g.strokeStyle = 'rgba(255,230,180,.9)'; g.lineWidth = 1.5;
    g.beginPath(); for (let k = 0; k < 3; k++) { const q = rt + k * TAU / 3 + (k ? h(i + k) * .8 : 0); k ? g.lineTo(px + Math.cos(q) * sz, py + Math.sin(q) * sz) : g.moveTo(px + Math.cos(q) * sz, py + Math.sin(q) * sz); }
    g.closePath(); g.fill(); g.stroke(); g.globalAlpha = 1;
  }
}

function arrowDown(x, y, col) {
  const fk = fs(), w = 16 * fk, h = 26 * fk;
  g.fillStyle = hexA(col, .95); g.strokeStyle = 'rgba(255,240,220,.9)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - w * .45, y - h); g.lineTo(x + w * .45, y - h); g.lineTo(x + w * .45, y - h * .35); g.lineTo(x + w, y - h * .35); g.lineTo(x, y + h * .2); g.lineTo(x - w, y - h * .35); g.lineTo(x - w * .45, y - h * .35); g.closePath(); g.fill(); g.stroke();
}
