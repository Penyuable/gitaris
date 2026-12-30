import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyCommand,
  initialState,
  migrateState,
  advance,
  type State,
} from "../src/game/engine";
import { decorations } from "../src/game/customization";

test("new game waits at 08:00 with no customers until explicitly opened", () => {
  const s = initialState();
  assert.equal(s.minute, 480);
  assert.equal(s.open, false);
  const waiting = applyCommand(s, { type: "tick", minutes: 2 });
  assert.equal(waiting.minute, 480);
  assert.equal(waiting.customers.length, 0);
  const opened = applyCommand(waiting, { type: "openStore" });
  advance(opened, 11);
  assert.equal(opened.open, true);
  assert.equal(opened.minute, 491);
  assert.equal(opened.customers.length, 1);
});
test("closing jumps to next day at 08:00, clears customers, preserves the business", () => {
  let s = applyCommand(initialState(), { type: "openStore" });
  advance(s, 50);
  s = applyCommand(s, {
    type: "customize",
    name: "Nada Nusantara",
    color: "#aa7866",
    style: "modern",
  });
  s = applyCommand(s, { type: "buyDecoration", id: "rug" });
  const before = structuredClone(s);
  const next = applyCommand(s, { type: "closeStore" });
  assert.equal(next.minute, 1920);
  assert.equal(next.open, false);
  assert.equal(next.visitors, 0);
  assert.equal(next.customers.length, 0);
  assert.equal(next.cash, before.cash);
  assert.deepEqual(next.inventory, before.inventory);
  assert.deepEqual(next.appearance, before.appearance);
  assert.deepEqual(next.ledger, before.ledger);
  assert.equal(applyCommand(next, { type: "tick", minutes: 2 }).minute, 1920);
});
test("repeated explicit open/close cannot accidentally skip multiple days", () => {
  let s = applyCommand(initialState(), { type: "openStore" });
  s = applyCommand(s, { type: "openStore" });
  assert.equal(s.minute, 480);
  assert.equal(s.open, true);
  s = applyCommand(s, { type: "closeStore" });
  const twice = applyCommand(s, { type: "closeStore" });
  assert.equal(twice.minute, 1920);
  const reopened = applyCommand(twice, { type: "openStore" });
  assert.equal(reopened.minute, 1920);
  assert.equal(reopened.open, true);
  assert.equal(reopened.nextCustomer, 1930);
});
test("21:00 automatically ends the day and awaits opening the next morning", () => {
  const s = applyCommand(initialState(), { type: "openStore" });
  s.minute = 1259;
  advance(s, 2);
  assert.equal(s.minute, 1920);
  assert.equal(s.open, false);
  assert.equal(s.customers.length, 0);
});
test("overnight deliveries become receivable without instantly adding inventory", () => {
  let s = applyCommand(initialState(), { type: "openStore" });
  s = applyCommand(s, {
    type: "purchase",
    productId: "p1",
    supplierId: "resmi",
  });
  const id = s.orders[0].id;
  const count = s.inventory.length;
  s = applyCommand(s, { type: "closeStore" });
  assert.equal(s.orders[0].status, "Tiba");
  assert.equal(s.inventory.length, count);
  s = applyCommand(s, { type: "receive", id });
  assert.equal(s.inventory.length, count + 1);
  assert.throws(() => applyCommand(s, { type: "receive", id }));
});
test("name, accent, style and placed purchases survive JSON serialization", () => {
  let s = initialState();
  s = applyCommand(s, {
    type: "customize",
    name: "  Rumah Nada  ",
    color: "#AA7866",
    style: "industrial",
  });
  s = applyCommand(s, { type: "buyDecoration", id: "vinyl" });
  const saved = migrateState(JSON.parse(JSON.stringify(s)));
  assert.equal(saved.appearance.name, "Rumah Nada");
  assert.equal(saved.appearance.color, "#aa7866");
  assert.equal(saved.appearance.style, "industrial");
  assert.deepEqual(saved.appearance.placedDecorations, ["vinyl"]);
  assert.deepEqual(saved, s);
});
test("customization validates all fields before mutation and remains free", () => {
  const s = initialState();
  const valid = {
    type: "customize",
    name: "Nada",
    color: "#123456",
    style: "cozy",
  };
  assert.equal(applyCommand(s, valid).cash, s.cash);
  for (const change of [
    { name: " " },
    { name: "a".repeat(33) },
    { name: "<b>Store</b>" },
    { name: "Bad\nStore" },
    { color: "red" },
    { style: "unknown" },
  ]) {
    const before = structuredClone(s);
    assert.throws(() => applyCommand(s, { ...valid, ...change }));
    assert.deepEqual(s, before);
  }
});
test("decor purchase charges exactly once and rejects insufficient funds atomically", () => {
  const s = initialState();
  const d = decorations[0];
  const bought = applyCommand(s, { type: "buyDecoration", id: d.id });
  assert.equal(bought.cash, s.cash - d.price);
  assert.equal(bought.ledger[0].amount, -d.price);
  assert.equal(bought.ledger[0].kind, "expense");
  assert.deepEqual(bought.appearance.ownedDecorations, [d.id]);
  assert.deepEqual(bought.appearance.placedDecorations, [d.id]);
  const before = structuredClone(bought);
  assert.throws(() =>
    applyCommand(bought, { type: "buyDecoration", id: d.id }),
  );
  assert.deepEqual(bought, before);
  s.cash = 1;
  assert.throws(() => applyCommand(s, { type: "buyDecoration", id: d.id }));
  assert.equal(s.cash, 1);
  assert.equal(s.ledger.length, 0);
  assert.equal(s.appearance.ownedDecorations.length, 0);
});
test("placing and storing decor requires ownership and never charges again", () => {
  const empty = initialState();
  assert.throws(() =>
    applyCommand(empty, { type: "toggleDecoration", id: "bench" }),
  );
  const bought = applyCommand(empty, { type: "buyDecoration", id: "bench" });
  const stored = applyCommand(bought, {
    type: "toggleDecoration",
    id: "bench",
  });
  assert.deepEqual(stored.appearance.placedDecorations, []);
  assert.deepEqual(stored.appearance.ownedDecorations, ["bench"]);
  const placed = applyCommand(stored, {
    type: "toggleDecoration",
    id: "bench",
  });
  assert.deepEqual(placed.appearance.placedDecorations, ["bench"]);
  assert.equal(placed.cash, bought.cash);
  assert.deepEqual(placed.ledger, bought.ledger);
});
test("old saves gain defaults without resetting money, day, stock or progression", () => {
  const old: Partial<State> = initialState();
  delete old.appearance;
  old.cash = 1234567;
  old.minute = 5000;
  old.xp = 290;
  old.open = true;
  const migrated = migrateState(old as State);
  assert.equal(migrated.appearance.name, "Senar Music Store");
  assert.equal(migrated.cash, 1234567);
  assert.equal(migrated.minute, 5000);
  assert.equal(migrated.xp, 290);
  assert.deepEqual(migrated.inventory, old.inventory);
  assert.equal(old.appearance, undefined);
});
