import { Footer } from "./footer";
import { FooterStrip } from "./footer-strip";
import { Header } from "./header";

interface SiteShellProps {
  /** `strip` is for a page that can be shorter than the full footer. */
  footer?: "full" | "strip";
  children: React.ReactNode;
}

/** The frame of every page a reader opens. */
export function SiteShell({ footer = "full", children }: SiteShellProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      {footer === "strip" ? <FooterStrip /> : <Footer />}
    </div>
  );
}
