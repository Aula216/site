"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isErr } from "@/lib/result";
import { markSeen, unmarkSeen } from "../actions";
import { CODES_PER_REQUEST } from "../schemas";
import type { Reading } from "../types";

const NO_CONNECTION = "No hay conexión. No cierres esta página: lo leído se envía al reintentar.";

/**
 * Sends the codes read on a shelf, one request at a time, so a person never waits for the network
 * between two books. A request that fails keeps its codes for the next try.
 */
export function useReadings(checkId: string) {
  const router = useRouter();
  const queue = useRef<string[]>([]);
  const sending = useRef(false);
  const [read, setRead] = useState<ReadonlySet<string>>(new Set());
  const [readings, setReadings] = useState<Reading[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (sending.current || queue.current.length === 0) return;
    sending.current = true;
    const codes = queue.current.slice(0, CODES_PER_REQUEST);
    const result = await markSeen({ checkId, codes }).catch(() => null);
    sending.current = false;

    if (!result || isErr(result)) {
      setError(result ? result.error.message : NO_CONNECTION);
      return;
    }
    setError(null);
    queue.current = queue.current.slice(codes.length);
    const answered = result.value;
    setReadings((earlier) => [
      ...answered.toReversed(),
      ...earlier.filter(({ code }) => !codes.includes(code)),
    ]);
    router.refresh();
    await send();
  }

  function add(code: string) {
    if (!queue.current.includes(code)) queue.current.push(code);
    setRead((codes) => new Set(codes).add(code));
    void send();
  }

  /** Takes back a copy that was marked by mistake. */
  async function remove({ id, code }: { id: string; code: string }) {
    const result = await unmarkSeen({ checkId, copyId: id }).catch(() => null);
    if (!result || isErr(result)) {
      setError(result ? result.error.message : NO_CONNECTION);
      return;
    }
    setRead((codes) => new Set([...codes].filter((other) => other !== code)));
    router.refresh();
  }

  const settle = (code: string) =>
    setReadings((all) => all.filter((reading) => reading.code !== code));

  return { read, readings, error, add, remove, settle, retry: () => void send() };
}
