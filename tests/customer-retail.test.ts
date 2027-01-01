import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  applyCommand,
  advance,
  type Customer,
} from "../src/game/engine";
import { customerComplaint } from "../src/game/customer-speech";
import { customerExit, startWalk, walk } from "../src/game/patrol";
const visitor: Customer = {
  id: "buyer",
  name: "Raka",
  type: "Musisi band",
  budget: 4000000,
  state: "Browse",
  arrived: 480,
  patience: 95,
  productId: "p6",
};

test("empty displays produce a visible departing customer and never sell warehouse/QC/online stock", () => {
  for (const location of ["Gudang", "QC", "Online", "Rusak"] as const) {
    let state = initialState();
    state.open = true;
    state.nextCustomer = 99999;
    state.inventory.forEach((i) => {
      i.location = location;
    });
    state.customers = [{ ...visitor }];
    const before = state.cash,
      stock = structuredClone(state.inventory);
    state = applyCommand(state, { type: "offer", id: visitor.id });
    assert.equal(state.customers[0].state, "Leave");
    assert.ok(state.customers[0].speech);
    assert.equal(state.customers[0].leaveAt, 488);
    assert.throws(() =>
      applyCommand(state, { type: "sale", id: visitor.id, fullPrice: true }),
    );
    assert.deepEqual(state.inventory, stock);
    assert.equal(state.cash, before);
    advance(state, 7);
    assert.equal(state.customers.length, 1);
    advance(state, 1);
    assert.equal(state.customers.length, 0);
  }
});
test("new visitors automatically comment when the shop has no stock to sell", () => {
  const state = initialState();
  state.open = true;
  state.inventory = [];
  state.nextCustomer = 480;
  advance(state, 1);
  assert.equal(state.customers.length, 1);
  assert.equal(state.customers[0].state, "Leave");
  assert.ok(state.customers[0].speech);
});

test("a departure bubble gets its full display time even near the patience deadline", () => {
  let state = initialState();
  state.open = true;
  state.nextCustomer = 99999;
  state.inventory[0].price = 25000000;
  state.customers = [{ ...visitor, arrived: state.minute - 94 }];
  state = applyCommand(state, { type: "offer", id: visitor.id });
  advance(state, 4);
  assert.equal(state.customers.length, 1);
  advance(state, 4);
  assert.equal(state.customers.length, 0);
});
test("above-market prices remain freely settable but unaffordable visitors complain and leave", () => {
  let state = initialState();
  state.customers = [{ ...visitor }];
  state = applyCommand(state, {
    type: "price",
    id: "starter",
    price: 25000000,
  });
  state = applyCommand(state, { type: "offer", id: visitor.id });
  assert.equal(state.customers[0].state, "Leave");
  assert.match(state.customers[0].speech!, /Breeze 112/);
  assert.equal(state.inventory[0].price, 25000000);
  assert.equal(state.cash, 25000000);
});
test("full price succeeds for every seed when budget equals the freely chosen price", () => {
  for (const seed of [1, 6, 77, 8471, 0xffffffff]) {
    let state = initialState();
    state.seed = seed;
    state = applyCommand(state, {
      type: "price",
      id: "starter",
      price: 14000000,
    });
    state.customers = [{ ...visitor, budget: 14000000 }];
    state = applyCommand(state, { type: "offer", id: visitor.id });
    assert.equal(state.customers[0].state, "Negotiate");
    assert.equal(state.customers[0].itemId, "starter");
    state = applyCommand(state, {
      type: "sale",
      id: visitor.id,
      fullPrice: true,
    });
    assert.equal(state.cash, 39000000);
    assert.equal(state.sales, 1);
    assert.throws(() =>
      applyCommand(state, { type: "sale", id: visitor.id, fullPrice: true }),
    );
  }
});
test("a sold/moved quoted unit cannot be replaced silently by another guitar", () => {
  let state = initialState();
  state.customers = [{ ...visitor }];
  state = applyCommand(state, { type: "offer", id: visitor.id });
  state.inventory.push({ ...state.inventory[0], id: "second", price: 3500000 });
  state = applyCommand(state, { type: "display", id: "starter" });
  const cash = state.cash;
  state = applyCommand(state, { type: "sale", id: visitor.id });
  assert.equal(state.cash, cash);
  assert.equal(state.sales, 0);
  assert.equal(
    state.inventory.find((i) => i.id === "second")!.location,
    "Display",
  );
  assert.equal(state.customers[0].state, "Leave");
  assert.ok(state.customers[0].speech);
});
test("full price above budget gives a departure bubble without charging or losing inventory", () => {
  let state = initialState();
  state.customers = [
    {
      ...visitor,
      budget: 2000000,
      state: "Negotiate",
      offer: 1900000,
      itemId: "starter",
    },
  ];
  const stock = structuredClone(state.inventory);
  state = applyCommand(state, {
    type: "sale",
    id: visitor.id,
    fullPrice: true,
  });
  assert.equal(state.cash, 25000000);
  assert.deepEqual(state.inventory, stock);
  assert.equal(state.customers[0].state, "Leave");
});
test("complaint variants name the product and cover multiple random outcomes", () => {
  for (const reason of ["empty", "unavailable", "budget"] as const) {
    const lines = new Set(
      [0, 0.22, 0.44, 0.66, 0.88].map((random) =>
        customerComplaint(reason, random, "Yahema Breeze 112"),
      ),
    );
    assert.ok(lines.size >= 4);
    if (reason !== "empty")
      for (const line of lines) assert.match(line, /Yahema Breeze 112/);
  }
});
test("departing visitors reach the front exit and wait rather than looping back inside", () => {
  for (const [x, z, front] of [
    [-3.8, -1.7, 0],
    [4, -0.4, 0],
    [7, 1.5, 0],
    [7, 7.5, 6],
  ]) {
    const path = customerExit(x, z, front),
      walker = startWalk(path);
    for (let i = 0; i < 1500; i++) walk(walker, path, 1 / 60, 1.5);
    assert.ok(Math.abs(walker.x + 1.35) < 0.01);
    assert.ok(Math.abs(walker.z - (4.65 + front)) < 0.01);
    assert.ok(walker.wait > 0);
  }
});
