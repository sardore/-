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
    connect(to) { this.to = to; }, start(t) { starts.push(t); }, stop: noop, disconnect: noop };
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
  assert.ok(s.fight.bpm > s.bpm);
  assert.equal(s.prog.length, 24);
  assert.notDeepEqual(s.melody, s.fight.melody);
  for (const score of [s, s.fight]) {
    assert.equal(score.bass[0].length, 16);
    assert.equal(score.arp[0].length, 16);
    assert.equal(score.melody.length, s.prog.length);
    for (const bar of score.melody) {
      let end = 0;
      for (const [at, duration, semis] of bar) {
        assert.ok(at >= end && duration > 0 && Number.isFinite(semis), id);
        end = at + duration;
      }
      assert.ok(end > 0 && end <= 16, id);
    }
  }
}
assert.equal(new Set(routes.map(id => JSON.stringify(SONGS[id].melody))).size, routes.length);
console.log(routes.length, 'route scores OK');
