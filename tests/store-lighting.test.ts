import { test } from "node:test";
import assert from "node:assert/strict";
import {
  floorLightmap,
  frameMonitor,
  graphicsProfile,
  frameThrottle,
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

test("1080p medium avoids supersampling and extra full-scene reflection passes", () => {
  const profile = graphicsProfile(false, "Sedang", 0, {
    width: 1920,
    height: 1080,
  });
  assert.equal(profile.dpr, 1);
  assert.equal(profile.reflection, false);
  assert.equal(profile.lamps, false);
  assert.ok(profile.dynamic);
  assert.ok(profile.mapSize <= 1024);
});
test("desktop pixel budgets also apply to 4K monitors", () => {
  const size = { width: 3840, height: 2160 };
  for (const quality of ["Rendah", "Sedang", "Tinggi"] as const) {
    for (const step of [0, 1, 2]) {
      const profile = graphicsProfile(false, quality, step, size);
      const budget =
        quality === "Tinggi" && step === 0 ? 2560 * 1440 : 1920 * 1080;
      assert.ok(size.width * size.height * profile.dpr ** 2 <= budget + 1);
    }
  }
});
test("desktop adaptation reduces effects but keeps High reflections at a smaller resolution", () => {
  const high = graphicsProfile(false, "Tinggi", 0);
  const reduced = graphicsProfile(false, "Tinggi", 1);
  const low = graphicsProfile(false, "Tinggi", 2);
  assert.ok(high.reflection && high.lamps && high.bloom);
  assert.ok(reduced.reflection && !reduced.lamps);
  assert.ok(!low.dynamic && low.reflection && !low.bloom);
  assert.ok(high.reflectionSize > reduced.reflectionSize);
  assert.ok(reduced.reflectionSize > low.reflectionSize);
  assert.ok(high.dpr >= reduced.dpr && reduced.dpr >= low.dpr);
  assert.ok(high.mapSize >= reduced.mapSize);
});

test("only High enables floor reflections and never loses them during adaptation", () => {
  for (const mobile of [false, true])
    for (const step of [0, 1, 2]) {
      const high = graphicsProfile(mobile, "Tinggi", step);
      assert.equal(high.reflection, true);
      assert.ok(high.reflectionSize >= 128);
      for (const quality of ["Rendah", "Sedang"] as const)
        assert.equal(graphicsProfile(mobile, quality, step).reflection, false);
    }
});
test("desktop detects sustained sub-50 FPS without reacting to healthy 55 FPS", () => {
  const healthy = frameMonitor(50);
  for (let i = 0; i < 360; i++) assert.equal(healthy(1 / 55), false);
  const slow = frameMonitor(50);
  let reductions = 0;
  for (let i = 0; i < 180; i++) if (slow(1 / 40)) reductions++;
  assert.equal(reductions, 1);
  assert.equal(slow(2), false);
  for (let i = 0; i < 70; i++) assert.equal(slow(1 / 40), false);
});
test("Bloom refresh budgets do not run at the display refresh rate", () => {
  const profile = graphicsProfile(false, "Tinggi", 0);
  for (const fps of [profile.bloomFPS]) {
    const refresh = frameThrottle(fps);
    let draws = 0;
    for (let frame = 0; frame < 600; frame++)
      if (refresh((frame * 1000) / 60)) draws++;
    assert.ok(draws <= fps * 10 + 1);
    assert.ok(draws > fps * 7);
    assert.ok(draws < 600);
  }
  const refresh = frameThrottle(20);
  assert.equal(refresh(0), true);
  assert.equal(refresh(10), false);
  assert.equal(refresh(50), true);
  assert.equal(refresh(10000), true);
  assert.equal(refresh(10000), false);
  assert.equal(refresh(NaN), false);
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
