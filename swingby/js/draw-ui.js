/* 화면 위 UI: HUD, 보스 체력·산소, 배너·시전 문구·토스트, 타이틀/사망/클리어 화면, 우하단 버튼(음소거·전체 화면) */
import { G, V, g, hereZone } from './state.js';
import { W0, PI, FONT, clamp, easeOut } from './util.js';
import { CAST_ROW } from './fx.js';
import { drawShip } from './ship-art.js';
import { ATK, BIOMES, BOSSES, UNLOCKS, nodeById } from './data.js';
import { SHIPS } from './ships.js';
import { isMuted } from './audio.js';
import { canFullscreen, isFullscreen } from './fullscreen.js';
import { cut, poly, txt, reducedMotion, telemetry, shardIcon } from './gfx.js';
import { drawTitleMenu, drawDeadShopBtn } from './shop-ui.js';
import { drawGearIcon, drawCrate } from './gear-art.js';
import { CARGO } from './cargo.js';
import { GEAR_GRADES, gearFull } from './shop-data.js';
import { drawTitle2 } from './draw-title2.js';
import { drawDaily } from './draw-daily.js';
import { OPSREC, fmtTime, MODE } from './ops.js';
import { drawOpsHud, drawOpsEnd } from './ops-draw.js';
import { OPS_BOSSES } from './ops-data.js';
import { curNode, MS, bossTag, evoHint } from './progress.js';
import { drawKey, drawUnlockIcon } from './map-ui.js';
import { hudHide, escaping, escProgress } from './escape.js';
import { eagleLeft } from './eagle.js';
import { drawSkillHud } from './skill-art.js';

const CORNER = 58, FULL_W = 40;   // 우하단 버튼의 누름 영역(월드 단위): 음소거는 구석의 정사각형, 전체 화면은 그 왼쪽
/** 누른 자리의 우하단 버튼: 'mute' · 'full' · null */
export const cornerHit = (x, y) => y <= V.VH - CORNER ? null : x > V.VW - CORNER ? 'mute' : canFullscreen() && x > V.VW - CORNER - FULL_W ? 'full' : null;

export function drawHud() {
  const { VW, OX } = V, b = G.boss || G.pre;   // 길 중간에 미리 나온 보스(eagle.js)도 보스전과 같은 HUD
  if (G.st !== 'play' && G.st !== 'pick') return;
  const age = G.scoreCue ? G.T - G.scoreCue.at : Infinity, motion = !reducedMotion();
  if (b) telemetry(String(G.score), OX + 14, 74, 18, age < .22 ? '#ffb46f' : '#f1f1e9', 'left', 72);
  else {
    const settle = motion ? 1 - easeOut(age / .24) : 0;
    telemetry(String(G.score), VW / 2, 54, 38 + 5 * settle, '#f1f1e9', 'center', 158);
    if (age < .72) {
      g.globalAlpha = motion ? 1 - easeOut(Math.max(0, age - .36) / .36) : 1;
      telemetry('+' + G.scoreCue.gain, VW / 2, 77 - (motion ? easeOut(age / .72) * 4 : 0), 13, '#ffb46f');
      g.globalAlpha = 1;
    }
    if (G.combo > 1) {
      const comboY = 96;
      telemetry('×' + G.combo, VW / 2 - 5, comboY, 15, '#99e1f0', 'right');
      txt('콤보', VW / 2 + 3, comboY, 11, '#b5c7ce', 'left', 700);
    }
  }
  const sd = SHIPS[G.shipId];
  g.save(); g.shadowColor = 'rgba(0,0,8,.9)'; g.shadowBlur = 4; g.shadowOffsetY = 1;   // 왼쪽 위 안내 글자: 뒤로 지나가는 궤도선·행성에 묻히지 않게 그림자
  txt('Lv ' + G.tier + '  ' + sd.n, OX + 14, 30, 14, 'hsl(' + sd.L.h + ',90%,75%)', 'left', 700);
  if (!b) {
    const nx = G.ops ? '' : evoHint();
    txt(nx, OX + 14, 48, 12, 'rgba(255,255,255,.55)', 'left', 500);
    const bl = G.eagle ? eagleLeft() : G.nextBoss - G.hops;   // 독수리 성운은 항로가 정해져 있어 항로로 센다(eagle.js)
    txt(bl > 0 && isFinite(bl) ? '보스까지 ' + bl : '', OX + 14, 66, 12, 'rgba(255,150,130,.75)', 'left', 600);
    if (hereZone() !== 'normal') { const bm = BIOMES[hereZone()]; g.fillStyle = bm.c; poly(OX + 18, 82, 5, 4); g.fill(); txt(bm.n, OX + 28, 86, 12, bm.c, 'left', 700); }
  } else txt(G.tuto ? '튜토리얼' : G.ops ? '보스 ' + (b.stage + 1) + ' / ' + OPS_BOSSES.length : b.d.endless ? 'ENDLESS ' + b.d.endless : bossTag(), OX + 14, 48, 12, 'rgba(255,255,255,.6)', 'left', 600);
  if (b && b.pre) { const bl = eagleLeft(); if (bl > 0) txt('보스까지 ' + bl, OX + 14, 88, 12, 'rgba(255,150,130,.75)', 'left', 600); }   // 미리 나온 보스: 보스 HUD 의 점수 아래
  g.restore();
  if (G.ops) drawOpsHud();
  else if (!G.tuto) {
    txt('최고 ' + G.best, OX + W0 - 14, 30, 14, 'rgba(255,255,255,.75)', 'right', 600);
    if (G.stats.shield > 0) txt('추진기 ×' + G.stats.shield, OX + W0 - 14, 50, 12, '#ff9d7a', 'right', 600);
    if (G.cargoHeld) { const y = G.stats.shield > 0 ? 70 : 50; txt('화물 ×' + G.cargoHeld, OX + W0 - 14, y, 12, CARGO.box.band, 'right', 700); drawCrate(OX + W0 - 72, y - 3, 6, CARGO.box, 0, .5); }
  }
  if (b && b.state !== 'intro') drawBossHud(b);
  drawSkillHud();
}

function drawBossHud(b) {
  const hide = Math.max(hudHide(b), b.state === 'flee' || b.state === 'leave' ? clamp(b.st / .6, 0, 1) : 0);   // 북극성이 달아날 때·미리 나온 보스가 물러날 때도 위로 사라진다
  if (hide < 1) { g.save(); g.globalAlpha = 1 - hide; g.translate(0, -120 * hide * hide); drawBossTop(b); g.restore(); }   // 베텔게우스 외피 탈출 동안은 위로 올라가 사라진다
  if (escaping(b) && b.esc.ph === 'run') drawEscapeBar(b);
  if (!b.pre) drawBossO2();
}
/** 외피 탈출: 위쪽에 목적지까지 올라온 정도 */
function drawEscapeBar(b) {
  const { VW } = V, bw = 220, bx = VW / 2 - bw / 2, by = 50, f = escProgress(b.esc), c = ATK.swell.c;
  txt('▲ 목적지까지', VW / 2, by - 8, 13, '#ffd0c0', 'center', 800);
  drawGauge(bx, by, bw, 10, f, c);
  telemetry(Math.round(f * 100) + '%', VW / 2, by + 24, 11, '#ffc0a8');
}
function drawBossTop(b) {
  const { VW, OX } = V, T = G.T, bw = 240, bx = VW / 2 - bw / 2, by = 52;   // 보스전 HUD: 이름·체력·예고 칩을 위쪽에 촘촘히
  txt(b.d.n, VW / 2 - 6, by - 8, 14, '#fff', 'center', 800);
  g.font = '800 14px ' + FONT; txt('공격 ' + b.d.atk + '초', VW / 2 + 6 + g.measureText(b.d.n).width / 2, by - 8, 11, 'rgba(255,150,130,.9)', 'left', 700);
  const now = clamp(b.hp / b.max, 0, 1);
  if (hpReadout.boss !== b || G.T < hpReadout.at) {
    Object.assign(hpReadout, { boss: b, shown: now, at: G.T });
  }
  const elapsed = G.T - hpReadout.at;
  const shown = reducedMotion() ? now : Math.max(now, hpReadout.shown - elapsed * .66);
  hpReadout.shown = shown; hpReadout.at = G.T;
  drawGauge(bx, by, bw, 10, now, b.hitT > 0 ? '#fff' : 'hsl(' + b.d.hue + ',70%,65%)', shown);
  g.fillStyle = '#111821';
  for (const q of (b.d.kind === 'quasar' ? [.66, .33] : [.5])) g.fillRect(bx + bw * q - 1, by, 2, 10);
  telemetry(Math.max(0, Math.ceil(b.hp)) + ' / ' + b.max, VW / 2, by + 22, 10, '#c6d0da');
  if (b.state !== 'fight') return;
  const cy = by + 30;
  let x = VW / 2 - (b.q.length * 70) / 2 + 35;
  for (const a of b.q) {
    const at = ATK[a.k]; cut(x - 32, cy, 64, 20, 8); g.fillStyle = 'rgba(10,8,24,.75)'; g.fill(); g.strokeStyle = a.t <= 1 ? '#ff6a6a' : at.c; g.lineWidth = 1.5; g.stroke();
    txt((b.d.endless ? '???' : at.n) + ' ' + a.t, x, cy + 14, 11, a.t <= 1 ? '#ff9a9a' : at.c, 'center', 700); x += 70;
  }
  if (G.bcombo > 0) txt('연속 x' + G.bcombo, OX + 14, 92, 12, '#ff9d7a', 'left', 700);
  if (G.haz.some(h => h.k === 'horizon')) { g.globalAlpha = .65 + .35 * Math.sin(T * 5); txt('▼ 사건의 지평선  맵 ×2', VW / 2, cy + 38, 11, '#c090ff', 'center', 800); g.globalAlpha = 1; }
}
/** 산소 게이지: 보스전에서는 회복되지 않는다 */
function drawBossO2() {
  const { VW, VH } = V;
  const ow = 244, ox = VW / 2 - ow / 2, oy = VH - 38, of = clamp(G.bo2 / G.bo2max, 0, 1), low = G.bo2 < 6;
  const oxygen = low ? '#ff8a75' : '#90d9e7';
  drawGauge(ox, oy, ow, 10, of, oxygen);
  const warningX = ox + ow * clamp(6 / G.bo2max, 0, 1);
  g.fillStyle = '#d0e0e6'; g.fillRect(warningX - 1, oy - 2, 1, 14);
  txt(low ? '산소 부족' : '산소', ox, oy - 8, 12, oxygen, 'left', 800);
  telemetry(Math.max(0, G.bo2).toFixed(1) + ' s', ox + ow, oy - 8, 14, oxygen, 'right');
}

const hpReadout = { boss: null, shown: 0, at: 0 };

/** 둥근 알약 모양 게이지. 채움은 알약 안으로 잘라 그려서 조금만 남아도 끝이 둥글다. trail 은 방금 깎인 만큼 잠시 남는 자국 */
function drawGauge(x, y, w, h, fraction, color, trail = fraction) {
  const r = h / 2;
  g.save(); cut(x, y, w, h, r); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill(); g.clip();
  if (trail > fraction) { g.fillStyle = '#b57e64'; cut(x - h, y, w * trail + h, h, r); g.fill(); }
  if (fraction > 0) { g.fillStyle = color; cut(x - h, y, w * fraction + h, h, r); g.fill(); }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2; cut(x, y, w, h, r); g.stroke();
}

/* ---------- 타이틀의 챕터 카드 ---------- */
/** 산소가 얼마 안 남았을 때 화면 가장자리가 붉게 */
export function drawLowO2() {
  const b = G.boss, { VW, VH } = V;
  if (!(b && b.state === 'fight' && G.bo2 < 6)) return;
  G.lowO2 = (reducedMotion() ? .65 : .5 + .5 * Math.sin(G.T * 9)) * clamp(1 - G.bo2 / 6, 0, 1);
  const vg = g.createRadialGradient(VW / 2, VH / 2, VH * .3, VW / 2, VH / 2, VH * .8);
  vg.addColorStop(0, 'rgba(255,40,40,0)'); vg.addColorStop(1, 'rgba(255,40,40,' + (.45 * G.lowO2) + ')'); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
}

export function drawCornerButtons() { drawMuteButton(); if (canFullscreen()) drawFullButton(); }
function cornerPlate(bx, by) { g.fillStyle = 'rgba(255,255,255,.1)'; poly(bx, by, 16, 6); g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.stroke(); }
/** 네 모서리 꺾쇠: 창 모드면 바깥으로, 전체 화면이면 안쪽으로 꺾인다 */
function drawFullButton() {
  const bx = V.VW - 68, by = V.VH - 30, [o, i] = isFullscreen() ? [2.5, 7] : [7, 2.5];
  cornerPlate(bx, by); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.moveTo(bx + sx * i, by + sy * o); g.lineTo(bx + sx * o, by + sy * o); g.lineTo(bx + sx * o, by + sy * i); }
  g.stroke(); g.lineCap = 'butt';
}
function drawMuteButton() {
  const bx = V.VW - 30, by = V.VH - 30, muted = isMuted();
  cornerPlate(bx, by);
  g.strokeStyle = muted ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.8)'; g.fillStyle = g.strokeStyle; g.lineWidth = 1.8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(bx - 7, by - 3); g.lineTo(bx - 3, by - 3); g.lineTo(bx + 1, by - 7); g.lineTo(bx + 1, by + 7); g.lineTo(bx - 3, by + 3); g.lineTo(bx - 7, by + 3); g.closePath(); g.fill();
  if (muted) { g.beginPath(); g.moveTo(bx + 4, by - 4); g.lineTo(bx + 10, by + 4); g.moveTo(bx + 10, by - 4); g.lineTo(bx + 4, by + 4); g.stroke(); }
  else { g.beginPath(); g.arc(bx + 1, by, 5, -.9, .9); g.stroke(); g.beginPath(); g.arc(bx + 1, by, 9, -.8, .8); g.stroke(); }
  g.lineCap = 'butt';
}

/** 토스트 · 큰 배너 · 보스 공격 시전 문구 */
export function drawOverlays() {
  const { VW, VH } = V, t = G.toastO, end = G.st === 'dead' || G.st === 'clear', bn = end ? null : G.banner;   // 끝 화면 뒤로 진화·작전 배너가 비치지 않게
  if (t) { const k = t.t; g.globalAlpha = clamp(1.6 - k, 0, 1) * clamp(k * 8, 0, 1); txt(t.s, VW / 2, VH * .5 - k * 6, 18, t.c, 'center', 800); g.globalAlpha = 1; }
  if (bn) {
    const k = bn.t / bn.dur, a = clamp(Math.min(k * 6, (1 - k) * 3), 0, 1), y = VH * .34;
    g.globalAlpha = a; g.fillStyle = 'rgba(5,6,15,' + (.55 * a) + ')'; g.fillRect(0, y - 52, VW, 128);
    txt(bn.a, VW / 2, y - 22, 14, 'rgba(255,255,255,.7)', 'center', 700);
    txt(bn.b, VW / 2, y + 22, bn.b.length > 6 ? 34 : 44, bn.c, 'center', 900);
    if (bn.sub) txt(bn.sub, VW / 2, y + 52, 13, 'rgba(255,255,255,.75)', 'center', 500);
    g.globalAlpha = 1;
  }
  if (!end) for (const co of G.casts) {   // 시전 문구: 여럿이면 아래로 이어 쌓인다(fx.js castMsg)
    const k = co.t / co.dur, a = clamp(Math.min(k * 9, (1 - k) * 3.5), 0, 1), pop = 1 + (1 - easeOut(Math.min(k * 6, 1))) * .7, y = VH * .43 + co.row * CAST_ROW;
    g.globalAlpha = a * .85; g.fillStyle = 'rgba(8,4,16,.6)'; const bh = 46 * easeOut(k * 8); g.fillRect(0, y - bh / 2 - 6, VW, bh);
    g.fillStyle = co.c; g.globalAlpha = a; g.fillRect(0, y - bh / 2 - 6, VW * easeOut(k * 5), 2); g.fillRect(VW - VW * easeOut(k * 5), y + bh / 2 + 4, VW * easeOut(k * 5), 2);
    g.save(); g.translate(VW / 2, y); g.scale(pop, pop); g.shadowColor = co.c; g.shadowBlur = 18; g.globalAlpha = a; txt(co.name, 0, 10, 30, co.c, 'center', 900); g.shadowBlur = 0; g.restore(); g.globalAlpha = 1;
  }
}

/** 타이틀 · 클리어 · 사망 화면 */
export function drawScreens() {
  const { VW, VH } = V, T = G.T;
  if (G.ops && (G.st === 'clear' || G.st === 'dead')) { drawOpsEnd(); return; }
  if (G.st === 'title') {
    const shade = g.createLinearGradient(0, 0, 0, VH);
    shade.addColorStop(0, 'rgba(5,6,15,.56)');
    shade.addColorStop(.36, 'rgba(5,6,15,.48)');
    shade.addColorStop(.65, 'rgba(5,6,15,.31)');
    shade.addColorStop(1, 'rgba(5,6,15,.68)');
    g.fillStyle = shade; g.fillRect(0, 0, VW, VH);
    if (MODE.ops) { g.fillStyle = 'rgba(14,12,8,.19)'; g.fillRect(0, 0, VW, VH); }
    drawTitle2();
    if (MODE.ops) telemetry('BLACK SHIP MODE', VW / 2, VH - 115, 12, '#e6dcc0');
    g.save();
    g.globalAlpha = reducedMotion() ? 1 : .9 + .1 * Math.sin(T * 2.8);
    g.shadowBlur = 12; g.shadowColor = 'rgba(125,211,255,.52)';
    txt('화면을 터치해서 출발', VW / 2, VH - 86, 19, '#eef7ff');
    g.restore();
    drawTitleMenu();
    if (window.__BUILD) txt('build ' + window.__BUILD, 10, VH - 10, 10, 'rgba(255,255,255,.32)', 'left', 600);   // 어느 버전을 받았는지 확인용
    if (G.debug && BOSSES[G.nextBi]) txt('DEBUG · ' + BOSSES[G.nextBi].n, VW / 2, VH - 138, 12, '#ffd24a', 'center', 800);
    const n = OPS_BOSSES.length, extra = OPSREC.time > 0 ? '  ·  최단 ' + fmtTime(OPSREC.time) : '';   // 블랙쉽 모드의 기록
    if (OPSREC.best > 0 && MODE.ops) txt('최고 기록 ' + OPSREC.best + (OPSREC.boss > 0 ? '  ·  보스 ' + Math.min(OPSREC.boss, n) + '/' + n + (OPSREC.boss >= n ? ' 클리어' : '') : '') + extra, VW / 2, VH - 52, 14, 'rgba(255,255,255,.6)', 'center', 500);
    drawDaily();   // 출석 창은 시작화면 맨 위에
  }
  if (G.st === 'clear' && G.chClear) drawReward();   // 튜토리얼도 같은 보상창
  if (G.st === 'pause') { // 일시정지: 화면을 어둡게 덮고 가운데 판에 이어 가기 안내
    const w = 220, h = 92, x = (VW - w) / 2, y = VH * .42 - h / 2;
    g.fillStyle = 'rgba(5,6,15,.62)'; g.fillRect(0, 0, VW, VH);
    cut(x, y, w, h, 14); g.fillStyle = 'rgba(12,14,30,.92)'; g.fill(); g.strokeStyle = 'rgba(255,214,110,.55)'; g.lineWidth = 1.5; g.stroke();
    telemetry('PAUSED', VW / 2, y + 30, 13, 'rgba(255,214,110,.85)');
    txt('일시정지', VW / 2, y + 60, 26, '#fff', 'center', 900);
    g.globalAlpha = .6 + .4 * Math.sin(T * 4); txt('터치해서 이어서', VW / 2, y + h + 34, 16, '#fff'); g.globalAlpha = 1;
    return;
  }
  if (G.st === 'dead' && G.tuto) {
    const a = clamp(G.deadT * 2, 0, 1); g.fillStyle = 'rgba(5,6,15,' + (.72 * a) + ')'; g.fillRect(0, 0, VW, VH); g.globalAlpha = a;
    txt('튜토리얼 실패', VW / 2, VH * .32, 36, '#fff', 'center', 900); txt(G.deadWhy, VW / 2, VH * .32 + 30, 15, '#ff8f8f', 'center', 500);
    if (G.deadT > .7) { g.globalAlpha = .6 + .4 * Math.sin(T * 4); txt('터치해서 다시 도전', VW / 2, VH - 80, 19, '#fff'); }
    g.globalAlpha = 1;
  } else if (G.st === 'dead') {
    const a = clamp(G.deadT * 2, 0, 1); g.fillStyle = 'rgba(5,6,15,' + (.72 * a) + ')'; g.fillRect(0, 0, VW, VH); g.globalAlpha = a;
    telemetry(curNode().kind === 'fog' ? 'ENDLESS' : 'STAGE ' + curNode().id, VW / 2, VH * .3 - 40, 13, 'rgba(255,255,255,.6)');
    txt('항해 종료', VW / 2, VH * .3, 40, '#fff', 'center', 900); txt(G.deadWhy, VW / 2, VH * .3 + 30, 15, '#ff8f8f', 'center', 500);
    const b = G.boss; if (b && b.state === 'fight') txt(b.d.n + ' 남은 체력 ' + Math.max(1, Math.round(b.hp / b.max * 100)) + '%', VW / 2, VH * .3 + 52, 13, 'rgba(255,200,170,.85)', 'center', 600);
    telemetry(String(G.score), VW / 2, VH * .3 + 110, 64, '#f1f1e9', 'center', 360); txt(G.newBest ? '★ 신기록 ★' : '최고 ' + G.best, VW / 2, VH * .3 + 140, 16, G.newBest ? '#ffe27a' : 'rgba(255,255,255,.6)', 'center', 700);
    txt('행성 ' + G.hops + '개  ·  최대 콤보 x' + G.maxCombo + '  ·  보스 ' + G.ckills + '회 격파', VW / 2, VH * .3 + 172, 14, 'rgba(255,255,255,.75)', 'center', 500);
    txt(G.debug ? '(디버그판: 별 조각 저장 안 함)' : '별 조각 +' + G.shardGain + (G.gearGain.length ? '  ·  장비 ' + G.gearGain.length + '개' : ''), VW / 2, VH * .3 + 198, 14, '#ffe27a', 'center', 800);
    if (G.cargoHeld) txt('화물 캡슐 ' + G.cargoHeld + '개 잃음', VW / 2, VH * .3 + 220, 13, 'rgba(255,170,150,.85)', 'center', 700);
    if (G.deadT > .7) { drawDeadShopBtn(); g.globalAlpha = .6 + .4 * Math.sin(T * 4); txt('터치해서 다시 도전', VW / 2, VH - 80, 19, '#fff'); }
    g.globalAlpha = 1;
  }
}

/** 보상창: 스테이지를 깨면 한 줄씩 차례로 튀어나온다 — 점수 · 별 조각(이번 판 + 첫 클리어) · 이번 판에 얻은 장비 · 열쇠 · 새 기능 · 새로 닿은 스테이지 */
const ROW_GAP = .32;
export const rewardRows = () => { const r = G.reward; return 2 + (G.gearGain.length ? 1 : 0) + (G.cargoGain ? 1 : 0) + (r.bonus ? 1 : 0) + (r.key ? 1 : 0) + (r.unlock ? 1 : 0) + (r.opened.length ? 1 : 0); };
/** 모든 줄이 다 나왔는가 (그 뒤에 누르면 성도로) */
export const rewardShown = () => G.clearT > .5 + rewardRows() * ROW_GAP;
function drawReward() {
  const { VW, VH } = V, T = G.T, t = G.clearT, r = G.reward, n = nodeById(r.node), a = clamp(t * 1.5, 0, 1), GOLD = '#ffe27a';
  g.fillStyle = 'rgba(5,6,15,' + (.84 * a) + ')'; g.fillRect(0, 0, VW, VH); g.globalAlpha = a;
  const rows = [];
  rows.push(['shard', '별 조각', '+' + G.shardGain, GOLD, G.shardGain]);
  if (r.bonus) rows.push(['shard', '첫 클리어 보너스', '+' + r.bonus, GOLD, r.bonus]);
  if (G.gearGain.length) { const top = G.gearGain.reduce((a, d) => d.g > a.g ? d : a); rows.push(['gear', '장비 ' + G.gearGain.length + '개', G.gearGain.slice(0, 3).map(d => d.it ? gearFull(d) : '별 조각 +' + d.shards).join(' · ') + (G.gearGain.length > 3 ? ' 외 ' + (G.gearGain.length - 3) : ''), GEAR_GRADES[top.g].c, null, top]); }
  if (G.cargoGain) rows.push(['cargo', '화물 캡슐 ' + G.cargoGain + '개', '상점 ' + CARGO.box.n + ' 무료 열기 +' + G.cargoGain, CARGO.box.band]);
  if (r.key) rows.push(['key', '열쇠', '+' + r.key, GOLD]);
  if (r.unlock) rows.push(['unlock', '새 기능 · ' + UNLOCKS[r.unlock].n, UNLOCKS[r.unlock].sub, '#d8c8ff']);
  const sh = SHIPS[G.shipId]; if (n.ch && sh) rows.push(['ship', '기체 Lv' + sh.t + ' · ' + sh.n, '챕터의 다음 스테이지로 이어진다', '#cfe0ff']);
  if (r.opened.length) rows.push(['path', '새 길', r.opened.map(id => { const m = nodeById(id); return m.kind === 'fog' ? m.n : m.kind === 'hole' ? m.n : m.id + ' ' + m.n; }).join(' · '), '#9fe8ff']);
  const step = 56, y0 = Math.max(30, Math.min(VH * .2, VH - 96 - 166 - rows.length * step)), rh = Math.min(48, (VH - 96 - 166 - y0) / rows.length - 6);   // 낮은 화면(PC)에서는 위로 올리고 줄을 줄인다
  telemetry((n.kind === 'hole' ? 'FINAL' : n.kind === 'tuto' ? 'TUTORIAL' : 'STAGE ' + n.id) + '  CLEAR', VW / 2, y0, 14, '#9fe8ff');
  txt(n.n, VW / 2, y0 + 36, n.n.length > 8 ? 30 : 38, '#fff', 'center', 900);
  if (r.clears) { telemetry(String(r.clears), VW / 2, y0 + 104, 56, '#f1f1e9', 'center', 340); txt('번째 클리어', VW / 2, y0 + 130, 15, 'rgba(255,255,255,.6)', 'center', 700); }   // 튜토리얼: 점수 대신 깬 횟수
  else {
    telemetry(String(G.score), VW / 2, y0 + 104, 56, '#f1f1e9', 'center', 340);
    txt(G.newBest ? '★ 신기록 ★' : '최고 ' + (MS.best[n.id] || G.best), VW / 2, y0 + 130, 15, G.newBest ? GOLD : 'rgba(255,255,255,.6)', 'center', 700);
  }
  const pw = Math.min(VW - 40, 360), px = VW / 2 - pw / 2;
  rows.forEach((row, i) => {
    const k = clamp((t - .5 - i * ROW_GAP) / .25, 0, 1); if (k <= 0) return;
    const y = y0 + 166 + i * (rh + 6), pop = 1 + (1 - easeOut(k)) * .12;
    g.save(); g.globalAlpha = a * k; g.translate(VW / 2, y + rh / 2); g.scale(pop, pop); g.translate(-VW / 2, -(y + rh / 2));
    cut(px, y, pw, rh, rh / 2); g.fillStyle = row[0] === 'unlock' ? 'rgba(38,30,72,.95)' : 'rgba(18,21,40,.95)'; g.fill(); g.strokeStyle = row[3] + '66'; g.lineWidth = 1.2; g.stroke();
    const ix = px + 30, iy = y + rh / 2;
    if (row[0] === 'shard') shardIcon(ix, iy, 9); else if (row[0] === 'key') drawKey(ix, iy, 9, GOLD); else if (row[0] === 'unlock') drawUnlockIcon(r.unlock, ix, iy, T);
    else if (row[0] === 'cargo') drawCrate(ix, iy + 2, 11, CARGO.box, 0, .7);
    else if (row[0] === 'gear') drawGearIcon(ix, iy, 11, row[5].s, row[5].g, row[5].k);
    else if (row[0] === 'ship') { g.save(); g.translate(ix, iy); g.rotate(-PI / 2); drawShip(g, sh, .8, T, .7); g.restore(); }
    else { g.fillStyle = row[3]; poly(ix, iy, 7, 4); g.fill(); }
    if (row[0] === 'unlock' || row[0] === 'path' || row[0] === 'ship' || row[0] === 'gear' || row[0] === 'cargo') { txt(row[1], px + 56, y + 21, 14, '#fff', 'left', 800); txt(row[2], px + 56, y + 38, 11, row[3], 'left', 600); }
    else {
      txt(row[1], px + 56, y + 31, 15, '#fff', 'left', 800);
      const v = row[4] != null ? Math.round(row[4] * clamp((t - .5 - i * ROW_GAP) / .6, 0, 1)) : null;   // 숫자가 올라가며 쌓인다
      telemetry(v != null ? '+' + v : row[2], px + pw - 24, y + 32, 20, row[3], 'right');
    }
    g.restore();
  });
  if (rewardShown()) { g.globalAlpha = .6 + .4 * Math.sin(T * 4); txt('터치해서 성도로', VW / 2, VH - 70, 16, '#fff'); }
  g.globalAlpha = 1;
}
