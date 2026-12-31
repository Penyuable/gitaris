// node --import tsx scripts/upgrade-smoke.mjs, isolated progression fixture.
import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import engine from "../src/game/engine.ts";
import business from "../src/game/business.ts";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    ...devices["Pixel 5"],
    viewport: { width: 320, height: 568 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  let state = { ...engine.initialState(), cash: 250000000, xp: 3150 };
  await page.route("**/api/game", (r) => {
    if (r.request().method() === "POST")
      state = engine.applyCommand(state, r.request().postDataJSON());
    return r.fulfill({ json: { state, commandToken: "test", mode: "local" } });
  });
  const shot = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/" + name + ".png",
        scale: "css",
        animations: "disabled",
      });
  };
  const open = async () => {
    await page.waitForSelector(".player-label:not([hidden])");
    await page.locator(".mobile-dock button:last-child").tap();
    await page.getByRole("button", { name: "Upgrade", exact: true }).tap();
    await page.waitForSelector('[data-panel="upgrades"]');
  };
  const close = async () => page.locator('[aria-label="Tutup panel"]').tap();
  await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  await open();
  await shot("upgrade");
  for (const e of business.expansions) {
    await page.getByRole("button", { name: /Perluas toko/ }).tap();
    await page
      .getByText(e.name, { exact: true })
      .filter({ visible: true })
      .waitFor({ state: "hidden" });
    assert.ok(state.upgrades.includes(e.id));
  }
  await page.getByText(/Bangunan maksimal/).waitFor();
  for (const key of business.facilityKeys) {
    const f = business.facilities[key];
    const card = page.locator(".upgrade-card").filter({ hasText: f.name });
    for (let i = 1; i <= f.tiers.length; i++) {
      await card.getByRole("button").tap();
      await card.getByText(new RegExp(f.name + " · " + i + "/")).waitFor();
      assert.equal(business.tier(state, key), i);
    }
  }
  await shot("maxup");
  assert.ok(
    await page
      .locator('[data-panel="upgrades"]')
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await close();
  await page.waitForTimeout(600);
  await shot("bigroom");
  const saved = state.cash;
  state = JSON.parse(JSON.stringify(state));
  state = engine.applyCommand(state, { type: "openStore" });
  for (let i = 0; i < 120; i++) engine.advance(state, 1);
  await page.reload();
  await page.waitForSelector(".player-label:not([hidden])");
  await page.waitForTimeout(650);
  await shot("bigopen");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(500);
  await shot("bigdesktop");
  assert.equal(state.cash, saved);
  assert.equal(business.premises(state).area, 296);
  assert.deepEqual(errors, []);
  console.log(
    state.upgrades.length,
    "upgrades installed",
    state.customers.length,
    "visitors",
    state.cash,
  );
} finally {
  await browser.close();
}
