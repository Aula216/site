import { writeFileSync } from "node:fs";
import { compileTemplates } from "./compile";

async function main() {
  writeFileSync(new URL("./templates.ts", import.meta.url), await compileTemplates());
}

void main();
