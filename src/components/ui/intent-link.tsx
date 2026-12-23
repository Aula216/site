"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * A link for long lists. Next.js prefetches a plain link when it scrolls into view, which costs one
 * Worker request per row. This one waits until the pointer or the focus reaches it.
 */
export function IntentLink(props: Omit<React.ComponentProps<typeof Link>, "prefetch">) {
  const [intent, setIntent] = useState(false);
  const show = () => setIntent(true);
  return (
    <Link
      {...props}
      prefetch={intent ? null : false}
      onPointerEnter={show}
      onTouchStart={show}
      onFocus={show}
    />
  );
}
