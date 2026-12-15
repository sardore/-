/* 특수 행성 그림(special.js).
 *  drawSpecialGuide  본체보다 먼저(뒤): 승강기가 오가는 길, 위성의 궤도, 맥동 행성의 최소·최대 크기, 불붙은 폭발 행성의 폭발 범위, 폭발 행성의 열기
 *  drawSpecialFront  본체 위: 폭발 행성의 마그마 균열과 도화선, 신기루의 일렁임과 박자, 새총의 가속 고리, 고속 자전의 바람 줄기,
 *                    웜홀의 소용돌이와 쏘아질 방향 화살표
 *  drawMegaHole      메가 블랙홀(웜홀과 함께 놓인다): 인력 범위, 중력 렌즈 빛무리, 기울어진 강착 원반(앞·뒤), 광자 고리, 빨려드는 불씨 */
import { G, g } from './state.js';
import { TAU, PI, clamp } from './util.js';
import { fs } from './stats.js';
import { SPECIAL } from './special.js';
import { drawPairBack, drawPairFront } from './draw-binary.js';

export function drawSpecialGuide(p) {
  const q = p.sp; if (!q || q.k === 'host') return;
  if (q.k === 'binary') { if (!q.i) drawPairBack(q.q, p.fa ?? 1); return; }   // 쌍성: 빛 꼬리·도는 원·조석 다리(draw-binary.js)
  if (q.k === 'nova') { drawNovaShell(p, q.t); return; }
  if (q.k === 'worm') { drawWormAura(p); return; }
  const T = G.T, a = .28 + .1 * Math.sin(T * 3 + p.ph), col = 'hsla(' + p.hue + ',85%,72%,';
  g.save(); g.lineWidth = 1.5; g.setLineDash([4, 9]); g.lineDashOffset = -T * 16;
  if (q.k === 'lift') {
    g.strokeStyle = col + a + ')'; g.beginPath(); g.moveTo(p.x, q.y0 - q.A); g.lineTo(p.x, q.y0 + q.A); g.stroke(); g.setLineDash([]);
    g.fillStyle = col + (a + .12) + ')';   // 양 끝의 화살표
    for (const d of [-1, 1]) { const y = q.y0 + d * (q.A + 10); g.beginPath(); g.moveTo(p.x, y + d * 6); g.lineTo(p.x - 7, y - d * 5); g.lineTo(p.x + 7, y - d * 5); g.closePath(); g.fill(); }
  } else if (q.k === 'moon') {
    g.strokeStyle = col + a + ')'; g.beginPath(); g.arc(q.host.x, q.host.y, q.Rm, 0, TAU); g.stroke();
  } else if (q.k === 'pulse') {
    g.strokeStyle = col + a + ')';
    for (const f of [q.lo, q.hi]) { g.beginPath(); g.arc(p.x, p.y, q.R0 * f, 0, TAU); g.stroke(); }
  } else if (q.k === 'bomb') {
    g.setLineDash([]);
    const lit = q.f >= 0, k = lit ? q.f / SPECIAL.bomb.fuse : 0, hr = p.R * (2 + .4 * Math.sin(T * (lit ? 14 : 3) + p.ph));   // 열기: 불붙으면 빠르게 일렁인다
    const hg = g.createRadialGradient(p.x, p.y, p.R * .8, p.x, p.y, hr); hg.addColorStop(0, 'rgba(255,110,40,' + (.22 + .4 * k) + ')'); hg.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = hg; g.beginPath(); g.arc(p.x, p.y, hr, 0, TAU); g.fill();
    if (lit) { g.setLineDash([3, 7]); g.lineDashOffset = T * 30; g.strokeStyle = 'rgba(255,140,70,' + (.25 + .45 * k) + ')'; g.lineWidth = 1.5 + k * 1.5; g.beginPath(); g.arc(p.x, p.y, SPECIAL.bomb.blast * fs(), 0, TAU); g.stroke(); }   // 터지면 밀려나는 범위
  }
  g.restore();
}

/** 쌍성이 합쳐진 별: 금빛 껍질이 퍼지며 옅어지고, 안쪽은 붉게 달아오른 신성 빛무리 */
function drawNovaShell(p, t) {
  const k = Math.min(1, t / 3), x = p.x, y = p.y, R = p.R, r = R * (1.4 + 2.2 * Math.sqrt(k)), a = 1 - k;
  g.save(); g.globalCompositeOperation = 'lighter';
  const sh = g.createRadialGradient(x, y, r * .55, x, y, r); sh.addColorStop(0, 'rgba(255,190,90,0)'); sh.addColorStop(.75, 'rgba(255,200,110,' + .32 * a + ')'); sh.addColorStop(1, 'rgba(255,140,90,0)');
  g.fillStyle = sh; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  const core = g.createRadialGradient(x, y, R * .6, x, y, R * 2.2); core.addColorStop(0, 'rgba(255,120,70,' + .45 * a + ')'); core.addColorStop(1, 'rgba(255,90,60,0)');
  g.fillStyle = core; g.beginPath(); g.arc(x, y, R * 2.2, 0, TAU); g.fill();
  g.restore();
}

/** 행성 p 마다 고정된 균열 모양: 가운데 근처에서 갈라져 나가는 다섯 갈래 */
function cracks(p) {
  if (p.sp.cr) return p.sp.cr;
  let h = p.ph * 1000; const r = () => (h = (h * 9301 + 49297) % 233280) / 233280;
  const cr = [];
  for (let i = 0; i < 5; i++) {
    let a = i / 5 * TAU + r() * .8, x = (r() - .5) * .25, y = (r() - .5) * .25; const pts = [[x, y]];
    for (let j = 0; j < 4; j++) { a += (r() - .5) * .9; const l = .18 + r() * .1; x += Math.cos(a) * l; y += Math.sin(a) * l; if (Math.hypot(x, y) > .92) break; pts.push([x, y]); }
    cr.push(pts);
  }
  return (p.sp.cr = cr);
}

/** 본체 위에 덧그리는 특수 행성 표시 */
export function drawSpecialFront(p) {
  const q = p.sp; if (!q || p.dead) return;
  const T = G.T, x = p.x, y = p.y, R = p.R, s = G.ship, on = s.mode === 'orb' && s.p === p;
  if (q.k === 'binary') { drawPairFront(q.q, p, q.i, p.fa ?? 1); return; }
  if (q.k === 'worm') { drawWormFront(p, on); return; }
  g.save();
  if (q.k === 'bomb') {
    const lit = q.f >= 0, k = lit ? clamp(q.f / SPECIAL.bomb.fuse, 0, 1) : 0, beat = lit ? .5 + .5 * Math.sin(T * (8 + 28 * k)) : .5 + .5 * Math.sin(T * 2.4 + p.ph);
    g.beginPath(); g.arc(x, y, R * .98, 0, TAU); g.clip();
    g.fillStyle = 'rgba(30,8,4,' + (.45 - .2 * k) + ')'; g.fillRect(x - R, y - R, R * 2, R * 2);   // 식은 겉껍질
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, c] of [[R * (.22 + .1 * k), 'rgba(255,90,20,' + (.25 + .3 * beat) + ')'], [R * .09, 'rgba(255,170,60,' + (.55 + .35 * beat) + ')'], [R * .03, 'rgba(255,245,200,' + (.4 + .6 * k) + ')']]) {
      g.strokeStyle = c; g.lineWidth = w;
      for (const pts of cracks(p)) { g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(x + u * R, y + v * R) : g.moveTo(x + u * R, y + v * R)); g.stroke(); }
    }
    const core = g.createRadialGradient(x, y, 0, x, y, R * (.5 + .3 * k)); core.addColorStop(0, 'rgba(255,230,160,' + (.3 + .6 * k * beat) + ')'); core.addColorStop(1, 'rgba(255,90,20,0)');
    g.fillStyle = core; g.fillRect(x - R, y - R, R * 2, R * 2);
    g.restore(); g.save();
    if (lit) {   // 도화선: 남은 시간만큼의 호, 끝에서 불꽃이 튄다
      const rr = R + 9 * fs(), a0 = -PI / 2, a1 = a0 + TAU * (1 - k);
      g.strokeStyle = 'rgba(60,10,0,.55)'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke();
      g.strokeStyle = k > .7 && beat > .5 ? '#fff' : '#ff6a2a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, rr, a0, a1); g.stroke();
      const ex = x + Math.cos(a1) * rr, ey = y + Math.sin(a1) * rr, sg = g.createRadialGradient(ex, ey, 0, ex, ey, 10);
      sg.addColorStop(0, 'rgba(255,255,220,1)'); sg.addColorStop(.4, 'rgba(255,170,60,.8)'); sg.addColorStop(1, 'rgba(255,90,20,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = sg; g.beginPath(); g.arc(ex, ey, 10, 0, TAU); g.fill();
    }
  } else if (q.k === 'mirage') {
    const c = SPECIAL.mirage, ph = q.t % c.per, on2 = c.per - c.off, wob = 1 - q.a;
    if (wob > .02) {   // 흐려질 때 가로로 일렁이는 띠
      g.beginPath(); g.arc(x, y, R * 1.05, 0, TAU); g.clip(); g.globalCompositeOperation = 'lighter';
      const rim = g.createRadialGradient(x, y, R * .55, x, y, R * 1.05); rim.addColorStop(0, 'rgba(160,235,255,0)'); rim.addColorStop(1, 'rgba(160,235,255,' + .45 * wob + ')');
      g.fillStyle = rim; g.fillRect(x - R * 1.1, y - R * 1.1, R * 2.2, R * 2.2);
      g.lineWidth = 1.2; g.strokeStyle = 'rgba(200,248,255,' + .5 * wob + ')';   // 아지랑이: 가로로 흐르는 가는 물결선
      for (let i = -2; i <= 2; i++) { const yy = y + i * R * .38; g.beginPath(); for (let j = 0; j <= 16; j++) { const xx = x - R + j * R / 8, w = Math.sin(j * .9 + T * 7 + i * 2) * R * .07 * (1 + wob); j ? g.lineTo(xx, yy + w) : g.moveTo(xx, yy + w); } g.stroke(); }
      g.restore(); g.save();
    }
    if (p.ghost) { g.setLineDash([3, 6]); g.lineDashOffset = -T * 20; g.strokeStyle = 'rgba(170,240,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.setLineDash([]); }
    const left = ph < on2 ? 1 - ph / on2 : 0, rr = R + 7 * fs();   // 박자: 단단한 동안 줄어드는 호(다 줄면 흐려진다)
    if (left > 0) { g.strokeStyle = 'rgba(170,240,255,' + (left < .3 ? .5 + .5 * Math.sin(T * 30) : .5) + ')'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, rr, -PI / 2, -PI / 2 + TAU * left); g.stroke(); }
  } else if (q.k === 'sling') {
    const dir = on ? s.dir : 1, rr = R + 12 * fs(), sp = T * 2.2 * dir;
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(120,255,170,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke();
    for (let i = 0; i < 3; i++) {   // 가속 고리를 따라 도는 갈매기 표
      const a = sp + i * TAU / 3, cx = x + Math.cos(a) * rr, cy = y + Math.sin(a) * rr, tx = -Math.sin(a) * dir, ty = Math.cos(a) * dir, nx = Math.cos(a), ny = Math.sin(a), w = 6 * fs();
      for (let j = 0; j < 2; j++) {
        const bx = cx - tx * j * w * 1.1, by = cy - ty * j * w * 1.1;
        g.strokeStyle = 'rgba(150,255,190,' + (on ? .95 : .7) * (1 - j * .45) + ')'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(bx - tx * w + nx * w * .8, by - ty * w + ny * w * .8); g.lineTo(bx, by); g.lineTo(bx - tx * w - nx * w * .8, by - ty * w - ny * w * .8); g.stroke();
      }
    }
  } else if (q.k === 'spin') {
    const dir = on ? s.dir : 1, a0 = T * SPECIAL.spin * 2.2 * dir + p.ph;
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {   // 바람 줄기: 행성 둘레 세 겹, 꼬리로 갈수록 흐리다
      const rr = R * (1.18 + j * .16), a = a0 + i * TAU / 3 + j * .5;
      g.strokeStyle = 'rgba(255,220,120,' + (.55 - j * .15) + ')'; g.lineWidth = 2.2 - j * .5;
      g.beginPath(); g.arc(x, y, rr, a - dir * .9, a, dir < 0); g.stroke();
    }
    g.strokeStyle = 'rgba(255,240,190,.35)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, R * .98, R * .28, Math.sin(T * .7 + p.ph) * .3, 0, TAU); g.stroke();   // 적도 띠
  }
  g.restore();
}

/* ---------- 웜홀 ---------- */
/** 본체 뒤: 행성 둘레로 빨려드는 보랏빛 소용돌이 팔과 빛무리 */
function drawWormAura(p) {
  const T = G.T, x = p.x, y = p.y, R = p.R;
  g.save(); g.globalCompositeOperation = 'lighter';
  const hg = g.createRadialGradient(x, y, R * .8, x, y, R * 2.4); hg.addColorStop(0, 'rgba(190,110,255,.42)'); hg.addColorStop(.5, 'rgba(120,70,255,.14)'); hg.addColorStop(1, 'rgba(90,60,255,0)');
  g.fillStyle = hg; g.beginPath(); g.arc(x, y, R * 2.4, 0, TAU); g.fill();
  g.lineCap = 'round';
  for (let i = 0; i < 5; i++) {   // 바깥에서 안으로 감겨 드는 나선 팔
    const a0 = -T * 1.6 + i * TAU / 5 + p.ph;
    for (let j = 0; j < 14; j++) {
      const u = j / 14, r0 = R * (2.2 - u * 1.15), r1 = R * (2.2 - (u + 1 / 14) * 1.15), b0 = a0 + u * 2.4, b1 = a0 + (u + 1 / 14) * 2.4;
      g.strokeStyle = 'rgba(' + Math.round(150 + 90 * u) + ',' + Math.round(110 + 80 * u) + ',255,' + (.05 + .3 * u) + ')'; g.lineWidth = 1 + 2.2 * u;
      g.beginPath(); g.moveTo(x + Math.cos(b0) * r0, y + Math.sin(b0) * r0); g.lineTo(x + Math.cos(b1) * r1, y + Math.sin(b1) * r1); g.stroke();
    }
  }
  g.restore();
}
/** 본체 위: 안쪽이 어두운 소용돌이 구멍이 되고, 그 위에 쏘아질 방향을 가리키는 빛 화살표(흐르는 갈매기 표).
 *  함정도 보통과 똑같이 그린다(방향은 화살표로만 읽는다) */
function drawWormFront(p, on) {
  const T = G.T, x = p.x, y = p.y, R = p.R, a = p.sp.a, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  g.save(); g.beginPath(); g.arc(x, y, R * .97, 0, TAU); g.clip();
  const hole = g.createRadialGradient(x, y, 0, x, y, R); hole.addColorStop(0, 'rgba(6,0,16,.96)'); hole.addColorStop(.55, 'rgba(40,10,80,.82)'); hole.addColorStop(1, 'rgba(120,60,220,.35)');
  g.fillStyle = hole; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {   // 구멍 속 나선(안쪽일수록 빨리 돈다)
    const a0 = -T * 2.6 + i * TAU / 4;
    g.beginPath();
    for (let j = 0; j <= 24; j++) { const u = j / 24, r = R * (.95 - .85 * u), b = a0 + u * 4.2; j ? g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r) : g.moveTo(x + Math.cos(b) * r, y + Math.sin(b) * r); }
    g.strokeStyle = 'rgba(200,140,255,.35)'; g.lineWidth = R * .06; g.stroke();
  }
  const core = g.createRadialGradient(x, y, 0, x, y, R * .35); core.addColorStop(0, 'rgba(255,240,255,.9)'); core.addColorStop(.35, 'rgba(210,150,255,.5)'); core.addColorStop(1, 'rgba(160,90,255,0)');
  g.fillStyle = core; g.beginPath(); g.arc(x, y, R * .35, 0, TAU); g.fill();
  g.restore();
  // 화살표: 어두운 테두리 → 빛 몸통 → 흰 심지 순으로 겹쳐 어떤 배경에서도 읽힌다
  const L0 = -R * .7, L1 = R * .48, hw = R * .5, hl = R * .5, beat = .6 + .4 * Math.sin(T * (on ? 14 : 4));
  const shaft = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x + ux * L0, y + uy * L0); g.lineTo(x + ux * L1, y + uy * L1); g.stroke(); };
  const head = () => { const tx = x + ux * (L1 + hl * .6), ty = y + uy * (L1 + hl * .6), bx = x + ux * (L1 - hl * .4), by = y + uy * (L1 - hl * .4);
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(bx + nx * hw, by + ny * hw); g.lineTo(x + ux * (L1 - hl * .1), y + uy * (L1 - hl * .1)); g.lineTo(bx - nx * hw, by - ny * hw); g.closePath(); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  shaft(R * .3, 'rgba(10,0,24,.75)'); head(); g.lineWidth = R * .14; g.strokeStyle = 'rgba(10,0,24,.75)'; g.stroke();
  g.globalCompositeOperation = 'lighter'; g.shadowColor = '#c890ff'; g.shadowBlur = 14 * fs();
  shaft(R * .16, 'rgba(200,140,255,' + (.75 * beat + .2) + ')'); head(); g.fillStyle = 'rgba(210,160,255,' + (.8 * beat + .2) + ')'; g.fill();
  g.shadowBlur = 0; shaft(R * .055, 'rgba(255,250,255,.95)');
  for (let i = 0; i < 3; i++) {   // 화살표를 따라 흐르는 갈매기 표
    const f = ((T * (on ? 2.6 : 1.2) + i / 3) % 1), d = L0 + (L1 - L0) * f, cx = x + ux * d, cy = y + uy * d, w = R * .2, al = Math.sin(f * PI);
    g.strokeStyle = 'rgba(255,240,255,' + .9 * al + ')'; g.lineWidth = R * .07;
    g.beginPath(); g.moveTo(cx - ux * w * .7 + nx * w, cy - uy * w * .7 + ny * w); g.lineTo(cx, cy); g.lineTo(cx - ux * w * .7 - nx * w, cy - uy * w * .7 - ny * w); g.stroke();
  }
  g.restore();
}

/* ---------- 메가 블랙홀 ---------- */
const DISK = { tilt: -.22, sq: .26, rin: 1.35, rout: 3.1 };   // 강착 원반 기울기 · 납작함 · 안쪽·바깥 반지름(몸 배수)
/** 강착 원반의 뒤(back, 위쪽 반)나 앞(front, 아래쪽 반). 기울여 납작하게 눌린 좌표에서 고리(annulus)를 채운다:
 *  안쪽이 희고 바깥으로 갈수록 붉게 식는 빛 · 다가오는 쪽(오른쪽)이 밝은 도플러 빛 · 안쪽일수록 빨리 도는 가는 줄무늬 */
function diskHalf(h, front) {
  const T = G.T, r = h.r, ri = r * DISK.rin, ro = r * DISK.rout, a0 = front ? 0 : PI, a1 = front ? PI : TAU;
  g.save(); g.translate(h.x, h.y); g.rotate(DISK.tilt); g.scale(1, DISK.sq);
  const ring = () => { g.beginPath(); g.arc(0, 0, ro, a0, a1); g.arc(0, 0, ri, a1, a0, true); g.closePath(); };
  const heat = g.createRadialGradient(0, 0, ri, 0, 0, ro);
  heat.addColorStop(0, 'rgba(255,248,225,' + (front ? .95 : .75) + ')'); heat.addColorStop(.18, 'rgba(255,205,120,.8)'); heat.addColorStop(.5, 'rgba(255,120,50,.42)'); heat.addColorStop(1, 'rgba(180,40,40,0)');
  ring(); g.fillStyle = heat; g.fill();
  g.globalCompositeOperation = 'lighter';
  const dop = g.createLinearGradient(-ro, 0, ro, 0); dop.addColorStop(0, 'rgba(255,140,80,0)'); dop.addColorStop(.65, 'rgba(255,200,140,.12)'); dop.addColorStop(1, 'rgba(255,240,210,.42)');
  ring(); g.fillStyle = dop; g.fill();
  g.lineCap = 'round';
  for (let i = 0; i < 12; i++) {   // 줄무늬: 원반을 따라 도는 가는 호(안쪽이 빠르다)
    const u = (i + .5) / 12, rr = ri + (ro - ri) * u, sp = T * (2.2 - 1.6 * u) + h.ph + i * 2.1, len = .7 + .6 * ((i * 7) % 5) / 5;
    for (let k = 0; k < 2; k++) {
      let b0 = sp + k * PI, b1 = b0 + len; b0 = ((b0 % TAU) + TAU) % TAU; b1 = b0 + len;
      const c0 = Math.max(b0, a0), c1 = Math.min(b1, a1), c2 = Math.max(b0 - TAU, a0), c3 = Math.min(b1 - TAU, a1);   // 이 반쪽에 드는 부분만
      g.strokeStyle = 'rgba(255,' + Math.round(230 - 90 * u) + ',' + Math.round(190 - 130 * u) + ',' + (.35 - .25 * u) + ')'; g.lineWidth = (ro - ri) * .035;
      if (c1 > c0) { g.beginPath(); g.arc(0, 0, rr, c0, c1); g.stroke(); }
      if (c3 > c2) { g.beginPath(); g.arc(0, 0, rr, c2, c3); g.stroke(); }
    }
  }
  g.restore();
}
/** 빨려드는 입자: 인력 범위 끝에서 태어나 네 갈래 나선 팔을 따라 감겨 들며(안쪽일수록 빨리 돈다) 원반 면으로 눌리고 뜨거워진다.
 *  꼬리는 지나온 나선을 따라 휘게 여러 점으로 긋는다 */
const INFALL = { n: 96, arms: 4, life: 3.2, turns: 1.6, tail: .09, seg: 6 };
function infall(h) {
  const T = G.T, r = h.r, x = h.x, y = h.y, R0 = h.pull * .95, R1 = r * 1.05, c = Math.cos(DISK.tilt), sn = Math.sin(DISK.tilt), C = INFALL;
  const at = (i, k) => {   // k 0(태어남) → 1(지평선)
    const e = k * k, rr = R0 + (R1 - R0) * e, an = h.ph + (i % C.arms) * TAU / C.arms + ((i * 0.618) % 1 - .5) * .5 + T * .25 + C.turns * TAU * Math.pow(e, 1.3);
    const sq = 1 - (1 - DISK.sq) * Math.min(1, e * 1.2), ex = Math.cos(an) * rr, ey = Math.sin(an) * rr * sq;   // 안으로 갈수록 원반 면으로 눌린다
    return [x + ex * c - ey * sn, y + ex * sn + ey * c];
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < C.n; i++) {
    const k = (T / C.life + i / C.n * 2.7) % 1, al = Math.min(1, k * 5) * (1 - Math.pow(k, 10)), hot = k * k;
    g.strokeStyle = 'rgba(255,' + Math.round(130 + 120 * hot) + ',' + Math.round(80 + 165 * hot) + ',' + (.3 + .6 * hot) * al + ')';
    g.lineWidth = .8 + 2.4 * hot;
    g.beginPath();
    for (let j = 0; j <= C.seg; j++) { const [px, py] = at(i, Math.max(0, k - C.tail * (1 - j / C.seg))); j ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
    if (hot > .45) { const [px, py] = at(i, k); g.fillStyle = 'rgba(255,250,235,' + al * (hot - .45) * 1.6 + ')'; g.beginPath(); g.arc(px, py, 1 + 2 * hot, 0, TAU); g.fill(); }
  }
}
export function drawMegaHole(h) {
  const T = G.T, x = h.x, y = h.y, r = h.r;
  g.save();
  // 인력 범위: 아주 옅게 어두워지는 우물과 천천히 안으로 흐르는 점선
  const well = g.createRadialGradient(x, y, r, x, y, h.pull); well.addColorStop(0, 'rgba(0,0,0,.5)'); well.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = well; g.beginPath(); g.arc(x, y, h.pull, 0, TAU); g.fill();
  g.setLineDash([5, 12]); g.lineDashOffset = T * 18; g.strokeStyle = 'rgba(200,150,255,.28)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, h.pull, 0, TAU); g.stroke(); g.setLineDash([]);
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(x, y, r * .9, x, y, r * 4); halo.addColorStop(0, 'rgba(255,170,90,.4)'); halo.addColorStop(.3, 'rgba(200,100,255,.16)'); halo.addColorStop(1, 'rgba(120,80,255,0)');
  g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 4, 0, TAU); g.fill();
  infall(h);
  diskHalf(h, false);   // 원반 뒤쪽 반
  // 렌즈로 휘어 몸 위·아래로 감겨 보이는 뒤쪽 원반 빛(위가 넓고 밝다)과 광자 고리
  for (const [w, al] of [[r * .42, .14], [r * .18, .38], [r * .06, .85]]) {
    const lg = g.createLinearGradient(x - r * 1.3, 0, x + r * 1.3, 0); lg.addColorStop(0, 'rgba(255,150,80,' + al * .5 + ')'); lg.addColorStop(1, 'rgba(255,235,200,' + al + ')');
    g.strokeStyle = lg; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.ellipse(x, y, r * 1.28, r * 1.2, DISK.tilt, PI * 1.02, PI * 1.98); g.stroke();
    g.lineWidth = w * .45; g.beginPath(); g.ellipse(x, y, r * 1.16, r * 1.1, DISK.tilt, PI * .15, PI * .85); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();   // 사건의 지평선
  g.globalCompositeOperation = 'lighter';
  g.strokeStyle = 'rgba(255,230,190,' + (.55 + .2 * Math.sin(T * 3 + h.ph)) + ')'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r * 1.04, 0, TAU); g.stroke();
  diskHalf(h, true);    // 원반 앞쪽 반
  g.restore();
}
