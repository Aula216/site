"use client";

import * as Radix from "@radix-ui/react-dialog";
import { X } from "lucide-react";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  /** One line under the title: what the change does. */
  description?: React.ReactNode;
  children: React.ReactNode;
}

/** A short task over the page it changes. It rises from the bottom of a phone, near the thumb. */
export function Dialog({ open, onOpenChange, title, description, children }: DialogProps) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-50 bg-scrim data-[state=open]:animate-fade-in" />
        <Radix.Content
          // Radix asks for a description, or for this to say there is none.
          {...(description ? {} : { "aria-describedby": undefined })}
          // The dialog takes the focus, not its close button. A field would open the keyboard.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          className="fixed inset-x-0 bottom-0 z-50 max-h-dvh overflow-y-auto overscroll-contain rounded-t-lg bg-surface p-4 pb-sheet-bottom shadow-dialog outline-none data-[state=open]:animate-pop-in sm:inset-0 sm:m-auto sm:h-fit sm:max-w-sm sm:rounded-lg sm:p-5"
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
