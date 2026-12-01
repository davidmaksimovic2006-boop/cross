"""Per-scene saturation/brightness/contrast of our final video vs reference targets, with 1-10 scores.
usage: scene_compare.py ours.mp4 shots.json"""
import sys, json, subprocess, numpy as np
ours, shots_path = sys.argv[1:3]
shots = json.load(open(shots_path)); tgt = json.load(open('scripts/ref_scene_targets.json'))
cuts = [s[0] for s in shots] + [shots[-1][1]]
json.dump(cuts, open('/tmp/claude-0/-home-user-cross/c45f75bb-1f7b-594a-b808-3f4b4fe30595/scratchpad/cuts.json', 'w'))
subprocess.run([sys.executable, '-I', 'scripts/scene_colors.py', ours, 'out/our_shots.json', '/tmp/claude-0/-home-user-cross/c45f75bb-1f7b-594a-b808-3f4b4fe30595/scratchpad/cuts.json'], check=True, capture_output=True)
r = json.load(open('out/our_shots.json'))
agg = {}
for sh, m in zip(shots, r):
    d = m['e'] - m['s']; a = agg.setdefault(sh[3], [0, 0, 0, 0])
    a[0] += m['sat'] * d; a[1] += m['val'] * d; a[2] += m['contrast'] * d; a[3] += d
sc = lambda ref, o, tol: max(1.0, round(10 - abs(o - ref) / tol, 1))
print(f"{'scene':10s} {'sat ref/ours':>13s} {'bright ref/ours':>16s} {'contrast ref/ours':>18s}  score")
rows = []
for cat, (s, v, c, d) in agg.items():
    s, v, c = s / d, v / d, c / d; t = tgt[cat]
    score = round(min(sc(t['sat'], s, 0.03), sc(t['val'], v, 0.03), sc(t['contrast'], c, 0.02)), 1)
    rows.append((cat, score)); print(f"{cat:10s} {t['sat']:5.2f}/{s:5.2f}   {t['val']:7.2f}/{v:5.2f}   {t['contrast']:9.3f}/{c:6.3f}   {score}")
