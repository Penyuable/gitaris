import assert from "node:assert/strict";
import { test } from "node:test";
import { initialState, applyCommand, advance } from "../src/game/engine";
import {
  payroll,
  activeFinance,
  financeCandidates,
  discountRate,
} from "../src/game/business";
import { startWalk, walk, routes } from "../src/game/patrol";
const shop = () => ({ ...initialState(), xp: 1350 });
const id = financeCandidates[0].id;
const bid = (price: number) => ({ type: "bidSalary", id, price });
test("salary negotiation is level gated, validated, saved and only charged at work", () => {
  assert.throws(() => applyCommand(initialState(), bid(120000)), /level 10/);
  for (const price of [NaN, -1, 0, 1.4, 200000])
    assert.throws(() => applyCommand(shop(), bid(price)));
  let s = applyCommand(shop(), bid(85000));
  assert.equal(s.salaryTalks?.[id]?.quote, 128000);
  assert.equal(s.employees.length, 0);
  s = applyCommand(JSON.parse(JSON.stringify(s)), bid(120000));
  assert.throws(() => applyCommand(s, bid(100000)), /selesai/);
  assert.throws(
    () => applyCommand(s, { type: "hire", id, price: 1 }),
    /berubah/,
  );
  s = applyCommand(s, { type: "hire", id, price: 120000 });
  assert.equal(s.cash, 25000000);
  assert.equal(payroll(s), 120000);
  assert.equal(activeFinance(s), undefined);
  s = applyCommand(s, { type: "openStore" });
  assert.equal(s.cash, 24880000);
  assert.equal(s.ledger[0].amount, -120000);
  assert.equal(activeFinance(s)?.id, id);
  assert.throws(
    () => applyCommand(s, { type: "hire", id: "finance-maya" }),
    /Liburkan/,
  );
  for (const active of [false, true])
    s = applyCommand(s, { type: "schedule", id, active });
  assert.equal(s.ledger.length, 1);
  s = applyCommand(applyCommand(s, { type: "closeStore" }), {
    type: "openStore",
  });
  assert.equal(s.cash, 24760000);
});
test("counteroffers stop after three rounds and old staff retain their wages", () => {
  let s = shop();
  s.employees.push({ id: "sales", scheduled: true });
  assert.equal(payroll(s), 150000);
  for (let n = 0; n < 3; n++) s = applyCommand(s, bid(45000));
  assert.throws(() => applyCommand(s, bid(45000)), /selesai/);
  const final = s.salaryTalks?.[id]?.quote;
  s = applyCommand(s, { type: "hire", id, price: final });
  assert.equal(payroll(s), 150000 + final!);
});
test("management discount only applies to new purchases on duty, not shipping", () => {
  for (const person of financeCandidates) {
    let s = applyCommand(shop(), { type: "openStore" });
    s = applyCommand(s, { type: "hire", id: person.id });
    const purchase = { type: "purchase", supplierId: "resmi", productId: "p1" };
    s = applyCommand(s, purchase);
    const saving = 35000 * discountRate(person.management);
    assert.equal(s.orders[0].cost, 3500000 - saving);
    assert.equal(s.orders[0].shipping, 50000);
    assert.equal(s.ledger[0].amount, -3550000 + saving);
    s = applyCommand(s, { type: "schedule", id: person.id, active: false });
    s = applyCommand(s, purchase);
    assert.equal(s.orders[1].cost, 3500000);
  }
});
test("customers use free aisles when another customer leaves", () => {
  const s = applyCommand(shop(), { type: "openStore" });
  for (let i = 0; i < 3; i++) advance(s, 45);
  assert.equal(s.customers.length, 3);
  s.customers.splice(1, 1);
  s.customers.forEach((c) => (c.patience = 300));
  advance(s, 45);
  assert.equal(new Set(s.customers.map((c) => c.aisle)).size, 3);
});
test("every route walks and pauses, stays in the aisles and completes its loop", () => {
  for (const route of Object.values(routes)) {
    const w = startWalk(route);
    const seen = new Set<number>();
    let stopped = false;
    for (let frame = 0; frame < 1200; frame++) {
      const { x, z } = w;
      seen.add(w.target);
      if (!walk(w, route, 0.05, 0.84)) stopped = true;
      assert.ok(Math.hypot(x - w.x, z - w.z) < 0.043);
      assert.ok(
        !(x > -0.85 && x < 1.85 && z > -0.9 && z < 0.78),
        "pedal table",
      );
      assert.ok(!(x < -2.1 && z > 0.7 && z < 2.6), "counter");
      assert.ok(!(x > 2.08 && x < 5.33 && z > 0.05 && z < 1.17), "stands");
      assert.ok(!(x > 3.4 && z > 1.61), "delivery");
      assert.ok(!(x > 3.13 && z < -1.83), "QC");
    }
    assert.ok(stopped);
    assert.equal(seen.size, route.length);
  }
});
