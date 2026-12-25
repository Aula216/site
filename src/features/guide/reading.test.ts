import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTENTS } from "./contents";
import { GUIDE } from "./pages";
import { findGuidePage } from "./reading";

const slugs = GUIDE.flatMap(({ pages }) => pages).map(({ slug }) => slug);

describe("the guide", () => {
  it("has a text for every page of its contents, and no text without a page", () => {
    expect(Object.keys(CONTENTS)).toEqual(slugs);
    expect(slugs.filter((slug) => !existsSync(`${import.meta.dirname}/pages/${slug}.mdx`))).toEqual(
      [],
    );
  });

  it("leaves the work of an admin out for a librarian", () => {
    expect(findGuidePage("librarian", "coordinar")).toBeNull();
    expect(findGuidePage("librarian", "dudas-comunes")?.next).toBeUndefined();
    expect(findGuidePage("admin", "dudas-comunes")?.next?.slug).toBe("coordinar");
  });
});
