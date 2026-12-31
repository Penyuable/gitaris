// node --import tsx scripts/team-smoke.mjs. In-memory level-10 fixture only.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import engine from "../src/game/engine.ts";
const browser = await webkit.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(9000);
  let state = { ...engine.initialState(), xp: 1350 };
  state = engine.applyCommand(state, { type: "openStore" });
  engine.advance(state, 11);
  await page.route("**/api/game", (r) => {
    const req = r.request();
    if (req.method() === "POST")
      state = engine.applyCommand(state, req.postDataJSON());
    return r.fulfill({ json: { state, commandToken: "test", mode: "local" } });
  });
  const tap = async (name) =>
    page.getByRole("button", { name, exact: true }).tap();
  const shot = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  };
  await page.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  await page.waitForSelector(".player-label:not([hidden])");
  await page.locator(".mobile-balance").tap();
  await tap("Kelola tim");
  await page.waitForSelector("#salary-finance-nisa");
  await shot("team");
  const card = page.locator('[data-panel="team"] article').first();
  await card.locator("input").fill("90000");
  await card.getByText("Tawar", { exact: true }).tap();
  await card.getByText(/Saya bisa/).waitFor();
  await card.locator("input").fill("120000");
  await card.getByText("Tawar", { exact: true }).tap();
  await card.getByText(/Saya setuju/).waitFor();
  await shot("bid");
  await card.getByRole("button", { name: /Rekrut/ }).tap();
  await card.getByText("Bertugas", { exact: true }).waitFor();
  assert.equal(state.cash, 24880000);
  assert.equal(
    await page
      .locator('[data-panel="team"]')
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    true,
  );
  await tap("Operasional");
  for (const e of await page.locator("article").all()) {
    await e.getByRole("button", { name: /Rekrut/ }).tap();
    await e.getByText("Bertugas", { exact: true }).waitFor();
  }
  await tap("Tutup panel");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(900);
  await shot("staff");
  await page.waitForTimeout(1700);
  await shot("staff-motion");
  assert.equal(state.employees.length, 4);
  assert.deepEqual(errors, []);
  console.log(
    "Level 10 recruitment, two salary rounds, payroll and staff scene passed",
  );
} finally {
  await browser.close();
}
