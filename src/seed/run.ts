import { drizzle } from "drizzle-orm/d1";
import { getPlatformProxy } from "wrangler";
import type { Database } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { runCatalogueSeed } from "./catalogue";
import { runCoverSeed } from "./covers";
import { runDemoSeed } from "./demo";

/** Everything `bun run db:seed` writes: the demo accounts, the librarians' catalogue and its covers. */
export async function runSeed(db: Database, password: string) {
  await runDemoSeed(db, password);
  await runCatalogueSeed(db);
  await runCoverSeed(db);
}

async function main() {
  const { env, dispose } = await getPlatformProxy<CloudflareEnv>({ envFiles: [] });
  try {
    await runSeed(drizzle(env.DB, { schema }), process.env.SEED_PASSWORD ?? "password123");
    console.log("Demo accounts and the catalogue are in the local database.");
  } finally {
    await dispose();
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
