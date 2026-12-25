import { UserPlus } from "lucide-react";
import { Card } from "@/components/ui/card";

interface Match {
  id: string;
  name: string;
  email: string | null;
  /** Why this person cannot be picked. It takes the place of the address. */
  refusal?: string;
}

const ROW = "min-h-control w-full px-4 py-2 text-left";
const PRESSABLE = "transition-colors hover:bg-sunken active:bg-pressed";

function MatchText({ name, email, refusal }: Match) {
  return (
    <>
      <span className={refusal ? "truncate" : "truncate font-semibold"}>{name}</span>
      <span className="truncate text-sm text-muted-foreground">
        {refusal ?? email ?? "Falta su correo"}
      </span>
    </>
  );
}

/** Who a search for a person found, and the way on when they are not there. */
export function PersonMatches<Found extends Match>({
  people,
  onPick,
  onNew,
}: {
  people: Found[];
  onPick: (person: Found) => void;
  onNew: () => void;
}) {
  return (
    <Card className="overflow-hidden">
      <ul aria-label="Personas" className="divide-y">
        {people.map((person) => (
          <li key={person.id}>
            {person.refusal ? (
              <div className={`grid ${ROW}`}>
                <MatchText {...person} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onPick(person)}
                className={`grid ${ROW} ${PRESSABLE}`}
              >
                <MatchText {...person} />
              </button>
            )}
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={onNew}
            className={`flex items-center gap-2 font-semibold ${ROW} ${PRESSABLE}`}
          >
            <UserPlus aria-hidden className="size-4" />
            Persona nueva
          </button>
        </li>
      </ul>
    </Card>
  );
}
