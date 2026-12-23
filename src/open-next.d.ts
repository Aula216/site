/** `opennextjs-cloudflare build` writes this file, so it is missing on a fresh checkout. */
declare module "*/.open-next/worker.js" {
  const app: {
    fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response>;
  };
  export default app;
}
