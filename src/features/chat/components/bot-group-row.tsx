import { Button } from "@/components/ui/button";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { removeBotGroup } from "../actions";
import type { Group } from "../reply";

interface BotGroupRowProps {
  group: Group;
  title: string;
  /** What Sam does in the group. */
  purpose: string;
  /** What an admin writes in a group to choose it. */
  command: string;
  chosen: boolean;
}

export function BotGroupRow({ group, title, purpose, command, chosen }: BotGroupRowProps) {
  const { busy, error, run } = useChange();

  return (
    <ItemRow
      title={title}
      error={error}
      detail={
        chosen ? (
          purpose
        ) : (
          <>
            Sin elegir. Agrega a Sam al grupo y escribe ahí <code>{command}</code>.
          </>
        )
      }
      action={
        chosen && (
          <Button
            variant="quiet"
            disabled={busy}
            aria-label={`Quitar el ${title.toLowerCase()}`}
            onClick={() => run(() => removeBotGroup({ group }), "Grupo quitado")}
          >
            Quitar
          </Button>
        )
      }
    />
  );
}
