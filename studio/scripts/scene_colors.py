"""Per-shot saturation/brightness/contrast (caption band excluded). usage: scene_colors.py video.mp4 out.json [cuts.json]"""
import sys, json, subprocess, colorsys, numpy as np
path, out = sys.argv[1:3]
def frames(fps=3, w=72, h=86):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'crop=576:690:0:0,fps={fps},scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32) / 255
if len(sys.argv) > 3:
    cuts = json.load(open(sys.argv[3]))
else:
    o = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', "crop=576:690:0:0,select='gte(scene,0)',metadata=print:file=-", '-an', '-f', 'null', '-'], capture_output=True, text=True).stdout
    t, s = [], []
    for l in o.splitlines():
        if 'pts_time' in l: t.append(float(l.split('pts_time:')[1]))
        elif 'scene_score' in l: s.append(float(l.split('=')[1]))
    cuts = [0.0]
    for i in range(1, len(s)):
        if s[i] >= 0.25 and t[i] - cuts[-1] > 0.2: cuts.append(t[i])
    cuts.append(t[-1])
F = frames(); fps = 3
res = []
for a, b in zip(cuts, cuts[1:]):
    seg = F[int(a * fps):max(int(a * fps) + 1, int(b * fps))]
    px = seg[:, ::2, ::2].reshape(-1, 3)
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in px])
    lum = seg.mean(3)
    res.append(dict(s=round(a, 2), e=round(b, 2), sat=round(float(hsv[:, 1].mean()), 3), val=round(float(hsv[:, 2].mean()), 3), contrast=round(float(lum.std()), 3)))
json.dump(res, open(out, 'w'), indent=0)
print(len(res), 'shots')
