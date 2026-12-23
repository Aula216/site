"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { readSign } from "../sign";
import type { RoomSign } from "../types";
import { useNow } from "./use-now";

interface OpenSignProps {
  sign: RoomSign;
  /** When the server read the sign, in milliseconds. */
  rendered: number;
  className?: string;
}

/** Whether the room is open now, with the way to the whole schedule. */
export function OpenSign({ sign, rendered, className }: OpenSignProps) {
  const says = readSign(sign, useNow(rendered));
  if (!says) return null;
  return (
    <Link
      href="/horario"
      className={cn(
        "inline-flex min-h-control items-center gap-2 rounded-sm text-sm font-semibold underline-offset-4 hover:underline",
        className,
      )}
    >
      {/* Full while the room is open, hollow while it is closed. */}
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full border border-current",
          says.open && "bg-current",
        )}
      />
      {says.text}
    </Link>
  );
}
