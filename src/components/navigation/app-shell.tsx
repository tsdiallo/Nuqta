import type { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";
import { PageTransition } from "./page-transition";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] tv:max-w-[880px]">
        <main className="min-h-dvh px-5 pb-32 pt-6 tv:px-8 tv:pt-8"><PageTransition>{children}</PageTransition></main>
        <BottomNav />
    </div>
  );
}
