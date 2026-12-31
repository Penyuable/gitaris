import { test } from "node:test";
import assert from "node:assert/strict";
import { joystickVector, groundMotion, stationAt } from "../src/game/mobile";

test("stick ignores jitter, preserves analog speed and limits diagonals", () => {
  assert.deepEqual(joystickVector(1, 1, 20), { x: 0, y: 0 });
  assert.deepEqual(joystickVector(0, -10, 20), { x: 0, y: -0.5 });
  const motion = joystickVector(60, 80, 20);
  assert.equal(Math.hypot(motion.x, motion.y), 1);
});
test("stick stays relative to camera after a quarter turn", () => {
  const { dx, dz } = groundMotion(1, 0, Math.PI / 2);
  assert.ok(Math.abs(dx) < 1e-9);
  assert.equal(dz, -1);
});
test("the action follows the nearest gameplay area", () => {
  assert.equal(stationAt(0, 0), "customers");
  assert.equal(stationAt(3, -2), "qc");
  assert.equal(stationAt(3, 2), "orders");
  assert.equal(stationAt(6, 2), "inventory");
  assert.equal(stationAt(-3, 2), "market");
});
