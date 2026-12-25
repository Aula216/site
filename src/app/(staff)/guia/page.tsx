import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { GuidePanel } from "@/features/guide/components/guide-panel";
import { guideHref } from "@/features/guide/pages";
import { guideOf } from "@/features/guide/reading";

export const metadata: Metadata = { title: "Guía" };

export default async function GuideIndexPage() {
  const { user } = await requirePermissionPage("loan.handle");

  return (
    <StaffPage
      title="Guía"
      description="Cómo se atiende el 216, paso a paso."
      action={
        <Link href="/bienvenida" className={buttonVariants()}>
          Ver la bienvenida
        </Link>
      }
      panel={<GuidePanel role={user.role} />}
    >
      {guideOf(user.role).map(({ label, pages }) => (
        <section key={label} aria-label={label}>
          <SectionTitle className="mb-2">{label}</SectionTitle>
          <CardList>
            {pages.map((page) => (
              <CardRow key={page.slug} className="flex min-h-control items-center gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={guideHref(page)}
                    {...rowLink}
                    className={`font-semibold ${rowLink.className}`}
                  >
                    {page.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">{page.description}</p>
                </div>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </CardRow>
            ))}
          </CardList>
        </section>
      ))}
    </StaffPage>
  );
}
