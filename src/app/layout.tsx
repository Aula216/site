import { siteConfig, siteOpenGraph } from "@/config/site";
import type React from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  authors: [{ name: "@caefisica", url: "https://web.caefisica.workers.dev" }],
  creator: "David Duran",
  openGraph: siteOpenGraph,
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
};

// The browser paints its bar before it reads the stylesheet, so it cannot use `--background`.
/* oxlint-disable design-tokens/no-raw-values -- These are the values of `--background`. */
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fdfdfd" },
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
  ],
  // The page shrinks above the keyboard, so a toast is never under it.
  interactiveWidget: "resizes-content",
};
/* oxlint-enable design-tokens/no-raw-values */

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geist.variable} ${geistMono.variable}`}>
      <body>
        <a
          href="#contenido"
          className="fixed left-2 top-2 z-100 -translate-y-16 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:translate-y-0 print:hidden"
        >
          Saltar al contenido
        </a>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
