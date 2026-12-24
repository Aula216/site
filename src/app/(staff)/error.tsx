"use client";

import ErrorPage from "@/app/error";

/** Beside the layout, so the navigation stays when a page fails. */
export default function StaffErrorPage(props: React.ComponentProps<typeof ErrorPage>) {
  return (
    <main id="contenido" className="min-w-0 flex-1">
      <ErrorPage {...props} />
    </main>
  );
}
