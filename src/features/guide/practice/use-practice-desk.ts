import { useRef, useState } from "react";
import type { DeskActions } from "@/features/loans/components/desk-actions";
import { formatDay } from "@/features/loans/format";
import type { DeskCopy } from "@/features/loans/types";
import type { ActionResult } from "@/lib/action";
import { DAY_MS, endOfLimaDay } from "@/lib/lima";
import { Err, Ok } from "@/lib/result";
import { normalizeSearch } from "@/lib/search-text";
import * as state from "./desk-state";
import { PRACTICE_READERS } from "./samples";

export interface PracticeRules {
  loanDays: number;
  holdDays: number;
}

const daysFromNow = (days: number) => endOfLimaDay(new Date(Date.now() + days * DAY_MS));

const refused = (message: string): ActionResult<never> => Err({ code: "failed", message });

/** A desk that lives in the page. It answers what the server would, and forgets it on leaving. */
export function usePracticeDesk(start: state.PracticeDesk, rules: PracticeRules) {
  const [desk, setDesk] = useState(start);
  const [done, setDone] = useState<ReadonlySet<keyof DeskActions>>(new Set());
  const readers = useRef([...PRACTICE_READERS]);
  const returned = useRef(new Map<string, DeskCopy>());

  function move(action: keyof DeskActions, next: state.PracticeDesk) {
    setDesk(next);
    setDone((before) => new Set(before).add(action));
  }

  const actions: DeskActions = {
    searchDesk: async ({ query }) => Ok(state.findCopies(desk, query)),

    findPeople: async ({ query }) => {
      const wanted = normalizeSearch(query);
      return Ok(
        readers.current.filter(({ name, email }) =>
          normalizeSearch(`${name} ${email}`).includes(wanted),
        ),
      );
    },

    lendCopy: async ({ code, email, newName }) => {
      let reader = readers.current.find((each) => each.email === email);
      if (!reader) {
        reader = { name: newName || email, email };
        readers.current.push(reader);
      }
      const dueAt = daysFromNow(rules.loanDays);
      const lent = state.lend(desk, code, reader, dueAt);
      if (!lent) return refused("Ese ejemplar figura prestado. Recíbelo primero.");
      move("lendCopy", lent.desk);
      return Ok({ title: lent.title, reader: reader.name, due: formatDay(dueAt) });
    },

    returnLoan: async ({ loanId }) => {
      const back = state.receive(desk, loanId);
      if (!back) return refused("El préstamo ya estaba cerrado.");
      returned.current.set(loanId, back.loan);
      move("returnLoan", back.desk);
      return Ok(back.received);
    },

    reopenLoan: async ({ loanId }) => {
      const loan = returned.current.get(loanId);
      if (loan) setDesk((now) => state.reopen(now, loan));
      return Ok(undefined);
    },

    setAside: async ({ requestId, copyId }) => {
      const heldUntil = daysFromNow(rules.holdDays);
      const next = state.setAside(desk, requestId, copyId, heldUntil);
      if (!next) return refused("El pedido ya fue atendido.");
      move("setAside", next);
      return Ok({ heldUntil });
    },

    refuseRequest: async ({ requestId }) => {
      move("refuseRequest", state.withoutRequest(desk, requestId));
      return Ok(undefined);
    },
  };

  return { desk, actions, done };
}
