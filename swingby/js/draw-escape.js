/* 베텔게우스 외피 탈출(escape.js)의 그림: 외피, 용암 회랑(빛나는 길·용암 잔해 벽), 목적지 표시 */
import { G, g } from './state.js';
import { TAU, W0, clamp, hexA } from './util.js';
import { ATK } from './data.js';
import { fs } from './stats.js';
import { viewTop, viewBot, viewL, viewR, viewW, arenaH } from './camera.js';
import { txt } from './gfx.js';
import { ESC } from './escape.js';
import { roughMesh } from './draw-planet2.js';
import { rotMat, drawMesh, noise3 } from './geo3d.js';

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
const rockGeo = [];
function rockShape(v) {
  if (rockGeo[v]) return rockGeo[v];
  const mesh = roughMesh({ ph: v * 1.37 + .21 }), seed = v * 2.1 + 1;
  const cols = mesh.c.map(([x, y, z]) => { const n = noise3(x, y, z, seed, .3); return n < -.5 ? MAGMA[1] : n < -.36 ? MAGMA[0] : n > .15 ? BASALT[1] : BASALT[0]; });
  return (rockGeo[v] = { mesh, cols });
}
function drawRock(c, ch) {
  const R = rockShape(ch.v % ROCKS);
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
  // 길: 용암빛이 은은하게 비치는 바닥(갈림길도 똑같이 보인다)
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  const ribbon = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let on = false; for (const p of pts) { if (p.y < top - hw || p.y > bot + hw) { on = false; continue; } on ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); on = true; } g.stroke(); };
  const vis = pts => pts.filter(p => p.y > top - hw * 2 && p.y < bot + hw * 2);
  const main = vis(e.line);
  ribbon(main, hw * 2, 'rgba(255,80,30,.07)'); ribbon(main, hw * 1.1, 'rgba(255,130,60,.05)');
  for (const d of e.decoys) {
    if (d.boom) continue;
    const pts = []; for (let y = d.yF; y >= d.yE; y -= 36 * fk) pts.push({ x: d.D(y), y });
    const v = vis(pts); ribbon(v, hw * 1.8, 'rgba(255,80,30,.07)'); ribbon(v, hw, 'rgba(255,130,60,.05)');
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
  if (e.ph === 'intro' && e.t > 2.75) return;   // 위로 날아가 사라진 뒤
  const au = g.createRadialGradient(p.x, p.y, p.R * .8, p.x, p.y, p.R * 3.4);
  au.addColorStop(0, hexA('#ff4a3a', .55 + .2 * pul)); au.addColorStop(1, hexA('#ff4a3a', 0));
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = au; disc(p.x, p.y, p.R * 3.4); g.restore();
  g.strokeStyle = hexA('#ff6a5a', .6 + .4 * pul); g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, p.R + 10 * fk + 6 * pul, 0, TAU); g.stroke();
  const top = viewTop();
  if (p.y > top + 70 * fk) { // 보이면: 위에서 내려 꽂는 화살표와 글자
    const ay = p.y - p.R - 34 * fk - 8 * Math.abs(Math.sin(T * 4)) * fk;
    arrowDown(p.x, ay, c);
    txt('목적지', p.x, ay - 30 * fk, 15 * fk, '#ffd0c0', 'center', 800);
  } else { // 화면 위로 벗어났으면: 위쪽 가장자리에 방향 표시
    const x = clamp(p.x, viewL() + 40 * fk, viewR() - 40 * fk), y = top + 110 * viewW() / W0 + 4 * Math.sin(T * 5) * fk;   // 위쪽 진행 막대 아래
    g.fillStyle = hexA('#ff5a4a', .9); g.beginPath(); g.moveTo(x, y - 16 * fk); g.lineTo(x + 14 * fk, y + 6 * fk); g.lineTo(x - 14 * fk, y + 6 * fk); g.closePath(); g.fill();
    txt('목적지', x, y + 24 * fk, 12 * fk, '#ffd0c0', 'center', 800);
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

function arrowDown(x, y, col) {
  const fk = fs(), w = 16 * fk, h = 26 * fk;
  g.fillStyle = hexA(col, .95); g.strokeStyle = 'rgba(255,240,220,.9)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - w * .45, y - h); g.lineTo(x + w * .45, y - h); g.lineTo(x + w * .45, y - h * .35); g.lineTo(x + w, y - h * .35); g.lineTo(x, y + h * .2); g.lineTo(x - w, y - h * .35); g.lineTo(x - w * .45, y - h * .35); g.closePath(); g.fill(); g.stroke();
}
