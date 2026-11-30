"""Measure a render against the reference on the agreed factors and print 1-10 scores.

Visual metrics use the top 690 px only: the reference has burned-in word-by-word captions
around y=740-800 that would otherwise count as motion/detail; ours is captionless by request.

usage: python score.py ref.mp4 ours.mp4 sfx_events.json
"""
import sys, json, subprocess, colorsys, numpy as np

ref, ours, sfx_path = sys.argv[1:4]


def frames(path, fps=6, w=96, h=115):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'crop=576:690:0:0,fps={fps},scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32) / 255


def scene_scores(path):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', "crop=576:690:0:0,select='gte(scene,0)',metadata=print:file=-", '-an', '-f', 'null', '-'],
                         capture_output=True, text=True).stdout
    t, s = [], []
    for line in out.splitlines():
        if 'pts_time' in line: t.append(float(line.split('pts_time:')[1]))
        elif 'scene_score' in line: s.append(float(line.split('=')[1]))
    return np.array(t), np.array(s)


def audio(path, sr=22050):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def measure(path):
    F = frames(path)
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in F[:, ::3, ::3].reshape(-1, 3)])
    sat, val = hsv[:, 1].mean(), hsv[:, 2].mean()
    colorful = hsv[(hsv[:, 1] > 0.25) & (hsv[:, 2] > 0.2)]
    warm = ((colorful[:, 0] < 0.17) | (colorful[:, 0] > 0.92)).mean()
    lum = F.mean(3)
    filled = (lum > 0.12).mean()                                   # share of screen that is not near-black
    gy, gx = np.gradient(lum, axis=(1, 2))
    detail = np.sqrt(gx ** 2 + gy ** 2).mean()                     # visual busyness
    t, s = scene_scores(path)
    cuts = []
    for i in range(1, len(s)):
        if s[i] >= 0.25 and (not cuts or t[i] - cuts[-1] > 0.2): cuts.append(t[i])
    b = [0] + cuts + [t[-1]]
    L = np.diff(b)
    mv = s[s < 0.25]
    motion = [(mv < 0.003).mean(), ((mv >= 0.003) & (mv < 0.02)).mean(), (mv >= 0.02).mean()]
    a = audio(path)
    rms = np.sqrt((a[: len(a) // 11025 * 11025].reshape(-1, 11025) ** 2).mean(1))
    db = 20 * np.log10(np.percentile(rms, [5, 50]) + 1e-9)
    # sharp low-frequency hits (booms/thuds/drops): low band jumps >9 dB over the previous 0.2 s
    n = 1024; hop = 512; sr = 22050
    fr = np.lib.stride_tricks.sliding_window_view(a, n)[::hop] * np.hanning(n)
    X = np.abs(np.fft.rfft(fr, axis=1)); f = np.fft.rfftfreq(n, 1 / sr)
    low = 20 * np.log10(X[:, (f > 30) & (f < 160)].sum(1) + 1e-6)
    k = int(0.2 * sr / hop); hits = []; last = -99
    for i in range(k, len(low)):
        if low[i] - low[i - k:i].mean() > 9 and i - last > int(0.35 * sr / hop):
            hits.append(i); last = i
    hits_min = len(hits) / (len(a) / sr) * 60
    lufs = float(subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('I:')[-1].split('LUFS')[0])
    return dict(lufs=lufs, hits_min=hits_min, dur=t[-1], first_cut=cuts[0] if cuts else t[-1], shot_mean=L.mean(), shot_median=float(np.median(L)), cuts_min=len(cuts) / t[-1] * 60,
                sat=sat, val=val, warm=warm, filled=filled, detail=detail, still=motion[0], moving=motion[1], fast=motion[2],
                bed_gap_db=db[1] - db[0], first_sat=np.array([colorsys.rgb_to_hsv(*p)[1] for p in F[0, ::3, ::3].reshape(-1, 3)]).mean())


R, O = measure(ref), measure(ours)


def closeness(r, o, tol):
    """10 when equal, -1 per `tol` of absolute difference, floor 1."""
    return max(1.0, round(10 - abs(o - r) / tol, 1))


import re
src = open(sfx_path).read()
names = re.findall(r"\['([a-z_]+)',", src)
nticks = sum(int(n) for n in re.findall(r"ticks\([^;]*?,\s*(\d+)(?:,\s*[\d.]+)?\)", src))
hits = [n for n in names if not n.startswith('amb')]
sfx_min = (len(hits) + nticks) / O['dur'] * 60
kinds = len(set(names) | ({'tick'} if nticks else set()))

rows = [
    ('Hook: first cut timing', f"{R['first_cut']:.1f}s", f"{O['first_cut']:.1f}s", closeness(R['first_cut'], O['first_cut'], 0.6)),
    ('Hook: first-frame saturation', f"{R['first_sat']:.2f}", f"{O['first_sat']:.2f}", closeness(R['first_sat'], O['first_sat'], 0.05)),
    ('Shot length (mean)', f"{R['shot_mean']:.2f}s", f"{O['shot_mean']:.2f}s", closeness(R['shot_mean'], O['shot_mean'], 0.25)),
    ('Cuts per minute', f"{R['cuts_min']:.1f}", f"{O['cuts_min']:.1f}", closeness(R['cuts_min'], O['cuts_min'], 1.2)),
    ('Camera motion: slow drift share', f"{R['still']:.0%}", f"{O['still']:.0%}", closeness(R['still'], O['still'], 0.04)),
    ('Camera motion: fast moves share', f"{R['fast']:.1%}", f"{O['fast']:.1%}", closeness(R['fast'], O['fast'], 0.008)),
    ('Saturation (avg)', f"{R['sat']:.2f}", f"{O['sat']:.2f}", closeness(R['sat'], O['sat'], 0.03)),
    ('Brightness (avg)', f"{R['val']:.2f}", f"{O['val']:.2f}", closeness(R['val'], O['val'], 0.03)),
    ('Warm-color share', f"{R['warm']:.0%}", f"{O['warm']:.0%}", closeness(R['warm'], O['warm'], 0.04)),
    ('Whole screen used (non-black area)', f"{R['filled']:.0%}", f"{O['filled']:.0%}", closeness(R['filled'], O['filled'], 0.03)),
    ('Visual detail / busyness', f"{R['detail']:.3f}", f"{O['detail']:.3f}", closeness(R['detail'], O['detail'], R['detail'] * 0.07)),
    ('Sound hits per minute (booms/thuds)', f"{R['hits_min']:.1f}", f"{O['hits_min']:.1f}", closeness(R['hits_min'], O['hits_min'], max(1.0, R['hits_min'] * 0.1))),
    ('Loudness (integrated LUFS)', f"{R['lufs']:.1f}", f"{O['lufs']:.1f}", closeness(R['lufs'], O['lufs'], 0.5)),
    ('Music bed under voice (p50-p5 dB)', f"{R['bed_gap_db']:.1f}", f"{O['bed_gap_db']:.1f}", closeness(R['bed_gap_db'], O['bed_gap_db'], 1.0)),
]
print(f"{'factor':38s} {'reference':>10s} {'ours':>10s}  score")
for name, r, o, s in rows:
    print(f"{name:38s} {r:>10s} {o:>10s}  {s:4.1f}")
print(f"\nSFX hits/min (ours): {sfx_min:.1f}; distinct sound types: {kinds}")
json.dump({'ref': R, 'ours': O, 'rows': rows}, open(ours.replace('.mp4', '_score.json'), 'w'), indent=1, default=float)
