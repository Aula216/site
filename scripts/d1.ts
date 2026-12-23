import { spawnSync } from "node:child_process";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import * as schema from "../src/lib/db/schema";

/** The `DB` binding of `wrangler.jsonc`: the local database, or production with `remote`. */
export const openD1 = (remote: boolean) =>
  drizzle((sql, params) => execute(sql, params, remote), { schema });

/**
 * Runs one statement through `wrangler d1 execute`, which takes no bound parameters, so they are
 * written into the statement as SQL literals.
 */
async function execute(sql: string, params: unknown[], remote: boolean) {
  const statement = sql.replace(/\?/g, () => literal(params.shift()));
  const result = spawnSync(
    "bunx",
    [
      "wrangler",
      "d1",
      "execute",
      "DB",
      remote ? "--remote" : "--local",
      "--json",
      "--command",
      statement,
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (result.status !== 0)
    throw new Error(`wrangler d1 execute failed:\n${result.stderr}${result.stdout}`);
  const [{ results }] = JSON.parse(result.stdout) as [{ results: Record<string, unknown>[] }];
  return { rows: results.map((row) => Object.values(row)) };
}

function literal(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "string") return `'${value.replaceAll("'", "''")}'`;
  throw new Error(`Cannot write a ${typeof value} into a statement.`);
}
