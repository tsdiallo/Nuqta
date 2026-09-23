import type { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";
import { LearningProvider } from "./learning-provider";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <LearningProvider>
      <div className="mx-auto min-h-dvh w-full max-w-[430px] border-x border-line/60 bg-paper shadow-[0_0_80px_rgba(8,46,74,0.08)]">
        <main className="min-h-dvh px-5 pb-28 pt-6">{children}</main>
        <BottomNav />
      </div>
    </LearningProvider>
  );
}
