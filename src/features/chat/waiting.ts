import type { WaitingRequest } from "@/features/loans/types";

/** The requests that can be set aside, each with its own copy: none is promised to two readers. */
export function withTheirCopy(waiting: WaitingRequest[]) {
  const taken = new Set<string>();
  return waiting.flatMap((request) => {
    const copy = request.lendableCopies.find(({ id }) => !taken.has(id));
    if (!copy) return [];
    taken.add(copy.id);
    return [{ ...request, copy }];
  });
}
