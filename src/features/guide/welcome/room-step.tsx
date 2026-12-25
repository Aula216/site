import { RoomStage } from "../practice/room-stage";
import { usePracticeRoom } from "../practice/use-practice-room";
import { StepFrame, TaskList } from "./step-frame";

export function RoomStep({ now, arrived }: { now: number; arrived: boolean }) {
  const room = usePracticeRoom(now);
  const isOpen = room.desk.present.length > 0;

  return (
    <StepFrame
      arrived={arrived}
      title="Abre la sala al llegar"
      text="Dices hasta qué hora te quedas y el sitio avisa a todos que hay alguien. Así también queda tu asistencia."
      stage={<RoomStage now={now} room={room} />}
    >
      <TaskList
        tasks={[
          { label: "Abre la sala", done: room.opened },
          { label: "Ciérrala, como al irte", done: room.opened && !isOpen },
        ]}
      />
    </StepFrame>
  );
}
