import type { Metadata } from "next";

export const siteConfig = {
  name: "Biblioteca 216",
  url: "https://216.empirical.workers.dev",
  description:
    "La biblioteca de física del ambiente 216, en la Facultad de Ciencias Físicas de San Marcos. Busca un libro y pídelo prestado.",
};

/** A page that sets its own image spreads this first, since Next.js replaces `openGraph` whole. */
export const siteOpenGraph = {
  type: "website",
  locale: "es_PE",
  siteName: siteConfig.name,
  images: [{ url: "/share.jpg", width: 1200, height: 630, alt: siteConfig.name }],
} satisfies Metadata["openGraph"];
