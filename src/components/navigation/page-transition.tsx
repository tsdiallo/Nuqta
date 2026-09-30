"use client";

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

// How a page enters and leaves, by the type of navigation that led there (see motion.css):
// tab-left / tab-right from the tab bar, nav-forward / nav-back into and out of a page, and a
// gentle fade for anything else. Keyed by address so every navigation plays it.
const BY_TYPE = { "tab-left": "tab-left", "tab-right": "tab-right", "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" };

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <ViewTransition key={pathname} enter={BY_TYPE} exit={BY_TYPE} default="none">{children}</ViewTransition>;
}

// Links deeper into the app, and back out of it.
export const FORWARD = ["nav-forward"];
export const BACK = ["nav-back"];
