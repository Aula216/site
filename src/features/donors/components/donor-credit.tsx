import { Fragment } from "react";
import { IntentLink } from "@/components/ui/intent-link";
import type { Donor } from "../types";

type Credited = Pick<Donor, "id" | "name">;

/** What goes before each name: nothing, a comma, and "y" before the last. */
function joinerAt(index: number, count: number) {
  if (index === 0) return "";
  return index === count - 1 ? " y " : ", ";
}

/** Thanks whoever gave the copies of a title. The same person can have given several. */
export function DonorCredit({ donors }: { donors: (Credited | null)[] }) {
  const byId = new Map(donors.flatMap((donor) => (donor ? [[donor.id, donor] as const] : [])));
  if (byId.size === 0) return null;

  return (
    <p className="text-sm text-pretty text-muted-foreground">
      Donado por{" "}
      {[...byId.values()].map(({ id, name }, index) => (
        <Fragment key={id}>
          {joinerAt(index, byId.size)}
          <IntentLink
            href={`/donors/${id}`}
            className="font-semibold wrap-anywhere text-foreground underline underline-offset-4 pointer-coarse:inline-flex pointer-coarse:min-h-control pointer-coarse:items-center"
          >
            {name}
          </IntentLink>
        </Fragment>
      ))}
    </p>
  );
}
