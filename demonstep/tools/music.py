"""노래와 효과음을 숫자로 만든다 (남의 소리를 쓰지 않는다).  python3 tools/music.py  → snd/*.mp3
150 BPM, 한 마디 1.6초, 60마디. 마디 번호는 js/level.js 와 같다."""
import numpy as np, subprocess, os, sys
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
SR = 44100; BAR = 1.6; B = .4; S = .1; N = int(SR * (60 * BAR + 4)); rng = np.random.default_rng(7)
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, min(hi, 20000), 'lp', fs=SR, output='sos'), x)
    return x
def env(n, a=.003, r=.01): e = np.ones(n); a = max(1, int(a * SR)); r = max(1, int(r * SR)); e[:a] = np.linspace(0, 1, a)[:n]; e[-r:] *= np.linspace(1, 0, r)[-n:]; return e
TR = {k: np.zeros((2, N)) for k in ('drum', 'sub', 'bass', 'pad', 'lead', 'fx')}
def put(tr, t, x, g=1., pan=0.):
    i = int(round(t * SR)); x = np.atleast_2d(x); x = np.repeat(x, 2, 0) if len(x) == 1 else x; n = min(x.shape[1], N - i)
    if n > 0 and i >= 0: TR[tr][0, i:i + n] += x[0, :n] * g * min(1, 1 - pan); TR[tr][1, i:i + n] += x[1, :n] * g * min(1, 1 + pan)
# ── 북
def kick(d=.34): t = T(d); f = 46 + 150 * np.exp(-t * 32) + 500 * np.exp(-t * 260); return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5)) * env(len(t), .001, .05) + filt(rng.normal(size=len(t)), 3000) * np.exp(-t * 500) * .25
def snare(d=.42):
    t = T(d); n = rng.normal(size=len(t)); body = np.sin(2 * np.pi * np.cumsum(185 + 120 * np.exp(-t * 60)) / SR) * np.exp(-t * 17); x = body * .9 + filt(n, 900, 9500) * np.exp(-t * 15) * .55 + filt(n, 4000) * np.exp(-t * 40) * .4
    for d0 in (.011, .021): k = int(d0 * SR); x[k:] += filt(rng.normal(size=len(t) - k), 1500, 8000) * np.exp(-t[:len(t) - k] * 60) * .35
    return np.tanh(1.6 * x) * env(len(t), .001, .08)
def hat(d=.05, k=70): t = T(d); return filt(rng.normal(size=len(t)), 7500, None, 4) * np.exp(-t * k) * env(len(t), .001, .01)
def crash(d=2.4): t = T(d); return np.stack([filt(rng.normal(size=len(t)), 3500 + 400 * i, 15000) * np.exp(-t * 2.2) for i in range(2)]) * env(len(t), .001, .3)
def tom(f): t = T(.3); return np.sin(2 * np.pi * np.cumsum(f * (1 + .8 * np.exp(-t * 25))) / SR) * np.exp(-t * 11) * env(len(t))
K, SN = kick(), snare(); CR = crash()
def boom(d=2.2): t = T(d); return np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(30 + 55 * np.exp(-t * 5)) / SR) * np.exp(-t * 1.9)) * env(len(t), .002, .3)
def riser(d, lo=300, hi=9000):
    t = T(d); n = rng.normal(size=(2, len(t))); L = np.geomspace(lo, hi, 9); out = np.zeros_like(n); pos = t / d * 8
    for i, c in enumerate(L): w = np.clip(1 - np.abs(pos - i), 0, 1); out += np.stack([filt(n[j], c * .6, c * 1.8) for j in range(2)]) * w
    f = 220 * 2 ** (t / d * 2); s = sum(((np.cumsum(f * q) / SR) % 1) * 2 - 1 for q in (1, 1.007, .993)) / 3; return (out * .8 + filt(s, 300, 5000) * .3) * (t / d) ** 1.8 * env(len(t), .01, .01)
def down(d=1.5): return riser(d)[:, ::-1] * .9
# ── 소리판
def saw(f, t, ph=0): p = (f * t + ph) % 1; return 2 * p - 1
def ssaw(m, d, det=.10, v=6):
    t = T(d); o = np.zeros((2, len(t)))
    for i in range(v): c = (i - (v - 1) / 2) / (v / 2); s = saw(hz(m + c * det), t, rng.random()); o[0] += s * (1 - .55 * c); o[1] += s * (1 + .55 * c)
    return o / v
def pluck(m, d=.35, k=9, h=22): t = T(d); f = hz(m); return sum(np.sin(2 * np.pi * f * n * t + n * .7) / n * np.exp(-t * (3 + k * n * .55)) for n in range(1, h) if f * n < 16000) * env(len(t), .002, .04)
def bell(m, d=.9): t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t + 2.2 * np.exp(-t * 7) * np.sin(2 * np.pi * f * 3.01 * t)) * np.exp(-t * 4)) * env(len(t), .002, .1)
# 으르렁: 미리 자른 여러 밝기 사이를 물결로 오간다
CUT = np.geomspace(130, 9000, 12)
def morph(x, c):
    p = np.clip(np.log(c / CUT[0]) / np.log(CUT[-1] / CUT[0]) * 11, 0, 11); o = np.zeros_like(x)
    for i, q in enumerate(CUT):
        w = np.clip(1 - np.abs(p - i), 0, 1)
        if w.any(): f = filt(x, None, q, 4); o += (f + 1.1 * (f - filt(x, None, q * .62, 2))) * w
    return o
def growl(m, d, rate, kind='wub', lo=150, hi=4200, bend=0):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m) * 2 ** (bend * np.exp(-t * 14) / 12); ph = np.cumsum(f) / SR; l = .5 - .5 * np.cos(2 * np.pi * rate * t) if rate else np.exp(-t * 3)
    if kind == 'wub': x = ((ph % 1) * 2 - 1) + ((ph * 1.006 % 1) * 2 - 1) + .7 * np.sign(np.sin(2 * np.pi * ph * .5)); c = lo * (hi / lo) ** (l ** 1.3)
    elif kind == 'yoi': x = np.sin(2 * np.pi * ph + (1.2 + 5.5 * l) * np.sin(2 * np.pi * ph * 2) + 2.2 * l * np.sin(2 * np.pi * ph * 5)) * 1.8 + .6 * ((ph % 1) * 2 - 1); c = 260 * (hi / 260) ** l
    else: x = np.sin(2 * np.pi * ph + 7 * l * np.sin(2 * np.pi * ph * 3.0)) * 1.6 + ((ph * 2.01 % 1) * 2 - 1) * .8 + rng.normal(size=n) * .12; c = lo * (hi / lo) ** (1 - (1 - l) ** 2)
    x = np.tanh(x * 1.5); y = morph(x, c)
    if kind == 'yoi':  # 입 모양
        a = filt(x, 500, 900) * (1 - l) + filt(x, 900, 1500) * l; b = filt(x, 2200, 3200) * l; y = y * .7 + a * 1.1 + b * 1.4
    y = filt(np.tanh(y * 2.3), 95); w = int(.0035 * SR); r = np.concatenate([np.zeros(w), y[:-w]]) if n > w else y; hi_ = filt(y, 700); hr = filt(r, 700); return np.stack([y + .25 * (hr - hi_), y - .25 * (hr - hi_)]) * env(n, .004, .012) * .5
def sub(m, d): t = T(d); return np.tanh(1.3 * np.sin(2 * np.pi * hz(m) * t)) * env(len(t), .006, .02)
# ── 가락: 바단조  Fm  Db  Ab  Eb
PROG = [(29, (53, 56, 60, 63)), (25, (53, 56, 61, 65)), (32, (51, 56, 60, 63)), (27, (55, 58, 63, 65))]
kicks = []
def k(t, g=1.): put('drum', t, K, .95 * g); kicks.append((t, g))
def sn(t, g=1.): put('drum', t, SN, .8 * g)
def chord(bar, n=1, g=.2, hi=3500, trk='pad'):
    r, c = PROG[bar % 4]; x = sum(ssaw(m, BAR * n) for m in c) / 4; x = np.stack([filt(x[i], 180, hi) for i in range(2)]) * env(x.shape[1], .02, .06); put(trk, bar * BAR, x, g)
# 주제 가락 (16분음표 자리, 음, 길이)
THEME = [[(0, 72, 3), (3, 75, 3), (6, 77, 2), (8, 80, 4), (12, 79, 2), (14, 75, 2)], [(0, 77, 3), (3, 73, 3), (6, 72, 2), (8, 73, 6), (14, 75, 2)], [(0, 72, 3), (3, 75, 3), (6, 80, 2), (8, 84, 4), (12, 82, 2), (14, 80, 2)], [(0, 79, 3), (3, 75, 3), (6, 70, 2), (8, 72, 4), (12, 70, 2), (14, 67, 2)]]
def lead(m, d, g=.2, bright=5200, t0=0.): x = ssaw(m, d, .14, 5) * .8 + ssaw(m + 12, d, .1, 3) * .3; t = T(d); x = np.stack([filt(x[i, :len(t)], 250, bright) for i in range(2)]) * env(len(t), .004, .05) * (.65 + .35 * np.exp(-t * 6)); put('lead', t0, x, g)
def theme(bar, g=.2, bright=5200):
    for p, m, l in THEME[bar % 4]: lead(m, l * S * .95, g, bright, bar * BAR + p * S)
def arp(bar, g=.16, oct=12, k_=9):
    _, c = PROG[bar % 4]; pat = (0, 1, 2, 3, 2, 1, 3, 2)
    for i in range(16): put('lead', bar * BAR + i * S, pluck(c[pat[i % 8]] + oct + (12 if i % 8 == 6 else 0), .4, k_), g * (1 if i % 4 == 0 else .7), (-.5, .5)[i % 2])
def hats(bar, g=.2, div=2):
    for i in range(0, 16, div): put('drum', bar * BAR + i * S, hat(.12, 28) if i % 8 == 6 else hat(), g * (1 if i % 4 == 2 else .6), .2)
def half(bar, extra=(), g=1., ghost=True):  # 반박자 북
    k(bar * BAR, g); sn(bar * BAR + 8 * S, g)
    for e in extra: k(bar * BAR + e * S, g * .85)
    if ghost: hats(bar)
def fill(bar, roll=True):
    for i in range(8): sn(bar * BAR + BAR / 2 + i * S, .25 + .07 * i)
# 저음 악보: (자리, 길이, 음 차이, 떨림 빠르기, 종류)
Q = 1 / B  # 4분음표 한 번
RIFF = [
    [(0, 4, 0, Q * 1.5, 'wub'), (4, 2, 0, Q * 2, 'yoi'), (6, 2, 12, 0, 'zap'), (8, 4, 0, Q * 3, 'wub'), (12, 4, 3, Q * 2, 'yoi')],
    [(0, 3, 0, Q * 2, 'yoi'), (3, 3, 0, Q * 2, 'yoi'), (6, 2, 7, 0, 'zap'), (8, 6, 0, Q * 4, 'wub'), (14, 2, 10, 0, 'zap')],
    [(0, 4, 0, Q * 1.5, 'wub'), (4, 4, 0, Q * 3, 'wub'), (8, 2, 12, 0, 'zap'), (10, 2, 10, 0, 'zap'), (12, 4, 7, Q * 2, 'yoi')],
    [(0, 2, 0, 0, 'zap'), (2, 2, 0, Q * 2, 'yoi'), (4, 4, 0, Q * 4, 'wub'), (8, 4, 0, Q * 1, 'yoi'), (12, 1, 0, 0, 'zap'), (13, 1, 3, 0, 'zap'), (14, 2, 5, Q * 4, 'wub')]]
cache = {}
def riff(bar, i=None, g=.62, up=12):
    r = PROG[bar % 4][0]
    for p, l, dm, rt, kd in RIFF[(bar if i is None else i) % 4]:
        ky = (r + up + dm, l, rt, kd); x = cache.get(ky)
        if x is None: x = cache[ky] = growl(r + up + dm, l * S * .97, rt, kd, bend=5 if kd == 'zap' else 0)
        put('bass', bar * BAR + p * S, x, g); put('sub', bar * BAR + p * S, sub(r + (0 if r + dm < 40 else 0) + (dm % 12 if dm % 12 < 6 else dm % 12 - 12), l * S * .96), .5)
def subline(bar, g=.4): put('sub', bar * BAR, sub(PROG[bar % 4][0], BAR * .97), g)
at = lambda b: b * BAR
# ── 0 들머리
for b in range(0, 8):
    arp(b, .12 + .012 * b, 12, 14 - b); chord(b, 1, .10 + .02 * b, 900 + 450 * b)
    if b >= 2: hats(b, .1 + .02 * b, 2)
    if b >= 1: [k(at(b) + i * B, .75) for i in (range(4) if b >= 3 else (0, 2))]
    if b >= 4: theme(b, .13, 2600 + 500 * b); subline(b, .25)
fill(7); put('fx', at(5), riser(3 * BAR - .1), .32); put('fx', 0, down(2.5), .2)
# ── 8 첫 폭발
for b in range(8, 16):
    riff(b); half(b, ((6, 10), (3, 11), (6, 14), (4, 10))[b % 4]); chord(b, 1, .10, 2600)
    if b % 4 == 3: fill(b)
    if b >= 12: arp(b, .10)
for b in (8, 12): put('drum', at(b), CR, .28); put('fx', at(b), boom(), .55)
put('fx', at(14), riser(2 * BAR), .2)
# ── 16 비행: 가락이 크게
for b in range(16, 22):
    theme(b, .24, 7000); chord(b, 1, .2, 5000); subline(b, .45); [k(at(b) + i * B) for i in range(4)]; [sn(at(b) + i * B, .75) for i in (1, 3)]; hats(b, .22, 2); arp(b, .07)
    for i in range(16): 
        if i % 4: r = PROG[b % 4][0]; put('bass', at(b) + i * S, pluck(r + 12, .13, 5), .25)
put('drum', at(16), CR, .3); put('fx', at(16), boom(1.6), .45); fill(21)
# ── 22 굴러라: 박자마다 튀는 저음
for b in range(22, 28):
    r = PROG[b % 4][0]
    for i in range(4): kd = ('zap', 'yoi')[(i + b) % 2]; put('bass', at(b) + i * B, growl(r + 12 + (0, 12, 7, 10)[i], .3, Q * 2 if kd == 'yoi' else 0, kd, bend=7), .55); put('sub', at(b) + i * B, sub(r, .32), .45)
    k(at(b)); k(at(b) + 2 * B, .8); k(at(b) + 7 * S, .6); sn(at(b) + B, .8); sn(at(b) + 3 * B, .8); hats(b, .24, 1 if b >= 25 else 2); arp(b, .13)
put('drum', at(22), CR, .25); fill(27); put('fx', at(26), riser(2 * BAR), .22)
# ── 28 어둠: 비운다
for b in range(28, 32):
    chord(b, 1, .13, 900 + 300 * (b - 28)); subline(b, .4); put('drum', at(b), K, .8); kicks.append((at(b), .8))
    for p, m, l in THEME[b % 4]: put('lead', at(b) + p * S, bell(m, .9), .2, -.3); put('lead', at(b) + (p + 3) * S, bell(m, .8), .07, .5)
put('fx', at(28), boom(3), .6); put('fx', at(28), down(3), .25)
for i in range(2): put('fx', at(30) + i * BAR, growl(17 + 12, 1.4, .7, 'yoi', hi=1800), .16)
# ── 32 접시: 쌓아 올리기
for b in range(32, 36):
    chord(b, 1, .15 + .02 * (b - 32), 1500 + 1500 * (b - 32)); arp(b, .15); theme(b, .13, 3000 + 900 * (b - 32)); subline(b, .3 if b < 35 else .15); hats(b, .2, 2)
    st = (4, 4, 2, 1)[b - 32]; [sn(at(b) + i * S, .3 + .4 * (b - 32 + i / 16) / 4) for i in range(0, 16 if b < 35 else 13, st)]; [k(at(b) + i * B, .8) for i in range(4 if b < 35 else 2)]
put('fx', at(32), riser(4 * BAR - .15, 200, 11000), .5)
# ── 36 두 번째 폭발: 저음과 가락이 함께
for b in range(36, 44):
    riff(b, b + 1); half(b, ((4, 10), (6, 11), (3, 6, 14), (6, 10, 12))[b % 4]); theme(b, .17, 6500); chord(b, 1, .13, 3600); hats(b, .1, 1)
    if b % 4 == 3: fill(b)
for b in (36, 40): put('drum', at(b), CR, .32); put('fx', at(b), boom(), .6)
# ── 44 목구멍: 낮고 무겁게
for b in range(44, 50):
    r = PROG[b % 4][0]; put('bass', at(b), growl(r + 12, BAR * .97, Q * (1, 1.5, 2, 3)[b % 4], 'wub', hi=3200), .6); subline(b, .5); half(b, (6, 11, 14)); chord(b, 1, .17, 3000)
    for p, m, l in THEME[b % 4]: lead(m - 12, l * S * .95, .2, 4200, at(b) + p * S)
put('drum', at(44), CR, .3); put('fx', at(44), boom(2.6), .6); fill(49)
# ── 50 톱니
for b in range(50, 54):
    r = PROG[b % 4][0]
    for i in range(8): put('bass', at(b) + i * 2 * S, growl(r + 12 + (0, 0, 12, 0, 7, 0, 10, 3)[i], .17, 0, 'zap', bend=9), .5)
    subline(b, .45); [k(at(b) + i * B) for i in range(4)]; [sn(at(b) + i * B, .8) for i in (1, 3)]; hats(b, .26, 1); arp(b, .15); chord(b, 1, .12, 3000)
put('drum', at(50), CR, .25); fill(53); put('fx', at(52), riser(2 * BAR), .3)
# ── 54 심장: 전부
for b in range(54, 59):
    riff(b, b); half(b, (4, 6, 12)); theme(b, .22, 8000); arp(b, .09); chord(b, 1, .19, 5000); hats(b, .1, 1)
put('drum', at(54), CR, .34); put('fx', at(54), boom(), .65); put('drum', at(58), CR, .3)
put('fx', at(59), boom(3), .7); put('drum', at(59), CR, .4); k(at(59)); x = sum(ssaw(m, 3.2) for m in (41, 53, 56, 60, 65, 72)) / 6; t = T(3.2); put('pad', at(59), np.stack([filt(x[i], 60, 5000) for i in range(2)]) * np.exp(-t * 1.1) * env(len(t), .004, .4), .5); put('sub', at(59), sub(29, 2.4) * np.exp(-T(2.4) * 1.2), .6)
# ── 섞기
duck = np.ones(N); t = T(.26)
for kt, g in kicks: i = int(kt * SR); d = 1 - .72 * g * np.exp(-t * 13); n = min(len(d), N - i); duck[i:i + n] = np.minimum(duck[i:i + n], d[:n])
def rev(x, d=1.9, lo=350): n = int(d * SR); t = np.arange(n) / SR; ir = [filt(rng.normal(size=n), lo, 7000) * np.exp(-t * 3.4) for _ in range(2)]; return np.stack([fftconvolve(x[i], ir[i] / np.sqrt((ir[i] ** 2).sum()))[:N] for i in range(2)])
def dly(x, d=.3, f=.38):
    o = x.copy(); i = int(d * SR)
    for j in range(1, 4): o[:, i * j:] += (x if j % 2 == 0 else x[::-1])[:, :N - i * j] * f ** j
    return o
rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
W = dict(drum=.74, sub=.5, bass=.98, pad=3.6, lead=2.3, fx=.75)
L = dly(TR['lead']); mix = TR['drum'] * W['drum'] + TR['sub'] * duck * W['sub'] + TR['bass'] * (.35 + .65 * duck) * W['bass'] + (TR['pad'] + .22 * rev(TR['pad'])) * duck * W['pad'] + (L + .28 * rev(L)) * (.45 + .55 * duck) * W['lead'] + TR['fx'] * W['fx'] + .10 * rev(TR['drum'], 1.0, 600)
mix = np.stack([filt(mix[i], 26) for i in range(2)]); lowmono = [filt(mix[i], None, 110, 2) for i in range(2)]; m = (lowmono[0] + lowmono[1]) / 2; mix = np.stack([mix[i] - lowmono[i] + m for i in range(2)])
mix = np.tanh(mix * 1.05); 
mix /= np.abs(mix).max() / .93; e = int(1.2 * SR); mix[:, -e:] *= np.linspace(1, 0, e)
names = [(0, 8, '들머리'), (8, 16, '첫 폭발'), (16, 22, '비행'), (22, 28, '굴러라'), (28, 32, '어둠'), (32, 36, '접시'), (36, 44, '두번째'), (44, 50, '목구멍'), (50, 54, '톱니'), (54, 59, '심장')]
if __name__ == '__main__':
    for a, b, n in names:
        x = mix[:, int(at(a) * SR):int(at(b) * SR)]; F = np.abs(np.fft.rfft(x.mean(0))) ** 2; f = np.fft.rfftfreq(x.shape[1], 1 / SR); tot = F.sum(); band = [round(100 * F[(f >= l) & (f < h)].sum() / tot) for l, h in ((20, 90), (90, 250), (250, 1000), (1000, 4000), (4000, 16000))]; print(n, 'rms %.1f' % rms(x), '저~고 %', band, {k_: round(float(rms(TR[k_][:, int(at(a) * SR):int(at(b) * SR)] * W[k_])), 1) for k_ in TR})
    def save(n, x, br='160k'):
        x = np.atleast_2d(x); x = np.repeat(x, 2, 0) if len(x) == 1 else x; raw = (np.clip(x, -1, 1).T * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', br, '-map_metadata', '-1', f'{HERE}/snd/{n}.mp3'], input=raw, check=True)
    # 맨 앞 '딱' 하나: 게임이 mp3 앞에 붙는 빈칸을 재는 데 쓴다 (노래는 정확히 0.1초 뒤 시작)
    pre = np.zeros((2, int(.1 * SR))); pre[:, :40] = .5 * np.sin(np.arange(40) / 40 * np.pi * 6); save('song', np.concatenate([pre, mix], 1))
    t = T(.7); d = np.tanh(3 * (np.sin(2 * np.pi * np.cumsum(300 * np.exp(-t * 7) + 38) / SR) * np.exp(-t * 6) + filt(rng.normal(size=len(t)), 300, 5000) * np.exp(-t * 11) * .9)) * env(len(t), .001, .2); save('death', d * .8, '96k')
    x = np.zeros(int(1.2 * SR))
    for i, m in enumerate((77, 84, 89)): y = bell(m, .8); j = int(i * .07 * SR); x[j:j + len(y)] += y * .4
    save('coin', x, '96k'); y = np.zeros((2, int(4 * SR)))
    for i, m in enumerate((65, 68, 72, 77, 80, 84)): z = ssaw(m, 2.6 - i * .1) * np.exp(-T(2.6 - i * .1) * 1.6) * .3; j = int(i * .1 * SR); y[:, j:j + z.shape[1]] += z
    save('win', np.tanh(y + .3 * rev(np.pad(y, ((0, 0), (0, N - y.shape[1]))))[:, :y.shape[1]]) * .8 * np.linspace(1, 0, y.shape[1]) ** .5, '112k'); t = T(.09); save('click', np.sin(2 * np.pi * (900 - 3000 * t) * t) * np.exp(-t * 45) * .5, '64k')
