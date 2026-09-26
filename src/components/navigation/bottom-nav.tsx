"use client";

import Link from "next/link";
import { BookOpenText, Brain, GraduationCap, House, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";

// Each tab also stays lit on the pages it leads to (a surah's exercises belong to Mémoriser).
const items = [
  { href: "/", label: "Accueil", icon: House, match: /^\/$/ },
  { href: "/coran", label: "Coran", icon: BookOpenText, match: /^\/coran(?!\/\d+\/exercices)/ },
  { href: "/parcours", label: "Apprendre", icon: GraduationCap, match: /^\/(parcours|ecriture)/ },
  { href: "/memoriser", label: "Mémoriser", icon: Brain, match: /^\/(memoriser|revisions|coran\/\d+\/exercices)/ },
  { href: "/profil", label: "Profil", icon: UserRound, match: /^\/profil/ },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px] px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
      <ul className="glass grid grid-cols-5 rounded-[1.6rem] p-1.5">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match.test(pathname);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[1.2rem] text-[0.66rem] font-semibold tracking-tight transition ${active ? "text-on-primary" : "text-muted hover:text-ink"}`}>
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
