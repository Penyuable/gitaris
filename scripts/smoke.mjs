import assert from "node:assert/strict";

const base = process.env.TEST_URL || "http://localhost:3000";
const page = await fetch(base);
assert.equal(page.status, 200, "home page should render");
const initial = await fetch(`${base}/api/game`);
assert.equal(initial.status, 200);
const cookie = initial.headers.get("set-cookie")?.split(";")[0];
assert.ok(cookie, "server assigns an isolated save session");
const headers = {
  "Content-Type": "application/json",
  Cookie: cookie,
  Origin: new URL(base).origin,
};
const command = async (body) => {
  const response = await fetch(`${base}/api/game`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  return { status: response.status, ...(await response.json()) };
};
const original = (await initial.json()).state;
assert.equal(original.cash, 25000000);
assert.equal(original.open, false);
assert.equal(original.minute, 480);
assert.equal((await command({ type: "openStore" })).status, 200);
const purchase = await command({
  type: "purchase",
  productId: "p1",
  supplierId: "resmi",
});
assert.equal(purchase.status, 200);
assert.equal(purchase.state.cash, 21450000);
assert.equal(purchase.state.orders.length, 1);
assert.equal(
  purchase.state.inventory.length,
  2,
  "shipment must not appear as stock",
);
const invalid = await command({
  type: "receive",
  id: purchase.state.orders[0].id,
});
assert.equal(invalid.status, 400, "early receiving is refused");
const badPrice = await command({ type: "price", id: "starter", price: -1 });
assert.equal(badPrice.status, 400);
const injection = await command({ type: "tick", minutes: 50000 });
assert.equal(injection.status, 400, "client cannot choose simulation duration");
const reloaded = await fetch(`${base}/api/game`, {
  headers: { Cookie: cookie },
}).then((r) => r.json());
assert.equal(reloaded.state.cash, purchase.state.cash);
assert.deepEqual(
  reloaded.state.orders,
  purchase.state.orders,
  "order survives reload",
);
assert.deepEqual(
  reloaded.state.inventory,
  purchase.state.inventory,
  "inventory survives reload",
);
console.log(
  "HTTP smoke passed: rendering, isolated session, purchase, delayed delivery, validation, save/reload.",
);

let state = reloaded.state;
const deadline = Date.now() + 40000;
while (state.orders[0].status !== "Tiba" && Date.now() < deadline) {
  await new Promise((resolve) => setTimeout(resolve, 850));
  const tick = await command({ type: "tick" });
  assert.equal(tick.status, 200);
  state = tick.state;
}
assert.equal(state.orders[0].status, "Tiba", "server clock delivers the order");
const received = await command({ type: "receive", id: state.orders[0].id });
assert.equal(received.status, 200);
const unit = received.state.inventory.find((item) => item.productId === "p1");
assert.ok(unit);
const qc = await command({
  type: "qc",
  id: unit.id,
  checks: Array(6).fill(true),
});
assert.equal(qc.status, 200);
assert.equal(qc.state.inventory.find((i) => i.id === unit.id).checked, false);
let qcState = qc.state;
const qcStarted = Date.now();
while (
  !qcState.inventory.find((i) => i.id === unit.id).checked &&
  Date.now() - qcStarted < 20000
) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const tick = await command({ type: "tick" });
  assert.equal(tick.status, 200);
  qcState = tick.state;
}
assert.equal(qcState.inventory.find((i) => i.id === unit.id).checked, true);
assert.ok(Date.now() - qcStarted >= 9500, "server must enforce QC duration");
if (qcState.inventory.find((i) => i.id === unit.id).defective) {
  assert.equal((await command({ type: "repair", id: unit.id })).status, 200);
}
assert.equal(
  (await command({ type: "price", id: unit.id, price: 4200000 })).status,
  200,
);
const displayed = await command({ type: "display", id: unit.id });
assert.equal(displayed.status, 200);
assert.equal(
  displayed.state.inventory.find((i) => i.id === unit.id).location,
  "Display",
);
assert.ok(
  displayed.state.customers.length > 0,
  "customers arrive while the store is open",
);
const customer = displayed.state.customers[0];
const offered = await command({ type: "offer", id: customer.id });
assert.equal(offered.status, 200);
const offer = offered.state.customers.find((c) => c.id === customer.id).offer;
assert.ok(offer > 0);
const sold = await command({ type: "sale", id: customer.id });
assert.equal(sold.status, 200);
const success = sold.state.sales > offered.state.sales;
assert.equal(sold.state.cash, offered.state.cash + (success ? offer : 0));
assert.equal(
  sold.state.inventory.length,
  offered.state.inventory.length - (success ? 1 : 0),
);
assert.equal((await command({ type: "sale", id: customer.id })).status, 400);
const finalReload = await fetch(`${base}/api/game`, {
  headers: { Cookie: cookie },
}).then((r) => r.json());
assert.deepEqual(
  finalReload.state,
  sold.state,
  "complete loop survives reload",
);
console.log(
  `Full HTTP gameplay passed: timed arrival → receive → QC → price → display → customer → ${success ? "sale" : "refusal"} → reload.`,
);
