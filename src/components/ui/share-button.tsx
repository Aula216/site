"use client";

import { Share2 } from "lucide-react";
import { Button } from "./button";
import { toast } from "./toast";

/** Opens the share sheet of a phone. Where there is none it copies the address of the page. */
export function ShareButton({ text, children }: { text: string; children: React.ReactNode }) {
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: "Enlace copiado" });
    } catch (error) {
      // Closing the sheet without choosing an app is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast({ title: "No se pudo compartir", description: url, tone: "destructive" });
    }
  }

  return (
    <Button onClick={share} type="button">
      <Share2 aria-hidden />
      {children}
    </Button>
  );
}
