/* 독수리 성운 그리기(eagle.js): 둘로 나뉜 구간의 붉은 가운데 선, 길 중간에 미리 나온 보스의 체력 */
import { G, g } from './state.js';
import { clamp, TAU } from './util.js';
import { fs } from './stats.js';
import { viewTop, viewBot } from './camera.js';
import { midX } from './twin.js';
import { shieldR } from './shield.js';

/** 가운데 선: 이중 웜홀(y0)에서 합치는 웜홀(y1)까지. 두 끝은 뭉툭하게 끊기지 않고 빛이 옅어지며 사라진다. 위로 흐르는 빛 마디가 경계임을 알린다 */
export function drawSplitLines() {
  const top = viewTop() - 40, bot = viewBot() + 40, x = midX(), k = fs(), T = G.T, fade = 90 * k;
  for (const L of G.eagle.lines) {
    const y0 = L.y0, y1 = L.y1 == null ? top - fade : L.y1;   // 합치는 웜홀이 아직 없으면 화면 위 너머까지
    if (y0 < top || y1 > bot) continue;
    const a = Math.min(y0, bot), b = Math.max(y1, top);
    const al = y => clamp((y0 - y) / fade, 0, 1) * clamp((y - y1) / fade, 0, 1);
    const grad = (w, c) => {
      const gr = g.createLinearGradient(0, a, 0, b), n = 8;
      for (let i = 0; i <= n; i++) { const y = a + (b - a) * i / n; gr.addColorStop(i / n, c.replace('A', (al(y)).toFixed(3))); }
      g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.stroke();
    };
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt';
    g.globalAlpha = .18; grad(22 * k, 'rgba(255,40,50,A)'); g.globalAlpha = .45; grad(7 * k, 'rgba(255,70,70,A)'); g.globalAlpha = 1; grad(2 * k, 'rgba(255,190,180,A)');
    for (let y = b - ((T * 120 * k) % (46 * k)); y < a; y += 46 * k) {   // 위로 흐르는 빛 마디
      const v = al(y); if (v <= 0) continue;
      g.fillStyle = 'rgba(255,120,110,' + .55 * v + ')'; g.beginPath(); g.ellipse(x, y, 2.6 * k, 9 * k, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }
}

/** 미리 나온 보스의 남은 체력: 몸 아래 얇은 막대(보스전에 그대로 이어진다) */
export function drawPreBar(b) {
  if (b.state === 'leave') return;
  const w = b.R * 1.6, x = b.x - w / 2, y = b.y + b.R + 16 * fs(), f = b.hp / b.max;
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x - 1, y - 1, w + 2, 6);
  g.fillStyle = 'hsl(' + b.d.hue + ',95%,62%)'; g.fillRect(x, y, w * f, 4);
}

/** 방어막(shield.js): 보스를 감싼 빛의 껍질. 가장자리가 진하고 안쪽은 비치며, 벌집 무늬 판이 천천히 돈다. 부딪히면 번쩍인다 */
export function drawShield(b) {
  const sh = b.sh, f = sh.f; if (f <= .01) return;
  const r = shieldR(b), T = G.T, c = sh.col === 'r' ? [255, 80, 80] : [190, 120, 255], rgba = a => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  const hit = sh.hitT > 0 ? sh.hitT / .35 : 0, k = fs();
  g.save(); g.translate(b.x, b.y); g.globalCompositeOperation = 'lighter';
  const bub = g.createRadialGradient(0, 0, r * .55, 0, 0, r * 1.08);
  bub.addColorStop(0, rgba(0)); bub.addColorStop(.8, rgba(.12 * f)); bub.addColorStop(.97, rgba((.45 + .4 * hit) * f)); bub.addColorStop(1, rgba(0));
  g.fillStyle = bub; g.beginPath(); g.arc(0, 0, r * 1.08, 0, TAU); g.fill();
  g.rotate(T * .25);
  const n = 18;   // 벌집 판: 가장자리 둘레의 육각형
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, x = Math.cos(a) * r * .9, y = Math.sin(a) * r * .9, s = r * .17, tw = .5 + .5 * Math.sin(T * 3 + i * 1.3);
    g.strokeStyle = rgba((.22 + .25 * tw + .4 * hit) * f); g.lineWidth = 1.4 * k;
    g.beginPath(); for (let j = 0; j < 6; j++) { const u = a + j * TAU / 6; j ? g.lineTo(x + Math.cos(u) * s, y + Math.sin(u) * s) : g.moveTo(x + Math.cos(u) * s, y + Math.sin(u) * s); } g.closePath(); g.stroke();
  }
  g.strokeStyle = rgba(.8 * f); g.lineWidth = 2.4 * k; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,' + (.35 + .5 * hit) * f + ')'; g.lineWidth = 1 * k; g.beginPath(); g.arc(0, 0, r, -1.9, -.9); g.stroke();
  g.restore();
}
