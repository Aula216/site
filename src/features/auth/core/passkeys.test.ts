import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createAuthenticator } from "@/testing/authenticator";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import {
  beginPasskeyRegistration,
  beginPasskeySignIn,
  finishPasskeyRegistration,
  finishPasskeySignIn,
  listPasskeys,
  passkeySite,
  removePasskey,
} from "./passkeys";

const ORIGIN = "https://library.test";
const site = passkeySite(ORIGIN);
const ana = { id: "ana", email: "ana@x.test", name: "Ana" };
const luis = { id: "luis", email: "luis@x.test", name: "Luis" };

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db
    .insert(schema.user)
    .values([ana, luis].map((user) => ({ ...user, passwordHash: "x", createdAt: new Date() })));
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

beforeEach(async () => {
  await testDb.db.exec("DELETE FROM passkeys");
});

async function addPasskey(user: typeof ana, device = createAuthenticator(ORIGIN)) {
  const { challenge } = await beginPasskeyRegistration(user, site);
  const response = device.register(challenge);
  const added = await finishPasskeyRegistration(user.id, site, {
    challenge,
    response,
    name: "Android",
  });
  return { device, added };
}

async function signIn(device: ReturnType<typeof createAuthenticator>) {
  const { challenge } = await beginPasskeySignIn(site);
  return finishPasskeySignIn(site, { challenge, response: device.signIn(challenge) });
}

describe("adding a passkey", () => {
  it("opens the account it was added to, and says when it was used", async () => {
    const { device, added } = await addPasskey(ana);
    expect(added.ok).toBe(true);
    expect(await listPasskeys("ana")).toMatchObject([{ name: "Android", lastUsedAt: null }]);

    expect(await signIn(device)).toEqual({ ok: true, value: { userId: "ana" } });
    expect((await listPasskeys("ana"))[0]!.lastUsedAt).toBeInstanceOf(Date);
  });

  it("refuses a challenge that was given to another account", async () => {
    const { challenge } = await beginPasskeyRegistration(ana, site);
    const response = createAuthenticator(ORIGIN).register(challenge);

    const added = await finishPasskeyRegistration("luis", site, { challenge, response, name: "" });

    expect(added).toEqual({ ok: false, error: "expired" });
    expect(await listPasskeys("luis")).toEqual([]);
  });

  it("refuses a challenge meant for signing in, which nobody gave a password for", async () => {
    const { challenge } = await beginPasskeySignIn(site);
    const response = createAuthenticator(ORIGIN).register(challenge);

    expect(await finishPasskeyRegistration("ana", site, { challenge, response, name: "" })).toEqual(
      { ok: false, error: "expired" },
    );
  });

  it("never moves a passkey from one account to another", async () => {
    const { device } = await addPasskey(ana);

    expect((await addPasskey(luis, device)).added).toEqual({ ok: false, error: "invalid" });
    expect(await signIn(device)).toEqual({ ok: true, value: { userId: "ana" } });
  });
});

describe("signing in with a passkey", () => {
  it("takes an answer once", async () => {
    const { device } = await addPasskey(ana);
    const { challenge } = await beginPasskeySignIn(site);
    const response = device.signIn(challenge);

    expect(await finishPasskeySignIn(site, { challenge, response })).toMatchObject({ ok: true });
    expect(await finishPasskeySignIn(site, { challenge, response })).toEqual({
      ok: false,
      error: "expired",
    });
  });

  it("refuses an answer to a challenge that has expired", async () => {
    const { device } = await addPasskey(ana);
    const { challenge } = await beginPasskeySignIn(site);
    await testDb.db.exec("UPDATE passkey_challenges SET expires_at = 1");

    expect(
      await finishPasskeySignIn(site, { challenge, response: device.signIn(challenge) }),
    ).toEqual({ ok: false, error: "expired" });
  });

  it("refuses an answer signed for another challenge or by another device", async () => {
    const { device } = await addPasskey(ana);
    const { challenge } = await beginPasskeySignIn(site);
    const elsewhere = { ...createAuthenticator(ORIGIN).signIn(challenge), id: device.id };
    expect(
      await finishPasskeySignIn(site, {
        challenge,
        response: { ...elsewhere, rawId: device.id },
      }),
    ).toEqual({ ok: false, error: "invalid" });

    const next = await beginPasskeySignIn(site);
    expect(
      await finishPasskeySignIn(site, {
        challenge: next.challenge,
        response: device.signIn(challenge),
      }),
    ).toEqual({ ok: false, error: "invalid" });
  });

  it("refuses an answer that a page on another site collected", async () => {
    const { device } = await addPasskey(ana);
    const { challenge } = await beginPasskeySignIn(site);
    const copy = passkeySite("https://library.example");

    expect(
      await finishPasskeySignIn(copy, { challenge, response: device.signIn(challenge) }),
    ).toEqual({ ok: false, error: "invalid" });
  });

  it("does not know a passkey once its owner removes it, and only its owner can", async () => {
    const { device } = await addPasskey(ana);

    await removePasskey("luis", device.id);
    expect(await signIn(device)).toMatchObject({ ok: true });

    await removePasskey("ana", device.id);
    expect(await signIn(device)).toEqual({ ok: false, error: "unknown" });
  });
});
