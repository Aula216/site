import { DAY_MS, isoDay, limaDay } from "@/lib/lima";
import { dumpDatabase } from "./dump";

const DAILY = "daily/";
const MONTHLY = "monthly/";
const PHOTOS = "photos/";
/** One run stays under the requests a Worker may make. The next day copies the rest. */
const PHOTOS_PER_RUN = 200;
const MAX_AGE_MS = 2 * DAY_MS;

export interface Stores {
  db: D1Database;
  photos: R2Bucket;
  copies: R2Bucket;
}

/** Every object, page by page: R2 gives up to a thousand at once. */
async function listAll(bucket: R2Bucket, prefix = "", cursor?: string): Promise<R2Object[]> {
  const page = await bucket.list({ prefix, cursor });
  const rest = page.truncated ? await listAll(bucket, prefix, page.cursor) : [];
  return [...page.objects, ...rest];
}

/** The lock of the bucket refuses a second write of the same copy, so a repeated run skips it. */
async function putOnce(bucket: R2Bucket, key: string, body: string) {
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
export async function makeCopies(stores: Stores, now: Date) {
  const day = isoDay(limaDay(now));
  const sql = await dumpDatabase(stores.db);

  await putOnce(stores.copies, `${DAILY}${day}.sql`, sql);
  await putOnce(stores.copies, `${MONTHLY}${day.slice(0, 7)}.sql`, sql);
  return { size: sql.length, photos: await copyNewPhotos(stores) };
}

/** When the newest daily copy was written, or null without one. */
async function lastCopyAt(copies: R2Bucket) {
  const times = (await listAll(copies, DAILY)).map(({ uploaded }) => uploaded.getTime());
  return times.length > 0 ? new Date(Math.max(...times)) : null;
}

/** Whether the daily copies stopped, and when the last one was written. */
export async function checkCopies(copies: R2Bucket, now: Date) {
  const last = await lastCopyAt(copies);
  return { last, late: !last || now.getTime() - last.getTime() > MAX_AGE_MS };
}
