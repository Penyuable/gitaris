import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  applyCommand,
  advance,
  pricing,
} from "../src/game/engine";
import { catalog } from "../src/game/catalog";
test("catalog contains thirty distinct original products", () => {
  assert.equal(catalog.length, 30);
  assert.equal(new Set(catalog.map((p) => p.id)).size, 30);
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
test("customer can refuse overpriced sale without money or inventory mutation", () => {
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
  s = applyCommand(s, { type: "sale", id: "c1" });
  assert.equal(s.cash, 25000000);
  assert.equal(s.inventory.length, 2);
  assert.equal(s.sales, 0);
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
  assert.equal(next.customers[0].state, "Browse");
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
