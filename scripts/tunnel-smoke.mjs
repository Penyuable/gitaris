import assert from "node:assert/strict";

// Connect to Next locally, with the browser's public Origin still attached.
const endpoint = new URL(
  "/api/game",
  process.env.TEST_URL || "http://127.0.0.1:3000",
);
const liveTunnel = endpoint.hostname.endsWith(".devtunnels.ms");
const origin = liveTunnel
  ? endpoint.origin
  : "https://senar-3000.asse.devtunnels.ms";
async function tester() {
  const response = await fetch(endpoint);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith("senar-save="))
    ?.split(";")[0];
  assert.ok(cookie);
  const { commandToken: token } = await response.json();
  assert.ok(token);
  return {
    token,
    async command(body, proof = token, status = 200) {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: {
          Cookie: cookie,
          Origin: origin,
          "Sec-Fetch-Site": "same-origin",
          "Content-Type": "application/json",
          "X-Senar-Command": proof,
        },
        body: JSON.stringify(body),
      });
      assert.equal(r.status, status);
      return (await r.json()).state;
    },
    async reload() {
      const r = await fetch(endpoint, { headers: { Cookie: cookie } });
      assert.equal(r.status, 200);
      return (await r.json()).state;
    },
  };
}
const [a, b] = await Promise.all([tester(), tester()]);
assert.notEqual(a.token, b.token);
const open = { type: "openStore" };
// A live proxy can rewrite Origin to match Host. Test the mismatched
// origin fallback explicitly when simulating locally.
if (!liveTunnel) {
  await a.command(open, b.token, 403);
  await a.command(open, "", 403);
}
assert.equal((await a.command(open)).open, true);
await a.command({ type: "purchase", productId: "p1", supplierId: "resmi" });
await b.command({
  type: "customize",
  name: "Studio B",
  color: "#123456",
  style: "modern",
});
const first = await a.reload(),
  second = await b.reload();
assert.equal(first.orders.length, 1);
assert.equal(first.cash, 21450000);
assert.notEqual(first.appearance.name, second.appearance.name);
assert.equal(second.appearance.name, "Studio B");
assert.equal(second.open, false);
assert.equal(second.orders.length, 0);
assert.equal(second.cash, 25000000);
console.log("Tunnel commands, separate stores and persistence passed.");
