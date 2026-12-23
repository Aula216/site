import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { and, eq, gt } from "drizzle-orm";
import { siteConfig } from "../src/config/site";
import { parseEmail } from "../src/features/auth/core/email";
import {
  SESSION_COOKIE,
  generateSessionToken,
  sessionExpiry,
  sessionId,
} from "../src/features/auth/core/session-token";
import { session, user } from "../src/lib/db/schema";
import { openD1 } from "./d1";

const USAGE = `Usage: bun run session --email <email> --out <file> [--remote]

Signs an account in without its password and writes the browser state to <file>, which
\`agent-browser --state\` and Playwright's \`storageState\` load. While the session in <file>
still works for that account, it is kept.
Without --remote it uses the local database and http://localhost. With --remote, production.`;

interface BrowserState {
  cookies: { name: string; value: string; [attribute: string]: unknown }[];
  origins: never[];
}

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      out: { type: "string" },
      remote: { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return console.log(USAGE);
  const email = parseEmail(values.email ?? "");
  if (!email || !values.out) throw new Error(`--email and --out are required.\n\n${USAGE}`);

  const db = openD1(values.remote);
  const [account] = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, email));
  if (!account) throw new Error(`No account has the email ${email}.`);

  const saved = savedToken(values.out);
  const [live] = saved
    ? await db
        .select({ id: session.id })
        .from(session)
        .where(
          and(
            eq(session.id, sessionId(saved)),
            eq(session.userId, account.id),
            gt(session.expiresAt, new Date()),
          ),
        )
    : [];
  if (live) return console.log(`${values.out} is still signed in as ${email} (${account.role}).`);

  const token = generateSessionToken();
  const expiresAt = sessionExpiry();
  await db.insert(session).values({ id: sessionId(token), userId: account.id, expiresAt });
  const state = browserState(token, expiresAt, values.remote ? siteConfig.url : "http://localhost");
  writeFileSync(values.out, JSON.stringify(state), { mode: 0o600 });
  console.log(`${values.out} is signed in as ${email} (${account.role}).`);
}

function savedToken(file: string) {
  if (!existsSync(file)) return undefined;
  const state = JSON.parse(readFileSync(file, "utf8")) as BrowserState;
  return state.cookies.find((cookie) => cookie.name === SESSION_COOKIE)?.value;
}

function browserState(token: string, expiresAt: Date, site: string): BrowserState {
  const { hostname, protocol } = new URL(site);
  const cookie = {
    name: SESSION_COOKIE,
    value: token,
    domain: hostname,
    path: "/",
    expires: Math.floor(expiresAt.getTime() / 1000),
    httpOnly: true,
    secure: protocol === "https:",
    sameSite: "Lax",
  };
  return { cookies: [cookie], origins: [] };
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
