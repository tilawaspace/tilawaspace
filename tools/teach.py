import json, re, urllib.request
UA = {"User-Agent": "Mozilla/5.0"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
html = get("https://everyayah.com/recitations_ayat.html").decode("utf-8", "ignore")
folders = sorted(set(re.findall(r'data/([A-Za-z0-9_\-]+)/', html)))
print("EVERYAYAH", len(folders))
for f in folders:
    if re.search(r"teach|muallim|kid|child|learn|tafheem|taleem", f, re.I): print("TEACH", f)
d = json.loads(get("https://mp3quran.net/api/v3/reciters?language=ar"))
for r in d["reciters"]:
    for m in r["moshaf"]:
        if re.search("معلم|أطفال|الاطفال|تعليم", m["name"]):
            print("MP3Q", r["id"], r["name"], "|", m["id"], m["name"], m["surah_total"], m["server"])
reads = json.loads(get("https://mp3quran.net/api/v3/ayat_timing/reads"))
print("TIMING_READS", [(x.get("id"), x.get("name")) for x in reads][:200])
