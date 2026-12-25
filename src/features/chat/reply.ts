import type { AuthUser } from "@/features/auth/core/session";

/**
 * Where a message was written. In `staff` only librarians read; in `public` anyone does. Both are
 * groups, so an answer there never names a reader.
 */
export type Place = "direct" | "staff" | "public";
export type Group = Exclude<Place, "direct">;

/** Who wrote, and where. `user` is null while the address is linked to no account. */
export interface Writer {
  address: string;
  user: AuthUser | null;
  place: Place;
  /** The address of the group, or null in a private chat. */
  group: string | null;
  now: Date;
}

/** Someone with a linked account in good standing. */
export type Member = Writer & { user: AuthUser };

/**
 * What the bot says. `options` holds the message behind each number of a list, so a person answers
 * with "2" and the bot sends the second one for them.
 */
export interface Answer {
  text: string;
  options: string[];
}

export const say = (text: string, options: string[] = []): Answer => ({ text, options });

/** Tells an answer from the thing that a step looked for, when it may need to ask which. */
export const isAnswer = (found: object): found is Answer => "options" in found;

export const paragraphs = (...parts: (string | null | false)[]) =>
  parts.filter(Boolean).join("\n\n");

export const bullets = (lines: string[]) => lines.map((line) => `- ${line}`).join("\n");

export interface Choice {
  label: string;
  /** What the person would write to pick it. */
  message: string;
}

/** Choices as numbered lines. `from` continues the count of a list above. */
export const numbered = (choices: Choice[], from = 1) =>
  choices.map(({ label }, index) => `${index + from}. ${label}`).join("\n");

export const messagesOf = (choices: Choice[]) => choices.map(({ message }) => message);
