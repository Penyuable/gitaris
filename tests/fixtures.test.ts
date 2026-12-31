import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, applyCommand } from "../src/game/engine";
import {
  displayLayout,
  pedalCabinet,
  pedalTableSlots,
} from "../src/game/business";

const cabinet = { type: "upgrade", id: pedalCabinet.id };
const display = (id: string, fixture?: string) => ({
  type: "display",
  id,
  fixture,
});

test("legacy mixed displays separate effects, accessories, acoustic and electric guitars", () => {
  const s = initialState();
  s.inventory[1].location = "Display";
  s.inventory.unshift(
    { ...s.inventory[0], productId: "p13", id: "pedal" },
    { ...s.inventory[0], productId: "p22", id: "cable" },
  );
  const layout = displayLayout(s);
  assert.deepEqual(
    layout.guitars.map((i) => i.productId),
    ["p6", "p9"],
  );
  assert.equal(layout.table[0].id, "pedal");
  assert.equal(layout.accessories[0].id, "cable");
  assert.equal(layout.cabinet.length, 0);
  assert.throws(
    () => applyCommand(s, display("starter2", "table")),
    /khusus pedal/,
  );
  assert.throws(
    () => applyCommand(s, display("pedal", "cabinet")),
    /Beli lemari/,
  );
});
test("cabinet charges once and transfers stay on sale without duplicating inventory", () => {
  const before = initialState();
  before.inventory[1].productId = "p17";
  const id = before.inventory[1].id;
  let s = applyCommand(before, cabinet);
  assert.equal(s.cash, before.cash - pedalCabinet.price);
  assert.equal(s.ledger[0].amount, -pedalCabinet.price);
  assert.throws(() => applyCommand(s, cabinet));
  assert.throws(() => applyCommand({ ...before, cash: 1 }, cabinet));
  s = applyCommand(s, display(id, "table"));
  s = applyCommand(s, display(id, "cabinet"));
  const layout = displayLayout(JSON.parse(JSON.stringify(s)));
  assert.equal(layout.cabinet[0].id, id);
  assert.equal(layout.table.length, 0);
  assert.equal(s.inventory.length, 2);
  s = applyCommand(s, display(id, "table"));
  assert.equal(displayLayout(s).table.length, 1);
  s = applyCommand(s, display(id));
  assert.equal(s.inventory[1].location, "Gudang");
  assert.equal(s.inventory[1].fixture, undefined);
});
test("table and cabinet enforce separate limits without taking guitar slots", () => {
  let s = initialState();
  for (let j = 0; j < pedalTableSlots + pedalCabinet.slots + 1; j++)
    s.inventory.push({ ...s.inventory[1], id: "fx" + j, productId: "p13" });
  for (let j = 0; j < pedalTableSlots; j++)
    s = applyCommand(s, display("fx" + j));
  assert.throws(() => applyCommand(s, display("fx6")), /Meja penuh/);
  s = applyCommand(s, cabinet);
  for (let j = 6; j < 12; j++) s = applyCommand(s, display("fx" + j));
  assert.throws(() => applyCommand(s, display("fx12", "cabinet")), /penuh/);
  assert.throws(() => applyCommand(s, display("fx6", "table")), /penuh/);
  s = applyCommand(s, display("starter2"));
  assert.equal(displayLayout(s).guitars.length, 2);
  s = applyCommand(s, { type: "listOnline", id: "fx6" });
  assert.equal(displayLayout(s).cabinet.length, 5);
  assert.equal(s.inventory.find((i) => i.id === "fx6")?.fixture, undefined);
});
