"use client";

import * as Radix from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  /** One line under the title: what the change does. */
  description?: React.ReactNode;
  /**
   * The dialog is a search. The cursor starts in its field, and it hangs from the top, so it grows
   * downwards with its results and stays clear of a phone's keyboard.
   */
  search?: boolean;
  children: React.ReactNode;
}

const PLACES = {
  sheet:
    "inset-x-0 bottom-0 max-h-dvh rounded-t-lg pb-sheet-bottom sm:inset-0 sm:m-auto sm:h-fit sm:max-w-sm sm:rounded-lg sm:p-5",
  top: "inset-0 pb-sheet-bottom sm:mx-auto sm:mt-24 sm:h-fit sm:max-h-3/4 sm:max-w-measure sm:rounded-lg sm:p-5",
};

/** A short task over the page it changes. It rises from the bottom of a phone, near the thumb. */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  search = false,
  children,
}: DialogProps) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-50 bg-scrim data-[state=open]:animate-fade-in" />
        <Radix.Content
          // The toast reads this to keep clear of its buttons.
          data-bottom-actions={search ? undefined : ""}
          // Radix asks for a description, or for this to say there is none.
          {...(description ? {} : { "aria-describedby": undefined })}
          // The dialog takes the focus, not its close button. A field would open the keyboard.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const dialog = event.currentTarget as HTMLElement;
            const field = search ? dialog.querySelector("input") : null;
            (field ?? dialog).focus();
          }}
          className={cn(
            "fixed z-50 overflow-y-auto overscroll-contain bg-surface p-4 shadow-dialog outline-none data-[state=open]:animate-pop-in",
            PLACES[search ? "top" : "sheet"],
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="grid gap-1 pt-1 pointer-coarse:pt-2">
              <Radix.Title className="text-lg font-semibold">{title}</Radix.Title>
              {description && (
                <Radix.Description className="text-sm text-muted-foreground">
                  {description}
                </Radix.Description>
              )}
            </div>
            <Radix.Close
              aria-label="Cerrar"
              className="-mr-2 inline-flex size-control shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground"
            >
              <X aria-hidden className="size-5" />
            </Radix.Close>
          </div>
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
