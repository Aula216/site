import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/layout/site-shell";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Page } from "@/components/ui/page";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <SiteShell footer="strip">
      <Page>
        <Empty
          as="h1"
          title="Esta página no existe"
          action={
            <Link href="/" className={buttonVariants({ variant: "secondary" })}>
              Buscar en el catálogo
            </Link>
          }
        >
          Puede que el enlace esté incompleto o que la página se haya movido.
        </Empty>
      </Page>
    </SiteShell>
  );
}
