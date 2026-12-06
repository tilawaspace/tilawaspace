import { useEffect, useMemo, useRef, useState } from "react";
import { magvar } from "magvar";
import { Compass, DeviceMobile } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { QrCode } from "./QrCode";

/**
 * Compass heading (degrees from north, clockwise) from the W3C device orientation angles, tilt-compensated:
 * lying flat it follows the top edge of the phone; held upright it follows where the back of the phone
 * faces (like a camera), blending smoothly in between — `360 - alpha` alone is only right when flat.
 */
export function headingFromOrientation(alpha: number, beta: number, gamma: number) {
  const r = Math.PI / 180;
  const cA = Math.cos(alpha * r), sA = Math.sin(alpha * r), cB = Math.cos(beta * r), sB = Math.sin(beta * r), cG = Math.cos(gamma * r), sG = Math.sin(gamma * r);
  // Device Y (top edge) and -Z (back) in the earth frame (x east, y north, z up), R = Rz(α)·Rx(β)·Ry(γ).
  const top = [-sA * cB, cA * cB];
  const back = [-(cA * sG + sA * sB * cG), -(sA * sG - cA * sB * cG)];
  const w = Math.min(1, Math.max(0, (Math.abs(sB) - 0.6) / 0.3)); // how upright the phone is
  const x = (1 - w) * top[0] + w * back[0], y = (1 - w) * top[1] + w * back[1];
  return ((Math.atan2(x, y) / r) % 360 + 360) % 360;
}

/** Phones and tablets with a touch screen; desktops get a "use your phone" hint with a QR code. */
const isHandheld = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window;

/**
 * Qibla: the great-circle bearing to the Kaaba from true north. On phones the live compass
 * converts the magnetic heading to true north using the World Magnetic Model (WMM2025).
 */
export function QiblaCompass({ bearing, lat, lng, precise, big = false }: { bearing: number; lat: number; lng: number; precise: boolean; big?: boolean }) {
  const { t, fmtNum } = useI18n();
  const [mode, setMode] = useState<"off" | "waiting" | "live" | "unsupported" | "denied" | "tap">("off");
  // Unwrapped heading (can go past 360°) so the dial turns the short way across north.
  const [heading, setHeading] = useState<number | null>(null);
  const [lowAccuracy, setLowAccuracy] = useState(false);
  // Bumped after iPhone access is granted, to re-attach the sensor listeners cleanly.
  const [session, setSession] = useState(0);
  const declination = useMemo(() => magvar(lat, lng), [lat, lng]);
  const smooth = useRef<number | null>(null);
  const granted = useRef(false);
  const asking = useRef(false);
  // Distance to the Kaaba (haversine): inside the Haram the bearing is meaningless — face the Kaaba.
  const kaabaKm = useMemo(() => {
    const r = (d: number) => (d * Math.PI) / 180;
    const dφ = r(21.4225241 - lat), dλ = r(39.8261818 - lng);
    const h = Math.sin(dφ / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(21.4225241)) * Math.sin(dλ / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }, [lat, lng]);
  const buzzed = useRef(false);
  const canSense = isHandheld();
  // iPhone/iPad (Safari and every other iOS browser): motion access needs a permission prompt
  // that may only be opened from a real tap.
  const needsTap = typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === "function";

  useEffect(() => {
    if (mode === "off" || mode === "unsupported" || mode === "denied") return;
    const screenAngle = () => (screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0);
    let gotIOS = false;
    const update = (magnetic: number) => {
      const trueHeading = (((magnetic + declination + screenAngle()) % 360) + 360) % 360;
      // Circular low-pass filter (shortest way round) so the dial is smooth and never spins.
      const prev = smooth.current;
      smooth.current = prev === null ? trueHeading : prev + ((((trueHeading - prev) % 360) + 540) % 360 - 180) * 0.25;
      setHeading(smooth.current);
      setMode("live");
    };
    const onIOS = (e: DeviceOrientationEvent) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
      if (typeof ev.webkitCompassHeading === "number" && !Number.isNaN(ev.webkitCompassHeading)) {
        gotIOS = true;
        // webkitCompassAccuracy: ± degrees; negative means the compass needs calibrating.
        const acc = ev.webkitCompassAccuracy ?? 0;
        setLowAccuracy(acc < 0 || acc > 25);
        update(ev.webkitCompassHeading);
      } else if (!("ondeviceorientationabsolute" in window)) onAbsolute(e);
    };
    // Android (Chrome: deviceorientationabsolute; Firefox: deviceorientation with absolute = true).
    const onAbsolute = (e: DeviceOrientationEvent) => {
      if (gotIOS || !e.absolute || e.alpha === null) return;
      update(headingFromOrientation(e.alpha, e.beta ?? 0, e.gamma ?? 0));
    };
    window.addEventListener("deviceorientationabsolute", onAbsolute as EventListener);
    window.addEventListener("deviceorientation", onIOS);
    // Nothing arrived: on iPhones a tap is still needed; elsewhere there is no compass.
    const timer = setTimeout(() => setMode((m) => (m !== "waiting" ? m : needsTap && !granted.current ? "tap" : "unsupported")), 3000);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onAbsolute as EventListener);
      window.removeEventListener("deviceorientation", onIOS);
      clearTimeout(timer);
    };
  }, [mode === "off" || mode === "unsupported" || mode === "denied" ? "idle" : "on", declination, session]); // eslint-disable-line react-hooks/exhaustive-deps

  const listen = () => {
    smooth.current = null;
    buzzed.current = false;
    setMode((m) => (m === "live" ? m : "waiting"));
  };
  /**
   * Ask for motion access (iPhone) — must run inside a tap — then listen. A refusal only counts
   * when the person answers "Don't allow"; if iOS rejects the request because the touch was a
   * scroll (not a tap), we simply try again on the next tap.
   */
  const start = async () => {
    const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<"granted" | "denied"> };
    if (typeof DOE.requestPermission === "function") {
      if (asking.current) return;
      asking.current = true;
      let answer: "granted" | "denied" | "retry" = "retry";
      try { answer = await DOE.requestPermission(); } catch { answer = "retry"; }
      asking.current = false;
      if (answer === "denied") { setMode("denied"); return; }
      if (answer === "retry") { setMode((m) => (m === "live" ? m : "tap")); return; }
      granted.current = true;
      setSession((n) => n + 1);
    }
    listen();
  };

  // The phone compass starts on its own as soon as the page opens. iPhones only allow motion
  // access after a tap, so there the first tap anywhere on the page turns it on.
  useEffect(() => {
    if (!canSense || kaabaKm < 3) return;
    listen();
    if (!needsTap) return;
    const onTap = () => { if (!granted.current) void start(); };
    document.addEventListener("click", onTap);
    document.addEventListener("touchend", onTap);
    return () => {
      document.removeEventListener("click", onTap);
      document.removeEventListener("touchend", onTap);
    };
  }, [canSense, needsTap, kaabaKm < 3]); // eslint-disable-line react-hooks/exhaustive-deps

  const live = mode === "live" && heading !== null;
  const diff = live ? ((((bearing - heading!) % 360) + 540) % 360) - 180 : 0; // works with the unwrapped heading
  const aligned = live && Math.abs(diff) <= 3;
  useEffect(() => {
    if (aligned && !buzzed.current) { buzzed.current = true; navigator.vibrate?.(60); }
    if (!aligned && Math.abs(diff) > 10) buzzed.current = false;
  }, [aligned, diff]);

  if (kaabaKm < 3)
    return (
      <div className="qibla mt">
        <div className="grow stack-sm">
          <h3>{t("util.qibla")}</h3>
          <p>🕋 {t("util.inHaram")}</p>
        </div>
      </div>
    );

  return (
    <div className={`qibla mt ${aligned ? "aligned" : ""} ${big ? "qibla-big" : ""}`}>
      <div className="compass2" aria-hidden>
        <div className="c-dial" style={{ transform: `rotate(${live ? -heading! : 0}deg)` }}>
          {["N", "E", "S", "W"].map((d, i) => <span key={d} className={`c-cardinal c-${d}`} style={{ transform: `rotate(${i * 90}deg)` }}><b style={{ transform: `rotate(${live ? heading! - i * 90 : -i * 90}deg)` }}>{d}</b></span>)}
          {Array.from({ length: 36 }, (_, i) => <span key={i} className={`c-tick ${i % 9 === 0 ? "major" : ""}`} style={{ transform: `rotate(${i * 10}deg)` }} />)}
          <div className="c-qibla" style={{ transform: `rotate(${bearing}deg)` }}>
            <span className="c-line" />
            <span className="c-kaaba">🕋</span>
          </div>
        </div>
        <span className="c-phone" />
      </div>
      <div className="grow stack-sm">
        <h3>{t("util.qibla")}</h3>
        <p><strong dir="ltr">{fmtNum(bearing)}°</strong> {t("util.fromTrueNorth")}</p>
        {live ? (
          <p className={`small ${aligned ? "ok-text" : ""}`}>
            {aligned ? `✓ ${t("util.facingQibla")}` : t(diff > 0 ? "util.turnRight" : "util.turnLeft", { deg: fmtNum(Math.round(Math.abs(diff))) })}
          </p>
        ) : (
          <p className="small muted">{t("util.qiblaHow")}</p>
        )}
        {canSense && mode === "waiting" && <p className="small muted"><Compass size={14} /> {t("util.compassWaiting")}</p>}
        {canSense && mode === "tap" && (
          <>
            <button className="btn btn-primary btn-sm compass-start" onClick={(e) => { e.stopPropagation(); void start(); }}><Compass size={16} /> {t("util.useCompass")}</button>
            <p className="small muted">{t("util.tapToStartCompass")}</p>
          </>
        )}
        {canSense && mode === "denied" && (
          <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); void start(); }}><Compass size={16} /> {t("util.useCompass")}</button>
        )}
        {mode === "unsupported" && <p className="small muted">{t("util.compassUnsupported")}</p>}
        {mode === "denied" && <p className="small danger-text">{t("util.compassDenied")}</p>}
        {live && (
          <p className="small muted">
            {lowAccuracy ? `⚠️ ${t("util.calibrate")}` : t("util.compassTips")} · {t("util.declination", { deg: fmtNum(Math.round(declination * 10) / 10) })}
          </p>
        )}
        {!precise && <p className="small muted">{t("util.qiblaCityNote")}</p>}
        {!canSense && <PhoneHint />}
      </div>
    </div>
  );
}

/** On computers: the live compass needs a phone — scan to open the Qibla page there. */
function PhoneHint() {
  const { t } = useI18n();
  const url = `${location.origin}/qibla`;
  return (
    <div className="phone-hint">
      <QrCode value={url} size={132} label={t("qibla.scan")} />
      <div className="stack-sm">
        <strong><DeviceMobile size={18} /> {t("qibla.usePhone")}</strong>
        <p className="small muted">{t("qibla.scan")}</p>
        <span className="small" dir="ltr">{url.replace(/^https?:\/\//, "")}</span>
      </div>
    </div>
  );
}
