/**
 * Time in the room, as `42 h` or `25 min`. The minutes of a long time do not change a report.
 * The space does not break, so a number is never left without its unit.
 */
export const formatHoursSpent = (minutes: number) =>
  minutes < 60 ? `${minutes}\u00a0min` : `${Math.round(minutes / 60)}\u00a0h`;
