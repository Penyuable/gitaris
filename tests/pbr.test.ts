import { test } from "node:test";
import assert from "node:assert/strict";
import {
  surfaceMapData,
  surfaceProfiles,
  instrumentSurface,
} from "../src/game/pbr";
import { catalog } from "../src/game/catalog";
import { buildInstrument } from "../src/components/Instrument";

test("PBR separates dielectric surfaces from metal and uses bounded physical factors", () => {
  for (const [surface, profile] of Object.entries(surfaceProfiles)) {
    assert.ok(profile.roughness > 0 && profile.roughness <= 1);
    assert.equal(profile.metalness, surface === "metal" ? 0.94 : 0);
  }
  assert.equal(instrumentSurface("#c2c9cc")[1], 0.96);
  assert.equal(instrumentSurface("#477fa3", true)[1], 0);
  assert.equal(instrumentSurface("#477fa3", true)[2], 1);
});

test("shared PBR maps are deterministic, tint-neutral and contain valid tangent normals", () => {
  for (const surface of Object.keys(
    surfaceProfiles,
  ) as (keyof typeof surfaceProfiles)[]) {
    const maps = surfaceMapData(surface);
    assert.deepEqual(surfaceMapData(surface), maps);
    for (const data of [maps.albedo, maps.roughness, maps.normal])
      assert.equal(data.length, 128 * 128 * 4);
    for (let i = 0; i < maps.albedo.length; i += 4) {
      assert.equal(maps.albedo[i], maps.albedo[i + 1]);
      assert.equal(maps.albedo[i], maps.albedo[i + 2]);
      assert.equal(maps.normal[i + 3], 255);
      const n = [maps.normal[i], maps.normal[i + 1], maps.normal[i + 2]].map(
        (v) => (v / 255) * 2 - 1,
      );
      assert.ok(Math.abs(Math.hypot(...n) - 1) < 0.015);
      assert.ok(n[2] > 0);
    }
  }
});

test("all guitar and pedal meshes retain one batch with independent PBR parts", () => {
  for (const product of catalog.filter((p) => p.category !== "Aksesori")) {
    const geometry = buildInstrument(product);
    const factors = geometry.getAttribute("surfacePbr");
    assert.equal(
      factors.count,
      geometry.getAttribute("position").count,
      product.name,
    );
    assert.equal(geometry.groups.length, 0, product.name);
    let metal = false,
      dielectric = false;
    for (let i = 0; i < factors.count; i++) {
      const rough = factors.getX(i),
        metallic = factors.getY(i),
        coat = factors.getZ(i);
      assert.ok(
        rough > 0 &&
          rough <= 1 &&
          metallic >= 0 &&
          metallic <= 1 &&
          coat >= 0 &&
          coat <= 1,
      );
      metal ||= metallic > 0.9;
      dielectric ||= metallic === 0;
    }
    assert.ok(metal && dielectric, product.name);
    geometry.dispose();
  }
});
