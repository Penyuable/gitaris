import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedOrigin } from "../src/server/request-origin";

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
