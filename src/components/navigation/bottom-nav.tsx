"use client";

import Link from "next/link";
import { BookOpen, BookOpenText, House, RotateCcw, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Accueil", icon: House },
  { href: "/parcours", label: "Parcours", icon: BookOpen },
  { href: "/coran", label: "Coran", icon: BookOpenText },
  { href: "/revisions", label: "Révisions", icon: RotateCcw },
  { href: "/profil", label: "Profil", icon: UserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px] px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
      <ul className="glass grid grid-cols-5 rounded-[1.6rem] p-1.5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[1.2rem] text-[0.7rem] font-semibold transition ${active ? "text-on-primary" : "text-muted hover:text-ink"}`}>
                {active && <span aria-hidden className="btn-primary animate-pop absolute inset-0 rounded-[1.2rem]" />}
                <Icon aria-hidden size={21} strokeWidth={active ? 2.4 : 1.8} className="relative" />
                <span className="relative">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
