import type { Shift } from "../types";

export interface ShiftProps {
  shift: Shift;
  today: number;
  selfId: string;
  /** Whether the reader of the week may give any shift to anyone. */
  plans: boolean;
  onChoose: (shift: Shift) => void;
}

/** Whether a tap can change anything: a past shift is a record, another person's is theirs. */
export const canChange = ({ shift, today, selfId, plans }: Omit<ShiftProps, "onChoose">) =>
  shift.day >= today && (plans || !shift.person || shift.person.id === selfId);

export const shiftName = ({ person }: Shift, selfId: string) =>
  person?.id === selfId ? "Tú" : (person?.name ?? "Libre");
