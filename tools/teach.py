import json, urllib.request, gzip, base64
UA = {"User-Agent": "Mozilla/5.0"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
info = json.loads(get("https://mp3quran.net/api/v3/reciters?language=ar"))
mos = {}
for r in info["reciters"]:
    for m in r["moshaf"]:
        if m["id"] in (11, 10925, 103, 169, 286): mos[m["id"]] = (r["name"], m)
for mid, (name, m) in mos.items():
    sl = [int(x) for x in m["surah_list"].split(",")]
    t = json.loads(get(f"https://mp3quran.net/api/v3/ayat_timing?surah=112&read={mid}") or b"[]") if 112 in sl else []
    t2 = json.loads(get(f"https://mp3quran.net/api/v3/ayat_timing?surah={sl[0]}&read={mid}") or b"[]")
    print("TIMING", mid, name, len(sl), "s112:", t[:5], "first:", sl[0], t2[:3])
    for s in (112, 1):
        if s in sl:
            u = f"{m['server']}{s:03d}.mp3"
            h = urllib.request.urlopen(urllib.request.Request(u, headers={**UA, "Range": "bytes=0-1"}), timeout=60)
            print("FILE", mid, s, h.status, h.headers.get("Content-Range"))
    print("SURAHS", mid, m["surah_list"])
