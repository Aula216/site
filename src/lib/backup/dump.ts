import { getTableName } from "drizzle-orm";
import * as schema from "@/lib/db/schema";

/**
 * Codes and sessions that expire by themselves. A copy keeps the tables and leaves the rows out: an
 * old session must not open an account again.
 */
const WITHOUT_ROWS = new Set<string>(
  [
    schema.session,
    schema.emailVerificationRequest,
    schema.passwordResetSession,
    schema.passkeyChallenges,
    schema.chatCodes,
    schema.rateLimit,
  ].map((table) => getTableName(table)),
);

interface SchemaObject {
  type: string;
  name: string;
  sql: string;
}

const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** SQLite writes each `INSERT` itself. Its `quote()` keeps the type of every value. */
function selectInserts(table: string, columns: string[]) {
  const values = columns.map((column) => `quote(${quoted(column)})`).join(` || ',' || `);
  const target = quoted(table).replaceAll("'", "''");
  return `SELECT 'INSERT INTO ${target} VALUES(' || ${values} || ');' AS line FROM ${quoted(table)}`;
}

async function readSchema(db: D1Database) {
  // Names that start with `sqlite_` or `_cf_` belong to the engine, which refuses to create them.
  const { results } = await db
    .prepare(
      `SELECT type, name, sql FROM sqlite_master
        WHERE sql IS NOT NULL AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'
        ORDER BY rowid`,
    )
    .all<SchemaObject>();
  return results;
}

async function readRows(db: D1Database, tables: string[]) {
  const columns = await db.batch<{ name: string }>(
    tables.map((table) => db.prepare(`PRAGMA table_info(${quoted(table)})`)),
  );
  // One batch is one transaction, so every table is read at the same moment.
  const rows = await db.batch<{ line: string }>(
    tables.map((table, index) =>
      db.prepare(
        selectInserts(
          table,
          columns[index]!.results.map(({ name }) => name),
        ),
      ),
    ),
  );
  return rows.flatMap(({ results }) => results.map(({ line }) => line));
}

/**
 * The whole database as an SQL file that fills an empty one. It lists the migrations already
 * applied, so a restored database takes the later ones as usual.
 */
export async function dumpDatabase(db: D1Database) {
  const objects = await readSchema(db);
  const tables = objects.filter(({ type }) => type === "table").map(({ name }) => name);
  const rows = await readRows(
    db,
    tables.filter((name) => !WITHOUT_ROWS.has(name)),
  );

  return [
    // A row can come before the one it points to.
    "PRAGMA defer_foreign_keys=TRUE;",
    // Indexes too: a foreign key can point to a unique index, and then a row needs it.
    ...objects.map(({ sql }) => `${sql};`),
    ...rows,
    "",
  ].join("\n");
}
