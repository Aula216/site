import { describeChange, idsOf } from "./format";
import { listEvents, listPeopleInLog, nameIds } from "./repository";
import type { ChangesQuery } from "./schemas";
import type { ChangeLog } from "./types";

const PAGE_SIZE = 50;

/** What people changed on the site, the newest first. */
export async function getChanges(query: ChangesQuery): Promise<ChangeLog> {
  const [{ total, events }, people] = await Promise.all([
    listEvents(query, PAGE_SIZE),
    listPeopleInLog(),
  ]);
  const names = await nameIds([...new Set(events.flatMap(idsOf))]);
  return {
    ...query,
    changes: events.map((event) => describeChange(event, names)),
    people,
    pageSize: PAGE_SIZE,
    total,
  };
}
