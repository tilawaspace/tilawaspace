import json, urllib.request, gzip, base64, sys
UA = {"User-Agent": "Mozilla/5.0"}
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
info = json.loads(get("https://mp3quran.net/api/v3/reciters?language=ar&reciter=253"))
sl = [int(x) for x in info["reciters"][0]["moshaf"][0]["surah_list"].split(",")]
out = {}
for s in sl:
    t = json.loads(get(f"https://mp3quran.net/api/v3/ayat_timing?surah={s}&read=253"))
    out[s] = [[x["ayah"], x["start_time"], x["end_time"]] for x in t]
print("SOBHI_SURAHS", len(sl), "EMPTY", [s for s in sl if not out[s]])
print("SOBHI_SAMPLE", out[1][:3], out[2][:3], out[114][-2:])
print("===SOBHI-BEGIN===")
print(base64.b64encode(gzip.compress(json.dumps(out, separators=(",", ":")).encode())).decode())
print("===SOBHI-END===")
