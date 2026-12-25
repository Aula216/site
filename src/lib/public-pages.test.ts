import { describe, expect, it } from "vitest";
import { cacheablePage, isPublicRequest, withoutCookies } from "./public-pages";

const request = (path: string, init?: RequestInit) => new Request(`https://216.test${path}`, init);
const page = (body: string, init?: ResponseInit) =>
  new Response(body, { headers: { "Content-Type": "text/html; charset=utf-8" }, ...init });
const CDN = "Cloudflare-CDN-Cache-Control";

describe("which requests share one answer", () => {
  it.each([
    "/",
    "/?q=fisica&page=2",
    "/books/abc",
    "/donors",
    "/donors/abc",
    "/team",
    "/media/books/a.webp",
  ])("shares %s between visitors", (path) => {
    expect(isPublicRequest(request(path))).toBe(true);
  });

  it.each(["/profile", "/admin", "/books/abc/edit", "/auth/signin"])("never shares %s", (path) => {
    expect(isPublicRequest(request(path))).toBe(false);
  });

  it("renders pages for a signed-in reader, whose photos are still shared", () => {
    const headers = { Cookie: "theme=dark; session=token" };
    expect(isPublicRequest(request("/books/abc", { headers }))).toBe(false);
    expect(isPublicRequest(request("/media/books/a.webp", { headers }))).toBe(true);
    expect(withoutCookies(request("/media/a", { headers })).headers.has("Cookie")).toBe(false);
  });

  it("never shares a server action", () => {
    expect(isPublicRequest(request("/", { method: "POST" }))).toBe(false);
  });
});

describe("which answers the cache keeps", () => {
  it("keeps a page, and the browser still asks for it each time", async () => {
    const response = await cacheablePage(page("<p>Catálogo</p>"));
    expect(response.headers.get(CDN)).toContain("max-age=");
    expect(response.headers.get("Cache-Control")).toBe("private, no-cache");
    expect(await response.text()).toBe("<p>Catálogo</p>");
  });

  it.each([
    ["a missing page", page("No existe", { status: 404 })],
    ["a page with a part that failed", page('<template data-dgst="123"></template>')],
    ["a payload with a part that failed", page('5:E{"digest":"123"}')],
    ["a page whose inline payload failed", page('push([1,"5:E{\\"digest\\":\\"123\\"}"])')],
  ])("does not keep %s", async (_name, response) => {
    expect((await cacheablePage(response)).headers.has(CDN)).toBe(false);
  });

  it("answers 404 for a book that does not exist, though the render started with 200", async () => {
    const body = `<template data-dgst="NEXT_HTTP_ERROR_FALLBACK;404"></template>`;
    const document = await cacheablePage(page(body));
    expect(document.status).toBe(404);
    expect(document.headers.has(CDN)).toBe(false);

    const payload = page(body, { headers: { "Content-Type": "text/x-component" } });
    expect((await cacheablePage(payload)).status).toBe(200);
  });
});
