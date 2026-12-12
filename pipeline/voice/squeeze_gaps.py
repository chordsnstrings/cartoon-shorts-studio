# shorten silences between words longer than MAXG to MAXG; shifts words.json (usage: run in the day dir: python3 squeeze_gaps.py 0.4). For holes after tags, the stubborn run used a whole-take RMS squeeze (see stories/stubborn/NOTES.md).
import json, sys, numpy as np, soundfile as sf
MAXG = float(sys.argv[1]) if len(sys.argv) > 1 else 0.4
y, sr = sf.read('voice/voice.wav'); w = json.load(open('voice/words.json'))
cuts = []
for a, b in zip(w, w[1:]):
    g0, g1 = a['e'] + 0.06, b['s'] - 0.04
    if g1 - g0 <= MAXG: continue
    seg = y[int(g0 * sr):int(g1 * sr)]
    env = np.convolve(np.abs(seg), np.ones(480) / 480, 'same') > 0.004
    d = np.diff(np.concatenate([[1], env.astype(int), [1]]))
    starts, ends = np.flatnonzero(d == -1), np.flatnonzero(d == 1)
    for i, j in zip(starts, ends):
        if (j - i) / sr > MAXG:
            cuts.append((g0 + i / sr + MAXG / 2, (j - i) / sr - MAXG))
keep = np.ones(len(y), bool)
for c0, dd in cuts: keep[int(c0 * sr):int((c0 + dd) * sr)] = False
def sh(t): return round(t - sum(dd for c, dd in cuts if c < t), 3)
for x in w: x['s'], x['e'] = sh(x['s']), sh(x['e'])
sf.write('voice/voice.wav', y[keep], sr, subtype='PCM_16'); json.dump(w, open('voice/words.json', 'w'), indent=0)
print('cuts', [(round(c, 2), round(dd, 2)) for c, dd in cuts], 'len', keep.sum() / sr)
