"""Compare our per-scene colors (from stills) to the reference targets. usage: color_check.py stills_dir shots.json"""
import sys, json, glob, os, colorsys, numpy as np
from PIL import Image
d, shots_path = sys.argv[1:3]
shots = json.load(open(shots_path)); tgt = json.load(open('scripts/ref_scene_targets.json'))
acc = {}
for s, e, _, cat in shots:
    fr = [round((s + (e - s) * q) * 30) for q in (0.25, 0.5, 0.75)]
    for f in fr:
        p = os.path.join(d, f'f{f:05d}.jpg')
        if not os.path.exists(p): continue
        im = np.asarray(Image.open(p).convert('RGB').crop((0, 0, 576, 690)).resize((72, 86))).astype(np.float32) / 255
        hsv = np.array([colorsys.rgb_to_hsv(*px) for px in im[::2, ::2].reshape(-1, 3)])
        a = acc.setdefault(cat, [[], [], [], 0])
        a[0].append(hsv[:, 1].mean()); a[1].append(hsv[:, 2].mean()); a[2].append(im.mean(2).std())
print(f"{'scene':10s} {'sat ref/ours':>14s} {'bright ref/ours':>16s} {'contrast ref/ours':>18s}")
for cat, (sa, va, co, _) in acc.items():
    r = tgt.get(cat, {})
    print(f"{cat:10s} {r.get('sat',0):6.2f}/{np.mean(sa):5.2f}   {r.get('val',0):7.2f}/{np.mean(va):5.2f}   {r.get('contrast',0):9.3f}/{np.mean(co):6.3f}")
