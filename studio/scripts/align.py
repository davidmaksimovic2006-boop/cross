"""Force-align the script to the voiceover with PocketSphinx; writes word timings JSON."""
import sys, re, json
from pocketsphinx import Decoder
raw, script, out = sys.argv[1:4]
text = open(script).read()
words = re.findall(r"[A-Za-z']+|\d+", text)
norm = [w.lower().strip("'") for w in words]
d = Decoder(samprate=16000, bestpath=False)
dic = d.get_config()  # ensure all words in dictionary
missing = [w for w in set(norm) if d.lookup_word(w) is None]
print('missing from dict:', missing, file=sys.stderr)
d.set_align_text(' '.join(norm))
d.start_utt()
d.process_raw(open(raw, 'rb').read(), full_utt=True)
d.end_utt()
segs = [(s.word, s.start_frame / 100, (s.end_frame + 1) / 100) for s in d.seg()]
res = [dict(w=w, s=round(a, 2), e=round(b, 2)) for w, a, b in segs if w not in ('<s>', '</s>', '<sil>', '[NOISE]')]
print(len(res), 'aligned of', len(norm), file=sys.stderr)
json.dump(res, open(out, 'w'), indent=0)
