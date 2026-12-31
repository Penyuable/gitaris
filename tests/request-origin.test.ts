import { test } from "node:test";
import assert from "node:assert/strict";
import { commandToken, isAllowedOrigin } from "../src/server/request-origin";

function request(
  origin?: string,
  host?: string,
  url = "http://0.0.0.0:3000/api/game",
) {
  const headers = new Headers();
  if (origin !== undefined) headers.set("origin", origin);
  if (host !== undefined) headers.set("host", host);
  return new Request(url, { method: "POST", headers });
}

test("accepts browser origins for the actual incoming host despite a wildcard bind address", () => {
  for (const host of [
    "localhost:3000",
    "127.0.0.1:3000",
    "localhost:3001",
    "192.168.1.20:3000",
    "[::1]:3000",
  ]) {
    assert.equal(isAllowedOrigin(request(`http://${host}`, host)), true, host);
  }
});
test("rejects other sites, ports, schemes, opaque origins and malformed values", () => {
  for (const origin of [
    "http://evil.example:3000",
    "http://localhost:3001",
    "https://localhost:3000",
    "null",
    "bad origin",
    "http://localhost:3000.evil.example",
    "http://localhost:3000/path",
    "http://localhost:3000?query=1",
  ]) {
    assert.equal(
      isAllowedOrigin(request(origin, "localhost:3000")),
      false,
      origin,
    );
  }
});
test("does not treat Forwarded-Host as proof of an allowed origin", () => {
  const r = request("http://evil.example", "localhost:3000");
  r.headers.set("x-forwarded-host", "evil.example");
  assert.equal(isAllowedOrigin(r), false);
});
test("normalizes default ports and supports request URL fallback and non-browser tools", () => {
  assert.equal(
    isAllowedOrigin(request("http://localhost", "localhost:80")),
    true,
  );
  assert.equal(
    isAllowedOrigin(
      request(
        "https://store.example",
        "store.example:443",
        "https://0.0.0.0/api/game",
      ),
    ),
    true,
  );
  assert.equal(
    isAllowedOrigin(
      request(
        "http://localhost:3000",
        undefined,
        "http://localhost:3000/api/game",
      ),
    ),
    true,
  );
  assert.equal(isAllowedOrigin(request(undefined, "localhost:3000")), true);
});
test("VS Code Ports accepts the browser session across HTTPS and local host rewriting", () => {
  const id = crypto.randomUUID();
  const origin = "https://gitaris-3000.asse.devtunnels.ms";
  for (const [source, host, url] of [
    [origin, "localhost:3000", "http://0.0.0.0:3000/api/game"],
    [origin, "127.0.0.1:3000", "https://0.0.0.0:3000/api/game"],
    [
      "http://localhost:3000",
      "localhost:3000",
      "https://0.0.0.0:3000/api/game",
    ],
    [origin, "gitaris-3000.asse.devtunnels.ms", "http://0.0.0.0:3000/api/game"],
  ]) {
    const r = request(source, host, url);
    r.headers.set("content-type", "application/json");
    r.headers.set("sec-fetch-site", "same-origin");
    assert.equal(isAllowedOrigin(r, id), false);
    r.headers.set("x-senar-command", commandToken(id));
    assert.equal(isAllowedOrigin(r, id), true);
    assert.equal(isAllowedOrigin(r, crypto.randomUUID()), false);
    r.headers.set("sec-fetch-site", "cross-site");
    assert.equal(isAllowedOrigin(r, id), false);
  }
});
test("a tunnel suffix cannot authorize unrelated hosts or insecure links", () => {
  const id = crypto.randomUUID();
  for (const source of [
    "https://foo.devtunnels.ms.example",
    "https://test.devtunnels.ms@invalid.example",
    "http://foo.devtunnels.ms",
    "https://notdevtunnels.ms",
    "https://example.org",
  ]) {
    const r = request(source, "localhost:3000");
    r.headers.set("content-type", "application/json");
    r.headers.set("x-senar-command", commandToken(id));
    assert.equal(isAllowedOrigin(r, id), false);
  }
});
