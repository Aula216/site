"use client";

import { createContext, use } from "react";
import { findPeople } from "@/features/users/actions";
import { lendCopy, refuseRequest, reopenLoan, returnLoan, searchDesk, setAside } from "../actions";

const ON_THE_SERVER = {
  findPeople,
  lendCopy,
  refuseRequest,
  reopenLoan,
  returnLoan,
  searchDesk,
  setAside,
};

export type DeskActions = typeof ON_THE_SERVER;

/**
 * What the parts of the desk call. The guide gives them a practice desk instead of the server, so
 * a new librarian uses the same controls and nothing is saved.
 */
export const DeskActionsContext = createContext<DeskActions>(ON_THE_SERVER);

export const useDeskActions = () => use(DeskActionsContext);
