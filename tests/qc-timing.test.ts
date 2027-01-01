import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  applyCommand,
  advance,
  BALANCE,
  QC_SECONDS,
  type State,
} from "../src/game/engine";
const inspect = { type: "qc", id: "starter2", checks: Array(6).fill(true) };
function pending() {
  const state = initialState();
  state.inventory[1].location = "QC";
  state.inventory[1].checked = false;
  state.inventory[1].condition = "Belum diperiksa";
  return state;
}
const seconds = (state: State, amount: number) =>
  advance(state, amount * BALANCE.gameMinutesPerSecond);

test("manual QC takes ten active seconds and awards the result and XP exactly once", () => {
  const state = applyCommand(pending(), inspect);
  assert.equal(state.qcJob?.remaining, QC_SECONDS);
  assert.equal(state.xp, 0);
  assert.equal(state.inventory[1].checked, false);
  seconds(state, 9.9);
  assert.equal(state.inventory[1].checked, false);
  assert.equal(state.xp, 0);
  seconds(state, 0.1);
  assert.equal(state.inventory[1].checked, true);
  assert.equal(state.inventory[1].location, "Gudang");
  assert.equal(state.xp, 15);
  assert.equal(state.qcJob, undefined);
  seconds(state, 20);
  assert.equal(state.xp, 15);
});
test("preparation-time QC runs with the shop closed without advancing the shop clock", () => {
  const state = applyCommand(pending(), inspect),
    minute = state.minute;
  seconds(state, 10);
  assert.equal(state.open, false);
  assert.equal(state.minute, minute);
  assert.equal(state.inventory[1].checked, true);
  assert.equal(state.customers.length, 0);
});
test("unfinished QC survives serialization and cannot be repeated or used to sell unchecked stock", () => {
  let state = applyCommand(pending(), inspect);
  seconds(state, 3);
  state = JSON.parse(JSON.stringify(state));
  const snapshot = structuredClone(state);
  assert.throws(() => applyCommand(state, inspect), /Meja QC/);
  assert.throws(
    () => applyCommand(state, { type: "display", id: "starter2" }),
    /QC/,
  );
  assert.deepEqual(state, snapshot);
  seconds(state, 0);
  assert.equal(state.qcJob?.remaining, 7);
  seconds(state, 7);
  assert.equal(state.inventory[1].checked, true);
});
test("staff QC uses the same ten-second single-table queue", () => {
  let state = pending();
  state.xp = 1350;
  state.inventory.push({ ...state.inventory[1], id: "third" });
  state = applyCommand(state, { type: "hire", id: "quality" });
  state = applyCommand(state, { type: "openStore" });
  state.nextCustomer = 99999;
  advance(state, 0);
  assert.equal(state.qcJob?.workerId, "quality");
  assert.equal(state.qcJob.itemId, "starter2");
  seconds(state, 9);
  assert.equal(state.inventory[1].checked, false);
  seconds(state, 1);
  assert.equal(state.inventory[1].checked, true);
  assert.equal(state.qcJob?.itemId, "third");
  assert.equal(state.qcJob?.remaining, 10);
  assert.equal(state.inventory[2].checked, false);
  seconds(state, 10);
  assert.equal(state.inventory[2].checked, true);
  assert.equal(state.qcJob, undefined);
  assert.equal(state.xp, 1380);
});
test("unscheduling a QC worker frees the bench for manual inspection without losing stock", () => {
  let state = pending();
  state.xp = 1350;
  state = applyCommand(state, { type: "hire", id: "quality" });
  state = applyCommand(state, { type: "openStore" });
  advance(state, 0);
  seconds(state, 4);
  state = applyCommand(state, {
    type: "schedule",
    id: "quality",
    active: false,
  });
  assert.equal(state.qcJob, undefined);
  assert.equal(state.inventory[1].checked, false);
  state = applyCommand(state, inspect);
  seconds(state, 10);
  assert.equal(state.inventory[1].checked, true);
});
test("automatic QC does not complete using time after closing", () => {
  let state = pending();
  state.xp = 1350;
  state = applyCommand(state, { type: "hire", id: "quality" });
  state = applyCommand(state, { type: "openStore" });
  state.minute = BALANCE.closingMinute - 0.5;
  advance(state, 0);
  seconds(state, 10);
  assert.equal(state.open, false);
  assert.equal(state.qcJob, undefined);
  assert.equal(state.inventory[1].checked, false);
  assert.equal(state.xp, 1350);
});
