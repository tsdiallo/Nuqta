import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ServiceWorkerRegistration } from "@/components/navigation/service-worker-registration";
import { LearningProvider } from "@/components/navigation/learning-provider";

const notoNaskhArabic = localFont({
  src: "./fonts/NotoNaskhArabic-Variable.woff2",
  variable: "--font-noto-naskh-arabic",
  display: "swap",
  weight: "400 700",
});

export const metadata: Metadata = {
  title: "Nuqta — Apprendre à lire l’arabe",
  description: "Apprentissage local et progressif de la lecture et de l’écriture arabe.",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Nuqta" },
};

export const viewport: Viewport = {
  themeColor: "#082E4A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${notoNaskhArabic.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col"><ServiceWorkerRegistration /><LearningProvider>{children}</LearningProvider></body>
    </html>
  );
}
