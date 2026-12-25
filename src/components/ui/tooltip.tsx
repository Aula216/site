"use client";

import * as Radix from "@radix-ui/react-tooltip";

/** The tooltips inside share one wait: after the first, the next one opens at once. */
export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return <Radix.Provider delayDuration={200}>{children}</Radix.Provider>;
}

interface TooltipProps {
  label: React.ReactNode;
  /** The control it names. It carries its own accessible name, for whoever never sees this one. */
  children: React.ReactNode;
}

/** The name of an icon, to its right, on hover and on keyboard focus. */
export function Tooltip({ label, children }: TooltipProps) {
  return (
    <Radix.Root>
      <Radix.Trigger asChild>{children}</Radix.Trigger>
      <Radix.Portal>
        <Radix.Content
          side="right"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 flex items-center gap-2 rounded-md bg-primary px-2.5 py-1.5 text-sm font-semibold text-primary-foreground shadow-overlay data-[state=delayed-open]:animate-fade-in"
        >
          {label}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
