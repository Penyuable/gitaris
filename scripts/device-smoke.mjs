import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://localhost:3000";
function device(origin) {
  const cookies = new Map();
  return async (body, expected = 200) => {
    const r = await fetch(origin + "/api/game", {
      method: body ? "POST" : "GET",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        Cookie: [...cookies].map(([k, v]) => k + "=" + v).join("; "),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    assert.equal(r.status, expected);
    for (const cookie of r.headers.getSetCookie()) {
      if (origin.startsWith("http://192.168."))
        assert.doesNotMatch(cookie, /;\s*Secure/i);
      const [key, value] = cookie.split(";")[0].split("=");
      if (value) cookies.set(key, value);
      else cookies.delete(key);
    }
    return r.json();
  };
}
const first = device(process.env.FIRST_URL || base),
  second = device(base);
await first();
const initial = await second();
await first({
  type: "customize",
  name: "Rumah Nada",
  color: "#123456",
  style: "modern",
});
await first({ type: "purchase", productId: "p1", supplierId: "resmi" });
const { code } = await first({ type: "createInvite" });
assert.ok(code);
await second({ type: "linkDevice", code: "INVALID" }, 400);
const linked = await second({ type: "linkDevice", code });
assert.equal(linked.linked, true);
assert.equal(linked.state.appearance.name, "Rumah Nada");
assert.equal(linked.state.cash, 21450000);
assert.deepEqual((await second()).state, linked.state);
await second({ type: "new" }, 400);
await second({ type: "openStore" });
assert.equal((await first()).state.open, true);
const home = await second({ type: "restoreHome" });
assert.deepEqual(home.state, initial.state);
assert.deepEqual((await second()).state, initial.state);
await second({ type: "linkDevice", code }, 400);
console.log(
  "Two sessions passed: link, reload, shared changes, return to original shop, prevent code reuse.",
);
