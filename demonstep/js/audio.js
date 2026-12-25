// 소리. 노래 위치가 곧 맵 위치라서, 이어폰 지연만큼 노래를 앞당겨 튼다.
let ac, out, song, off = 0.1, src, sg, on = localStorage.getItem('demonstep.mute') !== '1'; const B = {};
const get = async n => ac.decodeAudioData(await (await fetch(`snd/${n}.mp3`)).arrayBuffer());
export const isOn = () => on, ready = () => !!song;
export function init() { if (ac) { if (ac.state !== 'running') ac.resume(); return wait; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return Promise.resolve(); ac = new A({ latencyHint: 'interactive' }); out = ac.createGain(); out.gain.value = on ? 0.85 : 0; out.connect(ac.destination); ac.resume();
  wait = get('song').then(b => { const d = b.getChannelData(0); let i = 0; while (i < 20000 && Math.abs(d[i]) < 0.12) i++; off = i < 20000 ? i / b.sampleRate + 0.0995 : 0.1; song = b; }); for (const n of ['death', 'coin', 'win', 'click']) get(n).then(b => (B[n] = b)).catch(() => {}); return wait; }
let wait = Promise.resolve();
export function toggle() { on = !on; localStorage.setItem('demonstep.mute', on ? '0' : '1'); if (out) out.gain.setTargetAtTime(on ? 0.85 : 0, ac.currentTime, 0.01); return on; }
export const lag = () => Math.min(0.35, (ac?.outputLatency || 0) + (ac?.baseLatency || 0));
let t0 = 0, p0 = 0, l0 = 0;
export function play(at) { stop(0.02); if (!song || ac.state !== 'running') return; const l = (l0 = lag()); sg = ac.createGain(); sg.connect(out); src = ac.createBufferSource(); src.buffer = song; src.connect(sg); sg.gain.setValueAtTime(0, ac.currentTime); sg.gain.linearRampToValueAtTime(1, ac.currentTime + 0.015); t0 = ac.currentTime; p0 = at + l; src.start(t0, off + Math.max(0, p0)); }
export function stop(f = 0.06) { if (!src) return; const g = sg, s = src; src = null; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, f / 3); s.stop(ac.currentTime + f * 2); }
export const pos = () => (src && ac.state === 'running' ? p0 + ac.currentTime - t0 - l0 : null); // 지금 귀에 들리는 노래 위치
export function sfx(n, g = 0.8) { if (!B[n]) return; const s = ac.createBufferSource(), v = ac.createGain(); v.gain.value = g; s.buffer = B[n]; s.connect(v); v.connect(out); s.start(); }
export const nap = v => ac && (v ? ac.suspend() : ac.resume());
