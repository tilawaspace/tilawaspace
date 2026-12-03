import { useQuery } from "@tanstack/react-query";
import { api, UPLOAD_LIMITS_MB } from "./api";

export interface SiteLinks {
  social: Record<"x" | "facebook" | "instagram" | "youtube" | "tiktok" | "telegram" | "whatsapp", string>;
  apps: Record<"android" | "ios" | "huawei" | "apk", string>;
  media?: { adhan: string };
}

/** The APK published with the site: version, build date and file size. */
export interface ApkInfo { versionName: string | null; versionCode: number | null; builtAt: string | null; size: number }

export function useSiteSettings() {
  const q = useQuery({
    queryKey: ["site-settings"],
    queryFn: () => api<{ links: SiteLinks; apk?: ApkInfo | null; uploadLimitsMb: Record<"IMAGE" | "AUDIO" | "VIDEO", number> }>("/settings/public"),
    staleTime: 5 * 60_000,
  });
  return { links: q.data?.links, apk: q.data?.apk ?? null, limits: q.data?.uploadLimitsMb ?? UPLOAD_LIMITS_MB, isLoading: q.isLoading };
}
