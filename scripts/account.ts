import { parseArgs } from "node:util";
import { saveAccount } from "../src/features/auth/core/account";
import { Role } from "../src/lib/db/schema";
import { openD1 } from "./d1";
import { prompt, readSecret } from "./prompt";

const USAGE = `Usage: bun run account --email <email> --role <role> [--name <name>] [--remote]

Creates a verified account, or changes the role of an existing one. The role is one of
${Role.join(", ")}. The password is read from stdin, or prompted for on a terminal.
A new account needs --name and a password.
Without --remote it writes to the local database. With --remote it writes to production.`;

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      role: { type: "string" },
      name: { type: "string" },
      remote: { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return console.log(USAGE);
  if (!values.email) throw new Error(`--email is required.\n\n${USAGE}`);
  const role = Role.find((known) => known === values.role);
  if (!role) throw new Error(`--role is missing or unknown.\n\n${USAGE}`);

  const password = await readSecret(askPassword);
  const outcome = await saveAccount(openD1(values.remote), {
    email: values.email,
    role,
    name: values.name,
    password: password || undefined,
  });
  const where = values.remote ? "production" : "local";
  console.log(
    `${outcome === "created" ? "Created" : "Updated"} ${values.email} as ${role} in the ${where} database.`,
  );
}

async function askPassword(): Promise<string> {
  const password = await prompt("Password (empty keeps the current one): ");
  if (password && password !== (await prompt("Repeat the password: "))) {
    throw new Error("The passwords differ.");
  }
  return password;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
