// 저울판 규칙. 화면과 무관한 순수 논리만 둔다. 0 = 달금(플레이어), 1 = 상대.
export const PENALTY = 3, GOODS = [1, 2, 3, 4, 5, 6], CHU = [2, 4, 6];
const sgn = x => x > .05 ? 1 : x < -.05 ? -1 : 0;
const item = g => typeof g === 'number' ? { v: g, w: g } : { ...g };

export function newDuel(cfg, history = [], rng = Math.random) {
  const s = {
    cfg, rng, history, money: [...(cfg.money || [20, 20])], bias: cfg.bias || 0, dark: !!cfg.dark,
    goods: [(cfg.mine || GOODS).map(item), (cfg.theirs || GOODS).map(item)], sold: [[], []],
    chu: [(cfg.myChu || CHU).map(item), (cfg.theirChu || CHU).map(item)], log: [], over: null
  };
  s.seller = cfg.first ?? 1;
  return s;
}
export const maxCall = s => Math.max(6, ...s.goods.flat().concat(s.sold.flat()).map(g => Math.ceil(g.v)));
/* 지목된 물건은 맨 마지막에만 오른다 */
export const sellable = (s, side) => { const g = s.goods[side]; return g.length > 1 ? g.filter(x => !x.last) : g; };
/* 저울이 보여 주는 것: 1 물건 쪽, 0 수평, -1 추 쪽. 어두우면 기울었는지만 안다. */
export const tilt = (s, w, k, real = true) => { const t = sgn(w + (real ? s.bias : 0) - k); return s.dark ? Math.abs(t) : t; };
export const caught = (s, w, call, k) => tilt(s, w, k) !== tilt(s, call, k, false);

export function trade(s, good, call, chu) {
  const a = s.seller, b = 1 - a; let d, res;
  if (chu) s.chu[b] = s.chu[b].filter(c => c !== chu);
  if (chu && caught(s, good.w, call, chu.w)) { d = -call; res = 'caught'; }
  else { d = call - good.v + (chu ? PENALTY : 0); res = chu ? 'penalty' : 'bought'; }
  s.money[a] += d; s.money[b] -= d;
  s.goods[a] = s.goods[a].filter(g => g !== good); s.sold[a].push(good);
  const e = { side: a, call, v: good.v, w: good.w, name: good.name, chu: chu ? chu.v : null, tilt: chu ? tilt(s, good.w, chu.w) : null, res, d };
  s.log.push(e); s.seller = b;
  if (s.money[0] <= 0 || s.money[1] <= 0 || !(s.goods[0].length + s.goods[1].length)) s.over = s.money[0] > s.money[1] ? 'win' : 'lose';
  else if (!s.goods[b].length) s.seller = a;
  return e;
}

/* ── 상대의 버릇 ─────────────────────────────────────────────── */
const any = (s, a) => a[Math.floor(s.rng() * a.length)];
const last = (s, side) => [...s.log].reverse().find(e => e.side === side);
const lies = (s, side) => s.log.filter(e => e.side === side && e.call > e.v);
/* 거짓말을 가장 많이 잡아낼 추 */
export function bestChu(s, side, call, pool) {
  let best = null, score = 0;
  for (const c of s.chu[side]) { const n = pool.filter(g => g.v !== call && caught(s, g.w, call, c.w)).length; if (n > score) { score = n; best = c; } }
  return best;
}
const weigh = (s, n) => bestChu(s, 1, n, s.goods[0]);
const burned = (s, n) => s.log.some(e => e.side === 0 && e.call === n && e.res === 'bought' && e.v < n);
const gone = (s, n) => !s.goods[0].some(g => Math.floor(g.v) === n || g.v === n);

export const HABITS = {
  gwak: { pick: s => any(s, sellable(s, 1)), call: (s, g) => g.v <= 3 ? g.v + 2 : g.v, judge: (s, n) => n >= 5 || burned(s, n) ? weigh(s, n) : null },
  mogap: { pick: s => any(s, sellable(s, 1)), call: (s, g) => s.sold[1].length % 2 ? { 1: 3, 2: 4, 3: 4, 4: 5, 5: 6, 6: 6 }[g.v] : g.v, judge: (s, n) => { const e = s.log[s.log.length - 1], f = s.log[s.log.length - 2]; const lost = x => x && (x.side === 1 ? x.d < 0 : x.d > 0); return lost(e) || lost(f) ? weigh(s, n) : null; } },
  yun: { pick: s => any(s, sellable(s, 1)), call: (s, g) => s.money[1] < s.money[0] && g.v < 6 ? g.v + 1 : g.v, judge: (s, n) => s.chu[1].find(c => c.v === n) || null },
  duchil: { pick: s => sellable(s, 1).reduce((a, b) => b.v > a.v ? b : a), call: (s, g) => g.v >= 4 ? 6 : 5, judge: (s, n) => n !== Math.max(...s.goods[0].map(g => g.v)) || burned(s, n) ? weigh(s, n) : null },
  wang: { pick: s => any(s, sellable(s, 1)), call: (s, g) => g.v + g.v % 2, judge: (s, n) => n % 2 || burned(s, n) ? weigh(s, n) : null },
  baek: { pick: s => any(s, sellable(s, 1)), call: (s, g) => Math.floor(g.v), judge: (s, n) => n >= 5 && n !== 9 || n > 3 && gone(s, n) ? weigh(s, n) : null },
  palbong: { pick: s => any(s, sellable(s, 1)), call: s => last(s, 0)?.call ?? 4, judge: (s, n) => n >= 5 || burned(s, n) ? weigh(s, n) : null },
  hwangbo: {
    pick: s => any(s, sellable(s, 1)),
    call: (s, g) => { for (let n = 6; n > g.v; n--) if (!s.chu[0].some(c => caught(s, g.w, n, c.w))) return n; return g.v; },
    judge: (s, n) => gone(s, n) || lieChance(s) >= .5 ? weigh(s, n) : null
  },
  seok: { pick: s => any(s, sellable(s, 1)), call: (s, g) => Math.min(6, g.v + 1), judge: (s, n) => n >= 3 ? s.chu[1].find(c => c.v === n) || s.chu[1].find(c => c.v === n - 1) || null : null },
baek2: { pick: s => any(s, sellable(s, 1)), call: (s, g) => Math.floor(g.v), judge: (s, n) => reckon(s, n) }
};
/* 황보근의 셈: 지금까지의 모든 판에서, 참말을 이만큼 이어 간 다음 거짓말을 섞은 비율 */
export function streakStats(history) {
  const t = [[0, 0], [0, 0], [0, 0]]; let run = 0;
  for (const h of history) { const k = Math.min(run, 2); t[k][1]++; if (h) { t[k][0]++; run = 0; } else run++; }
  return t.map(([a, b]) => ({ lie: a, n: b, p: (a + .5) / (b + 1) }));
}
export function lieChance(s) { const now = s.log.filter(e => e.side === 0).map(e => e.call > e.v); let run = 0; for (const l of now) run = l ? 0 : run + 1; return streakStats([...s.history, ...now])[Math.min(run, 2)].p; }

/* 백도출의 셈: 남은 물건과 지금까지의 거짓말 비율로 손익을 따져 이득일 때만 단다 */
function reckon(s, n) {
  const said = s.log.filter(e => e.side === 0), r = (lies(s, 0).length + 1.5) / (said.length + 3), g = s.goods[0], t = g.filter(x => x.v === n), f = g.filter(x => x.v < n);
  const wt = x => x.v === n ? (f.length ? 1 - r : 1) : (t.length ? r : 1) / f.length;
  if (!t.length && !f.length) return null;
  let best = null, top = .4;
  for (const c of s.chu[1]) { let ev = 0; for (const x of [...t, ...f]) ev += wt(x) * (caught(s, x.w, n, c.w) ? 2 * n - x.v : -PENALTY); if (ev > top) { top = ev; best = c; } }
  return best;
}

export function foeSell(s) { const h = HABITS[s.cfg.habit], good = h.pick(s); return { good, call: h.call(s, good) }; }
export const foeJudge = (s, call) => s.chu[1].length ? HABITS[s.cfg.habit].judge(s, call) : null;
