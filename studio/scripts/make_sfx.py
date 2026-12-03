"""Synthesize all sound effects + the music bed (original, license-free)."""
import numpy as np, wave, sys, os
SR = 44100
out = sys.argv[1]
rng = np.random.default_rng(7)

def save(name, x, stereo_w=0.0):
    x = np.asarray(x, float)
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    l = x; r = np.roll(x, int(stereo_w * SR / 1000)) if stereo_w else x
    d = (np.stack([l, r], 1) * 32767).astype(np.int16)
    with wave.open(os.path.join(out, name + '.wav'), 'wb') as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(d.tobytes())

def t(d): return np.arange(int(d * SR)) / SR
def env(n, a, r, curve=3):
    x = np.ones(n); A = int(a * SR); R = int(r * SR)
    if A: x[:A] = np.linspace(0, 1, A)
    if R: x[-R:] *= np.linspace(1, 0, R) ** curve
    return x
def lp(x, cut):  # one-pole lowpass, cut can be array
    y = np.zeros_like(x); a = 1 - np.exp(-2 * np.pi * np.broadcast_to(cut, x.shape) / SR); s = 0.0
    for i in range(len(x)): s += a[i] * (x[i] - s); y[i] = s
    return y
def hp(x, cut): return x - lp(x, cut)
def bp(x, lo, hi): return lp(hp(x, lo), hi)

# whoosh: noise swept band, swell then fade
d = 0.7; n = rng.standard_normal(int(d * SR)); tt = t(d)
cut = 300 + 3500 * np.sin(np.pi * tt / d) ** 2
w = bp(n, 150, cut) * (np.sin(np.pi * tt / d) ** 2)
save('whoosh', w, 6)

# pop: pitched blip
tt = t(0.14); f = 900 * np.exp(-tt * 18) + 380
save('pop', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 34))

# tick: short click for counters
tt = t(0.03); save('tick', np.sin(2 * np.pi * 2400 * tt) * np.exp(-tt * 260))

# boom: sub drop + noise body
d = 1.8; tt = t(d); f = 70 * np.exp(-tt * 1.6) + 38
body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.2)
nz = lp(rng.standard_normal(len(tt)), 400) * np.exp(-tt * 6) * 2
save('boom', body + nz)

# thud: sign/placard landing
d = 0.35; tt = t(d)
save('thud', np.sin(2 * np.pi * np.cumsum(140 * np.exp(-tt * 9) + 60) / SR) * np.exp(-tt * 14) + lp(rng.standard_normal(len(tt)), 900) * np.exp(-tt * 30) * 0.6)

# drop: metal chain rattle + thud (hanging sign)
d = 0.5; tt = t(d)
rattle = sum(np.sin(2 * np.pi * fr * tt) * np.exp(-tt * 22) * (rng.random() * 0.5 + 0.5) for fr in (2200, 3100, 4300, 5200))
save('drop', rattle * 0.25 + np.r_[np.zeros(int(0.12 * SR)), np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t(d - 0.12) * 9) + 55) / SR) * np.exp(-t(d - 0.12) * 12)][:len(tt)])

# shimmer: holy chime cluster
d = 2.2; tt = t(d)
sh = sum(np.sin(2 * np.pi * fr * tt + i) * np.exp(-tt * (1.4 + i * 0.3)) / (1 + i * 0.4) for i, fr in enumerate((1318.5, 1567.98, 1975.5, 2637.0, 3135.9)))
sh *= env(len(tt), 0.04, 0.6)
save('shimmer', sh, 9)

# riser: rising filtered noise + tone
d = 1.2; tt = t(d); n = rng.standard_normal(len(tt))
r = bp(n, 300, 400 + 5000 * (tt / d) ** 2) * (tt / d) ** 2 + np.sin(2 * np.pi * np.cumsum(200 + 600 * (tt / d) ** 2) / SR) * (tt / d) ** 3 * 0.3
save('riser', r * env(len(tt), 0, 0.03), 5)

# rumble: earth/building rise
d = 1.4; tt = t(d)
save('rumble', lp(rng.standard_normal(len(tt)), 120) * np.sin(np.pi * tt / d) + np.sin(2 * np.pi * 45 * tt) * 0.3 * np.sin(np.pi * tt / d))

# heartbeat: two low thumps
d = 0.9; tt = t(d)
def thump(at, amp): s = np.clip(tt - at, 0, None); return np.sin(2 * np.pi * 55 * s) * np.exp(-s * 18) * (tt >= at) * amp
save('heartbeat', thump(0.0, 1) + thump(0.28, 0.7))

# unroll: papery rustle for scrolls
d = 0.55; tt = t(d); n = rng.standard_normal(len(tt))
grain = (rng.random(len(tt)) > 0.985) * rng.standard_normal(len(tt)) * 3
save('unroll', bp(n * 0.3 + grain, 1500, 7000) * env(len(tt), 0.05, 0.25))

# sting: dark low brass-like swell for the skeptic
d = 1.0; tt = t(d)
st = sum(np.sign(np.sin(2 * np.pi * fr * tt)) * 0.2 for fr in (98, 116.5, 146.8))
save('sting', lp(st, 900) * env(len(tt), 0.02, 0.6))

# ambience loops (15s): candle crackle, night crickets, wind
d = 15; tt = t(d)
cr = (rng.random(len(tt)) > 0.9993) * rng.standard_normal(len(tt)) * 4
save('amb_crackle', bp(cr, 800, 6000) + lp(rng.standard_normal(len(tt)), 200) * 0.05)
chirp = np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 28 * tt) > 0.6) * (np.sin(2 * np.pi * 0.7 * tt) > 0.2)
save('amb_night', chirp * 0.25 + lp(rng.standard_normal(len(tt)), 300) * 0.4)
save('amb_wind', bp(rng.standard_normal(len(tt)), 200, 900 + 500 * np.sin(2 * np.pi * 0.1 * tt)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tt)))

# ---------- music bed: slow pad, minor (mystery) -> major lift ----------
dur = float(sys.argv[2]); lift = float(sys.argv[3])
tt = t(dur)
def note(m): return 440 * 2 ** ((m - 69) / 12)
minor = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [48, 55, 60, 64, 67], [43, 50, 55, 59, 62]]   # Am F C G
major = [[48, 55, 60, 64, 67], [43, 50, 55, 59, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 65]]   # C G Am F
bar = 4.0
pad = np.zeros(len(tt))
i = 0; start = 0.0
while start < dur:
    chords = major if start >= lift else minor
    ch = chords[i % 4]
    seg = (tt >= start) & (tt < start + bar + 1.0)
    s = tt[seg] - start
    e = np.clip(s / 1.2, 0, 1) * np.clip((bar + 1.0 - s) / 1.0, 0, 1)
    for k, m in enumerate(ch):
        fr = note(m)
        pad[seg] += (np.sin(2 * np.pi * fr * s) + 0.3 * np.sin(2 * np.pi * fr * 2.003 * s) + 0.15 * np.sin(2 * np.pi * fr * 0.5 * s)) * e / (1 + k * 0.3)
    start += bar; i += 1
pad = lp(pad, 1100)
# sustained bass drone on the chord root (fills the low end under the voice, like the reference bed)
bass = np.zeros(len(tt)); i = 0; start = 0.0
while start < dur:
    chords = major if start >= lift else minor
    root = chords[i % 4][0] - 12
    seg = (tt >= start) & (tt < start + bar + 0.6)
    s = tt[seg] - start
    e = np.clip(s / 0.5, 0, 1) * np.clip((bar + 0.6 - s) / 0.6, 0, 1)
    fr = note(root)
    bass[seg] += (np.sin(2 * np.pi * fr * s) + 0.5 * np.sin(2 * np.pi * fr * 2 * s)) * e
    start += bar; i += 1
# soft pulse (low heartbeat-like) under the mystery part, light pluck arpeggio after the lift
pulse = np.zeros(len(tt))
for b in np.arange(0, lift, 1.0):
    s = np.clip(tt - b, 0, None); pulse += np.sin(2 * np.pi * 55 * s) * np.exp(-s * 10) * (tt >= b) * 0.6
arp = np.zeros(len(tt)); k = 0
for b in np.arange(lift, dur, 0.5):
    ch = major[int((b - lift) // bar) % 4]; m = ch[k % len(ch)] + 12; k += 1
    s = np.clip(tt - b, 0, None); arp += np.sin(2 * np.pi * note(m) * s) * np.exp(-s * 5) * (tt >= b) * 0.35
mus = pad * 0.22 + bass * 1.7 + arp * 0.35
mus *= np.clip(tt / 1.5, 0, 1) * np.clip((dur - tt) / 0.4, 0, 1)
save(sys.argv[4] if len(sys.argv) > 4 else 'music', mus, 12)
print('ok')
