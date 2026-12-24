import { BackLink } from "@/components/ui/back-link";
import { Column } from "@/components/ui/column";
import { AreaPanel } from "./area-panel";
import { StaffHeading } from "./staff-heading";

interface StaffPageProps {
  title: React.ReactNode;
  /** One sentence: what the page does. Required, so the content starts at one height. */
  description: React.ReactNode;
  /** The one thing the page is opened for, always at the end of the title. */
  action?: React.ReactNode;
  back?: { href: string; label: string };
  /** What narrows the page: its search, filters or the week it shows. */
  toolbar?: React.ReactNode;
  /** What stays in view beside the content, below the pages of the area. */
  panel?: React.ReactNode;
  /** The page is still loading. Announced to a screen reader. */
  loading?: string;
  children: React.ReactNode;
}

/**
 * The frame of every staff page. It takes no width and no class, so the title, the action, the
 * toolbar and the content sit in the same place on all of them.
 */
export function StaffPage({
  title,
  description,
  action,
  back,
  toolbar,
  panel,
  loading,
  children,
}: StaffPageProps) {
  return (
    <>
      <AreaPanel>{panel}</AreaPanel>

      <main id="contenido" className="min-w-0 flex-1">
        <Column width="panel" className="pt-4 pb-12 lg:pt-10 lg:pb-16">
          {back && <BackLink href={back.href}>{back.label}</BackLink>}

          <header>
            <div className="flex min-h-control items-center justify-between gap-4">
              <StaffHeading>{title}</StaffHeading>
              {action && <div className="shrink-0">{action}</div>}
            </div>
            <p className="mt-1 text-pretty text-muted-foreground">{description}</p>
          </header>

          {toolbar && <div className="mt-6">{toolbar}</div>}

          <div
            className="mt-6 grid grid-cols-1 gap-8"
            {...(loading && { role: "status", "aria-busy": true })}
          >
            {loading && <span className="sr-only">{loading}</span>}
            {children}
          </div>
        </Column>
      </main>
    </>
  );
}
