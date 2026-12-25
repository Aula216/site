"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { saveFigure } from "@/features/team/actions";
import { FigureBuilder } from "@/features/team/components/figure-builder";
import type { TeamMember } from "@/features/team/repository";
import type { Figure } from "@/lib/db/schema/figure";
import { isErr } from "@/lib/result";
import { cn } from "@/lib/utils";
import { finishWelcome } from "../actions";
import type { PracticeRules } from "../practice/use-practice-desk";
import { DeskStep } from "./desk-step";
import { HelloStep } from "./hello-step";
import { RequestsStep } from "./requests-step";
import { RoomStep } from "./room-step";
import { StepFrame } from "./step-frame";

const STEPS = ["Hola", "Abrir la sala", "Prestar y recibir", "Pedidos", "Tu figura"];
const LAST = STEPS.length - 1;

/** Where the person is, as in `?paso=2`, so the back button of the browser goes one step back. */
function useStep() {
  const typed = Number(useSearchParams().get("paso") ?? 1);
  const step = Number.isInteger(typed) ? Math.min(Math.max(typed - 1, 0), LAST) : 0;
  const [first] = useState(step);
  const [moved, setMoved] = useState(false);

  function goTo(next: number) {
    setMoved(true);
    window.history.pushState(null, "", `?paso=${next + 1}`);
  }

  return { step, arrived: moved || step !== first, goTo };
}

function Dots({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="sr-only">
        Paso {step + 1} de {STEPS.length}: {STEPS[step]}
      </span>
      {STEPS.map((name, index) => (
        <span
          key={name}
          aria-hidden
          className={cn(
            "h-1.5 rounded-full transition-colors",
            index === step ? "w-4 bg-foreground" : "w-1.5 bg-input",
          )}
        />
      ))}
    </div>
  );
}

interface WelcomeProps {
  name: string;
  /** When the server made the page, in milliseconds. */
  now: number;
  rules: PracticeRules;
  figure: Figure | null;
  /** Where whoever has none starts from. */
  suggested: Figure;
  others: TeamMember[];
}

/** What a volunteer goes through on their first day: they do the work once, on practice books. */
export function Welcome({ name, now, rules, figure, suggested, others }: WelcomeProps) {
  const router = useRouter();
  const { step, arrived, goTo } = useStep();
  const { busy, error, run } = useChange();
  const [own, setOwn] = useState(figure ?? suggested);

  async function leave(chosen: Figure | null) {
    const left = await run(async () => {
      const saved = chosen && (await saveFigure({ figure: chosen }));
      return saved && isErr(saved) ? saved : finishWelcome({});
    });
    if (left) router.push("/hoy");
  }

  return (
    <div
      data-bottom-actions
      className="flex min-h-0 flex-1 flex-col bg-surface sm:flex-none sm:overflow-hidden sm:rounded-lg sm:shadow-dialog"
    >
      {step === 0 && <HelloStep name={name} arrived={arrived} figure={figure} others={others} />}
      {step === 1 && <RoomStep now={now} arrived={arrived} />}
      {step === 2 && <DeskStep now={now} rules={rules} arrived={arrived} />}
      {step === 3 && <RequestsStep now={now} rules={rules} arrived={arrived} />}
      {step === LAST && (
        <StepFrame
          arrived={arrived}
          title="Así te verán en El equipo"
          text="Arma tu figura. La cambias cuando quieras en Mi cuenta."
          stage={<FigureBuilder value={own} onChange={setOwn} />}
        />
      )}

      <div className="px-4 pt-4 pb-sheet-bottom sm:px-8 sm:pb-6">
        <FormError message={error} />
        <div className="flex items-center justify-between gap-4">
          <Dots step={step} />
          <div className="flex gap-2">
            {step > 0 && step < LAST && (
              <Button variant="quiet" onClick={() => goTo(step - 1)}>
                Atrás
              </Button>
            )}
            {step < LAST ? (
              <Button variant="primary" onClick={() => goTo(step + 1)}>
                {step === 0 ? "Empezar" : "Continuar"}
              </Button>
            ) : (
              <>
                <Button variant="quiet" disabled={busy} onClick={() => void leave(null)}>
                  Ahora no
                </Button>
                <Button variant="primary" disabled={busy} onClick={() => void leave(own)}>
                  Guardar y entrar
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** For whoever already knows the work, or has a reader in front of them. */
export function SkipWelcome() {
  const router = useRouter();
  const { busy, run } = useChange();

  return (
    <Button
      variant="quiet"
      disabled={busy}
      onClick={async () => {
        if (await run(() => finishWelcome({}))) router.push("/hoy");
      }}
    >
      Saltar
    </Button>
  );
}
