import { VisitAside } from "@/app/visit-aside";
import { ReaderPage } from "@/components/layout/reader-page";
import { StaffPage } from "@/components/staff/staff-page";
import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";

interface OwnPageProps {
  title: string;
  description: string;
  /** The page is still loading. Announced to a screen reader. */
  loading?: string;
  children: React.ReactNode;
}

/** The frame of a page about the person who opens it, in the shell that the layout chose. */
export async function OwnPage(props: OwnPageProps) {
  const { user } = await getCurrentSession();
  return can(user, "loan.handle") ? (
    <StaffPage {...props} />
  ) : (
    <ReaderPage {...props} aside={<VisitAside />} />
  );
}
