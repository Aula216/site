"use client";

import { useSyncExternalStore } from "react";
import { MINUTE_MS } from "@/lib/lima";

function everyHalfMinute(update: () => void) {
  const timer = setInterval(update, MINUTE_MS / 2);
  return () => clearInterval(timer);
}

const thisMinute = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;

/** The current minute. The first render uses `rendered`, since a cached page may be hours old. */
export const useNow = (rendered: number) =>
  new Date(useSyncExternalStore(everyHalfMinute, thisMinute, () => rendered));
