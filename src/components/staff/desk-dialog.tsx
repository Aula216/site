"use client";

import { createContext, use, useCallback, useEffect, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { DeskBox } from "@/features/loans/components/desk-box";

const OpenDesk = createContext<() => void>(() => {});

/** Opens the desk over the current page. */
export const useOpenDesk = () => use(OpenDesk);

/** The desk within reach of every staff page: a button of the navigation, or Ctrl+K. */
export function DeskDialogProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openDesk = useCallback(() => setOpen(true), []);

  useEffect(() => {
    function openOnShortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen(true);
    }
    document.addEventListener("keydown", openOnShortcut);
    return () => document.removeEventListener("keydown", openOnShortcut);
  }, []);

  return (
    <OpenDesk value={openDesk}>
      {children}
      <Dialog open={open} onOpenChange={setOpen} title="Prestar o recibir" search>
        <DeskBox />
      </Dialog>
    </OpenDesk>
  );
}
