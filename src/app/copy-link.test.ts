import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@/lib/db/schema";
import { codeFromLabel, labelLink } from "@/features/books/label-code";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook } from "@/testing/fixtures";
import { GET } from "./C/[code]/route";

const session = vi.hoisted(() => ({ role: null as Role | null }));

// Session cookies need a Next.js request, so the session lookup is the only fake.
vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: null,
    user: session.role && { id: "u", role: session.role, emailVerified: true },
  }),
}));

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

beforeEach(() => {
  session.role = null;
});

/** Opens the address on a label, as the camera of a phone does. */
async function openLabel(copyCode: string) {
  const link = labelLink(copyCode);
  const code = new URL(link).pathname.split("/").at(-1)!;
  // Next.js redirects by throwing, with the address in the digest.
  const digest = await GET(new Request(link), { params: Promise.resolve({ code }) }).then(
    () => "",
    (redirected: { digest: string }) => redirected.digest,
  );
  return digest.split(";")[2];
}

describe("the QR of a book", () => {
  it("shows a reader the title, and a librarian the copy at the desk", async () => {
    const book = await insertBook({ title: "Con etiqueta" });
    const { code } = book.copies[0];
    expect(await openLabel(code)).toBe(`/books/${book.id}`);

    session.role = "user";
    expect(await openLabel(code)).toBe(`/books/${book.id}`);

    session.role = "librarian";
    expect(await openLabel(code)).toBe(`/hoy?code=${code}`);
  });

  it("searches the catalogue for a code that no copy has", async () => {
    expect(await openLabel("530.X99.1")).toBe("/?q=530.X99.1");
  });

  it("is read from any address of the site, from the code alone, and from nothing else", () => {
    expect(codeFromLabel(labelLink("530.H18.2"))).toBe("530.H18.2");
    expect(codeFromLabel("https://otra.example/c/530.h18.2")).toBe("530.H18.2");
    expect(codeFromLabel(" 530.H18.2\n")).toBe("530.H18.2");

    expect(codeFromLabel("https://example.com/menu")).toBeNull();
    expect(codeFromLabel("9780471320005")).toBeNull();
  });
});
