import json, urllib.request, gzip, base64, subprocess
UA = {"User-Agent": "Mozilla/5.0"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
info = json.loads(get("https://mp3quran.net/api/v3/reciters?language=ar"))
out = {}
for r in info["reciters"]:
    for m in r["moshaf"]:
        if m["id"] in (11, 10925, 103):
            sl = [int(x) for x in m["surah_list"].split(",")]
            t = {}
            for s in sl:
                t[s] = [[x["ayah"], x["start_time"], x["end_time"]] for x in json.loads(get(f"https://mp3quran.net/api/v3/ayat_timing?surah={s}&read={m['id']}"))]
            out[m["id"]] = {"server": m["server"], "timing": t}
            for s in (112, sl[0]):
                f = f"/tmp/{m['id']}-{s}.mp3"
                open(f, "wb").write(get(f"{m['server']}{s:03d}.mp3"))
                print("PROBE", m["id"], s, subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration,bit_rate:stream=codec_name,sample_rate,channels,bit_rate", "-of", "compact", f], capture_output=True, text=True).stdout.replace("\n", " "))
                print("FRAMES", m["id"], s, subprocess.run(["python3", "tools/mp3frames.py", f], capture_output=True, text=True).stdout.strip())
print("===TEACH-BEGIN===")
print(base64.b64encode(gzip.compress(json.dumps(out, separators=(",", ":")).encode())).decode())
print("===TEACH-END===")
