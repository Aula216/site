import type { Area } from "./kinds";

/** A row of the log as it is stored. */
export interface LoggedEvent {
  id: number;
  at: Date;
  actorId: string | null;
  actor: string | null;
  kind: string;
  subjectId: string;
  detail: string | null;
}

/** What an id in the log is called, and where to see it. */
export interface Named {
  label: string;
  href?: string;
}

export type Names = ReadonlyMap<string, Named>;

/** One value of a change. An edit has the value it replaced. */
export interface ChangedValue {
  label: string;
  before?: string;
  after: string;
}

export interface Change {
  id: number;
  at: Date;
  who: string;
  did: string;
  subject: Named | null;
  values: ChangedValue[];
}

export interface ChangeLog {
  changes: Change[];
  people: { id: string; name: string }[];
  area: Area | null;
  who: string | null;
  page: number;
  pageSize: number;
  total: number;
}
