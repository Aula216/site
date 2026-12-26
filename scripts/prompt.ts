/** Reads a secret from stdin, or from the terminal without echoing it. */
export async function readSecret(ask: () => Promise<string>): Promise<string> {
  if (process.stdin.isTTY) return ask();

  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks)
    .toString("utf8")
    .replace(/\r?\n$/, "");
}

/** Reads one line from the terminal without echoing it. */
export function prompt(label: string): Promise<string> {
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
