// Isolated retail fixtures, never the player's save.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import engine from "../src/game/engine.ts";
const browser = await webkit.launch();
try {
  for (const mobile of [false, true])
    for (const scenario of ["empty", "budget", "full-price"]) {
      const page = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1360, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      page.setDefaultTimeout(30000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() =>
        localStorage.setItem(
          "senar.graphics",
          JSON.stringify({ version: 1, quality: "Rendah", bloom: false }),
        ),
      );
      let state = engine.initialState();
      state.open = true;
      state.nextCustomer = 99999;
      const customer = {
        id: "buyer-qa",
        name: "Raka",
        type: "Pemula",
        budget: 4000000,
        state: "Browse",
        arrived: state.minute,
        patience: 95,
        productId: "p6",
      };
      if (scenario === "empty") {
        state.inventory.forEach((i) => (i.location = "Gudang"));
        state.nextCustomer = state.minute;
      } else {
        state.customers = [customer];
        if (scenario === "budget") state.inventory[0].price = 25000000;
      }
      let expire = false;
      await page.route("**/api/game", (r) => {
        if (r.request().method() === "POST") {
          const command = r.request().postDataJSON();
          if (expire && command.type === "tick") {
            engine.advance(state, 9);
            expire = false;
          }
          state = engine.applyCommand(state, command);
        }
        return r.fulfill({
          json: { state, commandToken: "test", mode: "local" },
        });
      });
      const open = async (key, label) => {
        if (mobile)
          await page.locator(`.mobile-dock [aria-label="${label}"]`).click();
        else await page.keyboard.press(key);
      };
      const shot = async (label) => {
        if (process.env.SHOTS) {
          await mkdir(process.env.SHOTS, { recursive: true });
          await page.screenshot({
            path: `${process.env.SHOTS}/${mobile ? "mobile" : "desktop"}-${label}.png`,
            animations: "disabled",
          });
        }
      };
      await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
      await page.locator(".player-label:not([hidden])").waitFor();
      if (scenario !== "full-price") {
        const bubble = page.locator("[data-customer-speech]");
        await bubble.first().waitFor();
        if (scenario === "budget")
          assert.match(await bubble.innerText(), /Breeze 112/);
        assert.equal(state.customers[0].state, "Leave");
        await shot(scenario);
        await open("5", "Pelanggan");
        await page
          .getByText("Sedang meninggalkan toko…", { exact: true })
          .waitFor();
        assert.equal(
          await page
            .getByRole("button", { name: "Tawarkan harga penuh", exact: true })
            .count(),
          0,
        );
        await page
          .getByRole("button", { name: "Tutup panel", exact: true })
          .click();
        if (scenario === "empty") {
          expire = true;
          await bubble.waitFor({ state: "detached" });
          assert.equal(state.customers.length, 0);
        }
        assert.equal(state.cash, 25000000);
        assert.equal(state.inventory.length, 2);
      } else {
        await shot("framing");
        await open("1", "Inventori");
        const row = page
          .locator(".inventory-row")
          .filter({ hasText: "Breeze 112" });
        if (mobile) await row.locator(".item-summary").click();
        await row.locator('input[type="number"]').first().fill("3800000");
        const saved = page.waitForResponse(
          (r) =>
            r.url().endsWith("/api/game") &&
            r.request().method() === "POST" &&
            r.request().postDataJSON().type === "price",
        );
        await row
          .getByRole("button", { name: "Simpan harga", exact: true })
          .click();
        await saved;
        assert.equal(state.inventory[0].price, 3800000);
        await page
          .getByRole("button", { name: "Tutup panel", exact: true })
          .click();
        await open("5", "Pelanggan");
        await page
          .getByRole("button", { name: /Rekomendasikan & layani/ })
          .click();
        const sold = page.waitForResponse(
          (r) =>
            r.url().endsWith("/api/game") &&
            r.request().method() === "POST" &&
            r.request().postDataJSON().type === "sale",
        );
        await page
          .getByRole("button", { name: "Tawarkan harga penuh", exact: true })
          .click();
        await sold;
        assert.equal(state.cash, 28800000);
        assert.equal(state.sales, 1);
        assert.equal(
          state.inventory.some((i) => i.id === "starter"),
          false,
        );
      }
      assert.deepEqual(errors, []);
      console.log(
        `${mobile ? "mobile" : "desktop"} ${scenario}: retail UI, stock/budget protection and sale outcome passed`,
      );
      await page.close();
    }
} finally {
  await browser.close();
}
