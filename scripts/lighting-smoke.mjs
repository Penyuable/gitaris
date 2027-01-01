// Isolated expanded-store fixture. Never reads or writes the player's save.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import engine from "../src/game/engine.ts";
import { mkdir } from "node:fs/promises";

const browser = await webkit.launch();
const shots = process.env.SHOTS;
if (shots) await mkdir(shots, { recursive: true });
try {
  for (const sky of ["night", "day"]) {
    const page = await browser.newPage({
      viewport: { width: 1500, height: 900 },
    });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && /WebGLProgram|shader.*error/i.test(m.text()))
        errors.push(m.text());
    });
    await page.addInitScript(() =>
      localStorage.setItem(
        "senar.graphics",
        JSON.stringify({ version: 1, quality: "Tinggi", bloom: true }),
      ),
    );
    let state = {
      ...engine.initialState(),
      xp: 5250,
      minute: 5 * 1440 + 1131,
      open: true,
      upgrades: ["wing", "gallery", "workshop", "storage", "rack"],
      nextCustomer: 99999,
    };
    // Optional display regression: fill purchased wing/rack slots via the
    // actual display command, without touching any persisted player save.
    if (process.env.DISPLAY_FIXTURE) {
      state.upgrades = ["wing", "gallery", "rack", "table"];
      state.inventory = Array.from(
        { length: Number(process.env.DISPLAY_FIXTURE) },
        (_, i) => ({
          ...state.inventory[0],
          id: `display-qa-${i}`,
          productId: ["p6", "p9", "p1"][i % 3],
          location: "Gudang",
        }),
      );
      for (const item of state.inventory)
        state = engine.applyCommand(state, { type: "display", id: item.id });
    }
    state.appearance = {
      ...state.appearance,
      name: "Lighting QA",
      style: "modern",
      color: "#566b72",
      sky,
      placedDecorations: ["plants"],
      ownedDecorations: ["plants"],
    };
    await page.route("**/api/game", (r) => {
      if (r.request().method() === "POST")
        state = engine.applyCommand(state, r.request().postDataJSON());
      return r.fulfill({
        json: { state, commandToken: "test", mode: "local" },
      });
    });
    await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
    await page
      .waitForSelector(".player-label:not([hidden])")
      .catch(async (error) => {
        if (shots)
          await page.screenshot({ path: `${shots}/${sky}-failed.png` });
        console.error("Scene startup errors:", errors);
        throw error;
      });
    await page.waitForSelector(
      'canvas[data-floor-reflection][data-hd-detail="active"]',
    );
    await page.waitForTimeout(350);
    if (shots) await page.screenshot({ path: `${shots}/${sky}-initial.png` });
    const canvas = page.locator(".game-world canvas");
    const box = await canvas.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width * 0.58, box.y + box.height * 0.48);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.68, box.y + box.height * 0.6, {
      steps: 12,
    });
    await page.mouse.up();
    await page.waitForTimeout(350);
    if (shots) await page.screenshot({ path: `${shots}/${sky}-orbit.png` });
    await page.keyboard.down("KeyD");
    await page.waitForTimeout(450);
    await page.keyboard.up("KeyD");
    if (shots) await page.screenshot({ path: `${shots}/${sky}-moving.png` });
    const reflectionResolution = Number(
      await canvas.getAttribute("data-floor-reflection"),
    );
    assert.ok(
      reflectionResolution >= 128,
      "High must retain floor reflections after FPS adaptation",
    );
    assert.equal(await canvas.getAttribute("data-hd-detail"), "active");
    if (process.env.PREVIEW_PRODUCT && sky === "night") {
      await page.keyboard.press("2");
      const card = page
        .locator(".product-card")
        .filter({ hasText: process.env.PREVIEW_PRODUCT });
      await card.locator(".art-button").click();
      await card.locator(".instrument-preview canvas").waitFor();
      await page.waitForTimeout(350);
      if (shots)
        await card
          .locator(".instrument-preview")
          .screenshot({ path: `${shots}/product-preview.png` });
    }
    assert.deepEqual(errors, []);
    console.log(
      `${sky}: expanded store, Bloom, camera orbit and movement rendered without page/shader errors`,
    );
    await page.close();
  }
} finally {
  await browser.close();
}
