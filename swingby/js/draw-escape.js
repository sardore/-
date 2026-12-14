/* 베텔게우스 외피 탈출(escape.js)의 그림: 외피, 용암 회랑(빛나는 길·용암 잔해 벽), 목적지 표시 */
import { G, g } from './state.js';
import { TAU, clamp, hexA } from './util.js';
import { ATK } from './data.js';
import { fs, arenaK } from './stats.js';
import { viewTop, viewBot, arenaH } from './camera.js';
import { txt } from './gfx.js';
import { ESC } from './escape.js';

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

/* ---------- 용암 잔해 덩어리: 모양 6가지를 미리 그려 두고 돌려 쓴다 ---------- */
const SPR = [], SR = 36, SS = 112;   // 기준 반지름 · 그림 크기(빛무리 포함)
function hash(a, b) { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
function chunkSprite(v) {
  if (SPR[v]) return SPR[v];
  const cv = document.createElement('canvas'); cv.width = cv.height = SS;
  const c = cv.getContext('2d'), o = SS / 2, n = 9 + v % 3;
  const gl = c.createRadialGradient(o, o, SR * .5, o, o, o); gl.addColorStop(0, 'rgba(255,110,40,.3)'); gl.addColorStop(1, 'rgba(255,70,20,0)');
  c.fillStyle = gl; c.fillRect(0, 0, SS, SS);   // 바깥 열기
  const pts = [];
  for (let i = 0; i < n; i++) { const an = i / n * TAU + hash(v, i) * .4, rr = SR * (.74 + .32 * hash(i, v + 9)); pts.push([o + Math.cos(an) * rr, o + Math.sin(an) * rr]); }
  const body = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  const bg = c.createRadialGradient(o - 10, o - 12, 2, o, o, SR * 1.05); bg.addColorStop(0, '#6a3222'); bg.addColorStop(.55, '#2e120a'); bg.addColorStop(1, '#140604');
  c.fillStyle = bg; body(); c.fill();
  c.save(); body(); c.clip();
  for (let k = 0; k < 3 + v % 2; k++) { // 갈라진 틈으로 비치는 용암
    let x = o + (hash(v, k + 20) - .5) * SR * .5, y = o + (hash(k, v + 30) - .5) * SR * .5, an = hash(v + k, 40) * TAU;
    const seg = [[x, y]];
    for (let s = 0; s < 4; s++) { an += (hash(v * 7 + k, s) - .5) * 1.6; x += Math.cos(an) * SR * .32; y += Math.sin(an) * SR * .32; seg.push([x, y]); }
    for (const [w, col, bl] of [[5, 'rgba(255,90,20,.55)', 10], [2.4, '#ff9a3a', 6], [1, '#ffe6a0', 0]]) {
      c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.shadowColor = '#ff6a10'; c.shadowBlur = bl;
      c.beginPath(); seg.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    }
  }
  c.shadowBlur = 0;
  const pool = c.createRadialGradient(o + SR * .25, o + SR * .3, 0, o + SR * .25, o + SR * .3, SR * .35); pool.addColorStop(0, 'rgba(255,230,150,.9)'); pool.addColorStop(.5, 'rgba(255,120,40,.6)'); pool.addColorStop(1, 'rgba(255,80,20,0)');
  c.fillStyle = pool; c.fillRect(0, 0, SS, SS);   // 아래쪽에 고인 용암
  c.restore();
  c.strokeStyle = 'rgba(255,150,70,.75)'; c.lineWidth = 1.6; body(); c.stroke();   // 달아오른 테두리
  c.strokeStyle = 'rgba(255,220,190,.3)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(pts[n - 2][0], pts[n - 2][1]); c.lineTo(pts[n - 1][0], pts[n - 1][1]); c.lineTo(pts[0][0], pts[0][1]); c.stroke();   // 윗면 반사
  SPR[v] = cv; return cv;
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
    const k = ch.r / SR, sp = chunkSprite(ch.v);
    c.save(); c.translate(ch.x, ch.y); c.rotate(ch.a); c.drawImage(sp, -SS / 2 * k, -SS / 2 * k, SS * k, SS * k); c.restore();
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
    const x = clamp(p.x, 40 * fk, G.w - 40 * fk), y = top + 110 * arenaK() + 4 * Math.sin(T * 5) * fk;   // 위쪽 진행 막대 아래
    g.fillStyle = hexA('#ff5a4a', .9); g.beginPath(); g.moveTo(x, y - 16 * fk); g.lineTo(x + 14 * fk, y + 6 * fk); g.lineTo(x - 14 * fk, y + 6 * fk); g.closePath(); g.fill();
    txt('목적지', x, y + 24 * fk, 12 * fk, '#ffd0c0', 'center', 800);
  }
}
function arrowDown(x, y, col) {
  const fk = fs(), w = 16 * fk, h = 26 * fk;
  g.fillStyle = hexA(col, .95); g.strokeStyle = 'rgba(255,240,220,.9)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - w * .45, y - h); g.lineTo(x + w * .45, y - h); g.lineTo(x + w * .45, y - h * .35); g.lineTo(x + w, y - h * .35); g.lineTo(x, y + h * .2); g.lineTo(x - w, y - h * .35); g.lineTo(x - w * .45, y - h * .35); g.closePath(); g.fill(); g.stroke();
}
