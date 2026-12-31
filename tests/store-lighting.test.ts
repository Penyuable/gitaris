import { test } from "node:test";
import assert from "node:assert/strict";
import {
  floorLightmap,
  frameMonitor,
  graphicsProfile,
} from "../src/game/store-lighting";

test("floor AO fades away from contact and projected shadows follow the key light", () => {
  const box = { left: -0.5, right: 0.5, front: 0.5, back: -0.5, height: 1 };
  const at = (projected: boolean) => {
    const { pixels, w, h } = floorLightmap(0, [box], projected);
    return (x: number, z: number) =>
      pixels[
        (Math.floor(h / 2 - z * 24) * w + Math.floor(w / 2 + x * 24)) * 4 + 3
      ];
  };
  const ao = at(false),
    shadows = at(true);
  assert.ok(ao(0, 0) > ao(0.63, 0));
  assert.ok(ao(0.63, 0) > ao(0.95, 0));
  assert.equal(ao(2, 0), 0);
  assert.ok(shadows(0.7, -0.9) > ao(0.7, -0.9));
  assert.equal(shadows(-0.9, 0.9), ao(-0.9, 0.9));
  assert.equal(floorLightmap(6, [], true).w, 17 * 24);
});

test("automatic reduction requires sustained low FPS, not a transient stall", () => {
  const sample = frameMonitor();
  for (let i = 0; i < 240; i++) assert.equal(sample(1 / 60), false);
  for (let i = 0; i < 60; i++) assert.equal(sample(1 / 20), false);
  assert.equal(sample(3), false);
  for (let i = 0; i < 79; i++) assert.equal(sample(1 / 20), false);
  assert.equal(sample(1 / 20), true);
});
test("mobile reduces dynamic shadows and resolution when overloaded", () => {
  const high = graphicsProfile(true, "Tinggi", 0);
  const reduced = graphicsProfile(true, "Tinggi", 1);
  const low = graphicsProfile(true, "Tinggi", 2);
  assert.ok(high.dynamic && !reduced.dynamic && !reduced.lamps);
  assert.ok(high.dpr > reduced.dpr && reduced.dpr > low.dpr);
  assert.equal(graphicsProfile(true, "Sedang", 0).dynamic, false);
  assert.equal(graphicsProfile(false, "Sedang", 0).dynamic, true);
});

test("mobile retains sharp edges even after adaptive quality reductions", () => {
  assert.equal(graphicsProfile(true, "Sedang", 0).dpr, 2);
  assert.equal(graphicsProfile(true, "Tinggi", 0).dpr, 2.5);
  for (const mode of ["Rendah", "Sedang", "Tinggi"] as const) {
    for (const step of [0, 1, 2])
      assert.ok(graphicsProfile(true, mode, step).dpr >= 1.25);
  }
});
