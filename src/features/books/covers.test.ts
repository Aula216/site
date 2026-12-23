import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { remoteBucket, remoteDatabase, type CfRunner } from "../../../scripts/cloudflare-remote";
import { fetchCovers } from "../../../scripts/fetch-covers";
import { createTestDatabase, type TestDatabase } from "@/lib/db/test-database";
import { insertBook } from "@/lib/db/test-fixtures";
import * as schema from "@/lib/db/schema";

let testDb: TestDatabase;
let photo: Buffer;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const background = { r: 32, g: 64, b: 96 };
  photo = await sharp({ create: { width: 900, height: 1350, channels: 3, background } })
    .jpeg()
    .toBuffer();
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

/** Answers every download with the same photo and records the requested URLs. */
function imageHost({ status = 200 } = {}) {
  const urls: string[] = [];
  const fetcher = (async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return new Response(new Uint8Array(photo), { status });
  }) as typeof fetch;
  return { fetcher, urls };
}

function memoryBucket() {
  const objects = new Map<string, Uint8Array>();
  return {
    objects,
    put: async (key: string, body: Uint8Array) => objects.set(key, body),
    delete: async (key: string) => void objects.delete(key),
  };
}

function imagesOf(bookId: string) {
  return testDb.query<{ image_url: string; is_cover: number }>(
    "SELECT image_url, is_cover FROM book_images WHERE book_id = ?",
    bookId,
  );
}

async function coverOf(bookId: string) {
  const [book] = await drizzle(testDb.db, { schema })
    .select({ imageUrl: schema.books.imageUrl })
    .from(schema.books)
    .where(eq(schema.books.id, bookId));
  return book.imageUrl;
}

describe("the cover import", () => {
  it("stores a listed cover at screen size once", async () => {
    const book = await insertBook({ title: "Listed" });
    const unlisted = await insertBook({ title: "Unlisted" });
    const host = imageHost();
    const bucket = memoryBucket();
    const options = {
      sources: { [book.code]: "archive:some-item" },
      db: drizzle(testDb.db, { schema }),
      bucket,
      fetcher: host.fetcher,
    };

    expect(await fetchCovers(options)).toEqual({ stored: 1, failed: 0, total: 1 });
    expect(host.urls).toEqual(["https://archive.org/download/some-item/page/cover_w500.jpg"]);
    const [[key, body]] = [...bucket.objects];
    expect(await sharp(body).metadata()).toMatchObject({ format: "webp", width: 400, height: 600 });
    expect(await coverOf(book.id)).toBe(`/media/${key}`);
    expect(await coverOf(unlisted.id)).toBeNull();

    expect((await fetchCovers({ ...options, replace: true })).total).toBe(0);
  });

  it("keeps an existing cover unless told to replace it, and then removes the old one", async () => {
    const book = await insertBook({ title: "Replaced" });
    const bucket = memoryBucket();
    const options = {
      db: drizzle(testDb.db, { schema }),
      bucket,
      fetcher: imageHost().fetcher,
    };
    await fetchCovers({ ...options, sources: { [book.code]: "openlibrary:1" } });
    const old = await coverOf(book.id);

    const sources = { [book.code]: "openlibrary:2" };
    expect((await fetchCovers({ ...options, sources })).total).toBe(0);
    expect(await coverOf(book.id)).toBe(old);

    expect((await fetchCovers({ ...options, sources, replace: true })).stored).toBe(1);
    const cover = await coverOf(book.id);
    expect(cover).not.toBe(old);
    expect(await imagesOf(book.id)).toEqual([{ image_url: cover, is_cover: 1 }]);
    expect([...bucket.objects.keys()]).toEqual([cover?.replace("/media/", "")]);
  });

  it("reports a failed download and leaves the title without a cover", async () => {
    const book = await insertBook({ title: "Unavailable" });
    const bucket = memoryBucket();
    const result = await fetchCovers({
      sources: { [book.code]: "openlibrary:3" },
      db: drizzle(testDb.db, { schema }),
      bucket,
      fetcher: imageHost({ status: 404 }).fetcher,
    });
    expect(result).toEqual({ stored: 0, failed: 1, total: 1 });
    expect(bucket.objects.size).toBe(0);
    expect(await coverOf(book.id)).toBeNull();
  });
});

describe("the remote cover import", () => {
  /** Uses local D1 and in-memory R2 to exercise the remote adapter without calling `cf`. */
  function fakeCf(options: { dropUploads?: boolean } = {}) {
    const objects = new Map<string, { body: Buffer; contentType: string }>();
    const run: CfRunner = async ([service, command, ...rest]) => {
      const flag = (name: string) => rest[rest.indexOf(name) + 1];
      if (service === "d1") {
        expect(command).toBe("raw");
        const body = JSON.parse(flag("--body")) as {
          sql?: string;
          params?: unknown[];
          batch?: Array<{ sql: string; params: unknown[] }>;
        };
        const statements = (body.batch ?? [body as { sql: string; params: unknown[] }]).map(
          ({ sql, params = [] }) => testDb.db.prepare(sql).bind(...params),
        );
        const results = await testDb.db.batch(statements);
        return results.map(({ results: rows }) => ({
          results: { rows: rows.map((row) => Object.values(row as object)) },
        }));
      }
      const [verb, key] = rest;
      expect(command).toBe("objects");
      if (verb === "put") {
        objects.set(key, {
          body: await readFile(flag("--file")),
          contentType: flag("--content-type"),
        });
        return { key };
      }
      if (verb === "list")
        return options.dropUploads ? [] : [...objects.keys()].map((name) => ({ key: name }));
      objects.delete(key);
      return null;
    };
    return { run, objects };
  }

  it("writes nothing on a dry run and stores the cover on a real one", async () => {
    const book = await insertBook({ title: "Remote" });
    const cf = fakeCf();
    const options = {
      sources: { [book.code]: "openlibrary:4" },
      db: remoteDatabase(cf.run, "database-id") as never,
      bucket: remoteBucket(cf.run, "bucket-name"),
      fetcher: imageHost().fetcher,
    };

    expect((await fetchCovers({ ...options, dryRun: true })).total).toBe(1);
    expect(cf.objects.size).toBe(0);
    expect(await coverOf(book.id)).toBeNull();

    expect((await fetchCovers(options)).stored).toBe(1);
    const [[key, object]] = [...cf.objects];
    expect(object.contentType).toBe("image/webp");
    expect(await coverOf(book.id)).toBe(`/media/${key}`);
  });

  it("fails an upload that R2 does not list under its key", async () => {
    const bucket = remoteBucket(fakeCf({ dropUploads: true }).run, "bucket-name");
    await expect(
      bucket.put("book-images/a.webp", new Uint8Array([1]), {
        httpMetadata: { contentType: "image/webp" },
      }),
    ).rejects.toThrow("book-images/a.webp");
  });
});
