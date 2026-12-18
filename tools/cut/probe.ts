import express from "express";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { quranAudioRouter, __testing } from "./src/modules/quran-audio.js";
const app = express(); app.use("/", quranAudioRouter);
const srv = app.listen(4111, async () => {
  const cases: Array<[string, number, number]> = [
    ["azazi-kids", 114, 0], ["azazi-kids", 114, 1], ["azazi-kids", 114, 6], ["azazi-kids", 78, 40], ["azazi-kids", 58, 3],
    ["muaiqly-teach", 1, 1], ["muaiqly-teach", 1, 7], ["muaiqly-teach", 112, 2], ["muaiqly-teach", 78, 20], ["muaiqly-teach", 112, 0],
    ["swaid-teach", 1, 1], ["swaid-teach", 112, 3], ["swaid-teach", 36, 40], ["swaid-teach", 36, 83], ["swaid-teach", 2, 255],
  ];
  for (const [id, s, a] of cases) {
    const t0 = Date.now();
    const r = await fetch(`http://127.0.0.1:4111/quran/audio/${id}/${s}/${a}.mp3`);
    const b = Buffer.from(await r.arrayBuffer());
    const ms = Date.now() - t0;
    let dur = "-", err = "";
    if (r.ok) {
      fs.writeFileSync("/tmp/x.mp3", b);
      try {
        const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "/tmp/x.mp3"]).toString().trim();
        dur = out;
        err = execFileSync("bash", ["-c", "ffmpeg -v error -i /tmp/x.mp3 -f null - 2>&1 | head -3"]).toString().trim();
        // loudness of first/last 0.5s
        const lv = (ss: string) => execFileSync("bash", ["-c", `ffmpeg -v error ${ss} -i /tmp/x.mp3 -t 0.6 -af volumedetect -f null - 2>&1 | grep mean_volume | sed 's/.*: //'`]).toString().trim();
        err += ` start=${lv("")} end=${lv("-sseof -0.6")}`;
      } catch (e) { err = String(e); }
    }
    const t = __testing.SOURCES[id].timing[s];
    const exp = a === 0 ? (t[0] < 0 ? NaN : t[2][0] - t[0]) : ((a < t[2].length ? t[2][a] : t[1] + 400) - t[2][a - 1]);
    console.log(`${id} ${s}:${a} status=${r.status} bytes=${b.length} dur=${dur} expected=${(exp / 1000).toFixed(2)} time=${ms}ms ${err}`);
  }
  srv.close();
});
