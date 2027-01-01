import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const initial = await fetch(`${base}/api/game`),
  cookie = initial.headers.get("set-cookie")?.split(";")[0],
  data = await initial.json();
assert.ok(cookie);
const headers = {
  "Content-Type": "application/json",
  Cookie: cookie,
  Origin: new URL(base).origin,
  "X-Senar-Command": data.commandToken,
};
const send = async (body) => {
  const r = await fetch(`${base}/api/game`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  return { status: r.status, ...(await r.json()) };
};
assert.equal((await send({ type: "openStore" })).status, 200);
const purchased = await send({
  type: "purchase",
  productId: "p1",
  supplierId: "resmi",
});
assert.equal(purchased.status, 200);
assert.equal((await send({ type: "closeStore" })).status, 200);
const received = await send({
  type: "receive",
  id: purchased.state.orders[0].id,
});
assert.equal(received.status, 200);
const id = received.state.inventory.at(-1).id;
const start = await send({ type: "qc", id, checks: Array(6).fill(true) });
assert.equal(start.status, 200);
assert.equal(start.state.open, false);
assert.equal(start.state.qcJob.remaining, 10);
const minute = start.state.minute,
  began = Date.now();
assert.equal(
  (await send({ type: "qc", id, checks: Array(6).fill(true) })).status,
  400,
);
assert.equal((await send({ type: "tick", minutes: 999999 })).status, 400);
let current = await send({ type: "tick" });
assert.equal(current.state.inventory.at(-1).checked, false);
while (current.state.qcJob && Date.now() - began < 20000) {
  await new Promise((r) => setTimeout(r, 700));
  current = await send({ type: "tick" });
  assert.equal(current.status, 200);
}
assert.equal(current.state.qcJob, undefined);
assert.ok(Date.now() - began >= 9500);
assert.equal(current.state.minute, minute);
assert.equal(current.state.inventory.at(-1).checked, true);
assert.equal(current.state.inventory.at(-1).location, "Gudang");
assert.equal(current.state.xp, 15);
const reload = await fetch(`${base}/api/game`, {
  headers: { Cookie: cookie },
}).then((r) => r.json());
assert.equal(reload.state.xp, 15);
assert.equal(reload.state.qcJob, undefined);
console.log(
  "HTTP QC: enforced real duration, rejected client time jumps, closed-shop progress, single XP reward and reload passed",
);
