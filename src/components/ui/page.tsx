import { cn } from "@/lib/utils";
import { Column } from "./column";

const widths = {
  prose: "max-w-measure",
  form: "max-w-sm",
  page: "",
} as const;

interface PageProps extends React.ComponentProps<"div"> {
  width?: keyof typeof widths;
}

/** Every width starts at the same left edge, under the logo and the title. */
export function Page({ width = "page", className, ...props }: PageProps) {
  return (
    <Column className="pt-6 pb-8 sm:pt-8 sm:pb-12">
      <div className={cn(widths[width], className)} {...props} />
    </Column>
  );
}

export function PageTitle({ className, ...props }: React.ComponentProps<"h1">) {
  return (
    // oxlint-disable-next-line jsx-a11y/heading-has-content -- The caller passes the heading text in `props.children`.
    <h1 className={cn("font-display text-2xl font-semibold sm:text-3xl", className)} {...props} />
  );
}

export function SectionTitle({
  as: Tag = "h2",
  className,
  ...props
}: React.ComponentProps<"h2"> & { as?: "h2" | "h3" }) {
  return <Tag className={cn("font-display text-lg font-semibold", className)} {...props} />;
}
