import { memo, useEffect, useMemo, useRef } from "react";

/**
 * The teaching circle (حلقة) above the ayah, seen from the side: the sheikh (white thobe, bisht, turban) sits
 * facing the children, who sit in two rows facing him (boys in front, girls behind), each with a mushaf open on its stand. It follows the sound: the sheikh glows and his voice
 * waves while he recites; the children glow and theirs wave when it's their turn to repeat. No faces anywhere.
 */
export type HalaqaMode = "idle" | "sheikh" | "kids";

const W = 1200, H = 600;
const halo = (_x: number, _y: number, _r: number, _cls: string) => "";

function scene(): string {
  const arches = [150, 450, 750, 1050].map((x) => `<path d="M${x - 110} 400V170a110 110 0 0 1 220 0v230z" fill="#f2dfbd"/><path d="M${x - 80} 400V190a80 80 0 0 1 160 0v210z" fill="#e8f2ee" opacity=".7"/>`).join("");
  const lamp = (x: number) => `<line x1="${x}" y1="0" x2="${x}" y2="60" stroke="#b08a4a" stroke-width="3"/><path d="M${x - 22} 60h44l-8 32h-28z" fill="#c9a24a"/><circle cx="${x}" cy="86" r="34" fill="#ffe9a8" opacity=".35"/>`;
  // A mushaf open on its stand (رحل), seen from the side, leaning toward the reader on the left.
  const stand = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 0L18-58M26 0L-18-58" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/><path d="M-30-50L10-74L34-54L-6-30z" fill="#f7efd8" stroke="#c9a24a" stroke-width="3"/><path d="M2-70L22-42" stroke="#e0d3b0" stroke-width="2"/></g>`;
  // Waves in front of a face (dir 1 = to the right).
  const voice = (x: number, y: number, s: number, dir: number, cls: string) => `<g class="hq-waves ${cls}" fill="none" stroke="#f0b43a" stroke-width="${6 * s}" stroke-linecap="round">${[1, 2, 3].map((k) => `<path class="r${k}" d="M${x + dir * (30 + k * 22) * s} ${y - k * 20 * s}a${k * 26 * s} ${k * 26 * s} 0 0 ${dir > 0 ? 1 : 0} 0 ${k * 40 * s}"/>`).join("")}</g>`;
  // A seated figure in profile facing right: folded legs, torso, hands resting in the lap, a head with no face.
  const seated = (robe: string, head: string, arm: string) => `<path d="M-58 0C-64-30-44-46-12-47L64-45C80-43 84-20 80 0z" fill="${robe}"/><path d="M-52-40C-58-112-42-164-10-174C16-176 32-152 34-110L38-40z" fill="${robe}"/>${arm}${head}`;
  // A child, facing right (toward the sheikh). Boy: kufi; girl: hijab. No face.
  const kid = (x: number, y: number, s: number, girl: boolean, c: string) => {
    const head = girl
      ? `<path d="M-30-196C-34-236 30-244 40-206C46-184 40-160 30-150L-24-148C-34-160-32-180-30-196z" fill="${c}"/><ellipse cx="22" cy="-198" rx="14" ry="20" fill="#e8c4a0"/>`
      : `<circle cx="4" cy="-198" r="28" fill="#e8c4a0"/><path d="M-26-202C-24-232 30-232 32-204C14-212-10-212-26-202z" fill="#fbfbf6"/>`;
    const arm = `<path d="M10-128C20-100 26-74 38-58" stroke="${girl ? c : "#ece6d8"}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="44" cy="-54" r="9" fill="#e8c4a0"/>`;
    return `${halo(x + 10 * s, y - 120 * s, 120 * s, "hq-k")}<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="10" cy="6" rx="80" ry="12" fill="#000" opacity=".14"/>${seated(girl ? c : "#f4efe4", head, arm)}${stand(120, 0, 1)}</g>${voice(x + 36 * s, y - 198 * s, 0.6 * s, 1, "hq-k")}`;
  };
  // The sheikh, facing left (toward the children): white thobe, brown bisht with gold trim, white turban and
  // white beard, no face; his mushaf on its stand before him.
  const sx = 930, sy = 520, ss = 1.25;
  const sheikhHead = `<circle cx="4" cy="-200" r="32" fill="#d9b08c"/><path d="M8-186C10-160 30-150 44-160C46-176 40-190 34-196z" fill="#eeeae2"/><path d="M-30-206C-34-244 38-250 40-212C24-222-14-222-30-206z" fill="#fff"/><path d="M-28-216C-8-226 18-226 38-220M-24-228C-4-238 20-236 34-230" stroke="#e7e1d3" stroke-width="5" fill="none"/><path d="M-28-208C-40-196-42-178-36-164" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  const sheikhArm = `<path d="M8-130C18-100 26-74 40-58" stroke="#f8f4ea" stroke-width="18" fill="none" stroke-linecap="round"/><circle cx="46" cy="-54" r="10" fill="#d9b08c"/>`;
  const bisht = `<path d="M-52-40C-58-112-42-164-10-174C2-175 10-170 14-160C-14-150-26-110-24-40z" fill="#5a3d2b"/><path d="M14-160C-14-150-26-110-24-40" stroke="#c9a24a" stroke-width="5" fill="none"/>`;
  const sheikh = `${halo(sx - 10, sy - 230, 250, "hq-s")}<g transform="translate(${sx} ${sy}) scale(${-ss} ${ss})"><ellipse cx="10" cy="10" rx="110" ry="18" fill="#0f5f4a"/>${seated("#f8f4ea", sheikhHead, sheikhArm)}${bisht}${stand(126, 0, 1.05)}</g>${voice(sx - 46 * ss, sy - 200 * ss, 1, -1, "hq-s")}`;
  return `<defs><linearGradient id="hq-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf1df"/><stop offset="1" stop-color="#f4e2c2"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#hq-wall)"/>${arches}${lamp(300)}${lamp(900)}
  <rect y="400" width="${W}" height="200" fill="#9c2f35"/><g stroke="#c9a24a" stroke-width="4" opacity=".6"><path d="M0 418H1200M0 586H1200"/></g>
  <g fill="#b8434a" opacity=".6">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 100 + 50} 450l22 28-22 28-22-28z"/>`).join("")}</g>
  ${kid(350, 470, 0.82, true, "#7a6ad0")}${kid(600, 470, 0.82, true, "#e07a9a")}${sheikh}${kid(180, 565, 1, false, "#3f8fd0")}${kid(430, 565, 1, false, "#3f8fd0")}`;
}

/**
 * Detect silence from audio elements via Web Audio API AnalyserNode (same-origin audio only).
 * Returns a ref whose `.current` is the RMS level (0–1), updated each animation frame.
 * Falls back to null when the analyser can't be used (cross-origin, iOS, no AudioContext).
 */
function useAudioLevel(audioEls: Array<HTMLAudioElement | null>) {
  const level = useRef<number | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const sources = useRef(new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>());
  const merger = useRef<ChannelMergerNode | null>(null);
  const buf = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    const ios = /iP(hone|ad|od)/i.test(navigator.userAgent);
    if (ios) return;
    const els = audioEls.filter(Boolean) as HTMLAudioElement[];
    if (!els.length) return;
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ctx.current) {
        ctx.current = new Ctx();
        analyser.current = ctx.current.createAnalyser();
        analyser.current.fftSize = 256;
        analyser.current.smoothingTimeConstant = 0.3;
        merger.current = ctx.current.createChannelMerger(els.length || 1);
        merger.current.connect(analyser.current);
        analyser.current.connect(ctx.current.destination);
        buf.current = new Uint8Array(analyser.current.frequencyBinCount);
      }
      for (const el of els) {
        if (!sources.current.has(el)) {
          const src = ctx.current.createMediaElementSource(el);
          src.connect(merger.current!);
          sources.current.set(el, src);
        }
      }
      const a = analyser.current!;
      const b = buf.current!;
      const tick = () => {
        a.getByteTimeDomainData(b);
        let sum = 0;
        for (let i = 0; i < b.length; i++) { const v = (b[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / b.length);
        level.current = rms > 0.01 ? Math.min(1, rms * 4) : 0;
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf.current);
    } catch {
      level.current = null;
    }
  }, [audioEls.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return level;
}

function useVoiceRhythm(ref: React.RefObject<HTMLDivElement | null>, active: boolean, audioLevel: React.RefObject<number | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !active || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el?.style.setProperty("--a1", "1"); el?.style.setProperty("--a2", "1"); el?.style.setProperty("--a3", "1");
      return;
    }
    let raf = 0, last = performance.now(), phase = 0, rate = 5, gain = 0.8, rest = 0;
    const hist: number[] = [];
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (rest > 0) rest -= dt;
      else {
        phase += dt * rate * Math.PI;
        if (phase >= Math.PI) {
          phase -= Math.PI; rate = 4 + Math.random() * 2.2; gain = 0.55 + Math.random() * 0.45;
          if (Math.random() < 0.12) rest = 0.12 + Math.random() * 0.25;
        }
      }
      let a = rest > 0 ? 0.08 : Math.pow(Math.sin(phase), 0.6) * gain;
      const realLevel = audioLevel.current;
      if (realLevel !== null) a = realLevel < 0.05 ? a * 0.05 : a * Math.max(0.3, realLevel);
      hist.unshift(a); if (hist.length > 12) hist.pop();
      el.style.setProperty("--a1", a.toFixed(3));
      el.style.setProperty("--a2", (hist[4] ?? a).toFixed(3));
      el.style.setProperty("--a3", (hist[9] ?? a).toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ref, active, audioLevel]);
}

export const Halaqa = memo(function Halaqa({ mode, audioEls }: { mode: HalaqaMode; audioEls?: Array<HTMLAudioElement | null> }) {
  const svg = useMemo(scene, []);
  const box = useRef<HTMLDivElement>(null);
  const audioLevel = useAudioLevel(audioEls ?? []);
  useVoiceRhythm(box, mode !== "idle", audioLevel);
  return (
    <div ref={box} className={`halaqa hq-${mode}`} aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
});
