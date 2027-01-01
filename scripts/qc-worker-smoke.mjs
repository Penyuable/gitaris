// Isolated staffed QC + buyer toast above modal regression.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import engine from "../src/game/engine.ts";
const browser = await webkit.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 900 },
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    localStorage.setItem(
      "senar.graphics",
      JSON.stringify({ version: 1, quality: "Rendah", bloom: false }),
    ),
  );
  let state = engine.initialState();
  state.xp = 1350;
  state.inventory[1].location = "QC";
  state.inventory[1].checked = false;
  state.inventory[1].condition = "Belum diperiksa";
  state = engine.applyCommand(state, { type: "hire", id: "quality" });
  state = engine.applyCommand(state, { type: "openStore" });
  state.nextCustomer = 99999;
  engine.advance(state, 0);
  let last = Date.now(),
    buyer = false;
  await page.route("**/api/game", (r) => {
    if (r.request().method() === "POST") {
      const command = r.request().postDataJSON();
      if (command.type === "tick") {
        if (buyer) {
          state.customers.push({
            id: "notice-buyer",
            name: "Raka",
            type: "Pemula",
            budget: 4000000,
            state: "Browse",
            arrived: state.minute,
            patience: 95,
            productId: "p1",
          });
          buyer = false;
        }
        const now = Date.now();
        command.minutes = Math.min(
          2,
          ((now - last) / 1000) * engine.BALANCE.gameMinutesPerSecond,
        );
        last = now;
      }
      state = engine.applyCommand(state, command);
    } else last = Date.now();
    return r.fulfill({ json: { state, commandToken: "test", mode: "local" } });
  });
  const shot = async (name) => {
    if (process.env.SHOTS) {
      await mkdir(process.env.SHOTS, { recursive: true });
      await page.screenshot({
        path: `${process.env.SHOTS}/${name}.png`,
        animations: "disabled",
      });
    }
  };
  await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  await page
    .locator('[data-qc-desk="active"][data-qc-worker="quality"]')
    .waitFor();
  assert.equal(state.inventory[1].checked, false);
  await shot("qc-worker-at-desk");
  await page.keyboard.press("4");
  await page.locator("[data-qc-running]").waitFor();
  buyer = true;
  const toast = page.locator("[data-top-notice]");
  await toast.filter({ hasText: "Raka:" }).waitFor();
  assert.equal(await page.getByRole("dialog").count(), 1);
  assert.equal(
    await toast.evaluate((el) => el.parentElement === document.body),
    true,
  );
  assert.ok(
    Number(await toast.evaluate((el) => getComputedStyle(el).zIndex)) >
      Number(
        await page
          .locator(".modal-backdrop")
          .evaluate((el) => getComputedStyle(el).zIndex),
      ),
  );
  await shot("buyer-notice-above-qc-card");
  await page.locator('[data-workflow="qc"]').waitFor();
  assert.equal(state.inventory[1].checked, true);
  assert.equal(state.xp, 1365);
  assert.equal(state.qcJob, undefined);
  await toast.filter({ hasText: "QC selesai" }).waitFor();
  await shot("qc-complete-notice-above-popup");
  assert.deepEqual(errors, []);
  console.log(
    "QC worker at desk, timed completion, desk icon and buyer/QC notices above center dialogs passed",
  );
} finally {
  await browser.close();
}
