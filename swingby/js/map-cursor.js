/* 지도 위의 내 기체(성도 map-ui.js · 블랙쉽 작전 지도 ops-map-ui.js 공용): 고른 노드 둘레를 돌고, 노드가 바뀌면 그쪽으로 날아간다.
 * 좌표는 스크롤과 무관한 월드 y(화면 y - 스크롤)로 들고 있어서 스크롤해도 궤도가 흔들리지 않는다.
 * 이동은 3차 베지어: 시작 접선은 지금 나는 방향, 끝 접선은 도착 순간의 궤도 접선이라 끊김 없이 궤도로 이어진다.
 * o: { at(n) 노드의 월드 좌표 {x, y} · scroll() 지금 스크롤 · R 노드 반지름 · clear(x, y) 그 자리가 어느 노드 원판 위도 아닌가 · body(T, fast, sc) 기체 그림(원점·기수 +x) } */
import { g } from './state.js';
import { PI, clamp } from './util.js';

const ORB = { r: 54, sq: .5, w: 1.9, acc: .6, sc: .6, fly: 380 };   // 반지름 · 납작함 · 평균 각속도 · 옆(앞뒤가 바뀌는 자리)에서 빨라지는 정도 · 크기 · 이동 속도
/** 꼬리: 지나온 자리를 이만큼(초) 남기고, 굵기는 머리에서 w 로 시작해 가늘어진다(제목 로고 혜성과 같은 빛) */
const TRAIL = { life: .55, w: 5.5, col: '142,198,255' };
const bez = (p, t) => { const u = 1 - t; return { x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x, y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y }; };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function orbitCursor(o) {
  let S = null;
  /** 궤도각 a = φ + acc/2·sin2φ: 앞·뒤 한가운데(z=±1)에선 느리고, 앞뒤가 바뀌는 양옆(z=0)을 휙 스쳐 지난다(각속도 w·(1 ± acc)) */
  const orbitAt = (n, T) => {
    const c = o.at(n), f = T * ORB.w, a = f + ORB.acc / 2 * Math.sin(2 * f), v = ORB.w * (1 + ORB.acc * Math.cos(2 * f));
    return { x: c.x + Math.cos(a) * ORB.r, y: c.y + Math.sin(a) * ORB.r * ORB.sq, tx: -Math.sin(a) * ORB.r * v, ty: Math.cos(a) * ORB.r * ORB.sq * v, z: Math.sin(a) };
  };
  function step(T, dt, n) {
    if (!S) { const q = orbitAt(n, T); S = { id: n.id, x: q.x, y: q.y, ang: Math.atan2(q.ty, q.tx), vx: q.tx, vy: q.ty, z: q.z, front: q.z >= 0, fly: null, tr: [] }; return; }
    if (S.id !== n.id) {   // 새 노드로 출발: 도착 시각의 궤도점·접선을 끝점으로 잡는다
      const q0 = orbitAt(n, T), d = Math.hypot(q0.x - S.x, q0.y - S.y), dur = clamp(.55 + d / ORB.fly, .6, 1.8), q = orbitAt(n, T + dur);
      const sp = Math.hypot(S.vx, S.vy) || 1, k = Math.min(d * .4, 140), tl = Math.hypot(q.tx, q.ty) || 1;
      S.fly = { t0: T, dur, z1: q.z, p: [{ x: S.x, y: S.y }, { x: S.x + S.vx / sp * k, y: S.y + S.vy / sp * k }, { x: q.x - q.tx / tl * k, y: q.y - q.ty / tl * k }, { x: q.x, y: q.y }] };
      S.id = n.id;
    }
    let x, y, z;
    if (S.fly) {
      const t = clamp((T - S.fly.t0) / S.fly.dur, 0, 1), q = bez(S.fly.p, ease(t)); x = q.x; y = q.y;
      z = t < .5 ? 1 : S.fly.z1;   // 앞뒤는 반쯤 날았을 때(두 노드에서 멀 때) 도착 궤도의 깊이로 미리 맞춘다
      if (t >= 1) S.fly = null;
    } else { const q = orbitAt(n, T); x = q.x; y = q.y; z = q.z; }
    const vx = (x - S.x) / dt, vy = (y - S.y) / dt;
    if (Math.hypot(vx, vy) > 1) { S.vx = vx; S.vy = vy; }
    const want = Math.atan2(S.vy, S.vx); let da = want - S.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
    S.ang += da * Math.min(1, dt * 14);   // 기수는 진행 방향을 부드럽게 따라간다
    S.x = x; S.y = y; S.z += (z - S.z) * Math.min(1, dt * 8);   // 크기·밝기용 깊이는 부드럽게
    // 노드 앞뒤 순서는 기체가 어느 노드 원판 위에도 있지 않을 때만 바꾼다(원판 위에서 바뀌면 순간 튀어나오거나 사라져 보인다).
    // 궤도는 양 끝(노드 중심에서 ORB.r > R)에서 앞뒤가 바뀌므로 도는 동안엔 늘 바뀔 수 있다
    if ((z >= 0) !== S.front && o.clear(x, y)) S.front = z >= 0;
    S.tr.push({ x, y, t: T, front: S.front }); while (S.tr.length && T - S.tr[0].t > TRAIL.life) S.tr.shift();
  }
  /** front=false: 노드 뒤(궤도 윗반원)를 지날 때 노드보다 먼저 그린다 */
  function draw(T, front) {
    if (!S) return;
    drawTrail(T, front); if (S.front !== front) return;
    const sc = ORB.sc * (1 + .14 * S.z), fast = S.fly ? 1 : .8;
    g.save(); g.translate(S.x, S.y + o.scroll()); g.rotate(S.ang); g.globalAlpha = .72 + .28 * (S.z + 1) / 2;
    o.body(T, fast, sc); g.restore();
  }
  /** 지나온 자리를 잇는 빛 꼬리: 머리에서 굵고 끝으로 가늘어지는 띠 하나(막 출발해 짧을 때도 끝은 늘 0 까지 가늘고 흐려진다)(마디를 따로 그으면 겹친 자리가 점처럼 밝아진다).
   * 앞뒤 순서가 같은 마디끼리 묶어 노드 앞·뒤 패스에 나눠 그린다 */
  function drawTrail(T, front) {
    const tr = S.tr, n = tr.length; if (n < 2) return;
    // 굵기·밝기와 테두리는 꼬리 전체로 한 번에 정한다. 앞뒤 패스는 그 띠를 마디 구간으로 나눠 맡을 뿐이라 이음매에서 끊기지 않는다
    const P = tr.map((q, i) => {
      const a = tr[Math.max(0, i - 1)], b = tr[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const f = clamp(Math.min(1 - (T - q.t) / TRAIL.life, i / (n - 1)), 0, 1), w = (.5 + f * TRAIL.w) / 2;
      return { x: q.x, y: q.y, f, nx: -dy / d * w, ny: dx / d * w, a: Math.atan2(dy, dx) };
    });
    for (let i = 1; i < n; i++) {   // 마디 i-1→i 는 점 i 의 앞뒤를 따른다. 같은 쪽 마디가 이어지는 구간마다 띠 한 조각
      if (tr[i].front !== front) continue;
      let e = i; while (e + 1 < n && tr[e + 1].front === front) e++;
      ribbon(P, i - 1, e); i = e;
    }
  }
  /** 꼬리 띠의 s..e 구간. 둥근 끝은 꼬리 전체의 진짜 끝(머리·꼬리)에만 단다 */
  function ribbon(P, s, e) {
    const n = P.length, head = P[e], tail = P[s];
    g.save(); g.translate(0, o.scroll()); g.globalCompositeOperation = 'lighter';
    for (const [grow, al] of [[2.6, .28], [1, .8]]) {
      g.beginPath();
      for (let i = s; i <= e; i++) { const p = P[i]; i > s ? g.lineTo(p.x + p.nx * grow, p.y + p.ny * grow) : g.moveTo(p.x + p.nx * grow, p.y + p.ny * grow); }
      if (e === n - 1) g.arc(head.x, head.y, Math.hypot(head.nx, head.ny) * grow, head.a + PI / 2, head.a - PI / 2, true);
      for (let i = e; i >= s; i--) { const p = P[i]; g.lineTo(p.x - p.nx * grow, p.y - p.ny * grow); }
      if (s === 0) g.arc(tail.x, tail.y, Math.hypot(tail.nx, tail.ny) * grow, tail.a - PI / 2, tail.a + PI / 2, true);
      g.closePath();
      const gr = g.createLinearGradient(head.x, head.y, tail.x, tail.y);
      gr.addColorStop(0, 'rgba(' + TRAIL.col + ',' + head.f * head.f * al + ')'); gr.addColorStop(1, 'rgba(' + TRAIL.col + ',' + tail.f * tail.f * al + ')');
      g.fillStyle = gr; g.fill();
    }
    g.restore();
  }
  return { get ship() { return S; }, reset() { S = null; }, step, draw, flying: () => !!(S && S.fly) };
}
