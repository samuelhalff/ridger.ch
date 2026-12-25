export async function register() {
  // Mobile LCP: Next's scripts start after the first paint (src/lib/defer-next-scripts.ts), no event replay.
  // NEXT_RUNTIME is tested first in the `if` so webpack drops the node:http import from the edge bundle.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { installDeferNextScripts } = await import("./src/lib/defer-next-scripts-node");
    installDeferNextScripts();
  }
}
