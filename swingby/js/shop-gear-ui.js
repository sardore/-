/* 상점의 장비 탭: 위쪽은 기체 둘레의 장비 칸 6개, 아래는 장착 효과 · 보급 상자 · 가방 격자, 막대는 합성 · 강화 · 장착.
 * 장비 값은 shop-data.js(GEAR_*), 규칙·저장은 shop.js. 상점 화면(shop-ui.js)이 장비 탭일 때 그리기와 탭을 넘겨준다.
 * 장비 아이콘(drawGearIcon)은 보상창(draw-ui.js)도 쓴다. */
import { G, g } from './state.js';
import { TAU } from './util.js';
import { cut, poly, txt, telemetry } from './gfx.js';
import { GEAR_SLOTS, GEAR_GRADES, GEAR_BOX_PRICE, GEAR_BAG, gearName } from './shop-data.js';
import { SHOP, gearById, gearOn, gearEquip, gearUnequip, gearNextCost, gearLvUp, mergeMates, gearMerge, gearFx, gearTotals, openGearBox } from './shop.js';
import { STAT_INFO, nodeById } from './data.js';
import { SHIPS } from './ships.js';
import { SHIP_SC } from './ship-art.js';
import { cfgFor, drawShipCos } from './cos.js';
import { drawAura } from './draw-world.js';
import { MS } from './progress.js';
import { pushed } from './press.js';
import { beep } from './audio.js';

const GOLD = '#ffe27a', COLS = 6, CELL = 58, HEAD = 44, BOX = 60, BAGH = 30, SLOT = 38;

/** 탭 상태: 고른 장비 id · 막대 안내 문구 · 방금 얻거나 합친 장비(반짝임) */
const Q = { sel: null, msg: '', msgT: 0, flash: null, flashT: 0 };
export function gearReset() { Object.assign(Q, { sel: null, msg: '', msgT: 0, flash: null, flashT: 0 }); }
const say = s => { Q.msg = s; Q.msgT = 1.6; };
const shine = it => { Q.flash = it.id; Q.flashT = G.T; };

/** 보급 상자의 등급은 지금까지 깬 가장 먼 스테이지 단계를 따른다 */
const boxTier = () => Math.max(1, ...MS.done.map(id => (nodeById(id) || {}).tier || 1));
/** 가방 순서: 높은 등급 → 칸 순서 → 높은 단계 */
const SLOT_I = Object.fromEntries(GEAR_SLOTS.map((q, i) => [q.k, i]));
const sorted = () => SHOP.gear.bag.slice().sort((a, b) => b.g - a.g || SLOT_I[a.s] - SLOT_I[b.s] || b.lv - a.lv || a.id - b.id);

/* ---------- 장비 아이콘: 로우폴리 결정체(기체·별 조각과 같은 면 음영), 칸마다 모양, 등급 색 ----------
 * 면 [점들, 밝기]: 밝기 -1(그늘) … 0(등급 색) … 1(빛 받는 면, 왼쪽 위). 테두리는 기체 선체처럼 흰 선 */
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const tone = (c, t) => { const [r, gg, b] = rgb(c), k = t >= 0 ? t : -t, to = t >= 0 ? 255 : 10; return 'rgb(' + [r, gg, b].map(v => Math.round(v + (to - v) * k * (t >= 0 ? .75 : .78))).join(',') + ')'; };
function faces(c, F, r, rim = .5) {
  for (const [pts, t] of F) {
    g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r)); g.closePath();
    g.fillStyle = tone(c, t); g.fill(); g.strokeStyle = 'rgba(255,255,255,' + rim * (t > .2 ? .55 : .22) + ')'; g.lineWidth = Math.max(.6, r * .045); g.stroke();
  }
}
/** 고리(다각형) 앞쪽 반이나 뒤쪽 반 */
function ringHalf(c, r, rx, ry, rot, front, w) {
  const n = 14, pts = [];
  for (let i = 0; i <= n / 2; i++) { const a = (front ? 0 : Math.PI) + i / (n / 2) * Math.PI; pts.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
  g.save(); g.rotate(rot); g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r));
  g.strokeStyle = front ? tone(c, .35) : tone(c, -.45); g.lineWidth = r * w; g.lineJoin = 'miter'; g.stroke();
  if (front) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = r * w * .28; g.stroke(); }
  g.restore();
}
const MESH = {
  engine: [ // 위 받침 · 종 모양 노즐(왼쪽 밝음) · 노즐 안
    [[[-.42, -.92], [.42, -.92], [.5, -.66], [-.5, -.66]], .55], [[[-.5, -.66], [.5, -.66], [.42, -.5], [-.42, -.5]], -.35],
    [[[-.42, -.5], [-.16, -.5], [-.26, .42], [-.82, .42]], .5], [[[-.16, -.5], [.16, -.5], [.26, .42], [-.26, .42]], 0], [[[.16, -.5], [.42, -.5], [.82, .42], [.26, .42]], -.55],
    [[[-.82, .42], [.82, .42], [.62, .56], [-.62, .56]], -.75]
  ],
  ram: [ // 쐐기: 가운데 능선, 왼쪽 빛 · 오른쪽 그늘, 아래 날개
    [[[0, -1], [-.2, -.05], [-.78, .6]], .6], [[[0, -1], [-.2, -.05], [0, .12]], .25], [[[0, -1], [0, .12], [.2, -.05]], -.2], [[[0, -1], [.2, -.05], [.78, .6]], -.55],
    [[[-.78, .6], [-.2, -.05], [0, .12], [0, .42]], -.1], [[[.78, .6], [.2, -.05], [0, .12], [0, .42]], -.7]
  ],
  coil: [ // 가운데 팔면체 결정
    [[[0, -.74], [-.5, 0], [0, .1]], .65], [[[0, -.74], [0, .1], [.5, 0]], .05], [[[-.5, 0], [0, .74], [0, .1]], -.2], [[[0, .1], [0, .74], [.5, 0]], -.65]
  ],
  gyro: [ // 로우폴리 구: 바깥 여섯 면 + 안쪽 셋
    ...[0, 1, 2, 3, 4, 5].map(i => { const a0 = -Math.PI / 2 + i * Math.PI / 3, a1 = a0 + Math.PI / 3, R = .66, q = .3; return [[[Math.cos(a0) * R, Math.sin(a0) * R], [Math.cos(a1) * R, Math.sin(a1) * R], [Math.cos((a0 + a1) / 2) * q - .06, Math.sin((a0 + a1) / 2) * q - .06]], [.15, -.35, -.7, -.55, .05, .55][i]]; }),
    [[[-.06, -.36], [-.32, .09], [.2, .09]], .4], [[[-.32, .09], [.2, .09], [-.06, .24]], -.25]
  ],
  tank: [ // 육각 기둥 캡슐: 세로 띠 셋, 위아래 뾰족
    [[[-.46, -.56], [-.16, -.56], [-.16, .64], [-.46, .64]], .45], [[[-.16, -.56], [.16, -.56], [.16, .64], [-.16, .64]], 0], [[[.16, -.56], [.46, -.56], [.46, .64], [.16, .64]], -.55],
    [[[-.46, -.56], [0, -.86], [-.16, -.56]], .7], [[[-.16, -.56], [0, -.86], [.16, -.56]], .3], [[[.16, -.56], [0, -.86], [.46, -.56]], -.2],
    [[[-.46, .64], [-.16, .64], [0, .9]], -.3], [[[-.16, .64], [.16, .64], [0, .9]], -.55], [[[.16, .64], [.46, .64], [0, .9]], -.8]
  ],
  module: [ // 육각 방패: 바깥 테 여섯 면 + 안쪽 판
    ...[0, 1, 2, 3, 4, 5].map(i => { const a0 = -Math.PI / 2 + i * Math.PI / 3, a1 = a0 + Math.PI / 3, R = .92, q = .58, P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]; return [[P(a0, R), P(a1, R), P(a1, q), P(a0, q)], [.2, -.3, -.65, -.5, .1, .6][i]]; }),
    [[0, 1, 2, 3, 4, 5].map(i => { const a = -Math.PI / 2 + i * Math.PI / 3; return [Math.cos(a) * .58, Math.sin(a) * .58]; }), -.1]
  ]
};
export function drawGearIcon(x, y, r, s, gr) {
  const c = GEAR_GRADES[gr].c;
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  if (s === 'coil') { ringHalf(c, r, .95, .34, -.45, false, .13); ringHalf(c, r, .7, .25, .5, false, .1); }
  if (s === 'gyro') ringHalf(c, r, 1, .3, -.38, false, .12);
  faces(c, MESH[s] || MESH.module, r);
  switch (s) {
    case 'engine': { // 노즐 안의 불빛과 짧은 불꽃
      const fl = g.createLinearGradient(0, .5 * r, 0, 1.05 * r); fl.addColorStop(0, '#fff'); fl.addColorStop(.4, tone(c, .5)); fl.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fl; g.beginPath(); g.moveTo(-.5 * r, .56 * r); g.lineTo(0, 1.08 * r); g.lineTo(.5 * r, .56 * r); g.closePath(); g.fill(); break;
    }
    case 'coil': ringHalf(c, r, .95, .34, -.45, true, .13); ringHalf(c, r, .7, .25, .5, true, .1); break;
    case 'gyro': ringHalf(c, r, 1, .3, -.38, true, .12); break;
    case 'tank': g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-.46 * r, -.06 * r, .92 * r, .1 * r); g.fillStyle = tone(c, -.85); g.fillRect(-.1 * r, -1 * r, .2 * r, .16 * r); break;
    case 'module': g.fillStyle = '#fff'; g.fillRect(-.1 * r, -.36 * r, .2 * r, .72 * r); g.fillRect(-.36 * r, -.1 * r, .72 * r, .2 * r); break;
  }
  if (s === 'ram' || s === 'coil') { g.fillStyle = 'rgba(255,255,255,.9)'; poly(s === 'ram' ? -.06 * r : -.1 * r, s === 'ram' ? -.5 * r : -.2 * r, r * .07, 4); g.fill(); }   // 반짝 점
  g.restore();
}

/** 장비 칸 하나(가방 격자·장착 칸 공용): 각진 판 · 등급 빛 · 결정 아이콘 · 단계 띠 · 장착/합성 표시 */
function drawCell(x, y, w, it, on, small) {
  const gr = GEAR_GRADES[it.g], sel = Q.sel === it.id, fl = Q.flash === it.id ? Math.max(0, 1 - (G.T - Q.flashT) / .8) : 0, T = G.T, ch = w * .18, band = small ? 0 : 15;
  g.save();
  cut(x, y, w, w, ch); g.fillStyle = 'rgba(14,17,38,.97)'; g.fill();
  g.save(); g.clip();
  const gl = g.createRadialGradient(x + w / 2, y + w * .42, 1, x + w / 2, y + w * .42, w * .62); gl.addColorStop(0, gr.c + (it.g >= 3 ? '70' : '48')); gl.addColorStop(1, gr.c + '00');
  g.fillStyle = gl; g.fillRect(x, y, w, w);
  g.fillStyle = gr.c + '22'; g.beginPath(); g.moveTo(x, y + w * .62); g.lineTo(x + w, y + w * .38); g.lineTo(x + w, y + w); g.lineTo(x, y + w); g.closePath(); g.fill();   // 아래쪽 기울어진 면
  if (it.g >= 3) { // 영웅·전설: 빛줄기가 비스듬히 지나간다
    const k = ((T * .45 + it.id * .37) % 1.6) - .3, sx = x + k * w * 1.6;
    const sw = g.createLinearGradient(sx - w * .3, 0, sx + w * .3, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(.5, 'rgba(255,255,255,' + (it.g === 4 ? .22 : .12) + ')'); sw.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sw; g.beginPath(); g.moveTo(sx - w * .2, y); g.lineTo(sx + w * .1, y); g.lineTo(sx - w * .1, y + w); g.lineTo(sx - w * .4, y + w); g.closePath(); g.fill();
  }
  if (band) { const bd = g.createLinearGradient(0, y + w - band, 0, y + w); bd.addColorStop(0, gr.c + '30'); bd.addColorStop(1, gr.c + '70'); g.fillStyle = bd; g.fillRect(x, y + w - band, w, band); }
  g.restore();
  cut(x, y, w, w, ch); g.strokeStyle = gr.c; g.lineWidth = 1.4; g.stroke();
  cut(x + 2.5, y + 2.5, w - 5, w - 5, ch * .8); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = gr.c; g.beginPath(); g.moveTo(x + ch, y); g.lineTo(x + ch + 9, y); g.lineTo(x, y + ch + 9); g.lineTo(x, y + ch); g.closePath(); g.fill();   // 깎인 모서리의 등급 색 띠
  if (it.g === 4) { g.save(); g.globalAlpha = .4 + .3 * Math.sin(T * 3 + it.id); g.shadowColor = gr.c; g.shadowBlur = 12; cut(x, y, w, w, ch); g.strokeStyle = gr.c; g.lineWidth = 1.4; g.stroke(); g.restore(); }   // 전설은 테두리가 숨 쉰다
  drawGearIcon(x + w / 2, y + (w - band) / 2 + (small ? 0 : 1), w * (small ? .3 : .27), it.s, it.g);
  if (band) telemetry('LV ' + it.lv, x + w / 2, y + w - 4, 9.5, '#fff', 'center');
  else telemetry(String(it.lv), x + w - 5, y + w - 4, 9, '#fff', 'right');
  if (on) { g.fillStyle = '#7dffaa'; poly(x + w - 8, y + 8, 5.5, 4); g.fill(); g.strokeStyle = '#0b1a10'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + w - 10.5, y + 8); g.lineTo(x + w - 8.5, y + 10); g.lineTo(x + w - 5.5, y + 6); g.stroke(); }   // 장착 표시: 초록 마름모에 체크
  if (!small && mergeMates(it)) { // 같은 장비 셋: 합성 가능 (금빛 겹화살)
    const bx = x + 5, by = y + w - band - 4 - Math.abs(Math.sin(T * 3)) * 2; g.strokeStyle = GOLD; g.lineWidth = 1.8; g.lineJoin = 'miter';
    for (const d of [0, 4]) { g.beginPath(); g.moveTo(bx, by - d); g.lineTo(bx + 4, by - 4 - d); g.lineTo(bx + 8, by - d); g.stroke(); }
  }
  if (sel) { cut(x - 2, y - 2, w + 4, w + 4, ch + 1); g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke(); }
  if (fl) { cut(x, y, w, w, ch); g.fillStyle = 'rgba(255,255,255,' + fl * .65 + ')'; g.fill(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + T, rr2 = w * (.4 + (1 - fl) * .45); g.fillStyle = gr.c; poly(x + w / 2 + Math.cos(a) * rr2, y + w / 2 + Math.sin(a) * rr2, 2.5 * fl + .5, 4); g.fill(); } }
  g.restore();
}

/* ---------- 위쪽: 기체 둘레의 장착 칸 ---------- */
const slotRect = (R, i) => ({ x: i < 3 ? R.x + 16 : R.x + R.w - 16 - SLOT, y: R.y + (R.h - 3 * SLOT - 2 * 7) / 2 + (i % 3) * (SLOT + 7), w: SLOT, h: SLOT });
export function drawGearPreview(R) {
  const T = G.T, cx = R.x + R.w / 2, cy = R.y + R.h / 2 + 4;
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  // 정비대: 아래 육각 받침과 천천히 도는 자이로 고리(보스 고리와 같은 각진 선)
  g.save(); g.translate(cx, cy + 34); g.scale(1, .32);
  poly(0, 0, 66, 6, T * .15); g.fillStyle = 'rgba(120,170,255,.06)'; g.fill(); g.strokeStyle = 'rgba(160,200,255,.28)'; g.lineWidth = 2.4; g.stroke();
  poly(0, 0, 46, 6, -T * .2); g.strokeStyle = 'rgba(160,200,255,.18)'; g.lineWidth = 2; g.stroke(); g.restore();
  const beam = g.createLinearGradient(0, cy + 34, 0, cy - 40); beam.addColorStop(0, 'rgba(140,190,255,.16)'); beam.addColorStop(1, 'rgba(140,190,255,0)');
  g.fillStyle = beam; g.beginPath(); g.moveTo(cx - 54, cy + 34); g.lineTo(cx + 54, cy + 34); g.lineTo(cx + 26, cy - 44); g.lineTo(cx - 26, cy - 44); g.closePath(); g.fill();
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { // 장착 칸 → 기체 연결 눈금(각진 꺾은선)
    const r = slotRect(R, sd < 0 ? i : i + 3), on = SHOP.gear.on[GEAR_SLOTS[sd < 0 ? i : i + 3].k], it = on && gearById(on), x0 = sd < 0 ? r.x + r.w + 2 : r.x - 2, y0 = r.y + r.h - 3, x1 = cx + sd * 44, y1 = cy - 6 + (i - 1) * 14;
    g.strokeStyle = it ? GEAR_GRADES[it.g].c + '50' : 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + (sd < 0 ? 76 : -76), y0); g.lineTo(x1 - sd * 10, y0); g.lineTo(x1, y1); g.stroke();
    g.fillStyle = it ? GEAR_GRADES[it.g].c : 'rgba(255,255,255,.15)'; poly(x1, y1, 2.2, 4); g.fill();
  }
  const base = SHIPS.gal, c = cfgFor(SHOP.eq, 'gal'), sc = 2.3 / SHIP_SC[base.t];
  g.save(); g.translate(cx, cy - 6 + Math.sin(T * 2) * 3); g.rotate(-Math.PI / 2);
  drawShipCos(g, base, c, T, { flame: .7, sc, flying: true, aura: (col, k) => drawAura(col, T, 34, k) }); g.restore();
  GEAR_SLOTS.forEach((q, i) => {
    const r = slotRect(R, i), on = SHOP.gear.on[q.k], it = on && gearById(on), lx = i < 3 ? r.x + r.w + 7 : r.x - 7, al = i < 3 ? 'left' : 'right';
    pushed(r, 8, () => {
      if (it) drawCell(r.x, r.y, r.w, it, false, true);
      else { cut(r.x, r.y, r.w, r.h, r.w * .18); g.fillStyle = 'rgba(255,255,255,.03)'; g.fill(); g.setLineDash([3, 3]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
        g.globalAlpha = .22; drawGearIcon(r.x + r.w / 2, r.y + r.h / 2, r.w * .28, q.k, 0); g.globalAlpha = 1; }
    });
    txt(q.n, lx, r.y + 14, 10.5, it ? '#fff' : 'rgba(255,255,255,.35)', al, 800);
    if (it) { const f = gearFx(it); txt(STAT_INFO[f.stat].n + ' +' + f.v + (f.shield ? ' · 추진기 ' + f.shield : ''), lx, r.y + 28, 9.5, GEAR_GRADES[it.g].c, al, 700); }
    else txt('비어 있음', lx, r.y + 28, 9.5, 'rgba(255,255,255,.25)', al, 600);
  });
  g.restore();
}
export function gearPreviewTap(R, x, y) {
  const i = GEAR_SLOTS.findIndex((q, j) => { const r = slotRect(R, j); return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; });
  if (i < 0) return false;
  const on = SHOP.gear.on[GEAR_SLOTS[i].k]; if (on) { Q.sel = on; beep(640, .04); }
  return true;
}

/* ---------- 목록: 장착 효과 · 보급 상자 · 가방 ---------- */
const gridY = () => HEAD + BOX + 8 + BAGH;
export const gearListHeight = () => gridY() + Math.ceil(SHOP.gear.bag.length / COLS) * (CELL + 6) + 8;
const boxRect = W => ({ x: 0, y: HEAD + 4, w: W, h: BOX - 4 });
export function drawGearList(W) {
  const t = gearTotals(), parts = ['spd', 'ram', 'grav', 'decay', 'o2'].filter(k => t[k]).map(k => STAT_INFO[k].n + ' +' + t[k] + '%p');
  if (t.shield) parts.push('추진기 +' + t.shield);
  txt('장착 효과', 2, 20, 14, '#fff', 'left', 800); txt('매 판 시작 능력치에 더한다', W - 2, 20, 10, 'rgba(255,255,255,.45)', 'right', 600);
  txt(parts.length ? parts.join(' · ') : '장착한 장비 없음', 2, 36, 10.5, parts.length ? '#9dffc8' : 'rgba(255,255,255,.45)', 'left', 600);
  const b = boxRect(W), ok = SHOP.shards >= GEAR_BOX_PRICE;
  pushed(b, 11, () => {
    cut(b.x, b.y, b.w, b.h, 11); g.fillStyle = 'rgba(255,226,122,.07)'; g.fill(); g.strokeStyle = 'rgba(255,226,122,.4)'; g.lineWidth = 1; g.stroke();
    drawCrate(28, b.y + b.h / 2);
    txt('보급 상자', 54, b.y + 23, 14, '#fff', 'left', 800);
    txt('장비 1개 · 깬 스테이지가 멀수록 높은 등급', 54, b.y + 40, 10.5, 'rgba(255,255,255,.55)', 'left', 500);
    txt('◆ ' + GEAR_BOX_PRICE, W - 12, b.y + b.h / 2 + 5, 13, ok ? GOLD : '#ff9a8a', 'right', 800);
  });
  const by = HEAD + BOX + 8;
  txt('가방 ' + SHOP.gear.bag.length + '/' + GEAR_BAG, 2, by + 18, 13, '#fff', 'left', 800);
  const hw = txt0('같은 장비 셋 = 다음 등급으로 합성', W - 2, by + 18);   // 앞의 금빛 겹화살은 칸의 합성 표시와 같은 그림
  g.strokeStyle = GOLD; g.lineWidth = 1.6; g.lineJoin = 'miter'; for (const d of [0, 4]) { g.beginPath(); g.moveTo(W - hw - 14, by + 16 - d); g.lineTo(W - hw - 10, by + 12 - d); g.lineTo(W - hw - 6, by + 16 - d); g.stroke(); }
  const gap = (W - COLS * CELL) / (COLS - 1);
  sorted().forEach((it, i) => {
    const x = (i % COLS) * (CELL + gap), y = gridY() + Math.floor(i / COLS) * (CELL + 6);
    pushed({ x, y, w: CELL, h: CELL }, 9, () => drawCell(x, y, CELL, it, gearOn(it)));
  });
}
/** 오른쪽 정렬 안내 글자를 그리고 너비를 돌려준다 */
function txt0(t, x, y) { txt(t, x, y, 10, 'rgba(255,226,122,.7)', 'right', 600); return g.measureText(t).width; }
/** 보급 상자 그림: 로우폴리 상자(윗면 밝음 · 왼쪽 · 오른쪽 그늘)에 금빛 띠, 뚜껑 틈으로 빛이 샌다 */
function drawCrate(x, y) {
  const bob = Math.sin(G.T * 3) * 1.5, C = '#c79a52', T = G.T;
  g.save(); g.translate(x, y + bob);
  const glow = g.createRadialGradient(0, -6, 1, 0, -6, 22); glow.addColorStop(0, 'rgba(255,226,122,' + (.35 + .15 * Math.sin(T * 4)) + ')'); glow.addColorStop(1, 'rgba(255,226,122,0)');
  g.fillStyle = glow; g.fillRect(-24, -28, 48, 44);
  faces(C, [
    [[[0, -1.02], [.92, -.6], [0, -.18], [-.92, -.6]], .55],
    [[[-.92, -.6], [0, -.18], [0, .98], [-.92, .52]], -.05],
    [[[0, -.18], [.92, -.6], [.92, .52], [0, .98]], -.6]
  ], 15, .8);
  g.strokeStyle = GOLD; g.lineWidth = 2.6; g.lineJoin = 'miter';   // 금빛 띠
  g.beginPath(); g.moveTo(-.46 * 15, -.81 * 15); g.lineTo(.46 * 15, -.39 * 15); g.lineTo(.46 * 15, .75 * 15); g.stroke();
  g.beginPath(); g.moveTo(-.46 * 15, -.39 * 15); g.lineTo(-.46 * 15, .75 * 15); g.stroke();
  g.fillStyle = '#fff6c8'; poly(0, -.6 * 15, 3, 4); g.fill();
  g.restore();
}
/** 목록 안 좌표(lx, ly)의 탭 */
export function gearListTap(W, lx, ly) {
  const b = boxRect(W);
  if (ly >= b.y && ly <= b.y + b.h) { openBox(); return; }
  const gap = (W - COLS * CELL) / (COLS - 1), col = Math.floor(lx / (CELL + gap)), row = Math.floor((ly - gridY()) / (CELL + 6));
  if (ly < gridY() || col < 0 || col >= COLS || lx - col * (CELL + gap) > CELL) return;
  const it = sorted()[row * COLS + col]; if (it) { Q.sel = it.id; beep(640, .04); }
}
function openBox() {
  const r = openGearBox(boxTier());
  if (r === 'poor') return;   // 조각이 모자라면 눌리지 않는다(문구·소리 없음)
  if (r.it) { Q.sel = r.it.id; shine(r.it); say(gearName(r) + ' 획득'); } else say('가방이 가득 차 별 조각 +' + r.shards);
  beep(880, .1); beep(1180 + r.g * 120, .14);
}

/* ---------- 아래 막대: 고른 장비와 버튼 ---------- */
function barBtns(B) {
  const it = gearById(Q.sel); if (!it) return [];
  const out = [], right = B.x + B.w - 8, h = 34, y = B.y + 6, mates = mergeMates(it), cost = gearNextCost(it);
  out.push({ k: 'eq', label: gearOn(it) ? '해제' : '장착', ok: true, w: 56 });
  out.push({ k: 'up', label: cost == null ? '최대' : '강화 ◆' + cost, ok: cost != null && SHOP.shards >= cost, w: 84 });
  if (mates) out.push({ k: 'merge', label: '합성', ok: true, w: 52 });
  let x = right; for (const b of out) { x -= b.w; Object.assign(b, { x, y, h }); x -= 6; }
  return out;
}
export function drawGearBar(B) {
  const it = gearById(Q.sel);
  if (Q.msgT > 0) { Q.msgT -= 1 / 60; txt(Q.msg, B.x + 14, B.y + 28, 13, GOLD, 'left', 800); }
  else if (it) {
    const f = gearFx(it), gr = GEAR_GRADES[it.g];
    txt(gearName(it), B.x + 14, B.y + 20, 13, gr.c, 'left', 800);
    txt('Lv ' + it.lv + '/' + gr.cap + ' · ' + STAT_INFO[f.stat].n + ' +' + f.v + '%p' + (f.shield ? ' · 추진기 +' + f.shield : ''), B.x + 14, B.y + 36, 10, 'rgba(255,255,255,.6)', 'left', 600);
  } else txt('장비를 눌러 보기', B.x + 14, B.y + 28, 13, 'rgba(255,255,255,.55)', 'left', 600);
  for (const b of barBtns(B)) pushed(b, 10, () => {
    cut(b.x, b.y, b.w, b.h, 10); g.fillStyle = b.ok ? 'rgba(255,226,122,.2)' : 'rgba(255,255,255,.06)'; g.fill(); g.strokeStyle = b.ok ? GOLD : 'rgba(255,255,255,.2)'; g.lineWidth = 1.6; g.stroke();
    txt(b.label, b.x + b.w / 2, b.y + 22, 12.5, b.ok ? GOLD : 'rgba(255,255,255,.4)', 'center', 800);
  });
}
/** 막대 탭. 버튼을 눌렀으면 true */
export function gearBarTap(B, x, y) {
  const b = barBtns(B).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
  if (!b) return false;
  const it = gearById(Q.sel);
  if (!b.ok) return true;
  if (b.k === 'eq') { if (gearOn(it)) { gearUnequip(it); say('해제했어'); } else { gearEquip(it); say('장착됨'); } beep(700, .06); }
  else if (b.k === 'up') { if (gearLvUp(it) === 'ok') { shine(it); beep(760 + it.lv * 8, .06); } }
  else if (b.k === 'merge') { const nu = gearMerge(it); if (nu) { Q.sel = nu.id; shine(nu); say(gearName(nu) + ' 합성 완료'); beep(880, .1); beep(1320, .16); } }
  return true;
}
