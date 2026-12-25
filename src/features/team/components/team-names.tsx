import type { TeamMember } from "../repository";

/** The names are the page, so they are its largest text after the title. */
export function TeamNames({ members }: { members: TeamMember[] }) {
  return (
    <ul className="grid gap-x-16 gap-y-8 sm:grid-cols-2">
      {members.map(({ id, name, line, sinceYear }) => (
        <li key={id} className="min-w-0">
          <p className="text-3xl font-semibold wrap-anywhere">{name}</p>
          {line && <p className="mt-1 text-lg text-pretty wrap-anywhere">{line}</p>}
          {sinceYear && <p className="mt-1 text-sm text-muted-foreground">Desde {sinceYear}</p>}
        </li>
      ))}
    </ul>
  );
}
