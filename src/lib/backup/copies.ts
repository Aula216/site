import { isoDay, limaDay } from "@/lib/lima";
import { dumpDatabase } from "./dump";
import { seal } from "./seal";
import type { Target } from "./target";

const DAILY = "daily/";
const MONTHLY = "monthly/";
const PHOTOS = "photos/";
const SEALED = ".sql.gz.age";
/** One run stays under the requests a Worker may make. The next day copies the rest. */
const PHOTOS_PER_RUN = 200;
const SENT_PER_RUN = 100;

export interface Stores {
  db: D1Database;
  photos: R2Bucket;
  copies: R2Bucket;
}

/** Somewhere copies are kept, as far as reading its list goes. */
export type Place = Pick<Target, "name" | "list">;

/** The bucket of the copies, seen like the places outside Cloudflare. */
export const cloudflare = (copies: R2Bucket): Place => ({
  name: "Cloudflare",
  list: async (prefix) => (await listAll(copies, prefix)).map(({ key }) => key),
});

/** Every object, page by page: R2 gives up to a thousand at once. */
async function listAll(bucket: R2Bucket, prefix = "", cursor?: string): Promise<R2Object[]> {
  const page = await bucket.list({ prefix, cursor });
  const rest = page.truncated ? await listAll(bucket, prefix, page.cursor) : [];
  return [...page.objects, ...rest];
}

/** The lock of the bucket refuses a second write of the same copy, so a repeated run skips it. */
async function putOnce(bucket: R2Bucket, key: string, body: Uint8Array) {
  if (!(await bucket.head(key))) await bucket.put(key, body);
}

/** A photo never changes under its name, so one copy of each is enough. */
async function copyNewPhotos({ photos, copies }: Stores) {
  const [originals, copied] = await Promise.all([listAll(photos), listAll(copies, PHOTOS)]);
  const done = new Set(copied.map(({ key }) => key));
  const missing = originals.filter(({ key }) => !done.has(PHOTOS + key)).slice(0, PHOTOS_PER_RUN);

  await Promise.all(
    missing.map(async ({ key }) => {
      const photo = await photos.get(key);
      if (photo) await copies.put(PHOTOS + key, photo.body, { httpMetadata: photo.httpMetadata });
    }),
  );
  return missing.length;
}

/** Writes the copy of the day, the first copy of the month, and the photos that have none. */
export async function makeCopies(stores: Stores, recipients: readonly string[], now: Date) {
  const day = isoDay(limaDay(now));
  const sealed = await seal(await dumpDatabase(stores.db), recipients);

  await putOnce(stores.copies, `${DAILY}${day}${SEALED}`, sealed);
  await putOnce(stores.copies, `${MONTHLY}${day.slice(0, 7)}${SEALED}`, sealed);
  return { size: sealed.length, photos: await copyNewPhotos(stores) };
}

/**
 * Sends a target what it lacks, so one that was away for some days catches up. Nothing is ever
 * deleted there.
 */
export async function sendCopies(copies: R2Bucket, target: Target) {
  const [ours, theirs] = await Promise.all([listAll(copies), target.list("")]);
  const there = new Set(theirs);
  const missing = ours
    .map(({ key }) => key)
    .filter((key) => !there.has(key))
    .slice(0, SENT_PER_RUN);

  await sendInOrder(copies, target, missing);
  return missing.length;
}

/** One after another, so only one photo is in memory at a time. */
async function sendInOrder(copies: R2Bucket, target: Target, [key, ...rest]: string[]) {
  if (!key) return;
  const copy = await copies.get(key);
  if (copy) await target.put(key, new Uint8Array(await copy.arrayBuffer()));
  await sendInOrder(copies, target, rest);
}

/** The day of the newest daily copy in a place, as `2026-12-26`, or undefined without one. */
export async function lastCopyDay(place: Place) {
  const days = (await place.list(DAILY))
    .filter((key) => key.endsWith(SEALED))
    .map((key) => key.slice(DAILY.length, -SEALED.length));
  return days.toSorted().at(-1);
}
