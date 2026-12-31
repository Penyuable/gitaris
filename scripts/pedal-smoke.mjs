import { webkit } from "playwright";
import assert from "node:assert/strict";
const browser = await webkit.launch();
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
});
const errors = [];
page.on("pageerror", (e) => {
  console.log("page error", e.message);
  errors.push(e.message);
});
page.setDefaultTimeout(20000);
const shot = async (name) => {
  if (process.env.SHOTS)
    await page.screenshot({
      animations: "disabled",
      path: process.env.SHOTS + "/" + name + ".png",
    });
};
const tap = async (selector) => page.locator(selector).first().tap();
const close = async () => tap('[aria-label="Tutup panel"]');
const check = async (label) => {
  const bad = await page
    .locator(
      ".modal-content,.mobile-status,.mobile-dock,.item-summary,.mobile-menu-grid,.price-controls,.filter-bar,.upgrade-card,.customer-card,.order-row,.device-link,.finance-grid,.qc-checks",
    )
    .evaluateAll((els) =>
      els
        .filter((el) => el.scrollWidth > el.clientWidth + 2)
        .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
    );
  assert.deepEqual(bad, [], label);
};
try {
  await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  await page.waitForSelector(".touch-stick");
  await page.waitForSelector(".player-label:not([hidden])");
  await shot("shop");
  await page.setViewportSize({ width: 390, height: 844 });
  await tap(".mobile-open");
  await page.waitForSelector(".mobile-open[data-open=true]");
  await tap('.mobile-dock [aria-label="Tokopaedi"]');
  await page
    .locator(".product-card .item-summary")
    .filter({ hasText: "Amber Drive" })
    .tap();
  await tap(".product-info .primary");
  await page
    .locator(".market-cash")
    .filter({ hasText: "24.300.000" })
    .waitFor();
  await close();
  await tap(".mobile-open");
  await check("day-end");
  await tap(".day-end-panel .primary");
  await page.waitForSelector(".mobile-open[data-open=false]");
  await tap('.mobile-dock [aria-label="Pengiriman"]');
  await check("delivery");
  await tap(".order-row .primary");
  await page
    .locator(".order-row .status-pill")
    .filter({ hasText: "Diterima" })
    .waitFor();
  await close();
  await tap(".mobile-dock button:last-child");
  await page.getByRole("button", { name: /QC barang/ }).tap();
  await check("QC");
  for (const c of await page.locator(".qc-checks label").all()) await c.tap();
  await tap('[data-panel="qc"] > .primary');
  await page.locator(".qc-checks").waitFor({ state: "hidden" });
  await close();
  await tap('.mobile-dock [aria-label="Inventori"]');
  assert.equal(await page.locator(".inventory-row").count(), 3);
  await page
    .locator(".inventory-row .item-summary")
    .filter({ hasText: "Amber Drive" })
    .tap();
  const action = (name) =>
    page.getByRole("button", { name, exact: true }).tap();
  await action("Pajang di meja");
  await page.getByText(/Meja pedal ·/).waitFor();
  await close();
  await shot("pedal-table");
  await tap('.mobile-dock [aria-label="Inventori"]');
  await page
    .locator(".inventory-row .item-summary")
    .filter({ hasText: "Amber Drive" })
    .tap();
  await action("Lihat lemari");
  await action("Beli lemari");
  await page
    .locator(".upgrade-card")
    .filter({ hasText: "Lemari pedal" })
    .getByText("Terpasang")
    .waitFor();
  await close();
  await tap('.mobile-dock [aria-label="Inventori"]');
  await page
    .locator(".inventory-row .item-summary")
    .filter({ hasText: "Amber Drive" })
    .tap();
  await action("Pindah ke lemari");
  await page.getByText(/Lemari pedal ·/).waitFor();
  await check("cabinet");
  await close();
  await page.reload();
  await page.waitForSelector(".player-label:not([hidden])");
  await shot("cabinet");
  await tap('.mobile-dock [aria-label="Inventori"]');
  await page.getByText(/Lemari pedal ·/).waitFor();
  await close();
  console.log("pedal table, cabinet and reload passed");
  assert.deepEqual(errors, []);
} catch (error) {
  await shot("failure");
  throw error;
} finally {
  await browser.close();
}
