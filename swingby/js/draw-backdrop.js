/* 배경: 하늘 그라데이션 · 하늘 연출 · 옅은 구름 · 먼지 · 발밑의 거대한 행성 · 가장자리 비네트.
 * 하늘·대기·발밑 행성·하늘 연출은 스테이지 테마(data.js THEMES, 연출은 draw-theme.js), 먼지·가장자리 색은 바이옴이 정한다.
 * 블랙쉽(테마 없음)은 바이옴의 하늘을 쓴다. 바뀌면 색이 부드럽게 넘어간다. */
import { G, V, g, hereZone } from './state.js';
import { TAU, rnd, lerp } from './util.js';
import { icosphere, rotMat, drawMesh, noise3, hslRgb, rot, LIGHT } from './geo3d.js';
import { BIOMES } from './data.js';
import { keep } from './sprite-keep.js';
import { stageTheme } from './progress.js';
import { drawSkyFx } from './draw-theme.js';
import { abyssK, abyssLook } from './draw-theme-deep.js';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hueLerp = (a, b, k) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;

/** 바이옴의 look 을 숫자 배열로 풀어 둔다 (색 보간용) */
const LOOKS = {};
for (const k in BIOMES) {
  const l = BIOMES[k].look;
  LOOKS[k] = { top: rgb(l.sky[0]), bot: rgb(l.sky[1]), haze: l.haze.slice(), cl: l.cl, dust: rgb(l.dust[0]), ds: l.dust[1], rise: l.dust[2], vig: rgb(l.vig[0]), va: l.vig[1] };
}
const copy = l => ({ top: l.top.slice(), bot: l.bot.slice(), haze: l.haze.slice(), cl: l.cl, dust: l.dust.slice(), ds: l.ds, rise: l.rise, vig: l.vig.slice(), va: l.va });
const cur = copy(LOOKS.normal);       // 지금 화면에 쓰는 (보간 중인) 모습
const TLOOK = new Map();
/** 목표 모습: 하늘·대기·구름은 테마, 먼지·가장자리는 바이옴. 테마가 없으면 바이옴 그대로 */
function target(th) {
  const z = hereZone(), b = LOOKS[z]; if (!th) return b;
  if (th.deep) return Object.assign(copy(b), abyssLook(abyssK()));   // 무한 모드: 깊이에 따라 매번 다시 잡는다
  let m = TLOOK.get(th); if (!m) TLOOK.set(th, m = {});
  return m[z] || (m[z] = Object.assign(copy(b), { top: rgb(th.sky[0]), bot: rgb(th.sky[1]), haze: th.haze.slice(), cl: th.cl }));
}
let lastT = 0;

function blend(to, k) {
  for (const key of ['top', 'bot', 'dust', 'vig']) cur[key] = cur[key].map((v, i) => lerp(v, to[key][i], k));
  cur.haze = [hueLerp(cur.haze[0], to.haze[0], k), lerp(cur.haze[1], to.haze[1], k), lerp(cur.haze[2], to.haze[2], k)];
  for (const key of ['cl', 'ds', 'rise', 'va']) cur[key] = lerp(cur[key], to[key], k);
}
/** 화면 높이 sy 에서 지금 하늘의 밝기(0~1, 상대 휘도). 무한 모드 중력장 점선이 배경 밝기에 맞춰 색을 고른다(draw-planet.js capRing) */
export function skyLum(sy) {
  const u = Math.min(1, Math.max(0, sy / V.VH)), c = cur.top.map((v, i) => lerp(v, cur.bot[i], u));
  return (.2126 * c[0] + .7152 * c[1] + .0722 * c[2]) / 255;
}
const css = (c, a) => 'rgba(' + c.map(Math.round).join(',') + ',' + (a == null ? 1 : a) + ')';

const dust = [], clouds = [];
/** 구름 세기 배율: 발밑 행성이 배경의 주인공이라 하늘의 안개는 옅게 깐다 */
const CLOUD = .5;
/* 발밑 행성: 화면 아래에 거대한 행성의 윗부분이 걸려 있다. 위로 올라갈수록 조금씩 가라앉는다(시차).
 *  - 표면: 돌지 않는 잘게 나눈 다면체를 여섯 층으로 칠한다. 층을 가르는 무늬(대륙·모래 능선·얼음 판·용암 균열·결정·가로 띠·부서진 암반)와 색은 테마의 ground,
 *    테마가 없으면 대륙 무늬에 대기 색에서 뽑은 색.
 *  - 구름: 표면 위에 떠서 표면보다 조금 빨리 도는 뭉게구름. 둥근 면을 따라 눌려 보여서 곡면이 드러난다.
 *  - 대기: 지평선 쪽은 대기 색으로 뿌옇게(멀리 있음), 아래쪽은 그늘. 해를 받는 왼쪽 테두리가 더 밝다.
 * 표면은 따로 그려 둔 판을 얹고, 구름만 매 장면 그린다(drawGround).
 * 전부 무대(행성·보스)보다 어둡고 옅게 깔아 눈을 뺏지 않는다 */
/* M: 표면을 보여 주는 각도. 보이는 부분에 바다와 땅이 반쯤씩, 여섯 층이 고루 보이는 각도로 골랐다 */
const GROUND = { mesh: icosphere(4), M: rotMat(2.1, .3, .12), top: .74, sink: .14, par: .004, size: 1.05 };
/** 표면 무늬: f 면 중심 → 값, q 층 경계(면 비율, 값이 클수록 높은 층), edge 면 테두리 색(없으면 틈만 메운다) */
const STYLES = {
  land:    { f: ([x, y, z]) => noise3(x, y, z, 4.2, .5) + .3 * noise3(x * 2.4, y * 2.4, z * 2.4, 9.1, 1), q: [.24, .5, .56, .78, .92] },
  dune:    { f: ([x, y, z]) => Math.sin((x * .6 + y * 5.5 + z * .4) * 3 + 2 * noise3(x, y, z, 3.3, .6)) + .25 * noise3(x * 3, y * 3, z * 3, 7.7, 1), q: [.2, .4, .6, .8, .93] },
  ice:     { f: ([x, y, z]) => noise3(x * 1.6, y * 1.6, z * 1.6, 2.1, .8) + .5 * noise3(x * 5, y * 5, z * 5, 6.6, 1), q: [.15, .35, .55, .75, .9], edge: 'rgba(235,250,255,.07)' },
  lava:    { f: ([x, y, z]) => 1 - Math.abs(noise3(x * 2.2, y * 2.2, z * 2.2, 5.5, .7)), q: [.3, .55, .72, .84, .93] },
  crystal: { f: ([x, y, z]) => noise3(x * 3, y * 3, z * 3, 8.8, 1), q: [.2, .4, .6, .8, .93], edge: 'rgba(170,225,255,.16)' },
  gas:     { f: ([x, y, z]) => Math.sin(y * 14 + 1.4 * noise3(x, y, z, 1.7, .5)), q: [.18, .36, .54, .72, .88] },
  shard:   { f: ([x, y, z]) => 1 - Math.abs(noise3(x * 2.6, y * 2.6, z * 2.6, 4.4, .9)), q: [.3, .55, .75, .9, .965], edge: 'rgba(190,150,255,.1)' }
};
const FIELD = {};
/** 무늬의 면별 값과 층 경계(처음 쓸 때 한 번 계산) */
function field(style) {
  if (FIELD[style]) return FIELD[style];
  const S = STYLES[style], v = GROUND.mesh.c.map(S.f), so = v.slice().sort((p, q) => p - q);
  return (FIELD[style] = { v, cut: S.q.map(k => so[Math.floor(so.length * k)]), edge: S.edge });
}
const PUFFS = [];   // 구름: 덩어리 18개, 덩어리마다 뭉게 4~7개
for (let i = 0; i < 18; i++) {
  const u = [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], l = Math.hypot(...u) || 1, n = 4 + (Math.random() * 4 | 0);
  for (let j = 0; j < n; j++) { const v = u.map(c => c / l + rnd(-.07, .07)), m = Math.hypot(...v); PUFFS.push({ v: v.map(c => c / m), r: rnd(.025, .055) }); }
}
/** 발밑 행성의 표면·대기·그늘을 ctx 에 그린다. 지평선이 y0, 화면 아래가 VH 인 좌표. 표면은 돌지 않는다(움직임은 구름이 맡는다) */
/** 대기·테두리 빛을 겹쳐 칠하는 횟수: 예전에는 판을 덜 지운 채 여러 번 다시 그려 대기가 겹겹이 쌓인 밝은 모습이었다. 그 모습을 고정값으로 남긴다 */
const ATM_STACK = 8;
function paintGround(ctx, VW, VH, y0, gd, haze) {
  const R = Math.max(VW, VH) * GROUND.size, cx = VW / 2, cy = y0 + R;
  const [h, s] = haze, hs = (dh, ks, l) => [...hslRgb(h + dh, s * ks, l), 0, 1];
  const PAL = gd ? gd.pal.map(([ph, ps, pl], i) => [...hslRgb(ph, ps, pl), gd.glow && gd.glow.includes(i) ? .6 : 0, 1])
    : [hs(-25, .65, 15), hs(-15, .6, 23), hs(-6, .5, 33), hs(18, .45, 29), hs(32, .35, 37), hs(10, .15, 64)];
  const F = field(gd ? gd.style : 'land');
  const atm = ctx.createRadialGradient(cx, cy, R * .96, cx, cy, R * 1.13);   // 대기: 테두리에서 밝게 번진다
  atm.addColorStop(0, 'hsla(' + h + ',' + s + '%,70%,0)'); atm.addColorStop(.3, 'hsla(' + h + ',' + s + '%,70%,.42)'); atm.addColorStop(1, 'hsla(' + h + ',' + s + '%,55%,0)');
  ctx.fillStyle = atm; for (let i = 0; i < ATM_STACK; i++) ctx.fillRect(0, y0 - R * .14, VW, VH - y0 + R * .14);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();   // 테두리는 매끈한 원, 안쪽 면만 각진다
  drawMesh(GROUND.mesh, GROUND.M, cx, cy, R * 1.03, (i, n) => {
    const sx = cx + n[0] * R, sy = cy + n[1] * R; if (sy > VH + 60 || sx < -60 || sx > VW + 60) return null;   // 화면 밖 면은 건너뛴다
    const v = F.v[i]; let k = 0; while (k < 5 && v > F.cut[k]) k++; return PAL[k];
  }, { amb: .32, rim: 0, seam: !F.edge, edge: F.edge, ew: 1, ctx });
  const sh = ctx.createLinearGradient(0, y0, 0, Math.max(VH, y0 + 10));   // 지평선은 대기에 묻혀 뿌옇고, 아래로 갈수록 그늘
  sh.addColorStop(0, 'hsla(' + h + ',' + s + '%,62%,.38)'); sh.addColorStop(.18, 'hsla(' + h + ',' + s + '%,50%,.08)'); sh.addColorStop(.5, 'rgba(0,0,0,.08)'); sh.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = sh; ctx.fillRect(0, y0, VW, VH - y0);
  const rs = ctx.createLinearGradient(cx + R, 0, cx - R * .3, 0); rs.addColorStop(0, 'rgba(0,0,0,.35)'); rs.addColorStop(1, 'rgba(0,0,0,0)');   // 해에서 먼 오른쪽은 어둑하다
  ctx.fillStyle = rs; ctx.fillRect(0, y0, VW, VH - y0);
  ctx.restore();
  const lm = ctx.createLinearGradient(cx - VW / 2, 0, cx + VW / 2, 0);   // 빛을 받는 테두리: 왼쪽(해 쪽)이 더 밝다
  lm.addColorStop(0, 'hsla(' + h + ',' + s + '%,86%,.9)'); lm.addColorStop(.55, 'hsla(' + h + ',' + s + '%,80%,.45)'); lm.addColorStop(1, 'hsla(' + h + ',' + s + '%,74%,.18)');
  ctx.strokeStyle = lm; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI * .95, -Math.PI * .05); for (let i = 0; i < ATM_STACK; i++) ctx.stroke();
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
/** 표면은 따로 만든 판에 한 번 그려 두고, 크기·테마(목표 대기 색)가 바뀔 때만 다시 그린다.
 * 색이 바뀔 때는 하늘처럼 서서히 넘어가도록 이전 판 위에 새 판을 겹쳐 밝힌다(fade). 보간 중인 색마다 다시 그리면
 * 메시 면이 많아 스테이지 시작 몇 초 동안 프레임이 크게 끊긴다. 시차로 가라앉는 만큼은 판을 내려서 얹는다 */
const plate = () => { const c = document.createElement('canvas'); return { c, ctx: c.getContext('2d') }; };
const GC = { c: null, ctx: null, old: null, fade: 1, size: '', key: '', puff: null, pk: '', ok: null };
function drawGround(VW, VH, T, th, to, k) {
  const R = Math.max(VW, VH) * GROUND.size, base = VH * GROUND.top, pad = Math.ceil(R * .14) + 4, H = VH - base + pad + VH * GROUND.sink, dk = V.DPR * V.S;
  const y0 = VH * (GROUND.top + Math.min(GROUND.sink, Math.max(0, -G.camY) * GROUND.par / VH));
  const size = VW + ',' + VH + ',' + dk, keyOf = ([h, s, l]) => (th ? th.id : '-') + ',' + Math.round(h / 3) + ',' + Math.round(s / 3) + ',' + Math.round(l / 3), key = keyOf(to.haze);
  const w = Math.ceil(VW * dk), hh = Math.ceil(H * dk);
  const paint = (P, haze) => {
    if (P.c.width !== w || P.c.height !== hh) { P.c.width = w; P.c.height = hh; } else { P.ctx.setTransform(1, 0, 0, 1, 0, 0); P.ctx.clearRect(0, 0, w, hh); }   // 변환을 풀고 지운다(예전엔 변환이 걸린 채 지워 대기가 겹겹이 쌓였다)
    P.ctx.setTransform(dk, 0, 0, dk, 0, pad * dk - base * dk);
    paintGround(P.ctx, VW, VH + VH * GROUND.sink, base, th && th.ground, haze);
  };
  if (!GC.c) { Object.assign(GC, plate()); GC.puff = document.createElement('canvas'); GC.puff.width = GC.puff.height = 64; }
  if (GC.ok && !GC.ok()) { GC.size = GC.pk = ''; GC.old = null; }   // 폰에서 그림만 비면 다시 그린다(sprite-keep.js)
  if (size !== GC.size) { paint(GC, cur.haze); GC.old = null; GC.fade = 1; GC.size = size; GC.key = keyOf(cur.haze); GC.ok = keep(GC.c); }   // 처음·화면 크기 변경: 지금 색으로 바로 그린다
  if (key !== GC.key) {   // 테마·대기 색 변경: 지금 판을 이전 판으로 돌리고 새 판을 그려 서서히 밝힌다
    const prev = GC.old || plate(); GC.old = { c: GC.c, ctx: GC.ctx }; GC.c = prev.c; GC.ctx = prev.ctx;
    paint(GC, to.haze); GC.fade = 0; GC.key = key; GC.ok = keep(GC.c);
  }
  const pk = String(Math.round(cur.haze[0] / 6)); if (pk !== GC.pk) { paintPuff(GC.puff.getContext('2d'), cur.haze[0]); GC.pk = pk; }
  if (GC.fade < 1) {
    GC.fade = 1 - (1 - GC.fade) * (1 - k); if (GC.fade > .995) GC.fade = 1;
    g.drawImage(GC.old.c, 0, y0 - pad, VW, H); g.globalAlpha = GC.fade;
  }
  g.drawImage(GC.c, 0, y0 - pad, VW, H); g.globalAlpha = 1;
  drawPuffs(VW, VH, T, VW / 2, y0 + R, R);
}
for (let i = 0; i < 110; i++) dust.push({ x: Math.random(), y: Math.random() * 2000, z: rnd(.08, .5), s: rnd(.5, 1.7) });
for (let i = 0; i < 8; i++) clouds.push({ x: Math.random(), y: i * 260 + rnd(-60, 60), r: rnd(.5, .95), z: rnd(.12, .3), ph: rnd(0, TAU), hs: rnd(-24, 24) });

export function drawBackdrop() {
  const { VW, VH } = V, T = G.T;
  const th = stageTheme();
  const to = target(th), bk = Math.min(1, Math.max(0, T - lastT) * 2.2); blend(to, bk); lastT = T;
  const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, css(cur.top)); sky.addColorStop(1, css(cur.bot));
  g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
  if (th) drawSkyFx(th.fx, VW, VH, T, cur.haze);   // 테마의 하늘 연출(오로라·거성·강착원반 …)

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

  drawGround(VW, VH, T, th, to, bk);
  if (th && th.near) drawSkyFx(th.near, VW, VH, T, cur.haze);   // 발밑 행성 앞의 가까운 연출(첨탑 …)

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
