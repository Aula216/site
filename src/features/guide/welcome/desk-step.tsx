import { useState } from "react";
import { DeskBox, type Found } from "@/features/loans/components/desk-box";
import { findCopies } from "../practice/desk-state";
import { PracticeDeskProvider, PracticeWindow } from "../practice/practice-frame";
import { quietDesk } from "../practice/samples";
import { type PracticeRules, usePracticeDesk } from "../practice/use-practice-desk";
import { StepFrame, TaskList } from "./step-frame";

interface DeskStepProps {
  now: number;
  rules: PracticeRules;
  arrived: boolean;
}

export function DeskStep({ now, rules, arrived }: DeskStepProps) {
  const [start] = useState(() => quietDesk(new Date(now)));
  const { desk, actions, done } = usePracticeDesk(start, rules);
  // Each search that a task prepares is a new box, with the search already made.
  const [prepared, setPrepared] = useState({
    found: null as Found | null,
    times: 0,
    focused: false,
  });

  function prepare(query: string) {
    const found = { query, copies: findCopies(desk, query), at: new Date() };
    // On a phone the keyboard would cover the match, which is pressed with the finger.
    const focused = !window.matchMedia("(pointer: coarse)").matches;
    setPrepared(({ times }) => ({ found, times: times + 1, focused }));
  }

  return (
    <StepFrame
      arrived={arrived}
      title="Presta y recibe desde el mismo lugar"
      text="Busca el libro o a la persona, o escanea el QR del libro. El sitio sabe si toca prestarlo o recibirlo."
      stage={
        <PracticeDeskProvider actions={actions}>
          <PracticeWindow className="mx-auto max-w-measure">
            <DeskBox key={prepared.times} initial={prepared.found} focused={prepared.focused} />
          </PracticeWindow>
        </PracticeDeskProvider>
      }
    >
      <TaskList
        tasks={[
          {
            label: "Presta Mecánica Clásica a Lucía",
            done: done.has("lendCopy"),
            onTry: () => prepare("Mecánica Clásica"),
          },
          {
            label: "Recibe Óptica",
            done: done.has("returnLoan"),
            onTry: () => prepare("Óptica"),
          },
        ]}
      />
    </StepFrame>
  );
}
