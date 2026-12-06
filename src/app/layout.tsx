import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ServiceWorkerRegistration } from "@/components/navigation/service-worker-registration";
import { LearningProvider } from "@/components/navigation/learning-provider";
import { THEME_BOOT_SCRIPT } from "@/features/theme/theme";
import { APP_START_SCRIPT, IS_MOBILE_APP } from "@/features/platform";
import { TV_BOOT_SCRIPT } from "@/features/tv";
import { TvRemote } from "@/components/navigation/tv-remote";

const notoNaskhArabic = localFont({
  src: "./fonts/NotoNaskhArabic-Variable.woff2",
  variable: "--font-noto-naskh-arabic",
  display: "swap",
  weight: "400 700",
});

// Amiri Quran (SIL Open Font License, see fonts/AmiriQuran-OFL.txt), offered in the Quran reader.
// Not preloaded: only learners who pick it in the reader settings download it (45 KB).
const amiriQuran = localFont({
  src: "./fonts/AmiriQuran-Arabic.woff2",
  variable: "--font-amiri-quran",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Nuqta — Apprendre à lire l’arabe",
  description: "Apprentissage local et progressif de la lecture et de l’écriture arabe.",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Nuqta" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#082E4A" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1A24" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme and data-tv are set before hydration by the boot scripts, hence suppressHydrationWarning.
    <html lang="fr" className={`${notoNaskhArabic.variable} ${amiriQuran.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT + TV_BOOT_SCRIPT }} />{IS_MOBILE_APP && <script dangerouslySetInnerHTML={{ __html: APP_START_SCRIPT }} />}</head>
      <body className="min-h-full flex flex-col"><ServiceWorkerRegistration /><TvRemote /><LearningProvider>{children}</LearningProvider></body>
    </html>
  );
}
