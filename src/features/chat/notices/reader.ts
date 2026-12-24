import { siteConfig } from "@/config/site";
import { DAY_MS, endOfDay, limaDay, limaMinute } from "@/lib/lima";
import { relativeDay } from "@/features/calendar/format";
import { formatDay } from "@/features/loans/format";
import {
  listReturnedLoans,
  listDecidedRequests,
  listLoansDueBy,
  listNewLoans,
  listReadyWatches,
} from "../reader-events";
import type { Notice } from "./notice";

/** Nobody is written to about a book at night. */
const DAYTIME = { from: 9 * 60, until: 20 * 60 };
const DAYS_BEFORE = 2;
const WEEK = 7;

async function requestNotices(since: Date, now: Date): Promise<Notice[]> {
  const decided = await listDecidedRequests(since, now);
  return decided.map(({ id, address, title, heldUntil, refusalReason }) =>
    refusalReason === null
      ? {
          key: `aside:${id}`,
          to: address,
          text: `Tu libro está listo: **${title}**. Recógelo en el ambiente 216 hasta ${relativeDay(limaDay(heldUntil!), now)}. Con \`!horario\` ves cuándo abre.`,
        }
      : {
          key: `refused:${id}`,
          to: address,
          text: `No pudimos prepararte **${title}**. Motivo: ${refusalReason}`,
        },
  );
}

async function loanNotices(since: Date): Promise<Notice[]> {
  const [lent, returned] = await Promise.all([listNewLoans(since), listReturnedLoans(since)]);
  return [
    ...lent.map(({ id, address, title, dueAt }) => ({
      key: `lent:${id}`,
      to: address,
      text: `Te llevaste **${title}**. Devuélvelo hasta el ${formatDay(dueAt)}.`,
    })),
    ...returned.map(({ id, address, title }) => ({
      key: `returned:${id}`,
      to: address,
      text: `Recibimos **${title}**. Gracias por devolverlo.`,
    })),
  ];
}

/** The same three moments as the emails: two days before, the day after, and a week late. */
function dueText(title: string, dueAt: Date, now: Date) {
  const late = limaDay(now) - limaDay(dueAt);
  if (late >= WEEK) {
    return {
      kind: "overdue_week",
      text: `Todavía tienes **${title}**, que venció el ${formatDay(dueAt)}. Devuélvelo en el ambiente 216. Si lo perdiste, avísanos ahí.`,
    };
  }
  if (late > 0) {
    return {
      kind: "overdue",
      text: `**${title}** venció el ${formatDay(dueAt)}. Devuélvelo en el ambiente 216. Mientras lo tengas no puedes pedir otro.`,
    };
  }
  return {
    kind: "due_soon",
    text: `Devuelve **${title}** hasta ${relativeDay(limaDay(dueAt), now)}. Con \`!mis libros\` ves si puedes renovarlo.`,
  };
}

async function dueNotices(now: Date): Promise<Notice[]> {
  const today = limaDay(now);
  const due = await listLoansDueBy(endOfDay(today + DAYS_BEFORE));
  return due
    .filter(({ lentAt }) => limaDay(lentAt) < today)
    .map(({ id, address, title, dueAt }) => {
      const { kind, text } = dueText(title, dueAt, now);
      return { key: `due:${id}:${dueAt.getTime()}:${kind}`, to: address, text };
    });
}

async function watchNotices(): Promise<Notice[]> {
  const ready = await listReadyWatches();
  return ready.map(({ id, address, bookId, title, code }) => ({
    key: `watch:${id}`,
    to: address,
    text: `Ya está disponible **${title}**. Para pedirlo: \`!pedir ${code}\`\n${siteConfig.url}/books/${bookId}`,
  }));
}

/** What happened to the books of the people who linked their WhatsApp. */
export async function readerNotices(now: Date): Promise<Notice[]> {
  const since = new Date(now.getTime() - DAY_MS);
  const minute = limaMinute(now);
  const isDaytime = minute >= DAYTIME.from && minute < DAYTIME.until;
  const found = await Promise.all([
    requestNotices(since, now),
    loanNotices(since),
    isDaytime ? dueNotices(now) : [],
    isDaytime ? watchNotices() : [],
  ]);
  return found.flat();
}
