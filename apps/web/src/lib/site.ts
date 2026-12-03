import { useQuery } from "@tanstack/react-query";
import { api, UPLOAD_LIMITS_MB } from "./api";

export interface SiteLinks {
  social: Record<"x" | "facebook" | "instagram" | "youtube" | "tiktok" | "telegram" | "whatsapp", string>;
  apps: Record<"android" | "ios" | "huawei" | "apk", string>;
  media?: { adhan: string };
}

export function useSiteSettings() {
  const q = useQuery({
    queryKey: ["site-settings"],
    queryFn: () => api<{ links: SiteLinks; uploadLimitsMb: Record<"IMAGE" | "AUDIO" | "VIDEO", number> }>("/settings/public"),
    staleTime: 5 * 60_000,
  });
  return { links: q.data?.links, limits: q.data?.uploadLimitsMb ?? UPLOAD_LIMITS_MB, isLoading: q.isLoading };
}
