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
  const n = { type, gain: param(), frequency: param(), detune: param(), pan: param(),
    Q: param(), delayTime: param(), threshold: param(), ratio: param(), attack: param(), release: param(),
    connect(to) { this.to = to; }, start(t) { starts.push(t); }, stop: noop, disconnect: noop };
  nodes.push(n);
  return n;
}
class AudioContext {
  constructor() {
    context = this;
    this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 48000;
    this.destination = node('destination');
    for (const type of ['Gain','WaveShaper','DynamicsCompressor','Convolver','Delay','BiquadFilter',
      'Oscillator','BufferSource','StereoPanner']) this['create' + type] = () => node(type);
  }
  async resume() { this.state = 'running'; }
  createBuffer(channels, n) { return { getChannelData: () => new Float32Array(n) }; }
}
Object.assign(globalThis, { window: globalThis, AudioContext, localStorage: { getItem: () => null },
  document: { hidden: false }, setInterval: fn => { tick = fn; } });
const audio = await import('../js/audio.js');
audio.audioUnlock();
assert.equal(context.state, 'running');
for (let i = 0; i < 6; i++) {
  audio.thump(80, 35, .8, .4, 'sawtooth');
  audio.noise(1, .27, 3500, 250);
}
assert.equal(starts.length, 2);
await Promise.resolve();
audio.thump(80, 35, .8, .4, 'sawtooth');
assert.equal(starts.length, 3);
audio.beep(440,.1);
const stop = audio.sweep(180,900,.6,.07);
stop();
assert.equal(ramps.at(-1)[0], 0);
tick();
assert.ok(starts.length > 5 && starts.every(Number.isFinite));
const outputs = nodes.filter(n => n.to === context.destination);
assert.equal(outputs.length, 1);
const [peak] = outputs, input = nodes.find(n => n.to === peak);
const { curve } = peak;
for (let i = 0; i < curve.length; i++) {
  const x = (2 * i / (curve.length - 1) - 1) / input.gain.value;
  if (Math.abs(x) < .8) assert.ok(Math.abs(x - curve[i]) < 1e-6);
  if (i) assert.ok(curve[i] >= curve[i-1]);
  assert.ok(Math.abs(curve[i]) < 1);
}
console.log('Audio routing, peak curve, simultaneous SFX, charge release and music clock passed.');
