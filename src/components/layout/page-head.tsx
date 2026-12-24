import { Column } from "@/components/ui/column";
import { PageTitle } from "@/components/ui/page";

interface PageHeadProps {
  title: React.ReactNode;
  /** One or two sentences under the title. */
  children?: React.ReactNode;
}

/** The title of a reader's page, on the column of its content. */
export function PageHead({ title, children }: PageHeadProps) {
  return (
    <Column width="column" className="pt-6 sm:pt-12">
      <div className="flex min-h-control items-center">
        <PageTitle>{title}</PageTitle>
      </div>
      {children && <div className="mt-1 text-pretty text-muted-foreground">{children}</div>}
    </Column>
  );
}
