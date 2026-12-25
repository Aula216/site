"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function NextInput() {
  return <input type="hidden" name="next" value={useSearchParams().get("next") ?? ""} />;
}

/** Sends along the page that asked for the account. Only this part of the page waits for the URL. */
export function NextField() {
  return (
    <Suspense>
      <NextInput />
    </Suspense>
  );
}
