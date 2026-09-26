// Set by `npm run build:mobile`: the site runs inside the Android or iOS app (Capacitor).
export const IS_MOBILE_APP = process.env.NEXT_PUBLIC_NUQTA_APP === "1";

// In the app, every page is served from the app itself and a reload always receives the home
// page: before hydration, remember the address asked for and show it as « / »; the app then
// opens that address with the router (see ServiceWorkerRegistration).
export const APP_START_SCRIPT = `if(location.pathname!=="/"){window.__nuqtaStart=location.pathname+location.search+location.hash;history.replaceState(null,"","/");}`;

export function takeAppStartPath(): string | null {
  const holder = window as typeof window & { __nuqtaStart?: string };
  const start = holder.__nuqtaStart ?? null;
  delete holder.__nuqtaStart;
  return start;
}
