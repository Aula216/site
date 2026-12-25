import { Column } from "./column";

interface HeroProps {
  title: string;
  /** What backs the title, in one or two sentences. */
  children: React.ReactNode;
  action?: React.ReactNode;
}

/** The opening of a page that tells a story instead of listing something. */
export function Hero({ title, children, action }: HeroProps) {
  return (
    <Column className="pt-10 pb-12 sm:pt-20 sm:pb-16">
      <h1 className="max-w-column text-4xl font-semibold">{title}</h1>
      <div className="mt-5 max-w-measure text-lg text-pretty text-muted-foreground">{children}</div>
      {action && <div className="mt-6">{action}</div>}
    </Column>
  );
}

/** A part of such a page, under a title that can be read from across the room. */
export function Chapter({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Column className="py-10 sm:py-14">
      <section aria-labelledby={id}>
        <h2 id={id} className="scroll-mt-6 text-3xl font-semibold">
          {title}
        </h2>
        {lead && <p className="mt-2 max-w-measure text-lg text-muted-foreground">{lead}</p>}
        <div className="mt-8">{children}</div>
      </section>
    </Column>
  );
}
