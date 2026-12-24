import { cn } from "@/lib/utils";
import { Column } from "./column";

interface PageProps extends React.ComponentProps<"div"> {
  width?: React.ComponentProps<typeof Column>["width"];
}

/** The content of a page, under its title. */
export function Page({ width = "column", className, ...props }: PageProps) {
  return (
    <Column width={width} className="pt-6 pb-8 sm:pt-8 sm:pb-12">
      <div className={className} {...props} />
    </Column>
  );
}

export function PageTitle({ className, ...props }: React.ComponentProps<"h1">) {
  return (
    // oxlint-disable-next-line jsx-a11y/heading-has-content -- The caller passes the heading text in `props.children`.
    <h1 className={cn("text-2xl font-semibold", className)} {...props} />
  );
}

export function SectionTitle({
  as: Tag = "h2",
  className,
  ...props
}: React.ComponentProps<"h2"> & { as?: "h2" | "h3" }) {
  return <Tag className={cn("text-base font-semibold", className)} {...props} />;
}
