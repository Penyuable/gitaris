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
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await check("HUD " + width);
    await shot("hud" + width);
    await tap('.mobile-dock [aria-label="Tokopaedi"]');
    await page.waitForSelector(".product-card .item-summary");
    await check("market " + width);
    await shot("market" + width);
    await tap(".product-card .item-summary");
    await page.waitForSelector(".instrument-preview canvas");
    await check("preview " + width);
    await shot("detail" + width);
    await close();
    await tap('.mobile-dock [aria-label="Inventori"]');
    await tap(".inventory-row .item-summary");
    await check("stock " + width);
    await shot("stock" + width);
    await close();
    await tap(".mobile-dock button:last-child");
    await check("more " + width);
    await shot("more" + width);
    for (const n of [3, 5, 6, 7, 8]) {
      const button = page.locator(".mobile-menu-grid button").nth(n);

      await button.tap();
      await check("panel " + n + " " + width);
      await close();
      await tap(".mobile-dock button:last-child");
    }
    await close();
    await tap(".mobile-pause");
    await check("pause " + width);
    await close();
    await tap(".touch-action");
    await check("customers " + width);
    await close();
    console.log("passed", width, height);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await tap(".mobile-open");
  await page.waitForSelector(".mobile-open[data-open=true]");
  await tap('.mobile-dock [aria-label="Tokopaedi"]');
  await tap(".product-card .item-summary");
  await tap(".product-info .primary");
  await page
    .locator(".market-cash")
    .filter({ hasText: "21.450.000" })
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
  await close();
  const box = await page.locator(".touch-stick").boundingBox();
  const before = await page.locator(".player-label").boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y);
  await page.waitForFunction(
    (start) =>
      document.querySelector(".player-label").getBoundingClientRect().x >
      start + 3,
    before.x,
  );
  await page.mouse.up();
  assert.deepEqual(errors, []);
  console.log("purchase, delivery, QC, stock and joystick passed");
} catch (error) {
  await shot("failure");
  throw error;
} finally {
  await browser.close();
}
