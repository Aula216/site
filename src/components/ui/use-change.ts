"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action";
import { isErr } from "@/lib/result";

/** Runs a change and reads the page again, also after a refusal, since someone else changed it. */
export function useChange() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (change: () => Promise<ActionResult<unknown>>, done?: string) => {
    setBusy(true);
    setError(null);
    const result = await change();
    setBusy(false);
    router.refresh();
    if (isErr(result)) {
      setError(result.error.message);
      return false;
    }
    if (done) toast({ title: done });
    return true;
  };

  return { busy, error, run };
}
