import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_GRAPHICS,
  GRAPHICS_SETTINGS_KEY,
  readGraphicsSettings,
  writeGraphicsSettings,
} from "../src/stores/graphics-settings";
import { useGame } from "../src/stores/game";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    data,
  };
}

test("all quality presets and both Bloom states survive saving and reading", () => {
  const storage = memoryStorage();
  for (const quality of ["Rendah", "Sedang", "Tinggi"] as const) {
    for (const bloom of [true, false]) {
      assert.equal(writeGraphicsSettings({ quality, bloom }, storage), true);
      assert.deepEqual(readGraphicsSettings(storage), { quality, bloom });
    }
  }
});
test("older Bloom preferences remain enabled until changed explicitly", () => {
  const storage = memoryStorage();
  storage.setItem("senar.bloom", "1");
  assert.deepEqual(readGraphicsSettings(storage), {
    quality: "Sedang",
    bloom: true,
  });
  writeGraphicsSettings({ quality: "Tinggi", bloom: false }, storage);
  assert.deepEqual(readGraphicsSettings(storage), {
    quality: "Tinggi",
    bloom: false,
  });
});
test("invalid preferences and corrupt JSON fall back safely without losing valid fields", () => {
  const storage = memoryStorage();
  for (const raw of [
    "not json",
    "null",
    JSON.stringify({ version: 2, quality: "Tinggi", bloom: true }),
  ]) {
    storage.setItem(GRAPHICS_SETTINGS_KEY, raw);
    assert.deepEqual(readGraphicsSettings(storage), DEFAULT_GRAPHICS);
  }
  storage.setItem(
    GRAPHICS_SETTINGS_KEY,
    JSON.stringify({ version: 1, quality: "Ultra", bloom: true }),
  );
  assert.deepEqual(readGraphicsSettings(storage), {
    quality: "Sedang",
    bloom: true,
  });
  storage.setItem(
    GRAPHICS_SETTINGS_KEY,
    JSON.stringify({ version: 1, quality: "Rendah", bloom: "false" }),
  );
  assert.deepEqual(readGraphicsSettings(storage), {
    quality: "Rendah",
    bloom: false,
  });
});
test("blocked browser storage does not crash settings reads or writes", () => {
  const storage = {
    getItem: () => {
      throw Error("blocked");
    },
    setItem: () => {
      throw Error("blocked");
    },
  };
  assert.deepEqual(readGraphicsSettings(storage), DEFAULT_GRAPHICS);
  assert.equal(
    writeGraphicsSettings({ quality: "Tinggi", bloom: true }, storage),
    false,
  );
});
test("game settings restore after reload and changing one option preserves the other", () => {
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const storage = memoryStorage();
  const original = useGame.getState();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  try {
    useGame.setState({ ...DEFAULT_GRAPHICS, graphicsSaveError: null });
    useGame.getState().setQuality("Tinggi");
    useGame.getState().setBloom(true);
    // Simulate a fresh page's initial state, then run the same hydration as Game.
    useGame.setState({ ...DEFAULT_GRAPHICS });
    useGame.getState().loadGraphics();
    assert.equal(useGame.getState().quality, "Tinggi");
    assert.equal(useGame.getState().bloom, true);
    useGame.getState().setQuality("Rendah");
    assert.deepEqual(readGraphicsSettings(storage), {
      quality: "Rendah",
      bloom: true,
    });
    useGame.getState().setBloom(false);
    assert.deepEqual(readGraphicsSettings(storage), {
      quality: "Rendah",
      bloom: false,
    });
    assert.equal(useGame.getState().game, original.game);
    assert.deepEqual(
      Object.keys(JSON.parse(storage.getItem(GRAPHICS_SETTINGS_KEY)!)).sort(),
      ["bloom", "quality", "version"],
    );
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw Error("blocked");
      },
    });
    useGame.getState().setQuality("Tinggi");
    assert.equal(useGame.getState().quality, "Tinggi");
    assert.ok(useGame.getState().graphicsSaveError);
  } finally {
    useGame.setState(original);
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
