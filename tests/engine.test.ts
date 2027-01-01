import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  applyCommand,
  advance,
  pricing,
} from "../src/game/engine";
import { catalog } from "../src/game/catalog";
test("catalog contains 32 distinct original products", () => {
  assert.equal(catalog.length, 32);
  assert.equal(new Set(catalog.map((p) => p.id)).size, 32);
});
test("purchase → delivery → QC → price → display preserves money and stock", () => {
  let s = initialState();
  s = applyCommand(s, { type: "openStore" });
  s = applyCommand(s, {
    type: "purchase",
    productId: "p1",
    supplierId: "resmi",
  });
  assert.equal(s.cash, 21450000);
  assert.equal(s.inventory.length, 2);
  assert.throws(() => applyCommand(s, { type: "receive", id: s.orders[0].id }));
  advance(s, 31);
  s = applyCommand(s, { type: "receive", id: s.orders[0].id });
  const id = s.inventory[2].id;
  assert.throws(() => applyCommand(s, { type: "receive", id: s.orders[0].id }));
  assert.throws(() => applyCommand(s, { type: "display", id }));
  assert.throws(() => applyCommand(s, { type: "qc", id, checks: [true] }));
  s = applyCommand(s, { type: "qc", id, checks: Array(6).fill(true) });
  assert.equal(s.inventory[2].checked, false);
  advance(s, 12);
  if (s.inventory[2].defective) s = applyCommand(s, { type: "repair", id });
  s = applyCommand(s, { type: "price", id, price: 4200000 });
  s = applyCommand(s, { type: "display", id });
  assert.equal(s.inventory[2].location, "Display");
  assert.equal(
    pricing(s.inventory[2]).profit,
    4200000 - 3550000 - s.inventory[2].repair,
  );
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
test("failed commands leave original state untouched", () => {
  const s = initialState();
  s.cash = 1;
  const before = structuredClone(s);
  assert.throws(() =>
    applyCommand(s, { type: "purchase", productId: "p1", supplierId: "resmi" }),
  );
  assert.deepEqual(s, before);
  assert.throws(() =>
    applyCommand(s, { type: "price", id: "starter", price: -10 }),
  );
  assert.equal(s.inventory[0].price, 2690000);
});
test("sale is atomic and cannot be replayed", () => {
  let s = initialState();
  s.seed = 1;
  s.customers = [
    {
      id: "c1",
      name: "Raka",
      type: "Pemula",
      budget: 4000000,
      state: "Negotiate",
      arrived: 540,
      patience: 95,
      productId: "p6",
      offer: 2600000,
    },
  ];
  s = applyCommand(s, { type: "sale", id: "c1" });
  assert.equal(s.cash, 27600000);
  assert.equal(s.inventory.length, 1);
  assert.equal(s.sales, 1);
  assert.equal(s.ledger[0].cost, 2100000);
  const snapshot = structuredClone(s);
  assert.throws(() => applyCommand(s, { type: "sale", id: "c1" }));
  assert.deepEqual(s, snapshot);
});
test("an affordable full-price sale is not capped by the market reference", () => {
  let s = initialState();
  s.inventory[0].price = 10000000;
  s.customers = [
    {
      id: "c1",
      name: "Nadia",
      type: "Pemula",
      budget: 12000000,
      state: "Negotiate",
      arrived: 540,
      patience: 95,
      productId: "p6",
      offer: 9500000,
    },
  ];
  s = applyCommand(s, { type: "sale", id: "c1", fullPrice: true });
  assert.equal(s.cash, 35000000);
  assert.equal(s.inventory.length, 1);
  assert.equal(s.sales, 1);
  assert.equal(s.customers.length, 0);
});
test("warehouse stock is unavailable for customer offers", () => {
  const s = initialState();
  s.inventory.forEach((i) => (i.location = "Gudang"));
  s.customers = [
    {
      id: "c",
      name: "Raka",
      type: "Pemula",
      budget: 4000000,
      state: "Browse",
      arrived: 540,
      patience: 95,
    },
  ];
  const next = applyCommand(s, { type: "offer", id: "c" });
  assert.equal(next.customers[0].state, "Leave");
  assert.ok(next.customers[0].speech);
  assert.equal(next.sales, 0);
});
test("capacity, malformed prices, and level requirements are enforced", () => {
  const s = initialState();
  assert.throws(() =>
    applyCommand(s, { type: "price", id: "starter", price: NaN }),
  );
  assert.throws(() =>
    applyCommand(s, { type: "price", id: "starter", price: 1.5 }),
  );
  assert.throws(() => applyCommand(s, { type: "upgrade", id: "rack" }));
  s.xp = 150;
  const n = applyCommand(s, { type: "upgrade", id: "rack" });
  assert.equal(n.cash, 23500000);
  assert.throws(() => applyCommand(n, { type: "upgrade", id: "rack" }));
});

test("online stock is reserved, bids can be declined and settlement is atomic", () => {
  let s = applyCommand(initialState(), { type: "listOnline", id: "starter" });
  const id = "starter";
  assert.equal(s.inventory[0].location, "Online");
  for (const type of ["display", "listOnline", "price", "sellOnline"])
    assert.throws(() => applyCommand(s, { type, id, price: 2000000 }));
  advance(s, 30);
  assert.equal(s.inventory[0].listing?.bid, undefined);
  s = applyCommand(s, { type: "openStore" });
  advance(s, 15);
  const bid = s.inventory[0].listing!.bid!;
  assert.ok(bid > 0 && bid <= 2690000);
  assert.throws(() =>
    applyCommand(s, { type: "sellOnline", id, price: bid + 1 }),
  );
  s = applyCommand(s, { type: "declineOnline", id, price: bid });
  assert.equal(s.inventory[0].listing?.bid, undefined);
  advance(s, 15);
  const price = s.inventory[0].listing!.bid!;
  const command = { type: "sellOnline", id, price };
  s = applyCommand(s, command);
  assert.equal(s.cash, 25000000 + price);
  assert.equal(s.ledger[0].cost, 2100000);
  assert.equal(s.inventory.length, 1);
  assert.equal(s.sales, 1);
  assert.throws(() => applyCommand(s, command));
  s = applyCommand(s, { type: "listOnline", id: "starter2" });
  s = applyCommand(s, { type: "unlist", id: "starter2" });
  assert.equal(s.inventory[0].location, "Gudang");
  assert.equal(s.inventory[0].listing, undefined);
});
test("visitor counters before purchase, used stock requires QC and cannot be returned to supplier", () => {
  let s = applyCommand(initialState(), { type: "openStore" });
  advance(s, 10);
  advance(s, 46);
  const c = s.customers[1],
    id = c.id,
    ask = c.seller!.ask;
  assert.throws(() => applyCommand(s, { type: "buyUsed", id, price: ask }));
  assert.throws(() => applyCommand(s, { type: "offer", id }));
  s = applyCommand(s, { type: "bidUsed", id, price: 1000 });
  const price = s.customers[1].seller!.ask;
  assert.ok(price < ask && price > 1000);
  assert.equal(s.cash, 25000000);
  const buy = { type: "buyUsed", id, price };
  assert.throws(() => applyCommand({ ...s, cash: 1 }, buy));
  assert.throws(() =>
    applyCommand({ ...s, inventory: Array(30).fill(s.inventory[0]) }, buy),
  );
  s = applyCommand(s, buy);
  assert.equal(s.cash, 25000000 - price);
  assert.equal(s.ledger[0].amount, -price);
  assert.throws(() => applyCommand(s, buy));
  const item = s.inventory[2];
  assert.equal(item.location, "QC");
  assert.throws(() => applyCommand(s, { type: "listOnline", id: item.id }));
  item.defective = true;
  s = applyCommand(s, { type: "qc", id: item.id, checks: Array(6).fill(true) });
  advance(s, 12);
  assert.throws(() => applyCommand(s, { type: "return", id: item.id }));
  s = applyCommand(s, { type: "repair", id: item.id });
  assert.equal(
    applyCommand(s, { type: "listOnline", id: item.id }).inventory[2].location,
    "Online",
  );
});
