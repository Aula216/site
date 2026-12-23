"use client";

import { useSyncExternalStore } from "react";
import { BackLink } from "@/components/ui/back-link";
import { recalledCatalogue } from "@/features/books/catalogue-memory";

// The remembered query never changes while this page is open, so there is nothing to subscribe to.
const subscribeNever = () => () => {};

/** Leads to the catalogue with the search, filters and page the reader left. */
export function CatalogueLink() {
  const href = useSyncExternalStore(subscribeNever, recalledCatalogue, () => "/");

  return <BackLink href={href}>Catálogo</BackLink>;
}
