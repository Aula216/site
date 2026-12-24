import { BackLink } from "@/components/ui/back-link";
import { cn } from "@/lib/utils";

const widths = {
  /** A form or a list read from top to bottom. */
  prose: "max-w-measure",
  /** A calendar, a table or an editor that uses all the room there is. */
  full: "",
} as const;

interface StaffPageProps extends Omit<React.ComponentProps<"div">, "title"> {
  title: React.ReactNode;
  /** One sentence, when the title does not say what the page does. */
  description?: React.ReactNode;
  /** The one thing the page is opened for, at the end of the title. */
  action?: React.ReactNode;
  back?: { href: string; label: string };
  width?: keyof typeof widths;
}

/**
 * The frame of every staff page: what it is, its main action, then its one subject. Both widths
 * start at the same left edge, so the title stays in place from page to page.
 */
export function StaffPage({
  title,
  description,
  action,
  back,
  width = "prose",
  className,
  children,
  ...props
}: StaffPageProps) {
  return (
    <div className="mx-auto w-full max-w-page px-4 pt-6 pb-12 sm:px-6 lg:px-8 lg:pt-10">
      <div className={widths[width]}>
        {back && <BackLink href={back.href}>{back.label}</BackLink>}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h1 className="min-w-0 font-display text-2xl font-semibold">{title}</h1>
          {action}
        </div>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        <div className={cn("mt-6", className)} {...props}>
          {children}
        </div>
      </div>
    </div>
  );
}
