"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { IS_MOBILE_APP, takeAppStartPath } from "@/features/platform";

// The service worker makes the site work offline. The mobile app already holds every page,
// so it has none; it opens instead the address the app was started on, if any.
export function ServiceWorkerRegistration() {
  const router = useRouter();
  useEffect(() => {
    document.documentElement.dataset.appReady = "true";
    if (IS_MOBILE_APP) {
      const start = takeAppStartPath();
      if (start) router.replace(start);
    } else if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") void navigator.serviceWorker.register("/sw-v2.js?v=9", { scope: "/", updateViaCache: "none" });
    return () => { delete document.documentElement.dataset.appReady; };
  }, [router]);
  return null;
}
