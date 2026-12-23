import { siteConfig } from "@/config/site";
import * as templates from "./templates";

interface Slots {
  code: "title" | "intro" | "code" | "expiry" | "ignore";
  notice: "title" | "greeting" | "message" | "hint" | "action" | "url";
}

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (character) => ENTITIES[character]!);

/** Fills a template. Every value is text: a title or a name with markup in it shows as typed. */
export function renderEmail<Name extends keyof Slots>(
  name: Name,
  values: Record<Slots[Name], string>,
): string {
  const all: Record<string, string> = { ...values, site: siteConfig.url };
  return templates[name].replace(/\{\{\s*(\w+)\s*\}\}/g, (_, slot: string) => {
    const value = all[slot];
    if (value === undefined) throw new Error(`The ${name} email has no value for ${slot}`);
    return escapeHtml(value);
  });
}
