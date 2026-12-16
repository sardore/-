/* 카펠라: 표적이 둘인 보스. 크고 느린 거성 Aa 와 작고 빠른 Ab 가 보스 자리(b.x, b.y)를 가운데 두고 마주 돈다.
 * 두 별은 체력이 따로이고(합이 보스 체력), 기체는 어느 쪽에든 부딪혀 때린다. 패턴도 별마다 다르다(star-dance.js):
 *   Aa  capa 거성의 홍염 — 느리고 무겁다. 행성 둘레를 크게 덮는 홍염 기둥이 길게 차오른 뒤 터진다
 *   Ab  capb 작은 별의 연사 — 빠르고 날카롭다. 기체를 겨눈 불꽃 바늘을 짧은 간격으로 연달아 쏜다
 * 한쪽이 먼저 쓰러지면 남은 별이 분노한다(죽을 때까지):
 *   Aa 분노  부풀어 오른 거성: 몸이 커지고 아레나 행성을 천천히 끌어당겨, 몸에 닿는 행성은 타 버린다. 홍염이 더 많고 넓다
 *   Ab 분노  광란: 궤도를 벗어나 아레나를 큰 8자로 휘젓고 다니며 푸른 플라스마 꼬리를 남긴다. 꼬리에 닿으면 다친다. 연사가 더 빠르고 많다
 * 그림은 boss-art-dance.js capella, 꼬리는 draw-star-dance.js */
import { G } from './state.js';
import { TAU, rnd, clamp, lerp, smooth } from './util.js';
import { fs, shipR } from './stats.js';
import { burst, sparks, ringFx, hitstop, punch, shakeAdd, flashScreen } from './fx.js';
import { thump, noise, sweep, vibe } from './audio.js';
import { hurt, queueAttack } from './boss-attacks.js';
import { kill, live } from './star-skills.js';

export const TWIN = {
  ro: 1.5, w: .55, split: .55,                 // 궤도 반지름(보스 R 배) · 각속도 · Aa 의 체력 몫
  rA: .92, rB: .5,                             // 두 별 크기(보스 R 배)
  swell: { grow: 1.38, pull: 15, burn: 10 },   // Aa 분노: 커지는 배율 · 행성을 끄는 속도(fk·px/s) · 몸에서 이만큼 안이면 탄다
  frenzy: { w: 1.25, ease: 1.1, life: .95, band: 10, pow: .7 }   // Ab 분노: 8자 각속도 · 궤도에서 빠져나오는 시간 · 꼬리가 남는 시간 · 꼬리 두께 · 꼬리 피해
};
const PAT = { Aa: 'capa', Ab: 'capb' };

/** 보스가 만들어질 때(boss-arena.js startBoss): 두 별을 나눠 놓는다 */
export function twinInit(b) {
  const hA = Math.round(b.max * TWIN.split / 10) * 10;
  b.tw = [
    { k: 'Aa', n: '카펠라 Aa', r: b.R * TWIN.rA, hp: hA, max: hA, hue: 40 },
    { k: 'Ab', n: '카펠라 Ab', r: b.R * TWIN.rB, hp: b.max - hA, max: b.max - hA, hue: 210 }
  ];
  for (const t of b.tw) Object.assign(t, { x: b.x, y: b.y, r0: t.r, flash: 0, dead: false, rage: false, rt: 0, tr: [] });
  b.twA = rnd(0, TAU); b.d = Object.assign({}, b.d, { pat: ['capa', 'capb'] });
  twinPlace(b);
}
export const twinAlive = b => b.tw.filter(t => !t.dead);
export const twinOf = (b, k) => b.tw.find(t => t.k === k);

/** 궤도 위 자리(살아 있는 두 별) */
function orbitAt(b, t) {
  const R = b.R * TWIN.ro, a = b.twA + (t.k === 'Ab' ? Math.PI : 0), sc = t.k === 'Ab' ? 1.08 : .92;   // 작은 별이 조금 더 멀리 돈다
  return { x: b.x + Math.cos(a) * R * sc, y: b.y + Math.sin(a) * R * .5 * sc };
}
/** Ab 광란의 8자 자리 */
function frenzyAt(b, t) {
  const u = t.u, H = Math.max(120, G.arenaBot - b.y) * .42;
  return { x: G.w / 2 + Math.sin(u) * G.w * .36, y: b.y + b.R * .6 + H * (.55 + .45 * Math.sin(u * 2)) };
}
function twinPlace(b) {
  for (const t of b.tw) {
    if (t.dead) continue;
    if (t.rage && t.k === 'Ab') { const o = orbitAt(b, t), f = frenzyAt(b, t), e = smooth(clamp(t.rt / TWIN.frenzy.ease, 0, 1)); t.x = lerp(o.x, f.x, e); t.y = lerp(o.y, f.y, e); }
    else if (t.rage && t.k === 'Aa') { const o = orbitAt(b, t), e = smooth(clamp(t.rt / 1.2, 0, 1)); t.x = lerp(o.x, b.x, e); t.y = lerp(o.y, b.y, e); }   // 부푼 거성은 가운데로 온다
    else { const o = orbitAt(b, t); t.x = o.x; t.y = o.y; }
  }
}

/** 매 프레임(boss.js updateBoss, 싸우는 동안) */
export function twinStep(b, dt) {
  const fk = fs(), s = G.ship, sr = shipR();
  b.twA += TWIN.w * dt * (twinAlive(b).length > 1 ? 1 : .6);
  for (const t of b.tw) {
    if (t.flash > 0) t.flash -= dt;
    if (t.dead || !t.rage) continue;
    t.rt += dt;
    if (t.k === 'Aa') {
      const W = TWIN.swell; t.r = t.r0 * lerp(1, W.grow, smooth(clamp(t.rt / 1.2, 0, 1)));
      if (t.rt > 1.2) for (const p of live(G.planets)) {   // 끌어당긴다: 몸에 닿으면 탄다
        if (!p.home0) p.home0 = { x: p.x, y: p.y };   // 끌려가기 전 자리: 타 버린 행성은 여기서 다시 자란다(안 그러면 별 곁에서 되살아나 곧장 또 탄다)
        const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d < t.r + p.R + W.burn * fk) { kill(p, p.home0); ringFx(p.x, p.y, '#ffb040', p.R, p.R + 40 * fk, .5, 4); noise(.4, .2, 1800, 200); continue; }
        const v = W.pull * fk * dt * (p.y > t.y ? 1 : .4); p.x += dx / d * v; p.y += dy / d * v;
      }
      if (Math.random() < dt * 30) { const an = rnd(0, TAU); G.parts.push({ x: t.x + Math.cos(an) * t.r * 1.6, y: t.y + Math.sin(an) * t.r * 1.6, vx: -Math.cos(an) * 60, vy: -Math.sin(an) * 60, t: 0, l: .6, c: 'rgba(255,190,80,.7)', s: 2.5 }); }   // 빨려 드는 불티
    } else {
      const F = TWIN.frenzy; t.u = (t.u ?? 0) + F.w * dt * clamp(t.rt / F.ease, .2, 1);
      t.tr.push({ x: t.x, y: t.y, t: G.T }); while (t.tr.length && G.T - t.tr[0].t > F.life) t.tr.shift();
      if (t.rt > F.ease && s.inv <= 0) {   // 플라스마 꼬리
        for (let i = 1; i < t.tr.length - 3; i++) {
          const q = t.tr[i], w = F.band * fk * (1 - (G.T - q.t) / F.life);
          if (Math.hypot(s.x - q.x, s.y - q.y) < w + sr * .6) { hurt(q.x, q.y, F.pow); break; }
        }
      }
    }
  }
  twinPlace(b);
}

/** 기체가 닿은 별(없으면 null) */
export function twinHit(b, s, pad) {
  for (const t of b.tw) if (!t.dead && Math.hypot(s.x - t.x, s.y - t.y) < t.r + pad) return t;
  return null;
}

/** 별 t 가 맞았다(boss.js ram). 보스 체력은 두 별의 합. 쓰러지면 true */
export function twinDamage(b, t, dmg) {
  t.hp -= dmg; t.flash = .18;
  b.hp = b.tw.reduce((a, q) => a + Math.max(0, q.hp), 0);
  if (t.hp > 0) return false;
  twinDown(b, t); return true;
}

/** 한 별이 쓰러진다: 터지고, 남은 별이 분노한다 */
function twinDown(b, t) {
  const fk = fs(); t.hp = 0; t.dead = true; t.deadT = G.T; b.twLast = t;   // deadT: 쓰러진 자리에 잔해(성운 껍질·식어 가는 심)가 잠시 남는다(boss-art-dance.js)
  b.q = b.q.filter(a => a.k !== PAT[t.k]);
  burst(t.x, t.y, '#fff', 40, 420); burst(t.x, t.y, 'hsl(' + t.hue + ',100%,65%)', 50, 360); sparks(t.x, t.y, '#ffe8a0', 24, 560, 0, Math.PI);
  ringFx(t.x, t.y, '#fff', t.r, t.r + 120 * fk, .45, 8); ringFx(t.x, t.y, '#ffc94a', t.r, t.r + 200 * fk, .8, 5);
  hitstop(.16); punch(.1); shakeAdd(20); flashScreen(.6, '#fff4d0'); vibe([60, 30, 120]); thump(60, 20, 1.2, .5); noise(1.2, .35, 4000, 100);
  const sv = twinAlive(b)[0];
  if (!sv) return;
  sv.rage = true; sv.rt = 0; sv.tr = [];
  b.d = Object.assign({}, b.d, { pat: [PAT[sv.k]], q: 2 }); b.phase = 1; b.last = '';
  G.banner = { t: 0, dur: 2.4, a: '분노!', b: sv.n, c: '#ff6a4a', sub: sv.k === 'Aa' ? '짝을 잃은 거성이 부풀어 행성을 삼킨다' : '짝을 잃은 작은 별이 날뛴다' };
  sweep(900, 140, 1, .12); thump(45, 18, 1.4, .5);
  if (b.q.length < b.d.q + 1) queueAttack();
}
