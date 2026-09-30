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
  const current = items.findIndex(({ match }) => match.test(pathname));
  return (
    // Named for the page transitions: the bar stays still and its highlight glides between tabs.
    <nav aria-label="Navigation principale" style={{ viewTransitionName: "bottom-nav" }} className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px] px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
      <ul className="glass grid grid-cols-5 rounded-[1.6rem] p-1.5">
        {items.map(({ href, label, icon: Icon, match }, index) => {
          const active = match.test(pathname);
          return (
            <li key={href}>
              <Link href={href} transitionTypes={[index < current ? "tab-left" : "tab-right"]} aria-current={active ? "page" : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[1.2rem] text-[0.66rem] font-semibold tracking-tight transition ${active ? "text-on-primary" : "text-muted hover:text-ink"}`}>
                {active && <span aria-hidden style={{ viewTransitionName: "nav-pill" }} className="btn-primary absolute inset-0 rounded-[1.2rem]" />}
                <span style={{ viewTransitionName: `nav-item-${index}` }} className="relative flex flex-col items-center gap-0.5">
                  <Icon aria-hidden size={21} strokeWidth={active ? 2.4 : 1.8} />
                  <span>{label}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
