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
  const n = { kind: type, type, gain: param(), frequency: param(), detune: param(), pan: param(),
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
  createBuffer(channels, n) { return { getChannelData: () => new Float32Array(n) }; }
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
