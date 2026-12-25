"use client";

import { useSyncExternalStore } from "react";
import * as Radix from "@radix-ui/react-toast";
import { X } from "lucide-react";
import type { ActionError } from "@/lib/action";
import { cn } from "@/lib/utils";

interface Message {
  title: string;
  description?: string;
  tone?: "neutral" | "destructive";
  /** Milliseconds on screen; five seconds when absent. */
  duration?: number;
  action?: {
    label: string;
    /** Tells a screen reader what the button does, since the toast may close before it is reached. */
    description: string;
    onPress: () => void;
  };
}

interface Shown extends Message {
  id: number;
  open: boolean;
}

/** One toast at a time: a newer one replaces it. A closed one stays here while it fades. */
let shown: Shown | null = null;
const listeners = new Set<() => void>();

function show(next: Shown) {
  shown = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Confirms what happened. An error that belongs to a field or a row goes there instead. */
export function toast(message: Message) {
  show({ ...message, id: (shown?.id ?? 0) + 1, open: true });
}

export function toastActionError(error: ActionError) {
  toast({ title: "Error", description: error.message, tone: "destructive" });
}

export function Toaster() {
  const current = useSyncExternalStore(
    subscribe,
    () => shown,
    () => null,
  );

  return (
    <Radix.Provider label="Aviso">
      {current && (
        <Radix.Root
          key={current.id}
          open={current.open}
          duration={current.duration}
          onOpenChange={(open) => {
            // A toast that closes late must not close the one that replaced it.
            if (shown?.id === current.id) show({ ...current, open });
          }}
          className={cn(
            "relative flex w-full items-center justify-between gap-4 rounded-md py-3 pl-4 pr-14 shadow-overlay data-[state=closed]:animate-fade-out data-[state=open]:animate-pop-in",
            current.tone === "destructive"
              ? "bg-destructive-soft text-destructive"
              : "bg-surface text-foreground",
          )}
        >
          <div className="grid gap-1 text-sm">
            <Radix.Title className="font-semibold">{current.title}</Radix.Title>
            {current.description && <Radix.Description>{current.description}</Radix.Description>}
          </div>
          {current.action && (
            <Radix.Action
              altText={current.action.description}
              onClick={current.action.onPress}
              className="inline-flex h-control shrink-0 items-center rounded-md border border-input bg-surface px-3 text-sm font-semibold transition-colors hover:bg-sunken"
            >
              {current.action.label}
            </Radix.Action>
          )}
          <Radix.Close
            aria-label="Cerrar"
            className="absolute right-2 top-1/2 inline-flex size-control -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
          </Radix.Close>
        </Radix.Root>
      )}
      <Radix.Viewport
        label="Avisos ({hotkey})"
        // Where the buttons are at the bottom of a phone, the toast goes to the top.
        className="fixed inset-x-0 bottom-0 z-100 flex h-fit max-h-dvh flex-col gap-2 p-4 sm:left-auto sm:max-w-sm [body:has([data-bottom-actions])_&]:max-sm:top-0 [body:has([data-tab-bar])_&]:max-lg:bottom-tab-bar"
      />
    </Radix.Provider>
  );
}
