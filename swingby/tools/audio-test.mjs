// node swingby/tools/audio-test.mjs — Web Audio 연결과 예약 검사. 스피커 출력은 별도 확인.
import assert from 'node:assert/strict';
const nodes = [], starts = [], ramps = [];
let context, tick, hint;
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
  constructor(options) {
    hint = options.latencyHint;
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
  document: { hidden: false }, setInterval: fn => { tick = fn; } });
const audio = await import('../js/audio.js');
audio.audioUnlock();
assert.equal(context.state, 'running');
assert.equal(hint, 'balanced');
// 시작 곡만 1분 예약한다. 화음 교체, 아르페지오, 주선율까지 포함한다.
for (let i = 0; i < 1200; i++) {
  context.currentTime = i / 20;
  tick();
}
assert.ok(starts.length > 100 && starts.every(Number.isFinite));
assert.ok(!nodes.some(n => n.type === 'Convolver' || n.type === 'WaveShaper'));
starts.length = 0;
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
context.currentTime += .1;
stop();
assert.equal(ramps.at(-1)[0], 0);
const outputs = nodes.filter(n => n.to === context.destination);
assert.equal(outputs.length, 1);
assert.equal(outputs[0].type, 'Gain');
const count = starts.length;
audio.toggleMute();
audio.beep(880,.1);
audio.noise(.2,.1,3000,300);
tick();
assert.equal(starts.length, count);
audio.toggleMute();
audio.beep(880,.1);
assert.equal(starts.length, count + 1);
console.log('Title music (60s), mixer, simultaneous SFX, release and mute passed.');
