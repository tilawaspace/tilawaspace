import { afterAll, beforeAll, describe, expect, it } from "vitest";
import http from "node:http";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { api } from "./helpers.js";
import { __testing } from "../src/modules/quran-audio.js";

/**
 * A 30 s surah file like the real ones (128 kbps CBR MP3 with an ID3 tag and cover), made with ffmpeg,
 * served by a local server that honours Range; three "ayahs" of 10 s with different tones.
 */
let server: http.Server;
let fileCbr: Buffer;
/** The same surah as variable-bitrate MP3 at 48 kHz (like Ayman Swaid's teaching recordings). */
let vbr: Buffer;
const haveFfmpeg = (() => { try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); return true; } catch { return false; } })();
/** Decoded mono samples at 8 kHz. */
const pcm = (b: Buffer) => {
  const p = path.join(os.tmpdir(), `qa-${process.pid}-${Math.random().toString(36).slice(2)}.mp3`);
  fs.writeFileSync(p, b);
  try {
    // Decoding errors would show on stderr; the decoded length tells the duration.
    const out = execFileSync("ffmpeg", ["-v", "error", "-i", p, "-f", "s16le", "-ac", "1", "-ar", "8000", "-"], { maxBuffer: 64 << 20 });
    return new Int16Array(out.buffer, out.byteOffset, out.length / 2);
  } finally { fs.unlinkSync(p); }
};

const dur = (b: Buffer) => pcm(b).length / 8000;
/** Tone frequency (Hz) between [from] and [to] seconds, from zero crossings. */
const tone = (x: Int16Array, from: number, to: number) => {
  let z = 0;
  for (let i = Math.floor(from * 8000) + 1; i < Math.floor(to * 8000); i++) if ((x[i - 1] < 0) !== (x[i] < 0)) z++;
  return z / 2 / (to - from);
};

beforeAll(async () => {
  if (!haveFfmpeg) return;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "qa-"));
  const p = path.join(dir, "007.mp3");
  execFileSync("ffmpeg", ["-v", "error", "-y",
    "-f", "lavfi", "-i", "sine=f=300:d=10", "-f", "lavfi", "-i", "sine=f=600:d=10", "-f", "lavfi", "-i", "sine=f=900:d=10",
    "-filter_complex", "[0][1][2]concat=n=3:v=0:a=1,aformat=channel_layouts=stereo",
    "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", "-metadata", "title=test surah", "-id3v2_version", "3", p]);
  fileCbr = fs.readFileSync(p);
  const pv = path.join(dir, "vbr.mp3");
  execFileSync("ffmpeg", ["-v", "error", "-y",
    "-f", "lavfi", "-i", "sine=f=300:d=10", "-f", "lavfi", "-i", "anoisesrc=d=10:a=0.3", "-f", "lavfi", "-i", "sine=f=900:d=10",
    "-filter_complex", "[1]lowpass=f=600,highpass=f=600[n];[0][n][2]concat=n=3:v=0:a=1,aformat=channel_layouts=stereo",
    "-c:a", "libmp3lame", "-q:a", "2", "-ar", "48000", "-id3v2_version", "3", pv]);
  vbr = fs.readFileSync(pv);
  fs.rmSync(path.join(__testing.indexDir, "test-vbr-7.v2.bin"), { force: true });
  __testing.indexes.delete("test-vbr-7");
  server = http.createServer((req, res) => {
    const file = req.url?.startsWith("/vbr/") ? vbr : fileCbr;
    const m = /bytes=(\d+)-(\d+)/.exec(req.headers.range ?? "");
    if (!m) { res.writeHead(200, { "Content-Length": file.length }); res.end(file); return; }
    const a = Number(m[1]); const b = Math.min(Number(m[2]), file.length - 1);
    res.writeHead(206, { "Content-Range": `bytes ${a}-${b}/${file.length}`, "Content-Length": b - a + 1 });
    res.end(file.subarray(a, b + 1));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;
  __testing.SOURCES["test-reciter"] = { base: `http://127.0.0.1:${port}/`, kbps: 128, rate: 44100, timing: { 7: [-1, 29900, [0, 10000, 20000]] } };
  __testing.SOURCES["test-vbr"] = { base: `http://127.0.0.1:${port}/vbr/`, kbps: 0, rate: 44100 /* wrong on purpose: the file says 48 kHz */, timing: { 7: [-1, 29900, [0, 10000, 20000]] } };
});
afterAll(() => { server?.close(); delete __testing.SOURCES["test-reciter"]; delete __testing.SOURCES["test-vbr"]; });

describe.skipIf(!haveFfmpeg)("Per-ayah audio cut from a surah recording", () => {
  it("serves each ayah as a playable MP3 of the right length", async () => {
    for (const [ayah, expected, hz] of [[1, 10, 300], [2, 10, 600], [3, 10.05, 900]] as const) {
      const r = await api().get(`/api/v1/quran/audio/test-reciter/7/${ayah}.mp3`).buffer(true).parse((res, cb) => {
        const chunks: Buffer[] = []; res.on("data", (c: Buffer) => chunks.push(c)); res.on("end", () => cb(null, Buffer.concat(chunks)));
      });
      expect(r.status).toBe(200);
      expect(r.headers["content-type"]).toBe("audio/mpeg");
      expect(r.headers["cache-control"]).toContain("immutable");
      const body = r.body as Buffer;
      expect(body[0]).toBe(0xff); // starts on an MP3 frame, not inside the ID3 tag
      expect(Math.abs(dur(body) - expected)).toBeLessThan(0.15);
      // The cut starts and ends inside this ayah: its own tone right after the start and just before the end.
      const x = pcm(body); const d = x.length / 8000;
      expect(Math.abs(tone(x, 0.1, 0.4) - hz)).toBeLessThan(25);
      expect(Math.abs(tone(x, d - 0.4, d - 0.15) - hz)).toBeLessThan(25);
    }
  });

  it("cuts a variable-bitrate recording on the right frames", async () => {
    // Middle ayah is noise (big frames), the others tones (small frames): byte maths alone would miss.
    const bitrates = new Set<number>();
    for (let i = 0; i + 4 < vbr.length; i++) if (vbr[i] === 0xff && (vbr[i + 1] & 0xfe) === 0xfa) bitrates.add(vbr[i + 2] >> 4);
    expect(bitrates.size).toBeGreaterThan(2);
    for (const [ayah, expected, hz] of [[1, 10, 300], [3, 10.05, 900]] as const) {
      const r = await api().get(`/api/v1/quran/audio/test-vbr/7/${ayah}.mp3`).buffer(true).parse((res, cb) => {
        const chunks: Buffer[] = []; res.on("data", (c: Buffer) => chunks.push(c)); res.on("end", () => cb(null, Buffer.concat(chunks)));
      });
      expect(r.status).toBe(200);
      const body = r.body as Buffer;
      expect(body[0]).toBe(0xff);
      expect(Math.abs(dur(body) - expected)).toBeLessThan(0.15);
      const x = pcm(body); const d = x.length / 8000;
      expect(Math.abs(tone(x, 0.1, 0.4) - hz)).toBeLessThan(25);
      expect(Math.abs(tone(x, d - 0.4, d - 0.15) - hz)).toBeLessThan(25);
    }
    const mid = await api().get("/api/v1/quran/audio/test-vbr/7/2.mp3").buffer(true).parse((res, cb) => {
      const chunks: Buffer[] = []; res.on("data", (c: Buffer) => chunks.push(c)); res.on("end", () => cb(null, Buffer.concat(chunks)));
    });
    expect(Math.abs(dur(mid.body as Buffer) - 10)).toBeLessThan(0.15);
    // The index was kept on disk for the next time (and after a restart).
    expect(fs.existsSync(path.join(__testing.indexDir, "test-vbr-7.v2.bin"))).toBe(true);
  });

  it("answers Range requests (Safari / iPhone players)", async () => {
    const full = await api().get("/api/v1/quran/audio/test-reciter/7/2.mp3");
    const len = Number(full.headers["content-length"]);
    const r = await api().get("/api/v1/quran/audio/test-reciter/7/2.mp3").set("Range", "bytes=0-1");
    expect(r.status).toBe(206);
    expect(r.headers["content-range"]).toBe(`bytes 0-1/${len}`);
    expect(r.headers["content-length"]).toBe("2");
  });

  it("serves a run of ayahs as one continuous file, with when each ayah starts", async () => {
    const bin = (url: string, range?: string) => {
      const q = api().get(url);
      if (range) q.set("Range", range);
      return q.buffer(true).parse((res, cb) => {
        const chunks: Buffer[] = []; res.on("data", (c: Buffer) => chunks.push(c)); res.on("end", () => cb(null, Buffer.concat(chunks)));
      });
    };
    for (const id of ["test-reciter", "test-vbr"]) {
      const r = await bin(`/api/v1/quran/audio/${id}/7/1-3.mp3`);
      expect(r.status).toBe(200);
      const body = r.body as Buffer;
      expect(body[0]).toBe(0xff);
      expect(Number(r.headers["content-length"])).toBe(body.length);
      const x = pcm(body);
      expect(Math.abs(x.length / 8000 - 30)).toBeLessThan(0.2);
      expect(Math.abs(tone(x, 25, 29) - 900)).toBeLessThan(25);
      const two = pcm((await bin(`/api/v1/quran/audio/${id}/7/2-3.mp3`)).body as Buffer);
      expect(Math.abs(two.length / 8000 - 20)).toBeLessThan(0.2);
      expect(Math.abs(tone(two, 15, 19) - 900)).toBeLessThan(25);
      if (id === "test-reciter") expect(Math.abs(tone(two, 1, 9) - 600)).toBeLessThan(25);
      const j = await api().get(`/api/v1/quran/audio/${id}/7/2-3.json`);
      expect(j.status).toBe(200);
      expect(j.body.starts.length).toBe(2);
      expect(j.body.starts[0]).toBeLessThan(30);
      expect(Math.abs(j.body.starts[1] - 10000)).toBeLessThan(30);
      // Range requests map onto the file.
      const part = await bin(`/api/v1/quran/audio/${id}/7/1-3.mp3`, "bytes=100-199");
      expect(part.status).toBe(206);
      expect(part.headers["content-range"]).toBe(`bytes 100-199/${body.length}`);
      expect(Buffer.compare(part.body as Buffer, body.subarray(100, 200))).toBe(0);
    }
    expect((await api().get("/api/v1/quran/audio/test-reciter/7/0-2.mp3")).status).toBe(404); // no basmala apart
    expect((await api().get("/api/v1/quran/audio/test-reciter/7/2-4.mp3")).status).toBe(404);
    expect((await api().get("/api/v1/quran/audio/nobody/7/1-2.mp3")).status).toBe(404);
  });

  it("404 for a surah or ayah that isn't recorded, and for an unknown reciter", async () => {
    expect((await api().get("/api/v1/quran/audio/test-reciter/8/1.mp3")).status).toBe(404);
    expect((await api().get("/api/v1/quran/audio/test-reciter/7/4.mp3")).status).toBe(404);
    expect((await api().get("/api/v1/quran/audio/test-reciter/7/0.mp3")).status).toBe(404);
    expect((await api().get("/api/v1/quran/audio/nobody/7/1.mp3")).status).toBe(404);
  });
});
