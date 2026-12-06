"use client";

import Link from "next/link";
import { BookOpenText, Brain, GraduationCap, House, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";

// On a phone, a bar at the bottom; on a TV (« Affichage TV »), a rail of tabs on the left.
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
    <nav aria-label="Navigation principale" style={{ viewTransitionName: "bottom-nav" }} className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px] px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] tv:inset-x-auto tv:inset-y-0 tv:left-0 tv:flex tv:w-[190px] tv:max-w-none tv:items-center tv:px-4 tv:pb-0">
      <ul className="glass grid grid-cols-5 rounded-[1.6rem] p-1.5 tv:w-full tv:grid-cols-1 tv:gap-1.5 tv:p-2">
        {items.map(({ href, label, icon: Icon, match }, index) => {
          const active = match.test(pathname);
          return (
            <li key={href}>
              <Link href={href} transitionTypes={[index < current ? "tab-left" : "tab-right"]} aria-current={active ? "page" : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[1.2rem] text-[0.66rem] font-semibold tracking-tight transition tv:flex-row tv:justify-start tv:px-4 tv:text-[0.95rem] ${active ? "text-on-primary" : "text-muted hover:text-ink"}`}>
                {active && <span aria-hidden style={{ viewTransitionName: "nav-pill" }} className="btn-primary absolute inset-0 rounded-[1.2rem]" />}
                <span style={{ viewTransitionName: `nav-item-${index}` }} className="relative flex flex-col items-center gap-0.5 tv:flex-row tv:gap-3">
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
