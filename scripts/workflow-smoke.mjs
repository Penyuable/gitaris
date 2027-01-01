// Isolated delivery → QC popup → warehouse flow, never the player's save.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import engine from "../src/game/engine.ts";
const browser = await webkit.launch();
try {
  for (const mobile of process.env.MOBILE_ONLY ? [true] : [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 360, height: 740 }
        : { width: 1280, height: 800 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    page.setDefaultTimeout(60000);
    const assertCentered = async () => {
      const dialog = page.getByRole("dialog");
      await dialog.evaluate((el) =>
        el.getAnimations().forEach((animation) => animation.finish()),
      );
      const box = await dialog.boundingBox();
      const viewport = page.viewportSize();
      assert.ok(box && viewport);
      assert.ok(
        Math.abs(box.y + box.height / 2 - viewport.height / 2) < 3,
        "popup must be centered vertically",
      );
      assert.ok(
        box.x >= 0 && box.x + box.width <= viewport.width,
        "popup must fit the screen",
      );
    };
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() =>
      localStorage.setItem(
        "senar.graphics",
        JSON.stringify({ version: 1, quality: "Rendah", bloom: false }),
      ),
    );
    let state = engine.initialState();
    state.orders = [
      {
        id: "popup-parcel",
        productId: "p6",
        supplier: "Resmi",
        cost: 2100000,
        shipping: 0,
        arrival: state.minute + 1,
        status: "Dikirim",
        defective: false,
      },
    ];
    let arrive = false;
    await page.route("**/api/game", (r) => {
      if (r.request().method() === "POST") {
        const command = r.request().postDataJSON();
        if (command.type === "tick" && arrive) {
          state.orders[0].status = "Tiba";
          arrive = false;
        }
        state = engine.applyCommand(state, command);
      }
      return r.fulfill({
        json: { state, commandToken: "test", mode: "local" },
      });
    });
    await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
    await page.getByRole("button", { name: /Buka toko/ }).click();
    arrive = true;
    await page.locator('[data-workflow="arrival"]').waitFor();
    await assertCentered();
    assert.equal(await page.getByRole("dialog").count(), 1);
    if (process.env.SHOTS) {
      await mkdir(process.env.SHOTS, { recursive: true });
      await page.screenshot({
        path: `${process.env.SHOTS}/${mobile ? "mobile" : "desktop"}-arrival.png`,
        animations: "disabled",
      });
    }
    await page
      .getByRole("button", { name: "Lihat pengiriman", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Terima paket", exact: true })
      .click();
    await page.getByRole("button", { name: /Tutup panel/ }).click();
    if (mobile) {
      await page.getByRole("button", { name: /^Menu/ }).click();
      await page.getByRole("button", { name: /QC barang/ }).click();
    } else await page.keyboard.press("4");
    const checks = page.locator('.qc-checks input[type="checkbox"]');
    await checks.first().waitFor();
    await page
      .getByRole("button", { name: "Centang semua box", exact: true })
      .click();
    for (let i = 0; i < 6; i++)
      assert.equal(await checks.nth(i).isChecked(), true);
    await page
      .getByRole("button", { name: "Hapus semua centang", exact: true })
      .click();
    for (let i = 0; i < 6; i++)
      assert.equal(await checks.nth(i).isChecked(), false);
    await page
      .getByRole("button", { name: "Centang semua box", exact: true })
      .click();
    await page.getByRole("button", { name: /Selesaikan pemeriksaan/ }).click();
    await page.locator('[data-workflow="qc"]').waitFor();
    await assertCentered();
    assert.equal(await page.getByRole("dialog").count(), 1);
    if (process.env.SHOTS)
      await page.screenshot({
        path: `${process.env.SHOTS}/${mobile ? "mobile" : "desktop"}-qc.png`,
        animations: "disabled",
      });
    await page
      .getByRole("button", { name: "Buka gudang", exact: true })
      .click();
    await page.locator('[data-panel="inventory"]').waitFor();
    assert.equal(await page.getByLabel("Lokasi stok").inputValue(), "Gudang");
    assert.equal(state.inventory.at(-1).location, "Gudang");
    await page.reload();
    await page.locator(".game-world canvas").waitFor();
    assert.equal(await page.locator("[data-workflow]").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      `${mobile ? "mobile" : "desktop"}: arrival popup, QC popup, warehouse action, single dialog and no replay after reload passed`,
    );
    await page.close();
  }
} finally {
  await browser.close();
}
