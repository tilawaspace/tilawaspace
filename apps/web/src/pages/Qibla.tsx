import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "@phosphor-icons/react";
import { api, qs } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { QiblaCompass } from "../components/Qibla";
import { PageHeader, Spinner } from "../components/ui";
import { Select } from "../components/Select";

interface City { id: string; nameAr: string; nameEn: string }
interface QiblaData { qibla: number; location: { lat: number; lng: number } }

const CITY_KEY = "tilawa.city";
const KAABA = { lat: 21.4225241, lng: 39.8261818 };

function distanceKm(lat: number, lng: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(KAABA.lat - lat) / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(KAABA.lat)) * Math.sin(r(KAABA.lng - lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** A page just for the Qibla — opened from the prayer page or by scanning the QR code on a computer. */
export function QiblaPage() {
  const { t, lang, fmtNum } = useI18n();
  const cities = useQuery({ queryKey: ["cities"], queryFn: () => api<{ cities: City[] }>("/utilities/cities"), staleTime: Infinity });
  const [city, setCity] = useState(() => { try { return localStorage.getItem(CITY_KEY) ?? "makkah"; } catch { return "makkah"; } });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(false);
  const params = coords ? { lat: coords.lat, lng: coords.lng, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } : { city };
  const q = useQuery({ queryKey: ["qibla-page", params], queryFn: () => api<QiblaData>(`/utilities/prayer-times${qs(params)}`) });

  const locate = () => {
    if (!navigator.geolocation) { setLocError(true); return; }
    setLocating(true);
    setLocError(false);
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setLocating(false); },
      () => { setLocating(false); setLocError(true); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  // On phones, use the precise location straight away when permission was already granted.
  useEffect(() => {
    navigator.permissions?.query({ name: "geolocation" as PermissionName }).then((s) => s.state === "granted" && locate()).catch(() => {});
  }, []);

  return (
    <div className="narrow qibla-page">
      <PageHeader title={t("util.qibla")} subtitle={t("qibla.subtitle")} />
      <div className="card stack">
        <div className="row gap-sm wrap">
          <Select value={coords ? "" : city} onChange={(e) => { setCoords(null); setCity(e.target.value); try { localStorage.setItem(CITY_KEY, e.target.value); } catch { /* ignore */ } }} aria-label={t("common.city")}>
            {coords && <option value="">📍 {t("qibla.myLocation")}</option>}
            {cities.data?.cities.map((c) => <option key={c.id} value={c.id}>{lang === "ar" ? c.nameAr : c.nameEn}</option>)}
          </Select>
          <button className="btn btn-ghost" onClick={locate} disabled={locating}><MapPin size={18} /> {locating ? t("qibla.locating") : t("util.useLocation")}</button>
        </div>
        {locError && <p className="small danger-text">{t("qibla.locationError")}</p>}
        {q.isLoading || !q.data ? <Spinner /> : (
          <>
            <QiblaCompass bearing={q.data.qibla} lat={q.data.location.lat} lng={q.data.location.lng} precise={!!coords} big />
            <p className="small muted center">{t("qibla.distance", { km: fmtNum(Math.round(distanceKm(q.data.location.lat, q.data.location.lng))) })}</p>
          </>
        )}
      </div>
    </div>
  );
}
