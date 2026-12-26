import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { checkSettings, openTarget, secretName, tryTarget } from "../src/lib/backup/target";
import { prompt, readSecret } from "./prompt";

const USAGE = `Usage: bun run backup-target --name <name> --url <https://host/bucket> --key <access key id>
                             [--region <region>]

Sends the daily copies to one more S3 bucket. The secret access key is read from stdin, or prompted
for on a terminal. The bucket is tried first, and nothing is stored when that fails.
The region is us-east-1 unless the provider says another.`;

async function main() {
  const { values } = parseArgs({
    options: {
      name: { type: "string" },
      url: { type: "string" },
      key: { type: "string" },
      region: { type: "string", default: "us-east-1" },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return console.log(USAGE);
  const { name = "", url, key, region } = values;
  if (!/^[a-z][a-z0-9-]*$/.test(name)) {
    throw new Error(`--name takes lowercase letters, digits and hyphens.\n\n${USAGE}`);
  }
  if (!url?.startsWith("https://") || !key) {
    throw new Error(`--url with https and --key are required.\n\n${USAGE}`);
  }

  const settings = checkSettings({
    url,
    region,
    accessKeyId: key,
    secretAccessKey: await readSecret(() => prompt("Secret access key: ")),
  });
  await tryTarget(openTarget(name, settings), new Date());

  storeSecret(secretName(name), JSON.stringify(settings));
  console.log(`${name} gets every copy from the next run on, at 03:00 in Lima.`);
}

function storeSecret(name: string, value: string) {
  const { status } = spawnSync("bunx", ["wrangler", "secret", "put", name], {
    input: value,
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (status !== 0) throw new Error("wrangler could not store the secret.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
