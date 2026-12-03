import "./lib/nativeApp"; // Android app bridge first (share polyfill etc.)
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "./lib/i18n";
import { AuthProvider } from "./lib/auth";
import { App } from "./App";
import { UploadProvider } from "./components/Uploads";
import { ThemeProvider } from "./lib/theme";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "./styles.css";
import "./lib/install";
import { startLive } from "./lib/live"; // starts listening for the install prompt as early as possible

// After a new deploy, old page chunks no longer exist on the server ("Failed to fetch dynamically
// imported module"). Reload once to pick up the new build instead of showing the error.
window.addEventListener("vite:preloadError", (e) => {
  try {
    const last = Number(sessionStorage.getItem("chunk-reload") || 0);
    if (Date.now() - last < 10_000) return;
    sessionStorage.setItem("chunk-reload", String(Date.now()));
  } catch { /* storage blocked: still reload */ }
  e.preventDefault();
  window.location.reload();
});

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: false, retry: 1 } },
});

startLive(queryClient);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <BrowserRouter>
            <UploadProvider>
              <App />
            </UploadProvider>
          </BrowserRouter>
        </AuthProvider>
      </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
