import { MovingFigure } from "@/features/team/components/moving-figure";
import { FigureOutline } from "@/features/team/components/team-figures";
import type { TeamMember } from "@/features/team/repository";
import type { Figure } from "@/lib/db/schema/figure";
import { cn } from "@/lib/utils";
import { StepFrame } from "./step-frame";

/** Two people stand at each side of whoever arrives. A phone has room for one. */
const BESIDE = 4;

interface HelloStepProps {
  name: string;
  arrived: boolean;
  figure: Figure | null;
  others: TeamMember[];
}

function Person({
  name,
  own = false,
  className,
  children,
}: {
  name: string;
  own?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <li className={cn("w-28 min-w-0 text-center sm:w-30", className)}>
      {children}
      <p className={cn("mt-2 truncate text-sm", own ? "font-semibold" : "text-muted-foreground")}>
        {name}
      </p>
    </li>
  );
}

/** The team in a row, with a place in the middle for whoever arrives. */
export function HelloStep({ name, arrived, figure, others }: HelloStepProps) {
  const beside = others.slice(0, BESIDE);
  const middle = Math.ceil(beside.length / 2);

  const personAt = (person: TeamMember, place: number) => (
    <Person
      key={person.id}
      name={person.name}
      className={cn((place < middle - 1 || place > middle) && "max-sm:hidden")}
    >
      <MovingFigure figure={person.figure} place={place} />
    </Person>
  );

  return (
    <StepFrame
      arrived={arrived}
      title={`Hola, ${name}. Ya eres parte del 216`}
      text="En dos minutos pruebas lo que hace quien atiende la sala. Los libros y las personas son de prueba, y nada se guarda."
      stage={
        <ul className="flex items-end justify-center gap-3 sm:gap-4">
          {beside.slice(0, middle).map((person, index) => personAt(person, index))}
          <Person name="Tú" own>
            {figure ? <MovingFigure figure={figure} place={BESIDE} /> : <FigureOutline />}
          </Person>
          {beside.slice(middle).map((person, index) => personAt(person, middle + index))}
        </ul>
      }
    />
  );
}
