import type { ClothName } from "@/components/catalogue/cloth";
import { siteConfig } from "@/config/site";
import { clothHex } from "./cloth";
import * as templates from "./templates";

interface Slots {
  code: Record<"title" | "intro" | "code" | "expiry" | "ignore", string>;
  loan: Record<
    | "title"
    | "greeting"
    | "book"
    | "bookUrl"
    | "initial"
    | "due"
    | "message"
    | "hint"
    | "action"
    | "url",
    string
  > &
    Record<"photo" | "author" | "late", string | null>;
  notice: Record<"title" | "message" | "hint" | "action" | "url", string>;
}

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (character) => ENTITIES[character]!);

/**
 * Fills a template. `{{#x}}…{{/x}}` stays when `x` has a value and `{{^x}}…{{/x}}` when it has none.
 * Every value is text: a title or a name with markup in it shows as typed.
 */
export function renderEmail<Name extends keyof Slots>(
  name: Name,
  cloth: ClothName,
  values: Slots[Name],
): string {
  const all: Record<string, string | null> = {
    ...values,
    site: siteConfig.url,
    cloth: clothHex[cloth],
  };
  return templates[name]
    .replace(
      /\{\{([#^])(\w+)\s*\}\}([\s\S]*?)\{\{\/\2\s*\}\}/g,
      (_, kind, slot: string, block: string) =>
        Boolean(all[slot]) === (kind === "#") ? block : "",
    )
    .replace(/\{\{\s*(\w+)\s*\}\}/g, (_, slot: string) => {
      const value = all[slot];
      if (value === undefined || value === null)
        throw new Error(`The ${name} email has no value for ${slot}`);
      return escapeHtml(value);
    });
}
