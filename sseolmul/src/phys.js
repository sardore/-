// 한 사람의 움직임. 화면과 시험용 봇이 같이 쓴다.
import { inside, clamp } from './world.js';
export const GEAR = {
  sled: { name: '뻘배', eff: '펄에 빠지지 않고, 부표를 4개까지 든다', w: .62, need: 1 },
  pot: { name: '가마솥', eff: '따뜻한 밥. 온 팀의 숨이 1.5배', w: .5, need: 2 },
  baleen: { name: '고래수염', eff: '장화 밑창에 댔다. 두 배 높이 뛴다', w: .55, need: 1 },
  lens: { name: '등대 렌즈', eff: '등대가 켜진다. 남은 부표가 있는 곳에 빛기둥이 선다', w: .5, need: 2 },
  helmet: { name: '구리 잠수모', eff: '헤엄이 빨라지고 숨이 훨씬 덜 찬다', w: .5, need: 2 } };
export const newBody = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, air: false, swim: false, st: 1, sink: 0, tug: 0, swept: 0, depth: 0, sprint: false });
export const capOf = g => g.sled ? 4 : 2;
// c: {mx,mz,run,jump(눌린 순간)}, e: {sea, flow, held(부표 수), heavy(0|품목), help(돕는 사람 수), gear, shells}
export function stepBody(b, c, e, W, dt) {
  const ev = {}; if (b.swept > 0) { b.swept -= dt; if (b.swept <= 0) ev.wake = true; return ev; }
  const g = e.gear, ground = W.top(b.x, b.z, b.y + .1), deep = e.sea - ground, max = (g.pot ? 1.5 : 1) + Math.min(.3, Math.floor(e.shells / 10) * .05);
  b.depth = e.sea - b.y; const wasSwim = b.swim; b.swim = deep > 1.2 && b.y < e.sea - .55; if (b.swim && !wasSwim) ev.splash = 1;
  const mud = !b.air && !b.swim && deep < .2 && !g.sled ? W.mud(b.x, b.z) : 0, onMud = mud > .55; let ml = Math.hypot(c.mx, c.mz), mx = c.mx, mz = c.mz; if (ml > 1) { mx /= ml; mz /= ml; ml = 1; }
  if (onMud) { b.sink = Math.min(1, b.sink + dt / 3.6); if (b.sink >= 1 && !b.stuck) { b.stuck = 9; ev.stuck = true; } } else b.sink = Math.max(0, b.sink - dt * 1.6);
  if (b.stuck > 0) { if (c.jump) { b.stuck -= 1; ev.tug = true; } if (b.stuck <= 0 || deep > .9) free(b, ev); mx = mz = 0; }
  b.sprint = !!(c.run && ml > .3 && !b.swim && !onMud && !e.heavy && b.st > .02 && !b.tired);
  let sp = b.sprint ? 9 : 6.3; if (e.held) sp *= 1 - .035 * e.held; if (e.heavy) sp *= Math.min(1.02, e.heavy + .3 * e.help); if (onMud) sp *= .55 - .2 * b.sink; if (!b.swim && deep > .25) sp *= clamp(1 - deep * .42, .5, 1);
  const float = e.held > 0; if (b.swim) sp = float ? 2.7 : g.helmet ? 4.8 : 3.4; if (e.heavy && b.swim) { ev.lose = true; }
  const ax = b.swim ? 5 : b.air ? 4 : 13, k = 1 - Math.exp(-ax * dt); b.vx += (mx * sp - b.vx) * k; b.vz += (mz * sp - b.vz) * k;
  let fx = 0, fz = 0; if (b.swim) { const r = Math.hypot(b.x, b.z) || 1; if (r > 38) { fx = -b.x / r * e.flow; fz = -b.z / r * e.flow; } }
  b.x += (b.vx + fx) * dt; b.z += (b.vz + fz) * dt; { const r = Math.hypot(b.x, b.z); if (r > 372) { b.x *= 372 / r; b.z *= 372 / r; } }
  for (const s of W.near(b.x, b.z)) { if (s.off || b.y >= s.y1 - .5 || b.y + 1.4 < s.y0 || !inside(s, b.x, b.z, .34)) continue; push(b, s); }
  const jumpV = g.baleen ? 9.6 : 6.9;
  if (b.swim) { const t = e.sea - .98; b.vy = 0; b.y += (t - b.y) * (1 - Math.exp(-7 * dt)); b.air = false; const s = W.top(b.x, b.z, b.y + .9); if (s > b.y && s <= b.y + .9 + .5 && s > e.sea - 1.2) { b.y = s; b.swim = false; } if (c.jump) { b.vy = 6.2; b.air = true; b.y = e.sea - .5; b.swim = false; ev.jump = true; }
    if (!float) b.st -= dt / (g.helmet ? 62 : 24) / 1; if (float) b.st = Math.min(max, b.st + dt * .05); if (b.st <= 0) { b.st = 0; b.swept = 7; b.sink = 0; b.swim = false; ev.swept = true; } }
  else { const top = W.top(b.x, b.z, b.y); if (c.jump && !b.air && !(b.stuck > 0)) { b.vy = jumpV * (e.heavy ? .55 : 1); b.air = true; ev.jump = true; }
    if (b.air || b.y > top + .45) { b.air = true; b.vy -= 19 * dt; b.y += b.vy * dt; if (b.y <= top && b.vy <= 0) { if (b.vy < -7) ev.land = -b.vy; b.y = top; b.vy = 0; b.air = false; } if (e.sea - top > 1.2 && b.y < e.sea - .98) { b.air = false; b.y = e.sea - .98; b.swim = true; ev.splash = 1; } } else { b.y = top; b.vy = 0; }
    b.st = b.sprint ? b.st - dt * .085 : Math.min(max, b.st + dt * (deep > .5 ? .06 : .17)); if (b.st <= 0) { b.st = 0; b.tired = true; } if (b.st > .3) b.tired = false; }
  b.max = max; if (ml > .1) { let d = Math.atan2(mx, mz) - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * (1 - Math.exp(-12 * dt)); } b.sp = Math.hypot(b.vx, b.vz); return ev;
}
export function free(b, ev = {}) { b.stuck = 0; b.sink = 0; ev.unstuck = true; b.vy = 5.5; b.air = true; b.y += .1; return ev; }
function push(b, s) { const dx = b.x - s.x, dz = b.z - s.z, p = .34; if (s.hw == null) { const d = Math.hypot(dx, dz) || .01; b.x = s.x + dx / d * (s.r + p); b.z = s.z + dz / d * (s.r + p); return; } let lx = dx * s.c + dz * s.s, lz = -dx * s.s + dz * s.c; const ox = s.hw + p - Math.abs(lx), oz = s.hd + p - Math.abs(lz); if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz; b.x = s.x + lx * s.c - lz * s.s; b.z = s.z + lx * s.s + lz * s.c; }
