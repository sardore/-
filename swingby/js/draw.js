/* 한 프레임 그리기 순서: 배경 → 월드(줌/흔들림 적용) → 화면 효과 → UI → 오버레이 */
import { G, V, g, hereZone, drawInto } from './state.js';
import { quality } from './quality.js';
import { rnd } from './util.js';
import { drawBackdrop2, drawWalls2 } from './draw-backdrop2.js';
import { BIOMES } from './data.js';
import { viewTop, viewBot } from './camera.js';
import { drawWorld, drawPlayers, drawFx } from './draw-world.js';
import { drawBlockFinish } from './draw-fx2.js';
import { drawShield } from './draw-eagle.js';
import { drawBoss, drawTele, drawHaz, drawFloorWarn } from './draw-boss.js';
import { drawEscapeBack, drawEscapeFront } from './draw-escape.js';
import { drawHud, drawLowO2, drawCornerButtons, drawOverlays, drawScreens } from './draw-ui.js';
import { drawPick } from './draw-pick.js';
import { drawMap } from './map-ui.js';
import { drawOpsMap } from './ops-map-ui.js';
import { drawShop } from './shop-ui.js';
import { drawTutoWorld, drawTutoScreen } from './tutorial-draw.js';
import { drawOpsWorld, drawOpsFleet } from './ops-draw.js';
import { drawTaps } from './press.js';
import { drawPoleWorld, polarNight } from './draw-polar.js';
import { drawSkillWorld } from './skill-art.js';

/** 블룸: 화면을 1/8 로 줄여(단계마다 절반씩 줄여 고르게 흐린다) 자기 자신과 두 번 곱해 밝은 곳만 남기고, 원래 화면에 더한다.
 * 별·불꽃·코로나처럼 밝은 것만 빛이 번진다. 글자(HUD)는 그 뒤에 그리므로 번지지 않는다.
 * 캔버스 복사가 느린 기기(소프트웨어 렌더링)에서는 걸리는 시간을 재서 스스로 꺼진다 */
const bl = [0, 1, 2].map(() => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; });
let bloomMs = 0, bloomN = 0, bloomOn = true;
function bloom() {
  if (!bloomOn || !quality().bloom) return;
  const t0 = performance.now(), cv = g.canvas; let src = cv, w = cv.width, h = cv.height;
  for (const L of bl) {
    w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
    if (L.c.width !== w || L.c.height !== h) { L.c.width = w; L.c.height = h; }
    L.x.globalCompositeOperation = 'copy'; L.x.drawImage(src, 0, 0, w, h); src = L.c;
  }
  const L = bl[2]; L.x.globalCompositeOperation = 'multiply'; L.x.drawImage(L.c, 0, 0); L.x.drawImage(L.c, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6; g.drawImage(L.c, 0, 0, cv.width, cv.height); g.restore();
  bloomMs += performance.now() - t0;
  if (++bloomN === 30) { if (bloomMs / 30 > 4) bloomOn = false; bloomMs = 0; bloomN = 0; }
}

/** 배경. 화질 단계가 낮으면 낮은 해상도의 판에 every 프레임마다 그려 두고 늘려 얹는다(배경은 부드럽고 천천히 흘러 차이가 작다) */
const back = { c: null, x: null, n: 0, st: '' };
function drawBack() {
  const q = quality(); if (!q.back) { back.c = null; drawBackdrop2(); return; }
  const dpr = V.DPR / q.res * q.back, w = Math.ceil(V.VW * V.S * dpr), h = Math.ceil(V.VH * V.S * dpr);
  if (!back.c) { back.c = document.createElement('canvas'); back.x = back.c.getContext('2d', { alpha: false }); back.n = 0; }
  if (back.c.width !== w || back.c.height !== h) { back.c.width = w; back.c.height = h; back.n = 0; }
  if (back.st !== G.st) { back.st = G.st; back.n = 0; }   // 화면이 바뀌면 바로 새로 그린다
  if (back.n-- <= 0) { back.n = q.every - 1; drawInto(back.x, dpr, drawBackdrop2); }
  g.drawImage(back.c, 0, 0, w / (dpr * V.S), h / (dpr * V.S));
}

export function draw() {
  const { VW, VH, S, DPR } = V;
  g.setTransform(DPR * S, 0, 0, DPR * S, 0, 0);
  drawBack();
  if (G.st === 'shop') { drawShop(); drawCornerButtons(); drawTaps(); return; }   // 상점은 배경 위에 화면 전체를 덮는다
  if (G.st === 'map') { drawMap(); drawCornerButtons(); drawTaps(); return; }     // 성도도 화면 전체를 덮는다
  if (G.st === 'opsmap') { drawOpsMap(); drawCornerButtons(); drawTaps(); return; }   // 블랙쉽 작전 지도
  g.save();
  const sx = G.shake > 0 ? rnd(-G.shake, G.shake) : 0, sy = G.shake > 0 ? rnd(-G.shake, G.shake) : 0;
  const z = (1 + G.zoom) * G.vz;
  g.translate(VW / 2, VH / 2); g.scale(z, z); g.translate(-G.camX + sx, -VH / 2 - G.camY + sy);
  const hz = hereZone(), wc = hz === 'normal' ? 'rgba(125,211,255,.16)' : BIOMES[hz].c + '55'; g.strokeStyle = wc; g.lineWidth = hz === 'normal' ? 2 : 3;
  g.beginPath(); g.moveTo(0, viewTop() - 20); g.lineTo(0, viewBot() + 20); g.moveTo(G.w, viewTop() - 20); g.lineTo(G.w, viewBot() + 20); g.stroke();
  drawWalls2();
  const b = G.boss, f = b || G.pre;   // f: 보스전의 보스 또는 길 중간에 미리 나온 보스(eagle.js)
  if (b && b.esc) drawEscapeBack(b);   // 베텔게우스 외피 탈출: 외피·용암 회랑
  drawWorld();
  if (G.ops) drawOpsWorld();   // 블랙쉽: 벽·소형함·포탄
  if (f) { if (f.state === 'fight') for (const a of f.q) drawTele(a, f); drawBoss(f); if (f.sh) drawShield(f); for (const h of G.haz) drawHaz(h); if (b && b.esc) drawEscapeFront(b); }
  drawSkillWorld();   // 날아가는 스킬 효과(skills.js)
  if (G.ops && G.st !== 'dead') drawOpsFleet();   // 동행 함선은 본체 뒤에
  if (G.st !== 'dead') drawPlayers();
  drawFx();
  if (b?.state === 'dying') drawBlockFinish(b, sx);
  drawTutoWorld();
  if (G.pole) { drawPoleWorld(); if (G.pole.bwA > .01) polarNight(); }   // 북극성 항구: 항로 개입 · 흑백 극야(draw-polar.js)
  g.restore();
  bloom();

  if (G.flashA > 0) { g.globalAlpha = Math.min(1, G.flashA); g.fillStyle = G.flashC; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
  drawFloorWarn();
  drawLowO2();
  drawHud();
  drawOverlays();
  drawScreens();
  drawCornerButtons();
  if (G.st === 'pick') drawPick();
  drawTutoScreen();
  drawTaps();
}
