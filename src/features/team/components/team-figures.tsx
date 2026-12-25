import type { TeamMember } from "../repository";
import { MovingFigure } from "./moving-figure";
import styles from "./team-figures.module.css";

/** The volunteers as people who stand side by side, each over their name. */
export function TeamFigures({
  members,
  children,
}: {
  members: TeamMember[];
  /** Who stands after the last person. */
  children?: React.ReactNode;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-5">
      {members.map(({ id, name, line, sinceYear, figure }, place) => (
        <li key={id} className="min-w-0 text-center">
          <div className={styles.ground}>
            <MovingFigure figure={figure} place={place} />
          </div>
          <p className="mt-3 text-xl font-semibold wrap-anywhere">{name}</p>
          {sinceYear && (
            <p className="text-sm text-muted-foreground tabular-nums">Desde {sinceYear}</p>
          )}
          {line && <p className="mt-2 text-base text-pretty wrap-anywhere">{line}</p>}
        </li>
      ))}
      {children && <li className="min-w-0 text-center">{children}</li>}
    </ul>
  );
}

/** The outline of a person who has no figure yet. */
export const FigureOutline = () => <span aria-hidden className={styles.outline} />;

/** The outline of whoever comes next. */
export function YourPlace({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className={styles.yours}>
      <FigureOutline />
      <span className="mt-3 block text-xl font-semibold underline decoration-1 underline-offset-4">
        {children}
      </span>
    </a>
  );
}
