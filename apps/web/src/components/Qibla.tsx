import { useEffect, useMemo, useRef, useState } from "react";
import { magvar } from "magvar";
import { Compass, DeviceMobile } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { QrCode } from "./QrCode";

/** Phones and tablets with a touch screen; desktops get a "use your phone" hint with a QR code. */
const isHandheld = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window;

/**
 * Qibla: the great-circle bearing to the Kaaba from true north. On phones the live compass
 * converts the magnetic heading to true north using the World Magnetic Model (WMM2025).
 */
export function QiblaCompass({ bearing, lat, lng, precise, big = false }: { bearing: number; lat: number; lng: number; precise: boolean; big?: boolean }) {
  const { t, fmtNum } = useI18n();
  const [mode, setMode] = useState<"off" | "waiting" | "live" | "unsupported" | "denied">("off");
  const [heading, setHeading] = useState<number | null>(null);
  const [lowAccuracy, setLowAccuracy] = useState(false);
  const declination = useMemo(() => magvar(lat, lng), [lat, lng]);
  const smooth = useRef<number | null>(null);
  const permissionRefused = useRef(false);
  // Distance to the Kaaba (haversine): inside the Haram the bearing is meaningless — face the Kaaba.
  const kaabaKm = useMemo(() => {
    const r = (d: number) => (d * Math.PI) / 180;
    const dφ = r(21.4225241 - lat), dλ = r(39.8261818 - lng);
    const h = Math.sin(dφ / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(21.4225241)) * Math.sin(dλ / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }, [lat, lng]);
  const buzzed = useRef(false);
  const canSense = isHandheld();

  useEffect(() => {
    if (mode !== "waiting" && mode !== "live") return;
    const screenAngle = () => (screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0);
    const update = (magnetic: number) => {
      const trueHeading = (magnetic + declination + screenAngle() + 360) % 360;
      // Circular low-pass filter so the dial doesn't jitter.
      const prev = smooth.current;
      const next = prev === null ? trueHeading : prev + ((((trueHeading - prev) % 360) + 540) % 360 - 180) * 0.25;
      smooth.current = (next + 360) % 360;
      setHeading(smooth.current);
      setMode("live");
    };
    const onIOS = (e: DeviceOrientationEvent) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
      if (typeof ev.webkitCompassHeading === "number") {
        setLowAccuracy((ev.webkitCompassAccuracy ?? 0) < 0 || (ev.webkitCompassAccuracy ?? 0) > 20);
        update(ev.webkitCompassHeading);
      }
    };
    const onAbsolute = (e: DeviceOrientationEvent) => { if (e.absolute && e.alpha !== null) update(360 - e.alpha); };
    window.addEventListener("deviceorientationabsolute", onAbsolute as EventListener);
    window.addEventListener("deviceorientation", onIOS);
    const timer = setTimeout(() => setMode((m) => (m === "waiting" ? (permissionRefused.current ? "denied" : "unsupported") : m)), 3000);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onAbsolute as EventListener);
      window.removeEventListener("deviceorientation", onIOS);
      clearTimeout(timer);
    };
  }, [mode === "off" || mode === "unsupported" || mode === "denied" ? "idle" : "on", declination]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<"granted" | "denied"> };
    permissionRefused.current = false;
    // iOS asks for motion access; other browsers may expose the same call yet still deliver readings,
    // so keep listening and only report "denied" if nothing arrives.
    if (typeof DOE.requestPermission === "function") {
      try { permissionRefused.current = (await DOE.requestPermission()) !== "granted"; } catch { permissionRefused.current = true; }
    }
    smooth.current = null;
    buzzed.current = false;
    setMode("waiting");
  };

  const live = mode === "live" && heading !== null;
  const diff = live ? ((((bearing - heading!) % 360) + 540) % 360) - 180 : 0;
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
        {canSense && mode !== "live" && (
          <button className="btn btn-ghost btn-sm" onClick={start} disabled={mode === "waiting"}><Compass size={16} /> {mode === "waiting" ? t("util.compassWaiting") : t("util.useCompass")}</button>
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
