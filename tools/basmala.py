# Does the surah file start with the basmala? Compare its opening with the reciter's own basmala (DTW on MFCC).
import json, subprocess, numpy as np, librosa, urllib.request
T = json.load(open("tools/sobhi-timing.json"))
UA = {"User-Agent": "Mozilla/5.0"}
def head(s, sec):
    u = f"https://cdn.mp3quran.net/audio/islam-sobhi/r1/{s:03d}.mp3"
    b = urllib.request.urlopen(urllib.request.Request(u, headers={**UA, "Range": f"bytes=0-{int(sec*16000)+80000}"}), timeout=60).read()
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-t", str(sec), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], input=b, capture_output=True).stdout
    return np.frombuffer(p, dtype=np.float32)
def mf(y): return librosa.feature.mfcc(y=y, sr=16000, n_mfcc=20)
def dist(a, b):
    D, wp = librosa.sequence.dtw(X=mf(a), Y=mf(b), metric="cosine", subseq=True)
    return float(D[-1].min() / mf(a).shape[1])
refs = {}
for s in (2, 36, 18):
    b0 = [x for x in T[str(s)] if x[0] == 0][0]
    refs[s] = head(s, b0[2] / 1000)
print("REF_LEN", {s: round(len(v) / 16000, 1) for s, v in refs.items()})
print("REF_X", round(dist(refs[2], refs[36]), 3), round(dist(refs[36], refs[18]), 3))
for s in (2, 36, 18, 26, 114):  # known: ayah 2 start (not basmala) as negative control
    a2 = [x for x in T[str(s)] if x[0] == 2][0]
    y = head(s, a2[2] / 1000)[int(a2[1] * 16):]
    print("NEG", s, round(min(dist(r, y) for r in refs.values()), 3))
for k, v in T.items():
    s = int(k)
    if s in (1, 9) or v[0][0] == 0: continue
    a1 = v[0]
    y = head(s, max(a1[2], 1000) / 1000 + 1)
    print("CHECK", s, "ayah1_ms", a1[2] - a1[1], "cost", round(min(dist(r, y) for r in refs.values()), 3))
