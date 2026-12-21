// node swingby/tools/audio-test.mjs — Web Audio 연결과 예약 검사. 스피커 출력은 별도 확인.
import assert from 'node:assert/strict';
const nodes = [], starts = [], ramps = [];
let context, tick;
const noop = () => {};
function param() {
  return { value: 0, setValueAtTime: noop, exponentialRampToValueAtTime: noop,
    linearRampToValueAtTime: (...a) => ramps.push(a), setTargetAtTime: noop,
    cancelScheduledValues: noop, cancelAndHoldAtTime: noop };
}
function node(type) {
  const n = { kind: type, type, gain: param(), playbackRate: param(), frequency: param(), detune: param(), pan: param(),
    Q: param(), delayTime: param(), threshold: param(), ratio: param(), attack: param(), release: param(),
    setPeriodicWave: noop, connect(to) { this.to = to; }, start(t) { starts.push(t); }, stop: noop, disconnect: noop };
  nodes.push(n);
  return n;
}
class AudioContext {
  constructor() {
    context = this;
    this.state = 'suspended'; this.currentTime = 0; this.sampleRate = Number(process.argv[2] || 48000);
    this.destination = node('destination');
    for (const type of ['Gain','WaveShaper','DynamicsCompressor','Convolver','Delay','BiquadFilter',
      'Oscillator','BufferSource','StereoPanner']) this['create' + type] = () => node(type);
  }
  createPeriodicWave(real, imag) { assert.equal(real.length, imag.length); return {real,imag}; }
  async resume() { this.state = 'running'; }
  createBuffer(channels, n) { return { duration: n / this.sampleRate, getChannelData: () => new Float32Array(n) }; }
}
Object.assign(globalThis, { window: globalThis, AudioContext, localStorage: { getItem: () => null, setItem: noop },
  document: { hidden: false }, setTimeout: noop, setInterval: fn => { tick = fn; } });

const audio = await import('../js/audio.js');
audio.audioUnlock();
if (context.state === 'suspended') audio.audioUnlock();
const result = [];
for (const [mode, song] of [['calm','title'], ['calm','1'], ['boss','8A']]) {
  audio.musicSet({mode, song, idx: 0, tier: 0, phase: 0});
  const initial = nodes.length;
  for (let i = 0; i < 1200; i++) {
    tick();
    context.currentTime += .05;
  }
  const sources = nodes.slice(initial).filter(n => n.kind === 'Oscillator');
  const detuned = sources.filter(o => o.detune.value !== 0).length;
  result.push([song,sources.length,detuned]);
  assert.ok(sources.length > 0);
}
assert.ok(starts.every(Number.isFinite));
console.log(context.sampleRate, result, nodes.filter(n => n.kind === 'Convolver').length);
assert.ok(result[0][2] > 0);
assert.equal(nodes.filter(n => n.kind === 'Convolver').length, 1);

// 지도에 표시되는 일반 항로와 특수 임무의 24마디 반복 악보를 검증한다.
const { MAP, SONGS, DRUMS } = await import('../js/data.js');
const routes = [...MAP.map(n => n.id).filter(id => !['sun','1'].includes(id)), 'ops', 'escape'];
for (const id of ['1', 'sun', 'title', 'noteFlight', 'noteBoss', 'noteLobby']) assert.ok(!SONGS[id].groove);
for (const id of routes) {
  const s = SONGS[id];
  assert.ok(DRUMS[s.groove], id);
  assert.equal(s.prog.length, 24);

  assert.equal(s.bass[0].length, 16);
  assert.equal(s.arp[0].length, 16);
  assert.equal(s.melody.length, s.prog.length);
  for (const bar of s.melody) {
    let end = 0;
    for (const [at, duration, semis] of bar) {
      assert.ok(at >= end && duration > 0 && Number.isFinite(semis), id);
      end = at + duration;
    }
    assert.ok(end > 0 && end <= 16, id);
  }
}
assert.equal(new Set(routes.map(id => JSON.stringify(SONGS[id].melody))).size, routes.length);
console.log(routes.length, 'route scores OK');

const { bossTheme } = await import('../js/boss-classics.js');
const titles = new Set();
for (const id of ['sun','1','noteBoss','escape']) assert.equal(bossTheme(id), undefined);
for (const song of routes.filter(id => id !== 'escape')) {
  const trio = [0,1,2].map(i => bossTheme(song, i));
  assert.equal(new Set(trio.map(t => t.instrument)).size, 3);
  assert.equal(new Set(trio.map(t => t.title)).size, 3);
  for (const [idx, theme] of trio.entries()) {
    if (titles.has(theme.title)) continue;
    titles.add(theme.title);
    assert.equal(theme.prog.length, 8);
    for (const bar of [...theme.verse, ...theme.reprise]) {
      assert.ok(bar.length && bar.every(([at,len,p]) => Number.isFinite(p) && at + len <= 16));
    }
    nodes.length = starts.length = ramps.length = 0;
    audio.musicSet({mode:'boss',song,idx,tier:2,phase:0});
    const loop = 24 * 240 / (theme.bpm + idx * 3), t = context.currentTime;
    while (context.currentTime < t + loop + 1) { tick(); context.currentTime += .05; }
    assert.ok(starts.every(Number.isFinite) && starts.some(at => at > t + loop + .3));
  }
}
assert.equal(titles.size, 10);
console.log('10 boss classics OK');
