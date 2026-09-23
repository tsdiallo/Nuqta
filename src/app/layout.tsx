import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nuqta — Apprendre à lire l’arabe",
  description: "Apprentissage local et progressif de la lecture et de l’écriture arabe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
