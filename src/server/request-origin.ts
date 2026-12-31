import { createHmac, timingSafeEqual } from "node:crypto";

// A per-save proof lets the page submit commands across a rewriting proxy.
// It is returned only with the private save response, never in the share URL.
export function commandToken(saveId: string) {
  return createHmac("sha256", saveId)
    .update("senar:game-command:v1")
    .digest("hex");
}

function hasCommandToken(request: Request, saveId?: string) {
  const token = request.headers.get("x-senar-command");
  if (!saveId || !token || !/^[0-9a-f]{64}$/.test(token)) return false;
  return timingSafeEqual(
    Buffer.from(token, "hex"),
    Buffer.from(commandToken(saveId), "hex"),
  );
}

/** Match the browser's Origin to the incoming HTTP host, not Next's bind address. */
export function isAllowedOrigin(request: Request, saveId?: string): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const header = request.headers.get("origin");
  // Non-browser tools may omit Origin. JSON command validation still applies.
  if (header === null) return true;

  try {
    const source = new URL(header);
    if (
      !["http:", "https:"].includes(source.protocol) ||
      source.username ||
      source.password ||
      source.pathname !== "/" ||
      source.search ||
      source.hash
    )
      return false;

    const requestURL = new URL(request.url);
    const host = request.headers.get("host");
    // Next.js can reconstruct request.url with 0.0.0.0 when bound to all interfaces.
    // Host is the browser's destination. Forwarded-Host is deliberately not trusted.
    const destination = host
      ? new URL(`${requestURL.protocol}//${host}`)
      : requestURL;
    if (
      host &&
      (destination.username ||
        destination.password ||
        destination.pathname !== "/" ||
        destination.search ||
        destination.hash)
    )
      return false;

    if (source.origin === destination.origin) return true;

    // VS Code Ports can terminate HTTPS and replace Host or Origin with
    // the local endpoint. Neither the domain suffix nor forwarding headers
    // alone authorize a request.
    const viaTunnel =
      source.protocol === "https:" &&
      source.hostname.endsWith(".devtunnels.ms");
    const localRewrite = ["localhost", "127.0.0.1", "[::1]"].includes(
      source.hostname,
    );
    return (
      (viaTunnel || localRewrite) &&
      (site === null || site === "same-origin") &&
      request.headers.get("content-type")?.split(";")[0] ===
        "application/json" &&
      hasCommandToken(request, saveId)
    );
  } catch {
    return false;
  }
}
