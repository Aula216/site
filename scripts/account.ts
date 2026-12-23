import { parseArgs } from "node:util";
import { saveAccount } from "../src/features/auth/core/account";
import { Role } from "../src/lib/db/schema";
import { openD1 } from "./d1";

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

  const password = await readPassword();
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

async function readPassword(): Promise<string> {
  if (!process.stdin.isTTY) {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    return Buffer.concat(chunks)
      .toString("utf8")
      .replace(/\r?\n$/, "");
  }
  const password = await prompt("Password (empty keeps the current one): ");
  if (password && password !== (await prompt("Repeat the password: "))) {
    throw new Error("The passwords differ.");
  }
  return password;
}

/** Reads one line from the terminal without echoing it. */
function prompt(label: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    let line = "";
    process.stdout.write(label);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\u0003") process.exit(130);
        if (char === "\r" || char === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(line);
        }
        line = char === "\u007f" ? line.slice(0, -1) : line + char;
      }
    };
    stdin.on("data", onData);
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
