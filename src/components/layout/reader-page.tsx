import { Column } from "@/components/ui/column";
import { PageTitle } from "@/components/ui/page";

interface ReaderPageProps {
  title: React.ReactNode;
  /** One or two sentences under the title. */
  description?: React.ReactNode;
  /** What helps beside the content, such as the hours of the room. It goes last on a phone. */
  aside?: React.ReactNode;
  /** The page is still loading. Announced to a screen reader. */
  loading?: string;
  children: React.ReactNode;
}

/** The frame of a reader's page. It starts at the edge of the header, with the content first. */
export function ReaderPage({ title, description, aside, loading, children }: ReaderPageProps) {
  return (
    <Column className="grid grid-cols-1 gap-x-16 gap-y-10 pt-6 pb-12 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="max-w-column min-w-0">
        <header>
          <PageTitle>{title}</PageTitle>
          {description && (
            <div className="mt-1 text-pretty text-muted-foreground">{description}</div>
          )}
        </header>
        <div
          className="mt-8 grid grid-cols-1 gap-10"
          {...(loading && { role: "status", "aria-busy": true })}
        >
          {loading && <span className="sr-only">{loading}</span>}
          {children}
        </div>
      </div>
      {aside && (
        <aside
          aria-label="Más información"
          className="grid content-start gap-4 self-start border-t pt-6 text-sm text-pretty text-muted-foreground lg:sticky lg:top-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
        >
          {aside}
        </aside>
      )}
    </Column>
  );
}
