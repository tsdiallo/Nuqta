import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nuqta — Apprendre à lire l’arabe",
    short_name: "Nuqta",
    description: "Lecture et écriture de l’arabe, pas à pas et hors ligne.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F2E9",
    theme_color: "#082E4A",
    orientation: "portrait",
    lang: "fr",
    icons: [
      { src: "/icons/nuqta.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/nuqta.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
