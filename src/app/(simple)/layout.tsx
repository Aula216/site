import { SiteShell } from "@/components/layout/site-shell";

/** Pages that do one short thing. The full footer would be taller than they are. */
export default function SimpleLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell footer="strip">{children}</SiteShell>;
}
