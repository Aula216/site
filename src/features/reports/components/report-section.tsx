import { SectionTitle } from "@/components/ui/page";

interface ReportSectionProps {
  id: string;
  /** What the section found, not only what it is about. */
  title: string;
  detail?: React.ReactNode;
  children?: React.ReactNode;
}

export function ReportSection({ id, title, detail, children }: ReportSectionProps) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-1 gap-4">
      <div>
        <SectionTitle id={id}>{title}</SectionTitle>
        {detail && <p className="text-sm text-pretty text-muted-foreground">{detail}</p>}
      </div>
      {children}
    </section>
  );
}
