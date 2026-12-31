import sharp from "sharp";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://localhost:3000";
const initial = await fetch(`${base}/api/game`);
assert.equal(initial.status, 200);
const sessionCookie = initial.headers.get("set-cookie");
if (
  new URL(base).protocol === "http:" &&
  new URL(base).hostname.startsWith("192.168.")
) {
  assert.doesNotMatch(
    sessionCookie,
    /;\s*Secure/i,
    "HTTP LAN clients cannot store Secure cookies",
  );
}
assert.match(sessionCookie, /HttpOnly/i);
assert.match(sessionCookie, /SameSite=Strict/i);
const lost = await fetch(`${base}/api/game`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: new URL(base).origin },
  body: JSON.stringify({ type: "openStore" }),
});
assert.equal(lost.status, 401);
assert.equal(lost.headers.get("set-cookie"), null);
const reloadWithoutCookie = await fetch(`${base}/api/game`, {
  headers: { "X-Existing-Save": "1" },
});
assert.equal(reloadWithoutCookie.status, 401);
const cookie = initial.headers.get("set-cookie")?.split(";")[0];
assert.ok(cookie);
const headers = {
  "Content-Type": "application/json",
  Cookie: cookie,
  Origin: new URL(base).origin,
};
async function command(body) {
  const r = await fetch(`${base}/api/game`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  return { status: r.status, ...(await r.json()) };
}
let state = (await initial.json()).state;
assert.equal(state.open, false);
assert.equal(state.minute, 480);
state = (await command({ type: "tick" })).state;
assert.equal(state.minute, 480);
assert.equal((await command({ type: "hire", id: "sales" })).status, 400);
assert.equal((await command({ type: "upgrade", id: "wing" })).status, 400);
const png = await sharp({
  create: { width: 512, height: 512, channels: 4, background: "#aaccee99" },
})
  .png()
  .toBuffer();
const customized = await command({
  type: "customize",
  name: "Rumah Nada",
  logo: "data:image/png;base64," + png.toString("base64"),
  color: "#aa7866",
  style: "modern",
  sky: "night",
});
assert.equal(customized.status, 200);
state = customized.state;
const cash = state.cash;
const buy = await command({ type: "buyDecoration", id: "vinyl" });
assert.equal(buy.status, 200);
assert.equal(buy.state.cash, cash - 180000);
assert.equal(
  (await command({ type: "buyDecoration", id: "vinyl" })).status,
  400,
);
assert.equal(
  (await command({ type: "toggleDecoration", id: "vinyl" })).status,
  200,
);
const placed = await command({ type: "toggleDecoration", id: "vinyl" });
assert.deepEqual(placed.state.appearance.placedDecorations, ["vinyl"]);
assert.equal(
  (
    await command({
      type: "customize",
      name: "No",
      color: "#123456",
      style: "invalid",
    })
  ).status,
  400,
);
assert.equal((await command({ type: "openStore" })).state.open, true);
const purchase = await command({
  type: "purchase",
  productId: "p1",
  supplierId: "resmi",
});
assert.equal(purchase.status, 200);
const close = await command({ type: "closeStore" });
assert.equal(close.status, 200);
state = close.state;
assert.equal(state.minute, 1920);
assert.equal(state.open, false);
assert.equal(state.customers.length, 0);
assert.equal(state.orders[0].status, "Tiba");
assert.equal(state.inventory.length, 2);
const repeated = await command({ type: "closeStore" });
assert.equal(repeated.state.minute, 1920);
const received = await command({ type: "receive", id: state.orders[0].id });
assert.equal(received.status, 200);
state = received.state;
const reload = await fetch(`${base}/api/game`, {
  headers: { Cookie: cookie },
}).then((r) => r.json());
assert.deepEqual(reload.state, state);
assert.equal(reload.state.appearance.name, "Rumah Nada");
assert.equal(reload.state.appearance.style, "modern");
assert.equal(reload.state.appearance.sky, "night");
assert.equal(reload.state.appearance.color, "#aa7866");
assert.deepEqual(reload.state.appearance.ownedDecorations, ["vinyl"]);
assert.ok(reload.state.appearance.logo.startsWith("data:image/webp;base64,"));
const cleared = await command({
  type: "customize",
  name: "Rumah Nada",
  color: "#aa7866",
  style: "modern",
  logo: null,
});
assert.equal(cleared.status, 200);
assert.equal(cleared.state.appearance.logo, undefined);
assert.equal(cleared.state.appearance.sky, "night");
const reopen = await command({ type: "openStore" });
assert.equal(reopen.state.minute, 1920);
assert.equal(reopen.state.open, true);
console.log(
  "Store HTTP checks passed: level locks, WebP logo conversion and removal, customization, decor purchase/placement, validation, next-day 08:00, overnight shipment, save/reload and manual reopening.",
);
