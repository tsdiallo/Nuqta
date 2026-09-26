import { useId } from "react";
import { clsx } from "clsx";

// The letter ن (nun) as a bowl with its golden rhombus dot: the « nuqta ». Mirrors public/icons/nuqta.svg.
export function LogoMark({ size = 48, animated = false, className }: { size?: number; animated?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={clsx("inline-block [perspective:600px]", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden className={clsx("drop-shadow-[0_10px_18px_rgba(8,46,74,0.35)]", animated && "animate-spin-y")}>
        <defs>
          <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#11497A" /><stop offset="1" stopColor="#051C2E" /></linearGradient>
          <radialGradient id={`${id}glow`} cx="0.5" cy="0.36" r="0.55"><stop offset="0" stopColor="#F2C14E" stopOpacity="0.35" /><stop offset="1" stopColor="#F2C14E" stopOpacity="0" /></radialGradient>
          <linearGradient id={`${id}nun`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#E9DFCC" /></linearGradient>
          <linearGradient id={`${id}gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFD978" /><stop offset="0.55" stopColor="#E3A33A" /><stop offset="1" stopColor="#B77714" /></linearGradient>
        </defs>
        <rect width="512" height="512" rx="116" fill={`url(#${id}bg)`} />
        <rect width="512" height="512" rx="116" fill={`url(#${id}glow)`} />
        <g fill="none" stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="6">
          <rect x="136" y="136" width="240" height="240" rx="18" />
          <rect x="136" y="136" width="240" height="240" rx="18" transform="rotate(45 256 256)" />
        </g>
        <path d="M112 246C116 360 188 414 256 414C324 414 396 360 400 246C372 330 318 364 256 364C194 364 140 330 112 246Z" fill={`url(#${id}nun)`} />
        <polygon points="256,128 316,188 256,248 196,188" fill={`url(#${id}gold)`} />
        <polygon points="256,128 196,188 256,188" fill="#FFF3C4" fillOpacity="0.75" />
        <polygon points="256,248 316,188 256,188" fill="#8F5A0B" fillOpacity="0.35" />
      </svg>
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={36} />
      <span className="font-serif text-2xl font-bold tracking-tight">Nuqta<span className="text-saffron">.</span></span>
    </span>
  );
}
