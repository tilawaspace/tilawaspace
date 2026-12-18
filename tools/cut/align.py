import sys, subprocess, numpy as np, urllib.request, json
R=8000
def pcm(p): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",p,"-f","s16le","-ac","1","-ar",str(R),"-"],capture_output=True).stdout,dtype=np.int16).astype(np.float32)
cases=json.loads(sys.argv[1]); bases={"azazi-kids":"https://cdn.mp3quran.net/audio/husayni-azazi/r1/","muaiqly-teach":"https://cdn.mp3quran.net/audio/maher-muaiqly/r2/","swaid-teach":"https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/"}
full={}
for id,s,a,exp_from,exp_to in cases:
  k=(id,s)
  if k not in full:
    urllib.request.urlretrieve(f"{bases[id]}{s:03d}.mp3","/tmp/full.mp3"); full[k]=pcm("/tmp/full.mp3")
  F=full[k]
  urllib.request.urlretrieve(f"http://127.0.0.1:4111/quran/audio/{id}/{s}/{a}.mp3","/tmp/cut.mp3"); C=pcm("/tmp/cut.mp3")
  seg=C[R//2:R//2+R]  # 0.5..1.5s of the cut
  lo=max(0,int((exp_from/1000-3)*R)); hi=int((exp_from/1000+3)*R)
  W=F[lo:hi+R*2]; best=-1;bi=0
  c=np.correlate(W,seg,'valid'); n=np.sqrt(np.convolve(W*W,np.ones(len(seg)),'valid'))+1e-6
  bi=int(np.argmax(c/n)); start=(lo+bi)/R-0.5
  print(f"{id} {s}:{a} cut_start={start*1000:.0f}ms expected={exp_from} diff={start*1000-exp_from:+.0f}ms decoded_len={len(C)/R:.2f}s expected_len={(exp_to-exp_from)/1000:.2f}s corr={(c/n).max()/np.sqrt((seg*seg).sum()):.3f}", flush=True)
