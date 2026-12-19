import { Router } from "express";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SOBHI_TIMING } from "../data/sobhi-timing.js";
import { AZAZI, MUAIQLY_TEACH, SWAID_TEACH } from "../data/teach-timing.js";
/**
 * Per-ayah audio for reciters published as one file per surah (with ayah timings), so the app and the
 * website play them exactly like the per-ayah reciters (offline download, repeat, gapless next ayah).
 *
 *   GET /api/v1/quran/audio/islam-sobhi/{surah}/{ayah}.mp3   (ayah 0 = the basmala, where recorded apart)
 *
 * A constant-bitrate surah file: an ayah's bytes are found from its times, only that byte range is fetched
 * from the source, cut on MP3 frame boundaries. A variable-bitrate file: the surah is read once to index
 * where every frame starts (kept in memory and on disk), then the same exact range fetch. Either way the
 * ayah is sent back with Range support (Safari / iPhone players need it); responses are immutable.
 */
export const quranAudioRouter = Router();
const SOURCES = {
    "islam-sobhi": { base: "https://cdn.mp3quran.net/audio/islam-sobhi/r1/", timing: SOBHI_TIMING, kbps: 128, rate: 44100 },
    // Teaching mushaf (kids mode): Al-Azazi with children repeating, Al-Muaiqly, Ayman Swaid.
    "azazi-kids": { base: "https://cdn.mp3quran.net/audio/husayni-azazi/r1/", timing: AZAZI, kbps: 0, rate: 44100 },
    "muaiqly-teach": { base: "https://cdn.mp3quran.net/audio/maher-muaiqly/r2/", timing: MUAIQLY_TEACH, kbps: 0, rate: 44100 },
    "swaid-teach": { base: "https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/", timing: SWAID_TEACH, kbps: 0, rate: 48000 },
};
const UA = { "User-Agent": "TilawaSpace/1.0 (+https://tilawaspace.com)" };
const FETCH_TIMEOUT = 20_000;
/** Where the audio starts in each surah file (after its ID3 tag). */
const audioStart = new Map();
/** A few recent ayahs kept in memory (the next ayah is usually asked for right away by the player). */
const recent = new Map();
const RECENT_MAX = 40;
async function fetchRange(url, from, to) {
    const res = await fetch(url, { headers: { ...UA, Range: `bytes=${from}-${to}` }, signal: AbortSignal.timeout(FETCH_TIMEOUT) });
    if (res.status !== 206 && res.status !== 200)
        throw new Error(`source ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    // A server that ignores Range sends the whole file: keep the asked part only.
    return res.status === 200 ? buf.subarray(from, to + 1) : buf;
}
async function startOf(url) {
    const known = audioStart.get(url);
    if (known !== undefined)
        return known;
    const h = await fetchRange(url, 0, 9);
    const start = h.subarray(0, 3).toString("latin1") === "ID3" ? 10 + (((h[6] & 0x7f) << 21) | ((h[7] & 0x7f) << 14) | ((h[8] & 0x7f) << 7) | (h[9] & 0x7f)) : 0;
    audioStart.set(url, start);
    return start;
}
const BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const RATES = [44100, 48000, 32000];
/** Length of the MPEG-1 Layer III frame starting at [i], or 0 when there is no valid frame header there. */
function frameLength(b, i) {
    if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xfe) !== 0xfa)
        return 0;
    const bi = b[i + 2] >> 4;
    const si = (b[i + 2] >> 2) & 3;
    if (bi === 0 || bi === 15 || si === 3)
        return 0;
    return Math.floor((144000 * BITRATES[bi]) / RATES[si]) + ((b[i + 2] >> 1) & 1);
}
/** The first offset from which three frames follow one another (a real frame, not a stray 0xFF byte). */
function firstFrame(b, from = 0) {
    for (let i = from; i < Math.min(b.length - 4, from + 4000); i++) {
        const a = frameLength(b, i);
        if (!a)
            continue;
        const c = frameLength(b, i + a);
        if (c && frameLength(b, i + a + c))
            return i;
    }
    return -1;
}
/** Cut whole frames only: drop a partial frame at the end. */
function wholeFrames(b) {
    let i = 0;
    while (i < b.length) {
        const n = frameLength(b, i);
        if (!n || i + n > b.length)
            break;
        i += n;
    }
    return b.subarray(0, i);
}
/* ---------- Variable bitrate: where each frame starts ---------- */
/**
 * A surah file's index: [its sample rate, the byte offset of every audio frame (the Xing/Info header frame
 * left out), the end of the last frame]. The rate is read from the file: one reciter's files can differ.
 */
const indexes = new Map();
const INDEX_MAX = 24;
const indexDir = path.join(os.tmpdir(), "tilawa-mp3-index");
function isInfoFrame(b, i, n) {
    const head = b.subarray(i + 4, Math.min(i + n, i + 64)).toString("latin1");
    return head.includes("Xing") || head.includes("Info") || head.includes("VBRI");
}
/** Reads the whole file once (streamed, never held in memory) and notes where each frame starts. */
async function buildIndex(url) {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(180_000) });
    if (!res.ok || !res.body)
        throw new Error(`source ${res.status}`);
    const offs = [];
    let buf = Buffer.alloc(0);
    let base = 0; // absolute offset of buf[0]
    let skip = 0; // bytes still to skip (the ID3 tag, or the rest of a frame)
    let first = true;
    let synced = false;
    let lastEnd = 0;
    let rate = 0;
    const reader = res.body.getReader();
    for (;;) {
        const { done, value } = await reader.read();
        if (done)
            break;
        let chunk = Buffer.from(value);
        if (skip) {
            const k = Math.min(skip, chunk.length);
            skip -= k;
            base += k;
            chunk = chunk.subarray(k);
            if (!chunk.length)
                continue;
        }
        buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
        let i = 0;
        if (first) {
            if (buf.length < 10)
                continue;
            first = false;
            if (buf.subarray(0, 3).toString("latin1") === "ID3") {
                const tag = 10 + (((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f));
                if (tag > buf.length) {
                    skip = tag - buf.length;
                    base += buf.length;
                    buf = Buffer.alloc(0);
                    continue;
                }
                i = tag;
            }
        }
        while (i + 4 <= buf.length) {
            const n = frameLength(buf, i);
            // Out of sync (junk between frames): find the next run of real frames.
            if (!n || (!synced && i + n + 4 <= buf.length && !frameLength(buf, i + n))) {
                if (i + n + 4 > buf.length && n)
                    break; // can't check the next header yet
                synced = false;
                i++;
                continue;
            }
            synced = true;
            if (!offs.length)
                rate = RATES[(buf[i + 2] >> 2) & 3];
            if (offs.length || !isInfoFrame(buf, i, n)) {
                offs.push(base + i);
                lastEnd = base + i + n;
            }
            i += n;
        }
        if (i > buf.length) {
            skip = i - buf.length;
            base += buf.length;
            buf = Buffer.alloc(0);
        }
        else {
            base += i;
            buf = buf.subarray(i);
        }
    }
    if (offs.length < 10)
        throw new Error("no MP3 frames in the source");
    // A cut-off last frame is left out; the index ends with where the last whole frame ends.
    let end = lastEnd;
    if (skip > 0)
        end = offs.pop();
    offs.push(end);
    return Uint32Array.from([rate, ...offs]);
}
function frameIndex(id, surah, url) {
    const key = `${id}-${surah}`;
    // (v2: the index starts with the sample rate)
    const known = indexes.get(key);
    if (known) {
        indexes.delete(key);
        indexes.set(key, known);
        return known;
    }
    const file = path.join(indexDir, `${key}.v2.bin`);
    const p = (async () => {
        try {
            const b = await fs.promises.readFile(file);
            return new Uint32Array(b.buffer, b.byteOffset, b.length / 4).slice();
        }
        catch { /* not indexed yet */ }
        const idx = await buildIndex(url);
        fs.promises.mkdir(indexDir, { recursive: true })
            .then(() => fs.promises.writeFile(file, Buffer.from(idx.buffer, idx.byteOffset, idx.byteLength)))
            .catch(() => { });
        return idx;
    })();
    p.catch(() => indexes.delete(key));
    indexes.set(key, p);
    if (indexes.size > INDEX_MAX)
        indexes.delete(indexes.keys().next().value);
    return p;
}
async function ayahAudio(id, src, surah, ayah) {
    const t = src.timing[surah];
    if (!t)
        return null;
    const [basmala, lastEnd, starts] = t;
    let from;
    let to;
    if (ayah === 0) {
        if (basmala < 0)
            return null;
        from = basmala;
        to = starts[0];
    }
    else {
        if (ayah < 1 || ayah > starts.length)
            return null;
        from = starts[ayah - 1];
        // Up to the start of the next ayah (keeps the reciter's natural pause), the last one a little after its end.
        to = ayah < starts.length ? starts[ayah] : lastEnd + 400;
    }
    const key = `${id}/${surah}/${ayah}`;
    const hit = recent.get(key);
    if (hit)
        return hit;
    const url = `${src.base}${String(surah).padStart(3, "0")}.mp3`;
    const frameMs = (1152 * 1000) / src.rate;
    if (!src.kbps) {
        const idx = await frameIndex(id, surah, url);
        const ms = (1152 * 1000) / idx[0];
        const offs = idx.subarray(1);
        const frames = offs.length - 1;
        const f0 = Math.min(Math.floor(from / ms), frames - 1);
        const f1 = Math.min(Math.max(Math.ceil(to / ms), f0 + 1), frames);
        const out = await fetchRange(url, offs[f0], offs[f1] - 1);
        if (out.length < 1000)
            throw new Error("ayah too short");
        remember(key, out);
        return out;
    }
    const start = await startOf(url);
    const frameBytes = (src.kbps * 1000 * 1152) / 8 / src.rate;
    const f0 = Math.floor(from / frameMs);
    const f1 = Math.ceil(to / frameMs);
    const margin = 2048;
    const b0 = Math.max(start, start + Math.round(f0 * frameBytes) - margin);
    const b1 = start + Math.round(f1 * frameBytes) + margin;
    const raw = await fetchRange(url, b0, b1);
    // The frame nearest the computed position (within the margin): constant bitrate keeps it within a few bytes.
    const want = start + Math.round(f0 * frameBytes) - b0;
    let i = firstFrame(raw, Math.max(0, want - 8));
    if (i < 0)
        i = firstFrame(raw, 0);
    if (i < 0)
        throw new Error("no MP3 frames in the source range");
    const end = Math.min(raw.length, i + Math.round((f1 - f0) * frameBytes) + 4);
    const out = wholeFrames(raw.subarray(i, end));
    if (out.length < 1000)
        throw new Error("ayah too short");
    remember(key, out);
    return out;
}
/* ---------- A run of ayahs as one continuous file (no gap between them) ---------- */
/** The start (ms) of [ayah] in the surah file (0 = the basmala), or null when it isn't recorded. */
function ayahStart(t, ayah) {
    if (ayah === 0)
        return t[0] >= 0 ? t[0] : null;
    return ayah >= 1 && ayah <= t[2].length ? t[2][ayah - 1] : null;
}
/** Total size of [url] (from a 1-byte range request), cached. */
const sizes = new Map();
async function sizeOf(url) {
    const known = sizes.get(url);
    if (known)
        return known;
    const res = await fetch(url, { headers: { ...UA, Range: "bytes=0-0" }, signal: AbortSignal.timeout(FETCH_TIMEOUT) });
    const total = Number(/\/(\d+)$/.exec(res.headers.get("content-range") ?? "")?.[1] ?? res.headers.get("content-length") ?? 0);
    await res.body?.cancel().catch(() => { });
    if (!total)
        throw new Error("source size unknown");
    sizes.set(url, total);
    return total;
}
/**
 * Where ayahs [a..b] of [surah] lie in the surah file: whole MP3 frames from the first one's start to the
 * next ayah's start (the last ayah of the surah: a little after its end), and the time of the first frame.
 */
async function spanOf(id, src, surah, a, b) {
    const t = src.timing[surah];
    if (!t || b < Math.max(a, 1) || b > t[2].length)
        return null;
    const fromMs = ayahStart(t, a);
    if (fromMs === null)
        return null;
    const toMs = b < t[2].length ? t[2][b] : t[1] + 400;
    const url = `${src.base}${String(surah).padStart(3, "0")}.mp3`;
    if (!src.kbps) {
        const idx = await frameIndex(id, surah, url);
        const ms = (1152 * 1000) / idx[0];
        const offs = idx.subarray(1);
        const frames = offs.length - 1;
        const f0 = Math.min(Math.floor(fromMs / ms), frames - 1);
        const f1 = Math.min(Math.max(Math.ceil(toMs / ms), f0 + 1), frames);
        return { url, from: offs[f0], to: offs[f1], size: offs[f1] - offs[f0], t0: f0 * ms };
    }
    const start = await startOf(url);
    const total = await sizeOf(url);
    const frameMs = (1152 * 1000) / src.rate;
    const frameBytes = (src.kbps * 1000 * 1152) / 8 / src.rate;
    const f0 = Math.floor(fromMs / frameMs);
    const f1 = Math.ceil(toMs / frameMs);
    const guess = start + Math.round(f0 * frameBytes);
    const b0 = Math.max(start, guess - 2048);
    const raw = await fetchRange(url, b0, guess + 2048 + 4000);
    let i = firstFrame(raw, Math.max(0, guess - b0 - 8));
    if (i < 0)
        i = firstFrame(raw, 0);
    if (i < 0)
        throw new Error("no MP3 frames in the source range");
    const from = b0 + i;
    const to = Math.min(total, from + Math.round((f1 - f0) * frameBytes));
    return { url, from, to, size: to - from, t0: f0 * frameMs };
}
/**
 * GET /quran/audio/{reciter}/{surah}/{a}-{b}.mp3 — ayahs a..b (a = 0 starts with the basmala) as one file,
 * streamed from the source (Range requests map onto the source's bytes), so they play without a break.
 * GET /quran/audio/{reciter}/{surah}/{a}-{b}.json — when each ayah starts in that file: {starts: [ms…]}.
 */
quranAudioRouter.get(/^\/quran\/audio\/([\w-]+)\/(\d+)\/(\d+)-(\d+)\.(mp3|json)$/, async (req, res) => {
    const [id, s, a, b, kind] = [req.params[0], Number(req.params[1]), Number(req.params[2]), Number(req.params[3]), req.params[4]];
    const src = SOURCES[id];
    try {
        const span = src ? await spanOf(id, src, s, a, b) : null;
        if (!span) {
            res.status(404).json({ error: { code: "NOT_FOUND", message: "Not found" } });
            return;
        }
        res.set({ "Cache-Control": "public, max-age=31536000, immutable", "Access-Control-Allow-Origin": "*" });
        if (kind === "json") {
            const t = src.timing[s];
            const starts = [];
            for (let k = a; k <= b; k++)
                starts.push(Math.max(0, Math.round((ayahStart(t, k) ?? 0) - span.t0)));
            res.json({ starts });
            return;
        }
        let x = 0;
        let y = span.size - 1;
        const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""));
        if (m && (m[1] || m[2])) {
            x = m[1] ? Number(m[1]) : span.size - Number(m[2]);
            y = m[1] && m[2] ? Math.min(Number(m[2]), span.size - 1) : span.size - 1;
            x = Math.max(0, x);
            if (x > y) {
                res.status(416).set("Content-Range", `bytes */${span.size}`).end();
                return;
            }
            res.status(206).set("Content-Range", `bytes ${x}-${y}/${span.size}`);
        }
        res.set({ "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Content-Length": String(y - x + 1) });
        if (req.method === "HEAD") {
            res.end();
            return;
        }
        const up = await fetch(span.url, { headers: { ...UA, Range: `bytes=${span.from + x}-${span.from + y}` }, signal: AbortSignal.timeout(600_000) });
        if ((up.status !== 206 && up.status !== 200) || !up.body)
            throw new Error(`source ${up.status}`);
        const reader = up.body.getReader();
        let sent = 0;
        // A source that ignores Range sends the whole file: skip to the part asked for.
        let skip = up.status === 200 ? span.from + x : 0;
        const want = y - x + 1;
        req.on("close", () => { reader.cancel().catch(() => { }); });
        while (sent < want) {
            const { done, value } = await reader.read();
            if (done)
                break;
            let chunk = Buffer.from(value);
            if (skip) {
                const k = Math.min(skip, chunk.length);
                skip -= k;
                chunk = chunk.subarray(k);
            }
            if (!chunk.length)
                continue;
            if (sent + chunk.length > want)
                chunk = chunk.subarray(0, want - sent);
            sent += chunk.length;
            if (!res.write(chunk))
                await new Promise((r) => res.once("drain", r));
        }
        reader.cancel().catch(() => { });
        res.end();
    }
    catch (e) {
        if (res.headersSent) {
            res.destroy();
            return;
        }
        res.set("Cache-Control", "no-store").status(502).json({ error: { code: "AUDIO_SOURCE", message: e.message } });
    }
});
function remember(key, out) {
    recent.set(key, out);
    if (recent.size > RECENT_MAX)
        recent.delete(recent.keys().next().value);
}
function send(req, res, body) {
    res.set({
        "Content-Type": "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
    });
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""));
    if (m && (m[1] || m[2])) {
        let a = m[1] ? Number(m[1]) : body.length - Number(m[2]);
        let b = m[1] && m[2] ? Number(m[2]) : body.length - 1;
        a = Math.max(0, a);
        b = Math.min(b, body.length - 1);
        if (a > b) {
            res.status(416).set("Content-Range", `bytes */${body.length}`).end();
            return;
        }
        res.status(206).set({ "Content-Range": `bytes ${a}-${b}/${body.length}`, "Content-Length": String(b - a + 1) });
        if (req.method === "HEAD") {
            res.end();
            return;
        }
        res.end(body.subarray(a, b + 1));
        return;
    }
    res.set("Content-Length", String(body.length));
    if (req.method === "HEAD") {
        res.end();
        return;
    }
    res.end(body);
}
quranAudioRouter.get("/quran/audio/:reciter/:surah/:ayah.mp3", async (req, res) => {
    const src = SOURCES[req.params.reciter];
    const surah = Number(req.params.surah);
    const ayah = Number(req.params.ayah);
    if (!src || !Number.isInteger(surah) || !Number.isInteger(ayah)) {
        res.status(404).json({ error: { code: "NOT_FOUND", message: "Not found" } });
        return;
    }
    try {
        const body = await ayahAudio(req.params.reciter, src, surah, ayah);
        if (!body) {
            res.status(404).json({ error: { code: "NOT_FOUND", message: "This surah isn't recorded by this reciter" } });
            return;
        }
        send(req, res, body);
    }
    catch (e) {
        res.set("Cache-Control", "no-store").status(502).json({ error: { code: "AUDIO_SOURCE", message: e.message } });
    }
});
/** For tests: point a reciter at another source (a local server). */
export const __testing = { SOURCES, recent, audioStart, indexes, indexDir };
/** The surahs each reciter recorded (for the reader to say when a surah isn't available). */
export const RECITER_SURAHS = Object.fromEntries(Object.entries(SOURCES).map(([id, s]) => [id, Object.keys(s.timing).map(Number)]));
//# sourceMappingURL=quran-audio.js.map