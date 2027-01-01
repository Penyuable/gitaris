import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  applyCommand,
  advance,
  type Order,
} from "../src/game/engine";
import {
  workflowAlerts,
  mergeWorkflowAlerts,
} from "../src/game/workflow-alerts";

const order: Order = {
  id: "parcel",
  productId: "p6",
  supplier: "Resmi",
  cost: 2100000,
  shipping: 0,
  arrival: 481,
  status: "Dikirim",
  defective: false,
};

test("arrival alerts include overnight and staff-received parcels but exclude initial hydration", () => {
  const before = initialState();
  before.orders = [{ ...order }];
  const next = structuredClone(before);
  next.orders[0].status = "Tiba";
  assert.deepEqual(workflowAlerts(null, next), []);
  assert.deepEqual(workflowAlerts(before, next), [
    { kind: "arrival", ids: ["parcel"] },
  ]);
  next.orders[0].status = "Diterima";
  assert.equal(workflowAlerts(before, next)[0].kind, "arrival");
  assert.deepEqual(workflowAlerts(next, structuredClone(next)), []);
});

test("manual QC yields one warehouse notification only after successful inspection", () => {
  const before = initialState();
  before.orders = [{ ...order, status: "Tiba" }];
  const received = applyCommand(before, { type: "receive", id: order.id });
  const item = received.inventory.at(-1)!;
  assert.deepEqual(workflowAlerts(before, received), []);
  assert.throws(() =>
    applyCommand(received, { type: "qc", id: item.id, checks: [true] }),
  );
  const checked = applyCommand(received, {
    type: "qc",
    id: item.id,
    checks: Array(6).fill(true),
  });
  assert.deepEqual(workflowAlerts(received, checked), []);
  advance(checked, 12);
  assert.equal(checked.inventory.at(-1)!.location, "Gudang");
  assert.deepEqual(workflowAlerts(received, checked), [
    { kind: "qc", ids: [item.id] },
  ]);
  assert.deepEqual(workflowAlerts(checked, structuredClone(checked)), []);
});

test("a newly received and inspected item in the same staff update is not missed", () => {
  const before = initialState();
  before.orders = [{ ...order }];
  let next = structuredClone(before);
  next.orders[0].status = "Tiba";
  next = applyCommand(next, { type: "receive", id: order.id });
  next = applyCommand(next, {
    type: "qc",
    id: next.inventory.at(-1)!.id,
    checks: Array(6).fill(true),
  });
  advance(next, 12);
  assert.deepEqual(
    workflowAlerts(before, next).map((a) => a.kind),
    ["arrival", "qc"],
  );
});

test("simultaneous alerts merge by type and ID without mutating the existing queue", () => {
  const queue = [{ kind: "arrival" as const, ids: ["one"] }];
  const result = mergeWorkflowAlerts(queue, [
    { kind: "arrival", ids: ["one", "two"] },
    { kind: "qc", ids: ["three"] },
  ]);
  assert.deepEqual(result, [
    { kind: "arrival", ids: ["one", "two"] },
    { kind: "qc", ids: ["three"] },
  ]);
  assert.deepEqual(queue, [{ kind: "arrival", ids: ["one"] }]);
});
