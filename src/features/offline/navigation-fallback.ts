export function offlineFallbackPath({ mode, cached }: { mode: RequestMode; cached: boolean }): string | null {
  return mode === "navigate" && !cached ? "/offline" : null;
}
