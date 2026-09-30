import type { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";
import { PageTransition } from "./page-transition";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px]">
        <main className="min-h-dvh px-5 pb-32 pt-6"><PageTransition>{children}</PageTransition></main>
        <BottomNav />
    </div>
  );
}
