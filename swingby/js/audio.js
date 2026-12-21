/* 소리: 효과음(WebAudio 합성) + 절차 생성 배경음악과 녹음 음원.
 * 게임 쪽은 musicSet({mode,song,idx,tier,phase}) 로 원하는 곡 상태만 알려 준다. */
import { load, save, clamp, mod } from './util.js';
import { bossTheme } from './boss-classics.js';
import { orchestra } from '../samples/orchestra.js';
import { SONGS, SCALES, DRUMS, BOSS_MUSIC } from './data.js';

let AC = null, NB = null, OUT = null;   // OUT: 모든 소리(효과음·음악)가 마지막으로 지나는 리미터 — 겹쳐도 찢어지지 않게
let muted = load('swingby_mute', '0') === '1';
export const isMuted = () => muted;

/** 첫 입력에서 호출: 오디오 컨텍스트 생성/재개 */
export function audioUnlock() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      OUT = AC.createDynamicsCompressor(); OUT.threshold.value = -3; OUT.knee.value = 2; OUT.ratio.value = 20; OUT.attack.value = .002; OUT.release.value = .12; OUT.connect(AC.destination);
    } catch (e) { /* 오디오 불가 */ }
    musicInit();
  } else if (AC.state === 'suspended') AC.resume();
}
export function toggleMute() {
  muted = !muted; save('swingby_mute', muted ? '1' : '0');
  if (MU.g) MU.g.gain.value = muted ? 0 : MUSIC_VOL;
  if (!muted) audioUnlock();
}

/* ---------- 효과음 ---------- */
export function beep(f, d, type, vol) {
  if (!AC) return;
  try {
    const o = AC.createOscillator(), ga = AC.createGain(), t = AC.currentTime;
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t);
    ga.gain.setValueAtTime(vol || .11, t); ga.gain.exponentialRampToValueAtTime(.001, t + d + .08);
    o.connect(ga); ga.connect(OUT); o.start(t); o.stop(t + d + .1);
  } catch (e) { /* 무시 */ }
}
/** 피치가 뚝 떨어지는 묵직한 타격음 */
export function thump(f0, f1, d, vol, type) {
  if (!AC) return;
  try {
    const o = AC.createOscillator(), ga = AC.createGain(), t = AC.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    ga.gain.setValueAtTime(vol || .3, t); ga.gain.exponentialRampToValueAtTime(.001, t + d + .05);
    o.connect(ga); ga.connect(OUT); o.start(t); o.stop(t + d + .08);
  } catch (e) { /* 무시 */ }
}
/** 피치가 오르내리는 경고·충전음 */
export function sweep(f0, f1, d, vol, type) {
  if (!AC) return;
  try {
    const o = AC.createOscillator(), ga = AC.createGain(), t = AC.currentTime;
    o.type = type || 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    ga.gain.setValueAtTime(.001, t); ga.gain.linearRampToValueAtTime(vol || .1, t + d * .25); ga.gain.exponentialRampToValueAtTime(.001, t + d + .04);
    o.connect(ga); ga.connect(OUT); o.start(t); o.stop(t + d + .06);
    return () => { // 도중에 끊는 함수 (짧게 줄여서 딱 소리가 나지 않게)
      try { const n = AC.currentTime; ga.gain.cancelScheduledValues(n); ga.gain.setValueAtTime(Math.max(.001, ga.gain.value), n); ga.gain.linearRampToValueAtTime(.0001, n + .05); o.stop(n + .06); } catch (e) { /* 이미 끝남 */ }
    };
  } catch (e) { /* 무시 */ }
}
function noiseBuf() {
  if (!NB) { const n = AC.sampleRate; NB = AC.createBuffer(1, n, AC.sampleRate); const a = NB.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; }
  return NB;
}
/** 필터 걸린 노이즈: 폭발·바람·균열 */
export function noise(d, vol, f0, f1) {
  if (!AC) return;
  try {
    const t = AC.currentTime, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), ga = AC.createGain();
    s.buffer = noiseBuf(); s.loop = true; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, t);
    fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1 || f0 * .15), t + d);
    ga.gain.setValueAtTime(vol, t); ga.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(fl); fl.connect(ga); ga.connect(OUT); s.start(t); s.stop(t + d + .05);
  } catch (e) { /* 무시 */ }
}
export const vibe = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* 무시 */ } };

/* ---------- 배경음악 ----------
 * 곡은 data-music.js(SONGS · BOSS_MUSIC). 16분음표 한 칸씩 LOOK 초 앞까지 미리 예약해 연주한다.
 * 겹: 화음(pad) · 베이스 · 화음 펼침(arp) · 주선율(lead: 곡마다 고정된 두 마디 동기를 그때 화음에 얹는다) · 종소리 · 바람 · 드럼
 * 평소 곡은 16마디를 한 바퀴로 앞 8마디는 종소리, 뒤 8마디는 주선율이 나온다. 보스곡은 8마디마다 뒤 4마디에 주선율.
 * 곡이 바뀌면 앞 곡의 버스를 줄여 끊고 새 버스로 첫 마디부터 연다. 게임 난수(Math.random)는 쓰지 않는다 */
const MU = { g: null, comp: null, rev: null, echo: null, bus: null, next: 0, step: 0, ai: 0, key: '', cur: null, pos: {}, seed: 1, want: { mode: 'calm', song: 'title', idx: 0, tier: 0, phase: 0 } };
const MUSIC_VOL = .8;    // 음악 전체 크기(압축기 뒤). 효과음과 비슷한 크기로 깔린다
const LOOK = .7;         // 몇 초 앞까지 미리 예약하는가. 그림이 무거워 타이머가 늦어도 음이 끊기지 않게 넉넉히.
                         // 다른 탭·앱일 때도 같다: 박자는 늦춰지지 않는 작업 스레드 타이머(musicClock)라 더 멀리 예약할 필요가 없고,
                         // 멀리 예약하면 아직 울리지 않은 음의 필터·게인 회로가 몇 배로 쌓여 오디오 처리가 밀려 지직거린다
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const mrnd = () => (MU.seed = (MU.seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const mpick = a => a[(mrnd() * a.length) | 0];

/** 음색: w 파형 · uni 겹친 발진기 수 · det 그 사이 어긋남(센트) · lp 저역 필터(숫자 고정 · [시작, 끝, 초] 필터가 닫히거나 열린다) · q
 *  a 올라오는 시간 · sus 지속 비율(0 이면 decay 동안 사라지는 타악) · r 놓은 뒤 꼬리 · vib [센트, 빠르기] · fm [배율, 깊이, 깊이가 사라지는 초]
 *  vol 크기 · rev 잔향 · echo 메아리 · drop 처음 반음 몇 개 위에서 미끄러져 내려온다 */
const INST = {
  // 보스 독주 악기. 배음의 크기와 발음·감쇠를 독립적으로 조절한다.
  piano: { harmonics:[1,.54,.23,.18,.08,.06,.04], lp:[6100,1800,.24], a:.002, decay:1.48, vol:.18, rev:.32 },
  guitar: { w:'sawtooth', uni:2, det:7, lp:[3700,1450,.16], q:2, drop:-.4, a:.003, sus:.78, r:.09, vol:.072, rev:.19, echo:.15 },
  accordion: { harmonics:[1,.65,.43,.22,.17,.12,.09], uni:2, det:12, lp:3800, a:.016, sus:.91, r:.1, vol:.074, rev:.28 },
  cembalo: { w:'sawtooth', lp:[7200,1200,.11], a:.001, decay:.73, vol:.145, rev:.33, echo:.17 },
  strings: { w:'sawtooth', uni:3, det:9, lp:[1350,4600,.085], a:.036, sus:.92, r:.22, vib:[17,5.9], vol:.052, rev:.48 },
  clarinet: { harmonics:[1,.03,.61,.05,.25,.04,.09], lp:3600, a:.018, sus:.87, r:.12, vib:[9,5], vol:.115, rev:.26 },
  organ: { harmonics:[1,.86,.14,.65,.05,.23,.04,.36], lp:5500, a:.009, sus:.91, r:.18, vol:.165, rev:.65 },
  piccolo: { w:'sine', fm:[1,.38,.12], lp:5700, a:.016, sus:.81, r:.09, vib:[14,6], vol:.086, rev:.44 },
  celeste: { w:'sine', fm:[3.01,2.1,.25], lp:6700, a:.002, decay:1.55, vol:.135, rev:.53, echo:.21 },
  warm:   { w: 'sawtooth', uni: 3, det: 9,  lp: 1400,  a: 1.2, sus: .85, r: 1.8, vol: .035, rev: .5 },
  glass:  { w: 'triangle', uni: 2, det: 7,  lp: 2600, a: 1.6, sus: .8,  r: 2.4, vol: .066, rev: .75, vib: [6, .35] },
  choir:  { w: 'sawtooth', uni: 3, det: 14, lp: 1800, q: 1.4, a: 1.8, sus: .9, r: 2.2, vol: .031, rev: .75, vib: [9, 5] },
  dark:   { w: 'sawtooth', uni: 3, det: 11, lp: 800,  a: .5,  sus: .8,  r: 1.2, vol: .044, rev: .35 },
  murk:   { w: 'square',   uni: 2, det: 18, lp: 460,  a: 1.5, sus: .85, r: 2,   vol: .037, rev: .6, vib: [14, .4] },
  hollow: { w: 'square',   uni: 2, det: 7,  lp: 850,  a: .9,  sus: .8,  r: 1.6, vol: .029, rev: .5 },
  sub:    { w: 'triangle', lp: 420, a: .02, sus: .75, r: .25, vol: .05 },
  sawBass:   { w: 'sawtooth', lp: [1500, 240, .18], q: 3, a: .004, sus: .45, r: .08, vol: .04 },
  pulseBass: { w: 'square',   lp: [1100, 280, .15], q: 2, a: .004, sus: .45, r: .08, vol: .032 },
  pluckBass: { w: 'triangle', lp: [2200, 420, .2], a: .003, sus: 0, decay: .45, vol: .06 },
  pluck:  { w: 'sawtooth', lp: [5200, 600, .18], q: 2, a: .003, sus: 0, decay: .32, vol: .056, rev: .35, echo: .35 },
  mallet: { w: 'sine', fm: [4, 2.4, .25], a: .002, sus: 0, decay: .6, vol: .09, rev: .45, echo: .3 },
  bell:   { w: 'sine', fm: [3.5, 2.4, 1.1], a: .002, sus: 0, decay: 2.4, vol: .06, rev: .75, echo: .4 },
  bubble: { w: 'sine', drop: -7, a: .004, sus: 0, decay: .22, lp: 1400, vol: .14, rev: .4, echo: .3 },
  soft:   { w: 'triangle', lp: 4200, a: .05, sus: .8, r: .35, vol: .099, rev: .5, echo: .4, vib: [9, 5] },
  trumpet: { loop: true, release: .065, vol: .33, rev: .22 },
  french: { loop: true, release: .115, vol: .29, rev: .38 },
  // 강박에서만 호른의 울림을 길게 남겨 약박의 쉼을 살린다.
  resonantHorn: { sample: 'french', loop: true, release: .52, vol: .29, rev: .88, reflection: .48 },
  grand: { vol: .52, rev: .68, reflection: .42 },
  taiko: { vol: .39, rev: .34 },
  timpani: { vol: .42, rev: .58 },
  horn:   { w: 'sawtooth', uni: 2, det: 6, lp: [500, 1700, .18], a: .07, sus: .85, r: .35, vol: .047, rev: .45, echo: .25, vib: [11, 5.5] },
  reed:   { w: 'square', lp: 1500, q: 3, a: .03, sus: .8, r: .22, vol: .04, rev: .4, echo: .3, vib: [16, 6] },
  square: { w: 'square', lp: 2300, a: .01, sus: .6, r: .16, vol: .043, rev: .35, echo: .4 }
};

/** 곡 상태: mode 'calm' | 'boss' | 'off' · song SONGS 의 이름 · idx 그 스테이지에서 몇 번째 보스(0·1·2) · tier 보스 강도 단계 · phase 분노 단계 */
export function musicSet(w) { MU.want = w; }

function musicInit() {
  if (!AC || MU.g) return;
  try {
    MU.g = AC.createGain(); MU.g.gain.value = muted ? 0 : MUSIC_VOL; MU.g.connect(OUT);
    MU.comp = AC.createDynamicsCompressor(); MU.comp.threshold.value = -16; MU.comp.ratio.value = 3; MU.comp.attack.value = .01; MU.comp.release.value = .25; MU.comp.connect(MU.g);
    MU.rev = AC.createConvolver(); MU.rev.buffer = roomBuf(2); const rg = AC.createGain(); rg.gain.value = .55; MU.rev.connect(rg); rg.connect(MU.comp);
    const dl = AC.createDelay(1); dl.delayTime.value = .36; const fb = AC.createGain(); fb.gain.value = .38;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    MU.echo = AC.createGain(); MU.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(MU.comp);
    MU.next = AC.currentTime + .1; musicClock();
  } catch (e) { MU.g = null; }
}
/** 음악 예약 박자(50ms). 작업 스레드(Worker)의 타이머는 화면이 가려져도 늦춰지지 않으니 그쪽을 쓰고, 못 만들면 일반 타이머 */
function musicClock() {
  try {
    const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' })));
    wk.onmessage = musicTick;
  } catch (e) { setInterval(musicTick, 50); }
}
/** 잔향 응답: 양쪽이 조금씩 다른 노이즈가 점점 어두워지며 사라진다 */
function roomBuf(sec) {
  const n = Math.floor(AC.sampleRate * sec), b = AC.createBuffer(2, n, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); let lo = 0; for (let i = 0; i < n; i++) { const k = i / n; lo += (mrnd() * 2 - 1 - lo) * (.6 - .5 * k); a[i] = lo * Math.pow(1 - k, 2.4); } }
  return b;
}
/** 곡 하나의 출구: 원음 · 잔향 · 메아리로 가는 세 갈래. 곡이 바뀌면 앞 곡은 서서히 줄고 새 곡은 서서히 올라온다 */
const FADE_IN = .5, FADE_OUT = .5;   // 초. 줄어드는 쪽은 시간상수(약 3배면 거의 사라진다)
function newBus(at, lv, fade = FADE_IN, bpm) {
  const mk = to => { const n = AC.createGain(); n.gain.setValueAtTime(0, AC.currentTime); n.gain.setValueAtTime(0, at); n.gain.linearRampToValueAtTime(lv, at + fade); n.connect(to); return n; };
  return { bpm, d: mk(MU.comp), r: mk(MU.rev), e: mk(MU.echo), lane: {} };
}
/** 음색·좌우 자리 하나의 공용 입구: 좌우 배치와 잔향·메아리 보내기를 곡마다 한 번만 만든다(음마다 만들면 노드가 너무 많아 폰에서 소리가 튄다) */
function lane(name, pan) {
  const key = name + pan, bus = MU.bus;
  if (bus.lane[key]) return bus.lane[key];
  const I = INST[name], n = AC.createGain();
  let out = n;
  if (AC.createStereoPanner && pan) { const p = AC.createStereoPanner(); p.pan.value = pan; n.connect(p); out = p; }
  out.connect(bus.d);
  if (I.rev) { const s = AC.createGain(); s.gain.value = I.rev; out.connect(s); s.connect(bus.r); }
  if (I.echo) { const s = AC.createGain(); s.gain.value = I.echo; out.connect(s); s.connect(bus.e); }
  // 한 번만 되돌아오는 어두운 반사음. 곡이 바뀌면 원음과 같이 사라진다.
  if (I.reflection && bus.bpm) {
    const delay = AC.createDelay(), tone = AC.createBiquadFilter(), level = AC.createGain();
    delay.delayTime.value = 15 / bus.bpm;
    tone.frequency.value = 1450;
    level.gain.value = I.reflection;
    out.connect(delay); delay.connect(tone); tone.connect(level); level.connect(bus.d);
  }
  return (bus.lane[key] = n);
}
function closeBus(bus, now) {
  if (bus.source) bus.source.stop(now + FADE_OUT * 8);
  for (const k of ['d', 'r', 'e']) { bus[k].gain.cancelScheduledValues(now); bus[k].gain.setValueAtTime(bus[k].gain.value, now); bus[k].gain.setTargetAtTime(0, now, FADE_OUT); }
  setTimeout(() => { for (const k of ['d', 'r', 'e']) bus[k].disconnect(); }, FADE_OUT * 8000);
}

// 원본 PCM을 처음 쓰는 시점에 한 번만 풀고, 관악기는 지속 구간만 반복한다.
const buffers = new Map();
function sampleVoice(t, m, dur, name, vol, pan) {
  const inst = INST[name], bank = orchestra[inst.sample || name];
  const sample = bank.reduce((a, b) => Math.abs(b.key - m) < Math.abs(a.key - m) ? b : a);
  if (!buffers.has(sample)) {
    const bytes = atob(sample.pcm), buffer = AC.createBuffer(1, bytes.length / 2, sample.rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const raw = bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8);
      data[i] = (raw << 16 >> 16) / 32768;
    }
    buffers.set(sample, buffer);
  }
  const src = AC.createBufferSource(), env = AC.createGain();
  src.buffer = buffers.get(sample);
  src.playbackRate.value = 2 ** ((m - sample.key) / 12);
  if (inst.loop) {
    src.loop = true;
    src.loopStart = sample.start / sample.rate;
    src.loopEnd = sample.end / sample.rate;
  }
  const stop = inst.loop ? dur + inst.release : src.buffer.duration / src.playbackRate.value;
  const gain = env.gain;
  gain.setValueAtTime(0, t);
  gain.linearRampToValueAtTime(inst.vol * vol, t + .002);
  gain.setTargetAtTime(0, t + (inst.loop ? dur : stop * .28), (inst.release || stop * .72) / 6);
  src.connect(env); env.connect(lane(name, pan)); src.start(t); src.stop(t + stop);
}

/** 음 하나. pan -1(왼쪽) ~ 1(오른쪽) */
function voice(t, m, dur, name, vol, pan) {
  if (orchestra[name] || INST[name].sample) return sampleVoice(t, m, dur, name, vol, pan);
  const I = INST[name], v = vol * I.vol, f = mtof(m), n = I.uni || 1, a = Math.min(I.a, dur * .6);
  const fl = AC.createBiquadFilter(), ga = AC.createGain(), gg = ga.gain;
  fl.type = 'lowpass'; fl.Q.value = I.q || .7;
  if (Array.isArray(I.lp)) { fl.frequency.setValueAtTime(I.lp[0], t); fl.frequency.exponentialRampToValueAtTime(I.lp[1], t + I.lp[2]); } else fl.frequency.value = I.lp || 5000;
  gg.setValueAtTime(.0001, t); gg.linearRampToValueAtTime(v, t + a);
  let end;
  if (I.sus) { gg.setTargetAtTime(v * I.sus, t + a, .25); gg.setTargetAtTime(0, t + dur, I.r / 6); end = t + dur + I.r; }   // 끝날 때 6배 시간상수가 지나 소리가 다 사라진 뒤에 멈춘다(딱 소리 방지)
  else { end = t + a + I.decay; gg.exponentialRampToValueAtTime(.0001, end); }
  const src = [];
  let lfo = null, lg = null, mod = null;
  if (I.vib) { lfo = AC.createOscillator(); lfo.frequency.value = I.vib[1]; lg = AC.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(I.vib[0], t + Math.min(.6, dur)); lfo.connect(lg); src.push(lfo); }
  if (I.fm) { mod = AC.createOscillator(); mod.frequency.value = f * I.fm[0]; const mg = AC.createGain(); mg.gain.setValueAtTime(f * I.fm[1], t); mg.gain.exponentialRampToValueAtTime(f * .01, t + I.fm[2]); mod.connect(mg); src.push(mod); mod = mg; }
  for (let i = 0; i < n; i++) {
    const o = AC.createOscillator();
    if (I.harmonics) {
      I.wave ??= AC.createPeriodicWave(new Float32Array(I.harmonics.length + 1), new Float32Array([0, ...I.harmonics]));
      o.setPeriodicWave(I.wave);
    } else o.type = I.w;
    if (I.drop) { o.frequency.setValueAtTime(mtof(m - I.drop), t); o.frequency.exponentialRampToValueAtTime(f, t + .08); } else o.frequency.value = f;
    if (n > 1) o.detune.value = (i / (n - 1) - .5) * 2 * I.det;
    if (lg) lg.connect(o.detune); if (mod) mod.connect(o.frequency);
    o.connect(fl); src.push(o);
  }
  fl.connect(ga); ga.connect(lane(name, Math.round(pan * 10) / 10));
  for (const o of src) { o.start(t); o.stop(end + .05); }
}
/** 잔향으로만 보내는 공용 입구(드럼용). 곡마다 크기별로 한 번만 만든다 */
function revSend(v) {
  const key = '~' + v, bus = MU.bus;
  if (!bus.lane[key]) { const s = AC.createGain(); s.gain.value = v; s.connect(bus.r); bus.lane[key] = s; }
  return bus.lane[key];
}
/* 드럼 */
function dKick(t, v) {
  const o = AC.createOscillator(), ga = AC.createGain();
  o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(44, t + .11);
  ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(v, t + .003); ga.gain.exponentialRampToValueAtTime(.001, t + .26);
  o.connect(ga); ga.connect(MU.bus.d); o.start(t); o.stop(t + .28);
}
function dTom(t, v) {
  const o = AC.createOscillator(), ga = AC.createGain();
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(72, t + .2);
  ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(v, t + .003); ga.gain.exponentialRampToValueAtTime(.001, t + .3);
  o.connect(ga); ga.connect(MU.bus.d); ga.connect(MU.bus.r); o.start(t); o.stop(t + .32);
}
function dNoise(t, d, v, type, f, q, rev) {
  const sr = AC.createBufferSource(), fl = AC.createBiquadFilter(), ga = AC.createGain();
  sr.buffer = noiseBuf(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || .7;
  ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(v, t + .002); ga.gain.exponentialRampToValueAtTime(.001, t + d);
  sr.connect(fl); fl.connect(ga); ga.connect(MU.bus.d);
  if (rev) ga.connect(revSend(rev));
  sr.start(t, mrnd() * .5); sr.stop(t + d + .02);
}
function dSnare(t, v) {
  dNoise(t, .16, v * .5, 'bandpass', 1900, .8, .35);
  const o = AC.createOscillator(), ga = AC.createGain(); o.type = 'triangle';
  o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(150, t + .08);
  ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(v * .5, t + .002); ga.gain.exponentialRampToValueAtTime(.001, t + .1);
  o.connect(ga); ga.connect(MU.bus.d); o.start(t); o.stop(t + .12);
}
const DRUM_HIT = {
  k: (t, v) => dKick(t, .32 * v), s: (t, v) => dSnare(t, .3 * v), h: (t, v) => dNoise(t, .04, .034 * v, 'highpass', 6800, .5),
  r: (t, v) => dNoise(t, .035, .09 * v, 'bandpass', 2700, 6, .4), t: (t, v) => dTom(t, .2 * v)
};
/** 바람: 두 마디에 걸쳐 부풀었다 가라앉는 노이즈 */
function wind(t, d, v) {
  const sr = AC.createBufferSource(), fl = AC.createBiquadFilter(), ga = AC.createGain();
  sr.buffer = noiseBuf(); sr.loop = true; fl.type = 'bandpass'; fl.Q.value = 1.6;
  fl.frequency.setValueAtTime(380 + mrnd() * 300, t); fl.frequency.linearRampToValueAtTime(700 + mrnd() * 500, t + d * .5); fl.frequency.linearRampToValueAtTime(400, t + d);
  ga.gain.setValueAtTime(.0001, t); ga.gain.linearRampToValueAtTime(v, t + d * .45); ga.gain.linearRampToValueAtTime(.0001, t + d);
  sr.connect(fl); fl.connect(ga); ga.connect(MU.bus.d); ga.connect(MU.bus.r); sr.start(t); sr.stop(t + d + .05);
}

/* 주선율 동기: 곡 이름에서 정해지는 두 마디(32칸). [시작 칸, 길이 칸, 화음 근음에서 몇 음계 위] */
const RHY = [
  [[0, 6], [6, 2], [8, 4], [12, 4], [16, 6], [22, 2], [24, 8]],
  [[0, 3], [3, 3], [6, 2], [8, 8], [16, 3], [19, 3], [22, 2], [24, 8]],
  [[2, 2], [4, 4], [8, 2], [10, 6], [16, 4], [20, 4], [24, 8]],
  [[0, 8], [8, 4], [12, 4], [16, 8], [24, 4], [28, 4]],
  [[0, 4], [4, 2], [6, 6], [12, 4], [16, 2], [18, 2], [20, 4], [24, 8]]
];
const MOTIF = {};
function motifOf(id) {
  if (MOTIF[id]) return MOTIF[id];
  let s = 7; for (const c of id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const tone = m => { const b = Math.floor(m / 7) * 7, x = m - b; return b + (x <= 1 ? 0 : x <= 3 ? 2 : x <= 5 ? 4 : 7); };
  const rh = RHY[(r() * RHY.length) | 0];
  let m = [0, 2, 4][(r() * 3) | 0];
  const a = rh.map(([at, len], i) => {
    if (i) { m += [-2, -1, -1, 1, 1, 2, 3, -3][(r() * 8) | 0]; if (at % 8 === 0) m = tone(m); m = Math.max(-3, Math.min(9, m)); }
    if (i === rh.length - 1) m = tone(m) % 7 === 2 ? tone(m) + 2 : tone(m);
    return [at, len, m];
  });
  const b = a.map(x => x.slice()); b[b.length - 2][2] += b[b.length - 2][2] > 4 ? -1 : 1; b[b.length - 1][2] = b[b.length - 1][2] >= 4 ? 0 : 4;
  return (MOTIF[id] = [a, b]);
}

/** 게임이 원하는 상태의 곡. 보스전이면 스테이지 곡에서 빠르기·리듬·음색을 바꾼다 */
function songOf(w) {
  const base = SONGS[w.song] || SONGS.title;
  if (w.mode !== 'boss') return Object.assign({ id: w.song }, base);
  const index = w.song === 'fog' ? mod(w.idx ?? 0, 3) : w.idx ?? 0;
  const theme = bossTheme(w.song, index);
  if (theme) {
    const di = clamp(index, 0, 2);
    // 주제 8마디 → 항로 고유 선율 8마디 → 주제 변주 8마디.
    const bridge = { ...base, boss:true, di, lead:[theme.answer, 1] };
    return { ...base, ...theme, boss:true, di, bridge, bpm:theme.bpm + di * 3,
      melody:[...theme.verse, ...base.melody.slice(8,16), ...theme.reprise],
      pad:theme.sc === 'ion' ? 'warm' : 'dark', swing:0, vol:.86, fadeIn:.012 };
  }
  if (base.groove) {
    return { ...base, boss:true, di:0 };
  }
  if (base.melody) return { ...base, boss: true };
  const B = BOSS_MUSIC, i = clamp(w.idx, 0, 2), bi = base.bass[1] === 'sub' || base.bass[1] === 'pluckBass' ? 'sawBass' : base.bass[1];
  return Object.assign({}, base, {
    id: w.song, boss: true, di: i, vol: (base.vol || 1) * B.vol, bpm: B.bpm[clamp(w.tier, 0, B.bpm.length - 1)], pad: B.pad, bass: [B.bass[i], bi],
    arp: ['xxxxxxxxxxxxxxxx', base.arp[1], 1, B.arp], lead: [B.lead, base.lead[1]], drum: B.drum[i], bell: (base.bell || 0) * .5, wind: 0, swing: 0
  }, base.fight || {});
}

// 로딩 완료 콜백은 재생하지 않는다. 다음 틱에서 여전히 같은 곡일 때만 시작한다.
let recording = null;
async function loadRecording(entry) {
  const timeout = setTimeout(() => entry.request.abort(), 10000);
  try {
    const response = await fetch(entry.url, { signal: entry.request.signal });
    if (!response.ok) throw new Error(String(response.status));
    entry.buffer = await AC.decodeAudioData(await response.arrayBuffer());
  } catch {
    entry.failed = true;  // 기존 합성곡으로 복귀
  } finally {
    clearTimeout(timeout);
  }
}
function musicTick() {
  if (!AC || !MU.g) return;
  const now = AC.currentTime, w = MU.want;
  MU.g.gain.value = muted ? 0 : MUSIC_VOL;
  const url = w.recording || w.preload;
  if (recording && recording.url !== url) {
    recording.request.abort();
    recording = null;
  }
  if (MU.bus?.source && !w.recording) {
    closeBus(MU.bus, now);
    MU.bus = null; MU.key = '';
  }
  if (muted || AC.state !== 'running') { MU.next = now + .1; return; }
  if (url && !recording) {
    recording = { url, request: new AbortController() };
    loadRecording(recording);
  }
  const recorded = w.recording && !recording.failed;
  const key = recorded ? w.recording : w.mode === 'off' ? 'off' : w.mode + ':' + w.song + (w.mode === 'boss' ? ':' + w.idx + ':' + w.tier : '');
  if (key !== MU.key) {
    if (MU.cur && !MU.cur.boss) MU.pos[MU.key] = MU.step;   // 항해곡은 보스전이 끝나고 돌아오면 멈춘 자리(다음 마디)부터 이어 간다
    MU.key = key; if (MU.bus) closeBus(MU.bus, now);
    MU.cur = recorded || key === 'off' ? null : songOf(w); MU.bus = null;
    if (MU.cur) { MU.next = now + .3; MU.bus = newBus(MU.next, MU.cur.vol || 1, MU.cur.fadeIn, MU.cur.bpm); MU.step = MU.cur.boss ? 0 : (n => Math.ceil((MU.pos[key] || 0) / n) * n)(16 * MU.cur.bars); MU.ai = 0; }
  }
  if (recorded && recording.buffer && !MU.bus) {
    const start = now + .03;
    MU.bus = newBus(start, 1, .08);
    const source = MU.bus.source = AC.createBufferSource();
    source.buffer = recording.buffer;
    source.loop = true;
    source.connect(MU.bus.d);
    source.start(start);
  }
  if (!MU.cur) return;
  if (MU.next < now - 1) MU.next = now + .05;   // 오래 멈췄다 돌아오면(탭 전환 등) 박자를 지금에 다시 맞춘다
  const S = MU.cur, ph = S.boss ? w.phase || 0 : 0, sd = 60 / (S.bpm + ph * BOSS_MUSIC.phase) / 4;
  while (MU.next < now + LOOK) { if (MU.next > now + .01) songStep(S, MU.next, sd, ph); MU.step++; MU.next += sd; }   // 이미 늦은 칸은 건너뛴다: 지난 시각으로 예약한 음은 엔벨로프가 깨져 딱 소리가 난다
}
// 짧은 저음 뒤에 쉼을 남긴다. 분노 시 엇박에 하이햇을 더한다.
function brassStep(pattern, k, t, sd, root, phase) {
  const hit = pattern.line[k], note = hit.toUpperCase(), strong = hit === note;
  const len = sd * (strong ? 1.16 : .78);
  if (note === 'R' || note === 'F') {
    const pitch = root + (note === 'F' ? 7 : 0);
    sampleVoice(t, strong ? 36 : 41, 0, 'taiko', strong ? 1 : .6, .14);
    if (strong) sampleVoice(t, 44, 0, 'grand', 1, 0);
    voice(t, pitch, len, 'trumpet', strong ? 1 : .67, -.08);
    voice(t, pitch, len, strong ? 'resonantHorn' : 'french', strong ? .72 : .45, -.22);
  } else if (note === 'C') {
    voice(t, root + 7, len, 'trumpet', .48, -.2);
    voice(t, root + 12, len, 'trumpet', .42, .2);
  }
  if (pattern.toms[k] !== '.') sampleVoice(t, k < 12 ? 38 : 41, 0, 'timpani', pattern.toms[k] === 'X' ? 1 : .52, -.24);
  if (pattern.hat[k] !== '.') DRUM_HIT.h(t, pattern.hat[k] === 'X' ? 1 : .68);
  else if (phase > 0 && k % 4 === 0) DRUM_HIT.h(t, .48);
}
function songStep(S, t, sd, phase) {
  const st = MU.step, k = st % 16, bar = (st / 16) | 0, boss = !!S.boss;
  const section = bar % 24;
  if (S.bridge && section >= 8 && section < 16) S = S.bridge;
  let d = S.prog[Math.floor(bar / S.bars) % S.prog.length];
  const sc = SCALES[S.chordScales?.[d] || S.sc], n = sc.length;
  const dg = i => sc[mod(i, n)] + 12 * Math.floor(i / n);
  if (d > n / 2) d -= n;
  const tt = t + (k % 2 ? (S.swing || 0) * sd : 0);
  const breakdown = S.groove && section >= 8 && section < 12;
  const finale = S.groove && section >= 16;
  const L = boss ? bar % 8 : bar % 16, leadOn = !!S.melody || (boss ? L >= 4 : L >= 8);
  // 화음
  if (S.pad && k === 0 && bar % S.bars === 0) [0, 2, 4, 6].forEach((s, i) => voice(t, S.key + dg(d + s), sd * 16 * S.bars, S.pad, 1, (i - 1.5) * .3));
  const accent = S.accent && k % 8 === 0;
  // 베이스: 다음 침까지 끈다
  if (S.brass) brassStep(S.brass[S.rhythm[bar % S.rhythm.length]], k, tt, sd, S.key - 12 + dg(d), phase);
  const bp = S.bass?.[0];
  if (bp && (!breakdown || k % 8 === 0) && bp[k] !== '.') {
    let gap = 1; while (gap < 16 && bp[(k + gap) % 16] === '.') gap++;
    let m = S.key - 24 + dg(d) + (bp[k] === '-' ? 12 : 0); while (m < 28) m += 12; while (m > 47) m -= 12;
    voice(tt, m, sd * gap * .92, S.bass[1], accent ? 1.22 : 1, 0);
  }
  // 화음 펼침
  const ap = S.arp?.[0];
  if (ap && !breakdown && (boss || S.groove || bar >= 2) && ap[k] !== '.') {
    const T = [0, 2, 4, 6, 7, 9], o = S.arp[1][MU.ai++ % S.arp[1].length];
    voice(tt, S.key + 12 * (S.arp[2] - 1) + dg(d + T[o]), sd * 1.8, S.arp[3], (leadOn ? .7 : 1) * (k % 4 === 0 ? 1.15 : .9), MU.ai % 2 ? .28 : -.28);
  }
  // 주선율
  if (S.melody) {
    for (const [at, len, semis] of S.melody[bar % S.melody.length]) {
      if (at !== k) continue;
      const pitch = S.key + 12 * S.lead[1] + semis;
      const weight = !S.accent ? 1 : accent ? 1.32 : k % 4 === 0 ? 1 : .78;
      if (S.groove && (finale || boss) && k === 0 && section % 2 === 0)
        sampleVoice(tt, 44, 0, 'grand', boss ? .84 : .52, 0);
      if (finale && !boss && k % 4 === 0)
        voice(tt, pitch - 12, sd * len * .74, 'french', .69, -.22);
      if (S.answer && (finale || phase > 0) && k % 4 === 0)
        voice(tt, pitch - 12, sd * len * .68, S.answer, .58, -.28);
      voice(tt, pitch, sd * len * (S.accent ? .84 : boss ? .76 : .95), breakdown && !boss ? 'soft' : S.lead[0], weight, .08);
      if (S.accent) voice(tt, pitch - 12, sd * len * .78, accent ? S.accent : S.harmony, accent ? 1.1 : .68, -.18);
    }
  } else if (leadOn) {
    const p = boss ? (L - 4) >> 1 : (L - 8) >> 1, mo = motifOf(S.id)[p % 2], s = (bar % 2) * 16 + k, up = !boss && p === 2 ? 2 : 0;
    for (const [at, len, m] of mo) if (at === s) { let x = S.key + 12 * S.lead[1] + dg(d + m + up); while (x > 91) x -= 12; voice(tt, x, sd * len * .94, S.lead[0], 1, .08); }
  }
  // 종소리
  if (S.bell && !leadOn && (k === 0 || k === 8) && mrnd() < S.bell * .5) voice(t, S.key + 24 + dg(d + mpick([0, 2, 4, 7])), 2.4, 'bell', 1, mrnd() * 1.2 - .6);
  // 바람
  if (S.wind && k === 0 && bar % 2 === 0) wind(t, sd * 32, S.wind);
  // 드럼: 보스가 분노하면 한 단계 빽빽한 리듬
  // 8마디마다 드럼 필, 브리지에서 반박으로 비운 뒤 마지막 후렴에 다시 합류.
  if (S.groove) {
    const fill = section % 8 === 7 && k >= 10;
    if (fill) {
      if (k % 2 === 0 || k === 15) sampleVoice(tt, k < 14 ? 41 : 38, 0, 'timpani', .44 + (k - 10) * .09, -.24);
      return;
    }
    const intensity = Math.min(2, (S.di || 0) + (phase > 0 || finale ? 1 : 0));
    const rhythm = breakdown ? 'soft' : boss ? (S.answer && !phase && !finale ? S.drum : BOSS_MUSIC.drum[intensity]) : finale ? 'drive' : S.groove;
    const level = boss ? .94 : finale ? .81 : .7;
    for (const [part, line] of Object.entries(DRUMS[rhythm])) {
      if (line[k] !== '.') DRUM_HIT[part](tt, level * (line[k] === 'X' ? 1 : .67));
    }
    return;
  }
  const dn = boss && !S.brass ? BOSS_MUSIC.drum[Math.min(2, S.di + (phase > 0 ? 1 : 0))] : S.drum;
  if (dn && (boss || bar >= 4)) { const D = DRUMS[dn], dv = boss ? 1 : .55; for (const c in D) { const x = D[c][k]; if (x !== '.') DRUM_HIT[c](tt, dv * (x === 'X' ? 1 : .65)); } }
}
