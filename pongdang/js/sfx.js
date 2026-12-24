let ac = null, out = null, on = localStorage.getItem('pongdang.mute') !== '1', nb = null, bus = null, mt = null;
export const isOn = () => on;
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.6; out.connect(g); g.connect(ac.destination);
    bus = ac.createGain(); bus.gain.value = 0.3; bus.connect(out);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    music();
  }
  if (ac.state === 'suspended' && on) ac.resume();
}
export function toggle() { on = !on; localStorage.setItem('pongdang.mute', on ? '0' : '1'); if (on) unlock(); else ac?.suspend(); return on; }
document.addEventListener('visibilitychange', () => { if (ac && on) document.hidden ? ac.suspend() : ac.resume(); });
function tone(f, d, { type = 'sine', v = 0.3, to = f, at = 0, dst = out } = {}) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + 0.02); }
function noise(d, f, { v = 0.3, q = 1, to = f, type = 'bandpass', at = 0 } = {}) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, d + 0.05); }
const FX = {
  hit: p => { const f = 1500 + Math.random() * 500; tone(f, 0.07, { v: 0.12 + p * 0.35, to: f * 0.8 }); tone(420, 0.05, { v: 0.2 * p + 0.05, type: 'triangle', to: 200 }); noise(0.035, 3200, { v: 0.15 + p * 0.4, q: 2 }); },
  go: () => noise(0.18, 700, { v: 0.25, to: 2600, q: 1.5 }),
  splash: () => { tone(620, 0.16, { v: 0.35, to: 150 }); tone(300, 0.2, { v: 0.25, to: 900, at: 0.13 }); noise(0.5, 1800, { v: 0.35, to: 500, q: 0.6 }); },
  plop: () => tone(500, 0.1, { v: 0.15, to: 1100 }),
  boom: () => { noise(0.5, 900, { v: 0.9, to: 80, type: 'lowpass' }); tone(130, 0.4, { v: 0.6, to: 34 }); },
  slam: () => { tone(110, 0.25, { v: 0.55, to: 45 }); noise(0.2, 400, { v: 0.4, to: 90, type: 'lowpass' }); },
  drum: p => { tone(170, 0.32, { v: 0.35 + p * 0.3, to: 78 }); noise(0.05, 900, { v: 0.2 }); },
  coin: () => { tone(1047, 0.09, { type: 'triangle', v: 0.25 }); tone(1568, 0.25, { type: 'triangle', v: 0.25, at: 0.07 }); },
  rocket: () => noise(0.35, 500, { v: 0.35, to: 1800, q: 0.8 }),
  tube: () => { tone(200, 0.22, { v: 0.35, to: 820, type: 'triangle' }); },
  urchin: () => { tone(900, 0.12, { type: 'square', v: 0.1, to: 260 }); noise(0.1, 2400, { v: 0.3 }); },
  drown: () => tone(260, 0.6, { v: 0.3, to: 60, type: 'sawtooth' }),
  eat: () => { tone(240, 0.08, { type: 'square', v: 0.09, to: 380 }); tone(300, 0.1, { type: 'square', v: 0.09, to: 520, at: 0.09 }); },
  punch: p => { tone(240, 0.1, { v: 0.4, to: 90 }); noise(0.07, 1500, { v: 0.3 + p * 0.1 }); }, pop: () => { tone(400, 0.12, { v: 0.3, to: 1300, type: 'triangle' }); noise(0.12, 2600, { v: 0.25 }); },
  tap: () => tone(760, 0.05, { v: 0.14, type: 'triangle' }), lock: () => { tone(520, 0.06, { v: 0.18, type: 'triangle' }); tone(780, 0.08, { v: 0.18, type: 'triangle', at: 0.05 }); },
  tick: () => tone(1200, 0.035, { v: 0.14, type: 'square' }),
  crack: () => { for (let i = 0; i < 4; i++) noise(0.09, 500 + Math.random() * 900, { v: 0.4, at: i * 0.07 + Math.random() * 0.04, q: 2 }); },
  round: () => [392, 523, 659].forEach((f, i) => tone(f, 0.16, { v: 0.2, type: 'triangle', at: i * 0.09 })),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.24, { v: 0.24, type: 'triangle', at: i * 0.11 })),
  quack: () => { tone(420, 0.11, { type: 'sawtooth', v: 0.14, to: 300 }); tone(400, 0.14, { type: 'sawtooth', v: 0.14, to: 270, at: 0.15 }); },
};
export function play(n, p = 0.5) { if (!on || !ac || ac.state !== 'running') return; try { FX[n]?.(p); } catch {} }
// 배경음: 5음계 나무 건반을 조금씩 바꿔 가며 친다
function music() {
  const P = [0, 2, 4, 7, 9, 12, 14, 16], beat = 0.27; let i = 0, last = 3, next = ac.currentTime + 0.3;
  mt = setInterval(() => {
    if (ac.state !== 'running') { next = ac.currentTime + 0.1; return; }
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) {
      const at = next - ac.currentTime, bar = (i >> 3) % 4, root = [262, 220, 175, 196][bar], b = i % 8;
      if (b === 0 || b === 5) tone(root / 2, 0.4, { type: 'triangle', v: 0.5, at, dst: bus });
      if (b % 2 === 0 ? Math.random() < 0.85 : Math.random() < 0.3) { last = Math.max(0, Math.min(7, last + Math.floor(Math.random() * 5) - 2)); const f = 523 * 2 ** (P[last] / 12); tone(f, 0.3, { v: 0.3, at, dst: bus }); tone(f * 4, 0.05, { v: 0.09, at, dst: bus }); }
      i++; next += beat;
    }
  }, 120);
}
