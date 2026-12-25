import { boundCover, clothAt } from "@/components/catalogue/cloth";
import { cn } from "@/lib/utils";
import type { TeamMember } from "../repository";

const cover = "flex flex-col items-start py-5 pr-3 pl-6";

/** Each volunteer as a book of this library: the name is its title, and the year its label. */
export function TeamCovers({
  members,
  children,
}: {
  members: TeamMember[];
  /** What stands on the shelf after the last person. */
  children?: React.ReactNode;
}) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-5">
      {members.map(({ id, name, line, sinceYear }, index) => (
        <li key={id} className={cn(boundCover, clothAt(index), cover)}>
          <p className="max-w-full text-2xl font-semibold break-words">{name}</p>
          {line && <p className="mt-2 line-clamp-5 max-w-full text-sm break-words">{line}</p>}
          {sinceYear && (
            <p className="mt-auto rounded-sm bg-cloth-label px-2 py-1 text-xs text-cloth-label-ink tabular-nums">
              Desde {sinceYear}
            </p>
          )}
        </li>
      ))}
      {children && <li>{children}</li>}
    </ul>
  );
}

/** The place on the shelf that waits for the next volunteer. */
export function CoverGap({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className={cn(
        cover,
        "aspect-cover rounded-sm border-2 border-dashed border-muted-foreground text-2xl font-semibold transition-colors hover:border-foreground hover:bg-sunken",
      )}
    >
      {children}
    </a>
  );
}
