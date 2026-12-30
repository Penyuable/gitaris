/** Match the browser's Origin to the incoming HTTP host, not Next's bind address. */
export function isAllowedOrigin(request: Request): boolean {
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

    return source.origin === destination.origin;
  } catch {
    return false;
  }
}
