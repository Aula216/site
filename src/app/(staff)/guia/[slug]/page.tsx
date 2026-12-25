import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Article } from "@/features/guide/article/article";
import { PageSteps } from "@/features/guide/article/page-steps";
import { GuidePanel } from "@/features/guide/components/guide-panel";
import { CONTENTS } from "@/features/guide/contents";
import { GUIDE } from "@/features/guide/pages";
import { findGuidePage } from "@/features/guide/reading";

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  return { title: GUIDE.flatMap(({ pages }) => pages).find((page) => page.slug === slug)?.title };
}

export default async function GuideArticlePage({ params }: GuidePageProps) {
  const { user } = await requirePermissionPage("loan.handle");
  const found = findGuidePage(user.role, (await params).slug);
  if (!found) notFound();

  const { page, previous, next } = found;
  const { default: Content } = await CONTENTS[page.slug]();

  return (
    <StaffPage
      title={page.title}
      description={page.description}
      back={{ href: "/guia", label: "Guía" }}
      panel={<GuidePanel role={user.role} open={page.slug} />}
    >
      <Article>
        <Content />
      </Article>
      <PageSteps previous={previous} next={next} />
    </StaffPage>
  );
}
