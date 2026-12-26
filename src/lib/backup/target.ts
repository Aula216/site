import { createHash } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { z } from "zod";

const SECRET_PREFIX = "BACKUP_TARGET_";
const TIMEOUT_MS = 30_000;

const targetSettings = z.object({
  /** The bucket, as `https://host/bucket`. */
  url: z.url({ protocol: /^https$/ }).transform((url) => url.replace(/\/+$/, "")),
  region: z.string().min(1),
  accessKeyId: z.string().min(1),
  secretAccessKey: z.string().min(1),
});

export type TargetSettings = z.infer<typeof targetSettings>;
export type Target = ReturnType<typeof openTarget>;

/** The secret of the Worker that holds the settings of a target. */
export const secretName = (target: string) =>
  SECRET_PREFIX + target.toUpperCase().replaceAll("-", "_");

export const checkSettings = (settings: unknown) => targetSettings.parse(settings);

/** Every place outside Cloudflare that gets the copies: one secret each. */
export function configuredTargets(env: object) {
  return Object.entries(env)
    .filter(([name]) => name.startsWith(SECRET_PREFIX))
    .map(([name, json]) =>
      openTarget(
        name.slice(SECRET_PREFIX.length).toLowerCase().replaceAll("_", "-"),
        checkSettings(JSON.parse(String(json))),
      ),
    );
}

class Refusal extends Error {}

/** A bucket on any server that speaks the S3 protocol. */
export function openTarget(name: string, { url, ...credentials }: TargetSettings) {
  const signer = new AwsClient({ ...credentials, service: "s3" });

  async function send(address: string, init?: RequestInit) {
    const request = await signer.sign(address, init);
    const response = await fetch(request, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return response;

    const code = /<Code>(\w+)<\/Code>/.exec(await response.text())?.[1] ?? "no reason given";
    const message = `${name} answered ${response.status} (${code}) to ${request.method}`;
    throw response.status === 403 ? new Refusal(message) : new Error(message);
  }

  async function list(prefix: string, continuation?: string): Promise<string[]> {
    const query = new URLSearchParams({ "list-type": "2", prefix });
    if (continuation) query.set("continuation-token", continuation);
    const page = await (await send(`${url}?${query}`)).text();

    const [next] = valuesOf(page, "NextContinuationToken");
    return [...valuesOf(page, "Key"), ...(next ? await list(prefix, next) : [])];
  }

  const addressOf = (key: string) => `${url}/${key.split("/").map(encodeURIComponent).join("/")}`;

  return {
    name,
    /** The names of the objects that start with the prefix. */
    list: (prefix: string) => list(prefix),
    /**
     * Returns the version it wrote, in a bucket that keeps versions. The hashes let the server
     * refuse a body that changed on the way. Locked buckets ask for MD5.
     */
    async put(key: string, body: Uint8Array<ArrayBuffer>) {
      const response = await send(addressOf(key), {
        method: "PUT",
        body,
        headers: {
          "content-md5": createHash("md5").update(body).digest("base64"),
          "x-amz-content-sha256": createHash("sha256").update(body).digest("hex"),
        },
      });
      return response.headers.get("x-amz-version-id");
    },
    /** Without a version, a bucket that keeps versions only hides the object. */
    async remove(key: string, version: string | null) {
      const query = version ? `?${new URLSearchParams({ versionId: version })}` : "";
      await send(addressOf(key) + query, { method: "DELETE" });
    },
  };
}

/** Writes a small object, finds it in the list, and fails when the key can destroy it. */
export async function tryTarget(target: Target, now: Date) {
  const key = `tests/${now.toISOString()}`;
  const body = new TextEncoder().encode("A test of the backups. It can be deleted.\n");
  const version = await target.put(key, body);
  if (!(await target.list("tests/")).includes(key)) {
    throw new Error("The bucket took a file and does not list it.");
  }

  try {
    await target.remove(key, version);
  } catch (error) {
    if (error instanceof Refusal) return;
    throw error;
  }
  throw new Error(
    "This key can delete files for good, so whoever got into the site could delete the copies. Turn on Object Lock in the bucket, or use a key that can only add and list files. See docs/backup-targets.md.",
  );
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** The texts of every `<tag>` of an S3 answer, which is flat and has no attributes there. */
const valuesOf = (xml: string, tag: string) =>
  [...xml.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, "g"))].map(([, text = ""]) =>
    text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, decimal, hex, name) => {
      if (name) return ENTITIES[name] ?? whole;
      return String.fromCodePoint(hex ? Number.parseInt(hex, 16) : Number(decimal));
    }),
  );
