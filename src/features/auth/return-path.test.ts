import { expect, it } from "vitest";
import { returnPath } from "./return-path";

it("returns to the page that asked for the sign-in", () => {
  expect(returnPath("/books/60227a32-f3ee-551b-8ba2-5331b6ca86df")).toBe(
    "/books/60227a32-f3ee-551b-8ba2-5331b6ca86df",
  );
  expect(returnPath("/reservar")).toBe("/reservar");
  expect(returnPath("/bienvenida")).toBe("/bienvenida");
});

it.each([
  null,
  "",
  "/admin/locations",
  "//evil.example",
  "https://evil.example/books/1",
  "/books/../admin",
  "/books//evil.example",
  "/books/1?next=x",
  "/books/1\n",
  "/reservar/x",
])("goes home for %j", (next) => {
  expect(returnPath(next)).toBe("/");
});
