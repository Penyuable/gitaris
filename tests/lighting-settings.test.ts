import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_LIGHTING,
  LIGHTING_SETTINGS_KEY,
  readLightingSettings,
  writeLightingSettings,
  type LightingKey,
} from "../src/stores/lighting-settings";
import { lightingProfile } from "../src/game/lighting-profile";
import { graphicsProfile } from "../src/game/store-lighting";
import { useGame } from "../src/stores/game";

function storage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}
test("every lighting option survives save/reload with both boolean values", () => {
  const local = storage();
  assert.deepEqual(readLightingSettings(local), DEFAULT_LIGHTING);
  for (const key of Object.keys(DEFAULT_LIGHTING) as LightingKey[])
    for (const value of [true, false]) {
      const settings = { ...DEFAULT_LIGHTING, [key]: value };
      assert.equal(writeLightingSettings(settings, local), true);
      assert.deepEqual(readLightingSettings(local), settings);
    }
});
test("lighting migration ignores malformed fields and does not require old saves to contain lighting", () => {
  const local = storage();
  for (const raw of [
    "{broken",
    JSON.stringify({ version: 99, gi: false }),
    "null",
  ]) {
    local.setItem(LIGHTING_SETTINGS_KEY, raw);
    assert.deepEqual(readLightingSettings(local), DEFAULT_LIGHTING);
  }
  local.setItem(
    LIGHTING_SETTINGS_KEY,
    JSON.stringify({ version: 1, gi: false, baked: "false", extra: true }),
  );
  assert.deepEqual(readLightingSettings(local), {
    ...DEFAULT_LIGHTING,
    gi: false,
  });
});
test("lighting preferences hydrate independently and quality/Bloom changes preserve them", () => {
  const descriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      "localStorage",
    ),
    original = useGame.getState();
  const local = storage();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: local,
  });
  try {
    useGame.setState({ lighting: { ...DEFAULT_LIGHTING } });
    useGame.getState().setLighting("volumetric", true);
    useGame.getState().setLighting("realtime", false);
    useGame.getState().setQuality("Rendah");
    useGame.getState().setBloom(true);
    const expected = { ...DEFAULT_LIGHTING, volumetric: true, realtime: false };
    useGame.setState({ lighting: { ...DEFAULT_LIGHTING } });
    useGame.getState().loadGraphics();
    assert.deepEqual(useGame.getState().lighting, expected);
    assert.equal(useGame.getState().quality, "Rendah");
    assert.equal(useGame.getState().bloom, true);
    assert.equal(useGame.getState().game, original.game);
  } finally {
    useGame.setState(original);
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
test("blocked lighting storage preserves live settings and reports failed persistence", () => {
  const local = {
    getItem: () => {
      throw Error("blocked");
    },
    setItem: () => {
      throw Error("blocked");
    },
  };
  assert.deepEqual(readLightingSettings(local), DEFAULT_LIGHTING);
  assert.equal(writeLightingSettings(DEFAULT_LIGHTING, local), false);
  const descriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      "localStorage",
    ),
    original = useGame.getState();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: local,
  });
  try {
    useGame.getState().setLighting("hdr", false);
    assert.equal(useGame.getState().lighting.hdr, false);
    assert.ok(useGame.getState().graphicsSaveError);
  } finally {
    useGame.setState(original);
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
test("effective lighting respects dependencies, manual reflection disable and adaptive budgets", () => {
  for (const mobile of [false, true])
    for (const quality of ["Rendah", "Sedang", "Tinggi"] as const)
      for (const step of [0, 1, 2]) {
        const budget = graphicsProfile(mobile, quality, step);
        const defaults = lightingProfile(budget, DEFAULT_LIGHTING);
        assert.equal(defaults.dynamic, budget.dynamic);
        assert.equal(defaults.reflection, quality === "Tinggi");
        const settings = {
          ...DEFAULT_LIGHTING,
          realtime: false,
          volumetric: true,
          reflections: false,
        };
        const effective = lightingProfile(budget, settings);
        assert.ok(
          !effective.dynamic &&
            !effective.lamps &&
            !effective.volumetric &&
            !effective.reflection,
        );
        assert.equal(settings.volumetric, true);
      }
});
