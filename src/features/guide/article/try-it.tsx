"use client";

import { useState } from "react";
import { DeskBox } from "@/features/loans/components/desk-box";
import { TodayLists } from "@/features/loans/components/today-lists";
import { type PracticeDesk, todayOf } from "../practice/desk-state";
import { PracticeDeskProvider, PracticeWindow } from "../practice/practice-frame";
import { RoomStage } from "../practice/room-stage";
import { askedDesk, busyDesk, quietDesk } from "../practice/samples";
import { type PracticeRules, usePracticeDesk } from "../practice/use-practice-desk";
import { usePracticeRoom } from "../practice/use-practice-room";

interface PracticeProps {
  /** When the server made the page, in milliseconds. */
  now: number;
  rules: PracticeRules;
}

function Stage({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure>
      <div className="rounded-lg bg-ground p-3 shadow-raised sm:p-6">{children}</div>
      <figcaption className="mt-2 text-sm text-muted-foreground">
        {caption} Es de prueba: nada se guarda.
      </figcaption>
    </figure>
  );
}

export function RoomPractice({ now }: PracticeProps) {
  const room = usePracticeRoom(now);
  return (
    <Stage caption="Abre la sala y mira cómo cambia el aviso del sitio.">
      <RoomStage now={now} room={room} />
    </Stage>
  );
}

export function DeskPractice({ now, rules }: PracticeProps) {
  const [start] = useState(() => quietDesk(new Date(now)));
  const { actions } = usePracticeDesk(start, rules);
  return (
    <Stage caption="Busca «mecánica» para prestarlo a Lucía, o «óptica» para recibirlo de Diego.">
      <PracticeDeskProvider actions={actions}>
        <PracticeWindow>
          <DeskBox />
        </PracticeWindow>
      </PracticeDeskProvider>
    </Stage>
  );
}

interface ListsPracticeProps extends PracticeProps {
  caption: string;
  startAt: (now: Date) => PracticeDesk;
}

function ListsPractice({ now, rules, caption, startAt }: ListsPracticeProps) {
  const [rendered] = useState(() => new Date(now));
  const { desk, actions } = usePracticeDesk(startAt(rendered), rules);
  return (
    <Stage caption={caption}>
      <PracticeDeskProvider actions={actions}>
        <PracticeWindow>
          <TodayLists today={todayOf(desk, rendered)} />
        </PracticeWindow>
      </PracticeDeskProvider>
    </Stage>
  );
}

export function DayPractice(props: PracticeProps) {
  return (
    <ListsPractice
      {...props}
      startAt={busyDesk}
      caption="Un día con algo en cada lista. Presiona los botones hasta vaciarlas."
    />
  );
}

export function RequestPractice(props: PracticeProps) {
  return (
    <ListsPractice
      {...props}
      startAt={askedDesk}
      caption="Aparta el libro que pidió Ana y luego entrégaselo."
    />
  );
}
