import { siteConfig } from "@/config/site";
import type React from "react";
import type { Metadata, Viewport } from "next";
import { Archivo, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Toaster } from "@/components/ui/toaster";
import { ViewTransition } from "react";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: {
    default: `Biblioteca 216 — ${siteConfig.name}`,
    template: `%s - ${siteConfig.name}`,
  },
  metadataBase: new URL(siteConfig.url),
  description: siteConfig.description,
  keywords: ["biblioteca", "fisica", "216", "caefisica"],
  authors: [
    {
      name: "@caefisica",
      url: "https://caefisica.com",
    },
  ],
  creator: "David Duran",
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
};

// The browser paints its bar before it reads the stylesheet, so it cannot use `--background`.
/* oxlint-disable design-tokens/no-raw-values -- These are the two values of `--background`. */
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f6" },
    { media: "(prefers-color-scheme: dark)", color: "#151617" },
  ],
  // The page shrinks above the keyboard, so a toast is never under it.
  interactiveWidget: "resizes-content",
};
/* oxlint-enable design-tokens/no-raw-values */

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${archivo.variable} ${geistMono.variable}`}>
      <body>
        <a
          href="#contenido"
          className="fixed left-2 top-2 z-100 -translate-y-16 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:translate-y-0"
        >
          Saltar al contenido
        </a>
        <div className="flex min-h-dvh flex-col">
          <Header />
          <main id="contenido" className="flex-1">
            <ViewTransition name="page">{children}</ViewTransition>
          </main>
          <Footer />
        </div>
        <Toaster />
      </body>
    </html>
  );
}
