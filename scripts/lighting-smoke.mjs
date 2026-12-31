import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const mobile of [true, false]) {
    const page = await browser.newPage(
      mobile ? devices["Pixel 5"] : { viewport: { width: 1366, height: 768 } },
    );
    const pause = page.locator(mobile ? ".mobile-pause" : ".pause-button");
    const toggle = page.getByRole("switch", { name: "Bloom" });
    const close = page.locator('[aria-label="Tutup panel"]');
    const shot = async (name) => {
      if (process.env.SHOTS)
        await page.screenshot({
          path:
            process.env.SHOTS +
            "/fx-" +
            (mobile ? "phone" : "desktop") +
            "-" +
            name +
            ".png",
          scale: "css",
        });
    };
    page.on("console", (m) => {
      if (/GL_INVALID|WebGL: INVALID/.test(m.text()))
        errors.push(m.text().slice(0, 180));
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && !m.location().url.endsWith("/favicon.ico"))
        errors.push([m.location().url, m.text().slice(0, 200)]);
    });
    await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
    await page.waitForSelector(".player-label:not([hidden])");
    for (const q of mobile ? ["Sedang", "Tinggi", "Rendah"] : ["Sedang"]) {
      if (q !== "Sedang") {
        await page.locator(".mobile-pause").tap();
        await page.locator('[data-panel="pause"] select').selectOption(q);
        await page.locator('[aria-label="Tutup panel"]').tap();
      }
      await page.waitForFunction(
        (q) => {
          const canvas = document.querySelector("canvas");
          return (
            canvas && Math.abs(canvas.width / canvas.clientWidth - q) < 0.02
          );
        },
        mobile ? { Sedang: 2, Tinggi: 2.5, Rendah: 1.5 }[q] : 1.5,
        { timeout: 5000 },
      );
      await shot(q);
      if (q === "Sedang") {
        await pause.click();
        assert.equal(await toggle.isChecked(), false);
        await toggle.check();
        await shot("switch");
        await close.click();
        await page.waitForTimeout(400);
        await shot("bloom");
      }
      console.log(
        q,
        await page.evaluate(
          () =>
            new Promise((resolve) => {
              const start = performance.now();
              let count = 0;
              function frame(t) {
                count++;
                if (t - start < 1800) requestAnimationFrame(frame);
                else resolve(Math.round((1000 * count) / (t - start)) + " fps");
              }
              requestAnimationFrame(frame);
            }),
        ),
      );
    }
    await page.reload();
    await page.waitForSelector(".player-label:not([hidden])");
    await pause.click();
    assert.equal(await toggle.isChecked(), true);
    await toggle.uncheck();
    await close.click();
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
