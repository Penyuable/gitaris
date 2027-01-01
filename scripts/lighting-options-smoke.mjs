// Isolated lighting controls and reload test; no player save is read or changed.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { ACESFilmicToneMapping, LinearToneMapping, PCFShadowMap } from "three";
import engine from "../src/game/engine.ts";
import options from "../src/stores/lighting-settings.ts";
const { DEFAULT_LIGHTING, lightingOptions } = options;
const browser = await webkit.launch();
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1360, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && /WebGLProgram|shader.*error/i.test(m.text()))
        errors.push(m.text());
    });
    await page.addInitScript(() => {
      if (!localStorage.getItem("senar.graphics"))
        localStorage.setItem(
          "senar.graphics",
          JSON.stringify({ version: 1, quality: "Tinggi", bloom: false }),
        );
    });
    const state = engine.initialState();
    state.appearance.sky = "night";
    await page.route("**/api/game", (r) =>
      r.fulfill({ json: { state, commandToken: "test", mode: "local" } }),
    );
    const canvas = page.locator(".game-world canvas");
    const data = async () =>
      JSON.parse(await canvas.getAttribute("data-lighting"));
    const waitData = async (key, value) =>
      page.waitForFunction(
        ([key, value]) => {
          const raw = document
            .querySelector(".game-world canvas")
            ?.getAttribute("data-lighting");
          return raw && JSON.parse(raw)[key] === value;
        },
        [key, value],
      );
    const change = async (key, value) => {
      const label = lightingOptions.find((o) => o.key === key).label;
      await page
        .getByRole("switch", { name: label, exact: true })
        .setChecked(value);
      await waitData(key, value);
    };
    const pause = async () => {
      if (mobile)
        await page.getByRole("button", { name: "Jeda", exact: true }).click();
      else await page.keyboard.press("Escape");
      await page.locator('[data-panel="pause"]').waitFor();
    };
    const shot = async (name) => {
      if (process.env.SHOTS) {
        await mkdir(process.env.SHOTS, { recursive: true });
        await page.screenshot({
          path: `${process.env.SHOTS}/${mobile ? "mobile" : "desktop"}-${name}.png`,
          animations: "disabled",
        });
      }
    };
    await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
    await page.waitForSelector("canvas[data-lighting]");
    await pause();
    await page
      .getByRole("heading", { name: "Pencahayaan", exact: true })
      .scrollIntoViewIfNeeded();
    await shot("settings");
    for (const key of [
      "gi",
      "hdr",
      "softShadows",
      "contactShadows",
      "baked",
      "reflections",
    ])
      await change(key, false);
    assert.equal((await data()).toneMapping, LinearToneMapping);
    if ((await data()).dynamic)
      assert.equal((await data()).shadowType, PCFShadowMap);
    assert.equal(await canvas.getAttribute("data-floor-reflection"), null);
    await change("volumetric", true);
    await page.waitForSelector("canvas[data-volumetric=active]");
    await change("realtime", false);
    assert.equal((await data()).dynamic, false);
    assert.equal(await canvas.getAttribute("data-volumetric"), null);
    await page.reload();
    await page.waitForSelector("canvas[data-lighting]");
    await pause();
    for (const option of lightingOptions)
      assert.equal(
        await page
          .getByRole("switch", { name: option.label, exact: true })
          .isChecked(),
        option.key === "volumetric",
      );
    await page.getByLabel("Kualitas grafis").selectOption("Sedang");
    assert.equal(
      await page
        .getByRole("switch", { name: "Volumetric Lighting", exact: true })
        .isChecked(),
      true,
    );
    await page
      .getByRole("button", {
        name: "Pulihkan pencahayaan standar",
        exact: true,
      })
      .click();
    for (const option of lightingOptions)
      await waitData(option.key, DEFAULT_LIGHTING[option.key]);
    await page.getByLabel("Kualitas grafis").selectOption("Tinggi");
    await change("volumetric", true);
    await page
      .getByRole("button", { name: "Lanjut bermain", exact: true })
      .click();
    await page.waitForSelector(
      "canvas[data-volumetric=active][data-floor-reflection]",
    );
    assert.equal((await data()).toneMapping, ACESFilmicToneMapping);
    await page.waitForTimeout(350);
    await shot("beams");
    assert.deepEqual(errors, []);
    console.log(
      `${mobile ? "mobile" : "desktop"}: lighting controls, actual tone/shadow modes, reflection and beam dependencies, reload and preset independence passed`,
    );
    await page.close();
  }
} finally {
  await browser.close();
}
