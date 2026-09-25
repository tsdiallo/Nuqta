"use client";

import { useEffect } from "react";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    document.documentElement.dataset.appReady = "true";
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") void navigator.serviceWorker.register("/sw-v2.js?v=6", { scope: "/", updateViaCache: "none" });
    return () => { delete document.documentElement.dataset.appReady; };
  }, []);
  return null;
}
