set -e
cd tools/cut
npx tsx -e 'import express from "express"; import {quranAudioRouter} from "./src/modules/quran-audio.js"; const a=express(); a.use("/",quranAudioRouter); a.listen(4111);' &
sleep 4
python3 - <<'PY' > /tmp/cases.json
import json,re
src=open("src/data/teach-timing.ts").read()
def tim(var):
  block=src.split(f"export const {var}")[1].split("};")[0]
  d={}
  for m in re.finditer(r"\n  (\d+): \[(-?\d+), (\d+), \[([\d,]+)\]\]",block):
    d[int(m[1])]=(int(m[2]),int(m[3]),list(map(int,m[4].split(","))))
  return d
T={"azazi-kids":tim("AZAZI"),"muaiqly-teach":tim("MUAIQLY_TEACH"),"swaid-teach":tim("SWAID_TEACH")}
out=[]
for id,s,a in [("azazi-kids",114,1),("azazi-kids",114,3),("azazi-kids",58,3),("muaiqly-teach",1,2),("muaiqly-teach",1,7),("muaiqly-teach",78,20),("muaiqly-teach",112,2),("swaid-teach",1,4),("swaid-teach",36,40),("swaid-teach",36,82),("swaid-teach",2,255),("swaid-teach",2,280)]:
  b,last,st=T[id][s]; f=st[a-1]; t=st[a] if a<len(st) else last+400
  out.append([id,s,a,f,t])
print(json.dumps(out))
PY
pip install -q numpy
python3 align.py "$(cat /tmp/cases.json)"
