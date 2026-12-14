/* 배경: 하늘 그라데이션 · 옅은 구름 · 먼지 · 발밑의 거대한 행성 · 가장자리 비네트.
 * 발밑 행성은 표면 여섯 층 · 구름 · 대기로 입체감을 낸다.
 * 바이옴마다 색과 분위기가 확실히 다르고, 바이옴이 바뀌면 색이 부드럽게 넘어간다. */
import { G, V, g } from './state.js';
import { TAU, rnd } from './util.js';
import { icosphere, rotMat, drawMesh, noise3, hslRgb, rot, LIGHT } from './geo3d.js';
import { BIOMES } from './data.js';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lerp = (a, b, k) => a + (b - a) * k;
const hueLerp = (a, b, k) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;

/** 바이옴의 look 을 숫자 배열로 풀어 둔다 (색 보간용) */
const LOOKS = {};
for (const k in BIOMES) {
  const l = BIOMES[k].look;
  LOOKS[k] = { top: rgb(l.sky[0]), bot: rgb(l.sky[1]), haze: l.haze.slice(), cl: l.cl, dust: rgb(l.dust[0]), ds: l.dust[1], rise: l.dust[2], vig: rgb(l.vig[0]), va: l.vig[1] };
}
const copy = l => ({ top: l.top.slice(), bot: l.bot.slice(), haze: l.haze.slice(), cl: l.cl, dust: l.dust.slice(), ds: l.ds, rise: l.rise, vig: l.vig.slice(), va: l.va });
const cur = copy(LOOKS.normal);       // 지금 화면에 쓰는 (보간 중인) 모습
let lastT = 0;

function blend(to, k) {
  for (const key of ['top', 'bot', 'dust', 'vig']) cur[key] = cur[key].map((v, i) => lerp(v, to[key][i], k));
  cur.haze = [hueLerp(cur.haze[0], to.haze[0], k), lerp(cur.haze[1], to.haze[1], k), lerp(cur.haze[2], to.haze[2], k)];
  for (const key of ['cl', 'ds', 'rise', 'va']) cur[key] = lerp(cur[key], to[key], k);
}
const css = (c, a) => 'rgba(' + c.map(Math.round).join(',') + ',' + (a == null ? 1 : a) + ')';

const dust = [], clouds = [];
/** 구름 세기 배율: 발밑 행성이 배경의 주인공이라 하늘의 안개는 옅게 깐다 */
const CLOUD = .5;
/* 발밑 행성: 화면 아래에 거대한 행성의 윗부분이 걸려 있다. 위로 올라갈수록 조금씩 가라앉는다(시차).
 *  - 표면: 돌지 않는 잘게 나눈 다면체에 깊은 바다 · 얕은 바다 · 해안 · 땅 · 고원 · 눈 덮인 봉우리 여섯 층. 색은 지금 바이옴의 안개 색에서 뽑는다.
 *  - 구름: 표면 위에 떠서 표면보다 조금 빨리 도는 뭉게구름. 둥근 면을 따라 눌려 보여서 곡면이 드러난다.
 *  - 대기: 지평선 쪽은 대기 색으로 뿌옇게(멀리 있음), 아래쪽은 그늘. 해를 받는 왼쪽 테두리가 더 밝다.
 * 표면은 따로 그려 둔 판을 얹고, 구름만 매 장면 그린다(drawGround).
 * 전부 무대(행성·보스)보다 어둡고 옅게 깔아 눈을 뺏지 않는다 */
/* M: 표면을 보여 주는 각도. 보이는 부분에 바다와 땅이 반쯤씩, 여섯 층이 고루 보이는 각도로 골랐다 */
const GROUND = { mesh: icosphere(4), M: rotMat(2.1, .3, .12), top: .74, sink: .14, par: .004, size: 1.05 };
const GN = GROUND.mesh.c.map(([x, y, z]) => noise3(x, y, z, 4.2, .5) + .3 * noise3(x * 2.4, y * 2.4, z * 2.4, 9.1, 1));
const CUT = (() => { const v = GN.slice().sort((p, q) => p - q), q = k => v[Math.floor(v.length * k)]; return [q(.24), q(.5), q(.56), q(.78), q(.92)]; })();   // 층 경계(면 비율로)
const PUFFS = [];   // 구름: 덩어리 18개, 덩어리마다 뭉게 4~7개
for (let i = 0; i < 18; i++) {
  const u = [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], l = Math.hypot(...u) || 1, n = 4 + (Math.random() * 4 | 0);
  for (let j = 0; j < n; j++) { const v = u.map(c => c / l + rnd(-.07, .07)), m = Math.hypot(...v); PUFFS.push({ v: v.map(c => c / m), r: rnd(.025, .055) }); }
}
/** 발밑 행성의 표면·대기·그늘을 ctx 에 그린다. 지평선이 y0, 화면 아래가 VH 인 좌표. 표면은 돌지 않는다(움직임은 구름이 맡는다) */
function paintGround(ctx, VW, VH, y0) {
  const R = Math.max(VW, VH) * GROUND.size, cx = VW / 2, cy = y0 + R;
  const [h, s] = cur.haze, hs = (dh, ks, l) => [...hslRgb(h + dh, s * ks, l), 0, 1];
  const PAL = [hs(-25, .65, 15), hs(-15, .6, 23), hs(-6, .5, 33), hs(18, .45, 29), hs(32, .35, 37), hs(10, .15, 64)];
  const atm = ctx.createRadialGradient(cx, cy, R * .96, cx, cy, R * 1.13);   // 대기: 테두리에서 밝게 번진다
  atm.addColorStop(0, 'hsla(' + h + ',' + s + '%,70%,0)'); atm.addColorStop(.3, 'hsla(' + h + ',' + s + '%,70%,.42)'); atm.addColorStop(1, 'hsla(' + h + ',' + s + '%,55%,0)');
  ctx.fillStyle = atm; ctx.fillRect(0, y0 - R * .14, VW, VH - y0 + R * .14);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();   // 테두리는 매끈한 원, 안쪽 면만 각진다
  drawMesh(GROUND.mesh, GROUND.M, cx, cy, R * 1.03, (i, n) => {
    const sx = cx + n[0] * R, sy = cy + n[1] * R; if (sy > VH + 60 || sx < -60 || sx > VW + 60) return null;   // 화면 밖 면은 건너뛴다
    const v = GN[i]; let k = 0; while (k < 5 && v > CUT[k]) k++; return PAL[k];
  }, { amb: .32, rim: 0, seam: true, ctx });
  const sh = ctx.createLinearGradient(0, y0, 0, Math.max(VH, y0 + 10));   // 지평선은 대기에 묻혀 뿌옇고, 아래로 갈수록 그늘
  sh.addColorStop(0, 'hsla(' + h + ',' + s + '%,62%,.38)'); sh.addColorStop(.18, 'hsla(' + h + ',' + s + '%,50%,.08)'); sh.addColorStop(.5, 'rgba(0,0,0,.08)'); sh.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = sh; ctx.fillRect(0, y0, VW, VH - y0);
  const rs = ctx.createLinearGradient(cx + R, 0, cx - R * .3, 0); rs.addColorStop(0, 'rgba(0,0,0,.35)'); rs.addColorStop(1, 'rgba(0,0,0,0)');   // 해에서 먼 오른쪽은 어둑하다
  ctx.fillStyle = rs; ctx.fillRect(0, y0, VW, VH - y0);
  ctx.restore();
  const lm = ctx.createLinearGradient(cx - VW / 2, 0, cx + VW / 2, 0);   // 빛을 받는 테두리: 왼쪽(해 쪽)이 더 밝다
  lm.addColorStop(0, 'hsla(' + h + ',' + s + '%,86%,.9)'); lm.addColorStop(.55, 'hsla(' + h + ',' + s + '%,80%,.45)'); lm.addColorStop(1, 'hsla(' + h + ',' + s + '%,74%,.18)');
  ctx.strokeStyle = lm; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI * .95, -Math.PI * .05); ctx.stroke();
}
/** 구름 한 덩이 그림(부드러운 원). 색은 안개 색에서, 구름마다 세기는 globalAlpha 로 */
function paintPuff(ctx, h) {
  const cg = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  cg.addColorStop(0, 'hsla(' + h + ',25%,82%,1)'); cg.addColorStop(.6, 'hsla(' + h + ',25%,78%,.45)'); cg.addColorStop(1, 'hsla(' + h + ',25%,75%,0)');
  ctx.clearRect(0, 0, 64, 64); ctx.fillStyle = cg; ctx.fillRect(0, 0, 64, 64);
}
/** 구름: 표면 위를 천천히 돈다. 둥근 면을 따라 눌린 타원이라 곡면이 드러나고, 빛을 받는 쪽이 진하다 */
function drawPuffs(VW, VH, T, cx, cy, R) {
  const CM = rotMat(T * .0095 + .7, .3, .12);
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
  for (const p of PUFFS) {
    const q = rot(CM, p.v); if (q[2] < .04) continue;
    const sx = cx + q[0] * R * 1.035, sy = cy + q[1] * R * 1.035, rr = p.r * R; if (sy - rr > VH || sx < -rr || sx > VW + rr) continue;
    const d = Math.max(0, q[0] * LIGHT[0] + q[1] * LIGHT[1] + q[2] * LIGHT[2]);
    g.save(); g.translate(sx, sy); g.rotate(Math.atan2(q[1], q[0])); g.scale(Math.max(.18, q[2]), 1); g.globalAlpha = .22 + .3 * d;
    g.drawImage(GC.puff, -rr, -rr, rr * 2, rr * 2); g.restore();
  }
  g.restore();
}
/** 표면은 따로 만든 판에 한 번 그려 두고 크기·색이 바뀔 때만 다시 그린다(색 키는 거칠게 잘라 바이옴이 넘어갈 때도 몇 번만). 시차로 가라앉는 만큼은 판을 내려서 얹는다 */
const GC = { c: null, ctx: null, key: '', puff: null, pk: '' };
function drawGround(VW, VH, T) {
  const R = Math.max(VW, VH) * GROUND.size, base = VH * GROUND.top, pad = Math.ceil(R * .14) + 4, H = VH - base + pad + VH * GROUND.sink, k = V.DPR * V.S;
  const y0 = VH * (GROUND.top + Math.min(GROUND.sink, Math.max(0, -G.camY) * GROUND.par / VH));
  const [h, s, l] = cur.haze, key = VW + ',' + VH + ',' + k + ',' + Math.round(h / 3) + ',' + Math.round(s / 3) + ',' + Math.round(l / 3);
  if (!GC.c) { GC.c = document.createElement('canvas'); GC.ctx = GC.c.getContext('2d'); GC.puff = document.createElement('canvas'); GC.puff.width = GC.puff.height = 64; }
  if (key !== GC.key) {
    const w = Math.ceil(VW * k), hh = Math.ceil(H * k);
    if (GC.c.width !== w || GC.c.height !== hh) { GC.c.width = w; GC.c.height = hh; } else GC.ctx.clearRect(0, 0, w, hh);
    GC.ctx.setTransform(k, 0, 0, k, 0, pad * k - base * k);
    paintGround(GC.ctx, VW, VH + VH * GROUND.sink, base); GC.key = key;
    const pk = String(Math.round(h / 6)); if (pk !== GC.pk) { paintPuff(GC.puff.getContext('2d'), h); GC.pk = pk; }
  }
  g.drawImage(GC.c, 0, y0 - pad, VW, H);
  drawPuffs(VW, VH, T, VW / 2, y0 + R, R);
}
for (let i = 0; i < 110; i++) dust.push({ x: Math.random(), y: Math.random() * 2000, z: rnd(.08, .5), s: rnd(.5, 1.7) });
for (let i = 0; i < 8; i++) clouds.push({ x: Math.random(), y: i * 260 + rnd(-60, 60), r: rnd(.5, .95), z: rnd(.12, .3), ph: rnd(0, TAU), hs: rnd(-24, 24) });

export function drawBackdrop() {
  const { VW, VH } = V, T = G.T;
  blend(LOOKS[G.biome], Math.min(1, Math.max(0, T - lastT) * 2.2)); lastT = T;
  const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, css(cur.top)); sky.addColorStop(1, css(cur.bot));
  g.fillStyle = sky; g.fillRect(0, 0, VW, VH);

  // 구름: 시차를 두고 천천히 흐르는 큰 안개 덩어리
  const m = VH + 500, [h, s, l] = cur.haze;
  for (const c of clouds) {
    const y = (((c.y - G.camY * c.z) % m) + m) % m - 250, x = (c.x + .04 * Math.sin(T * .1 + c.ph)) * VW, r = c.r * VW * 1.05;
    const cg = g.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, 'hsla(' + (h + c.hs) + ',' + s + '%,' + l + '%,' + CLOUD * cur.cl * (.8 + .2 * Math.sin(T * .5 + c.ph)) + ')'); cg.addColorStop(1, 'hsla(' + (h + c.hs) + ',' + s + '%,' + l + '%,0)');
    g.fillStyle = cg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 먼지: 바이옴마다 색·크기·흐르는 방향이 다르다 (적색 지대는 불씨처럼 떠오른다)
  const dm = VH + 20; g.fillStyle = css(cur.dust);
  for (const b of dust) {
    g.globalAlpha = Math.min(1, .25 + b.z * 1.2); const sz = b.s * cur.ds;
    g.fillRect(b.x * VW, (((b.y - G.camY * b.z - T * cur.rise * b.z * 14) % dm) + dm) % dm - 10, sz, sz);
  }
  g.globalAlpha = 1;

  drawGround(VW, VH, T);

  // 가장자리 비네트
  if (cur.va > .01) {
    const vg = g.createRadialGradient(VW / 2, VH / 2, VH * .22, VW / 2, VH / 2, VH * .82);
    vg.addColorStop(0, css(cur.vig, 0)); vg.addColorStop(1, css(cur.vig, cur.va)); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
  }
  if (G.boss) { // 보스의 빛이 위에서 내려온다
    const hh = G.boss.d.hue, rg = g.createRadialGradient(VW / 2, 0, 0, VW / 2, 0, VH * .9);
    rg.addColorStop(0, 'hsla(' + hh + ',90%,50%,.16)'); rg.addColorStop(1, 'hsla(' + hh + ',90%,50%,0)'); g.fillStyle = rg; g.fillRect(0, 0, VW, VH);
  }
}
