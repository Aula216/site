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
    <Column width="column" className="pt-8 sm:pt-12">
      <PageTitle>{title}</PageTitle>
      {children && <div className="mt-1 text-pretty text-muted-foreground">{children}</div>}
    </Column>
  );
}
