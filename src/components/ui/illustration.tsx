import Image from "next/image";
import { clsx } from "clsx";
import inkPot from "../../../public/illustrations/ink-pot.webp";
import path from "../../../public/illustrations/path.webp";
import writing from "../../../public/illustrations/writing.webp";
import mushaf from "../../../public/illustrations/mushaf.webp";
import reviews from "../../../public/illustrations/reviews.webp";
import trophy from "../../../public/illustrations/trophy.webp";
import lantern from "../../../public/illustrations/lantern.webp";

// Generated 3D illustrations (Higgsfield, z_image), with no text or script in them.
const ILLUSTRATIONS = { inkPot, path, writing, mushaf, reviews, trophy, lantern } as const;
export type IllustrationName = keyof typeof ILLUSTRATIONS;

export function Illustration({ name, size = 160, float = true, priority = false, className }: { name: IllustrationName; size?: number; float?: boolean; priority?: boolean; className?: string }) {
  return (
    <span className={clsx("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      <span aria-hidden className="absolute inset-[12%] -z-0 rounded-full bg-saffron/25 blur-2xl" />
      <Image src={ILLUSTRATIONS[name]} alt="" width={size} height={size} priority={priority} sizes={`${size}px`} className={clsx("relative rounded-[28%] shadow-[0_24px_40px_-24px_rgba(8,46,74,0.55)] dark-dim", float && "animate-float")} />
    </span>
  );
}
