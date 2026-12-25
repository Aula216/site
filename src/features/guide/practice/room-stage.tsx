import { useState } from "react";
import { LogoMark } from "@/components/layout/logo";
import { HeaderSign } from "@/features/calendar/components/open-sign";
import { RoomNow } from "@/features/calendar/components/room-day";
import { PracticeWindow } from "./practice-frame";
import type { usePracticeRoom } from "./use-practice-room";

interface RoomStageProps {
  now: number;
  room: ReturnType<typeof usePracticeRoom>;
}

/** The room of the panel over the sign of the site, which answers it. */
export function RoomStage({ now, room: { desk, sign, actions } }: RoomStageProps) {
  // The first moment is enough: a refresh of the page must not start the practice again.
  const [rendered] = useState(now);

  return (
    <div className="mx-auto grid max-w-measure gap-6">
      <PracticeWindow label="Tu panel">
        <RoomNow desk={desk} actions={actions} />
      </PracticeWindow>
      <PracticeWindow label="Lo que ven los lectores" still>
        <div className="flex items-center justify-between gap-4 text-sm font-semibold">
          <LogoMark />
          <HeaderSign sign={sign} rendered={rendered} />
        </div>
      </PracticeWindow>
    </div>
  );
}
