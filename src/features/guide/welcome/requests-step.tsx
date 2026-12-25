import { useState } from "react";
import { TodayLists } from "@/features/loans/components/today-lists";
import { todayOf } from "../practice/desk-state";
import { PracticeDeskProvider, PracticeWindow } from "../practice/practice-frame";
import { askedDesk } from "../practice/samples";
import { type PracticeRules, usePracticeDesk } from "../practice/use-practice-desk";
import { StepFrame, TaskList } from "./step-frame";

interface RequestsStepProps {
  now: number;
  rules: PracticeRules;
  arrived: boolean;
}

export function RequestsStep({ now, rules, arrived }: RequestsStepProps) {
  const [rendered] = useState(() => new Date(now));
  const { desk, actions, done } = usePracticeDesk(askedDesk(rendered), rules);

  return (
    <StepFrame
      arrived={arrived}
      title="Hoy te dice qué falta"
      text="Ana pidió un libro desde el sitio. Sácalo del estante y apártalo: le llega un aviso para que venga por él."
      stage={
        <PracticeDeskProvider actions={actions}>
          <PracticeWindow className="mx-auto max-w-measure">
            <TodayLists today={todayOf(desk, rendered)} />
          </PracticeWindow>
        </PracticeDeskProvider>
      }
    >
      <TaskList
        tasks={[
          { label: "Aparta el libro", done: done.has("setAside") },
          { label: "Entrégalo cuando Ana venga", done: done.has("lendCopy") },
        ]}
      />
    </StepFrame>
  );
}
