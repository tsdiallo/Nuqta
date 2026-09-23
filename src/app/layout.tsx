import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegistration } from "@/components/navigation/service-worker-registration";
import { LearningProvider } from "@/components/navigation/learning-provider";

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
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><ServiceWorkerRegistration /><LearningProvider>{children}</LearningProvider></body>
    </html>
  );
}
