/* 보스 강화 곡선(data.js BOSS_GEAR)을 별 조각 수입과 장비 비용으로 계산한다.  node swingby/tools/boss-curve.mjs
 *
 * 1) 수입: 스테이지 한 판에 나오는 별의 Σ(점수 배율)을 실측했다(STAR_MUL, 봇이 보스 셋을 잡으며 지나간 판 3번의 평균).
 *    별 하나 = (5 + 체인 − 1) × 점수 배율, 별 조각 = 별 점수 × SHARD_RATE. 평균 플레이어는 별의 COLLECT 를 먹고 체인 평균 CHAIN.
 *    스테이지마다 TRIES 판(마지막 판만 클리어, 실패한 판은 FAIL_PART 만큼 진행)과 첫 클리어 보상(MAP reward.shards).
 * 2) 장비: 판마다 잡은 보스 수만큼 드롭(GEAR_DROP, 마지막 보스는 반드시, 등급은 GEAR_DROP_W). 별 조각은 BOX_SHARE 만큼 상자(살 수 있으면 고급, 아니면 보급),
 *    나머지는 장착한 장비 중 다음 단계가 가장 싼 것부터 강화. 칸마다 가장 좋은(등급 → 단계) 장비를 장착하고, GEAR_MERGE 개가 모이면 합성한다.
 * 3) 평균 플레이어가 스테이지 t 에 도전할 때(앞 스테이지를 다 깨고, t 의 실패한 판까지 마친 때)의 장비로
 *      버티는 힘 D = 1/(1 − 피해 감소) × 보스전 산소 풀 배율((1 + (산소−100)/200) × (1 + 보스전 산소))
 *      때리는 힘 R = 충돌 능력치(100 + 주·부가)/100
 *    을 PLAYERS 명 평균으로 구하고, 1단계를 1 로 놓은 비율을 보스 공격·체력 배율로 쓴다.
 *    → 평균만큼 장비를 모은 플레이어는 1단계 때와 같은 '맞아도 버티는 횟수·때려야 하는 횟수'를 느끼고, 덜 모았으면 그만큼 막힌다(방지턱).
 *    GATE 는 그 위의 추가 방지턱: 평균보다 조금 더 모아야 편해진다. */
import { MAP } from '../js/data.js';
import { GEAR_SLOTS, GEAR_GRADES, GEAR_SUBS, SUB_N, GEAR_BOXES, GEAR_DROP, GEAR_BAG, GEAR_SALVAGE, gearBonus, gearLvCost, GEAR_DROP_W, SHARD_RATE, GEAR_MERGE } from '../js/shop-data.js';

const STAR_MUL = { 1: 87, 2: 183, 3: 167, 4: 162, 5: 245, 6: 255, 7: 343, 8: 295, 9: 260, 10: 341, 11: 505, 12: 267 };   // 단계 → 한 판의 Σ점수 배율(실측)
const COLLECT = .6, CHAIN = 4, TRIES = 3, FAIL_PART = .5, BOX_SHARE = .3, PLAYERS = 400, GATE = .03, GUARD_CAP = 40;

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = a => a[Math.floor(rnd() * a.length)];
const runShards = t => Math.floor(STAR_MUL[t] * COLLECT * (5 + CHAIN - 1) * SHARD_RATE);
const reward = t => { const n = MAP.find(m => m.tier === t && m.reward); return (n && n.reward.shards) || 0; };

function newGear(s, g) {
  const q = GEAR_SLOTS.find(z => z.k === s), k = Math.floor(rnd() * 3), sub = [];
  for (let i = 0; i < SUB_N[g]; i++) { const pool = Object.keys(GEAR_SUBS).filter(x => x !== q.stat && !sub.includes(x)); sub.push(i ? pick(pool) : q.kinds[k].sig); }
  return { s, g, lv: 1, sub };
}
function roll(w) { const sum = w.reduce((a, b) => a + b, 0); let g = 0, x = rnd() * sum; while (g < 4 && x >= w[g]) x -= w[g++]; while (!w[g]) g--; return newGear(pick(GEAR_SLOTS).k, g); }

function player() {
  const P = { shards: 0, bag: GEAR_SLOTS.map(q => newGear(q.k, 0)) };
  const add = it => { if (P.bag.length < GEAR_BAG) P.bag.push(it); else P.shards += GEAR_SALVAGE[it.g]; };
  const best = () => GEAR_SLOTS.map(q => P.bag.filter(it => it.s === q.k).sort((a, b) => b.g - a.g || b.lv - a.lv)[0]).filter(Boolean);
  const merge = () => { for (let again = true; again;) { again = false;
    for (const q of GEAR_SLOTS) for (let g = 0; g < 4; g++) { const same = P.bag.filter(it => it.s === q.k && it.g === g).sort((a, b) => b.lv - a.lv); if (same.length >= GEAR_MERGE[g]) {
      const used = same.slice(0, GEAR_MERGE[g]), a = used[0]; P.bag = P.bag.filter(it => !used.includes(it)); const nu = newGear(q.k, g + 1); nu.lv = a.lv; nu.sub = a.sub.concat(nu.sub.filter(x => !a.sub.includes(x))).slice(0, SUB_N[g + 1]); P.bag.push(nu); again = true; } } } };
  const spend = () => {
    let box = Math.floor(P.shards * BOX_SHARE); P.shards -= box;
    for (;;) { const bx = box >= GEAR_BOXES[1].price ? GEAR_BOXES[1] : box >= GEAR_BOXES[0].price ? GEAR_BOXES[0] : null; if (!bx) break; box -= bx.price; add(roll(bx.w)); }
    P.shards += box; merge();
    for (;;) { const c = best().filter(it => it.lv < GEAR_GRADES[it.g].cap).sort((a, b) => a.lv - b.lv)[0]; if (!c || P.shards < gearLvCost(c.lv)) break; P.shards -= gearLvCost(c.lv); c.lv++; }
  };
  const run = (t, part) => { P.shards += Math.floor(runShards(t) * part); const kills = part < 1 ? 1.5 : 3;   // 실패한 판은 보스 한둘
    for (let i = 0; i < Math.floor(kills) + (rnd() < kills % 1 ? 1 : 0); i++) if (part === 1 && i === 2 || rnd() < GEAR_DROP) add(roll(GEAR_DROP_W)); };
  const power = () => { const st = { ram: 0, o2: 0, guard: 0 };
    for (const it of best()) { const q = GEAR_SLOTS.find(z => z.k === it.s); if (st[q.stat] != null) st[q.stat] += gearBonus(it.s, it.g, it.lv); for (const k of it.sub) if (st[k] != null) st[k] += GEAR_SUBS[k].v[it.g - 2]; }
    return { D: 1 / (1 - Math.min(GUARD_CAP, st.guard) / 100) * (1 + st.o2 / 200), R: (100 + st.ram) / 100, top: Math.max(...best().map(it => it.g)) }; };
  const out = [];
  for (let t = 1; t <= 12; t++) {
    for (let k = 1; k < TRIES; k++) { run(t, FAIL_PART); spend(); }   // 실패한 판들
    out.push(power());                                               // 이 장비로 마지막(클리어) 판에 도전한다
    run(t, 1); P.shards += reward(t); spend();
  }
  return out;
}

const sum = Array.from({ length: 12 }, () => ({ D: 0, R: 0, top: [0, 0, 0, 0, 0] }));
for (let i = 0; i < PLAYERS; i++) player().forEach((p, t) => { sum[t].D += p.D / PLAYERS; sum[t].R += p.R / PLAYERS; sum[t].top[p.top] += 100 / PLAYERS; });
const r2 = v => Math.round(v * 100) / 100;
const atk = sum.map((p, t) => r2(p.D / sum[0].D * (1 + GATE * t))), hp = sum.map(p => r2(p.R / sum[0].R));
console.log('단계  수입/판  버티는힘D  때리는힘R  → 공격×  체력×   가진 최고 등급(일반/우수/희귀/영웅/전설 %)');
sum.forEach((p, t) => console.log(String(t + 1).padStart(4), String(runShards(t + 1)).padStart(7), p.D.toFixed(3).padStart(9), p.R.toFixed(3).padStart(9), String(atk[t]).padStart(7), String(hp[t]).padStart(6), '  ' + p.top.map(v => Math.round(v)).join('/')));
console.log('\nexport const BOSS_GEAR = { hp: ' + JSON.stringify(hp) + ', atk: ' + JSON.stringify(atk) + ' };');
