import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { convertLogo } from "../src/server/logo";
import {
  initialState,
  applyCommand,
  advance,
  migrateState,
  type State,
} from "../src/game/engine";
import { onDuty, premises, staff } from "../src/game/business";

test("level 10 hiring, scheduling and daily payroll are atomic", () => {
  const hire = { type: "hire", id: "quality" };
  let s = initialState();
  s.xp = 1349;
  assert.throws(() => applyCommand(s, hire));
  s.xp++;
  s = applyCommand(s, hire);
  assert.throws(() => applyCommand(s, hire));
  assert.throws(() => applyCommand(s, { ...hire, id: "unknown" }));
  assert.equal(s.cash, 25000000);
  s = applyCommand(s, { type: "openStore" });
  assert.equal(s.cash, 24820000);
  assert.ok(onDuty(s, "quality"));
  s = applyCommand(s, { type: "schedule", id: "quality", active: false });
  assert.ok(!onDuty(s, "quality"));
  s = applyCommand(s, { type: "schedule", id: "quality", active: true });
  assert.equal(s.ledger.length, 1);
  s = applyCommand(s, { type: "closeStore" });
  s = applyCommand(s, { type: "openStore" });
  assert.equal(s.cash, 24640000);
  assert.equal(s.ledger[0].kind, "expense");
  s = applyCommand(s, { type: "closeStore" });
  s.cash = 1;
  s = applyCommand(s, { type: "openStore" });
  assert.ok(!onDuty(s, "quality"));
  assert.equal(s.cash, 1);
  assert.throws(() => applyCommand(s, { type: "hire", id: "sales" }));
});
test("staff handles delivery, QC and offers, leaving checkout to the player", () => {
  let s = applyCommand({ ...initialState(), xp: 1350 }, { type: "openStore" });
  for (const p of staff) s = applyCommand(s, { type: "hire", id: p.id });
  assert.equal(s.cash, 24550000);
  s = applyCommand(s, {
    type: "purchase",
    productId: "p1",
    supplierId: "resmi",
  });
  advance(s, 31);
  assert.equal(s.orders[0].status, "Diterima");
  assert.equal(s.inventory[2].checked, false);
  assert.equal(s.qcJob?.workerId, "quality");
  advance(s, 12);
  assert.equal(s.inventory[2].checked, true);
  assert.equal(s.customers[0].state, "Negotiate");
  assert.equal(s.customers[0].patience, 125);
  advance(s, 1);
  assert.equal(s.customers[0].patience, 125);
  assert.equal(s.sales, 0);
  assert.equal(s.xp, 1365);
  assert.equal(s.inventory.length, 3);
});
test("expansion is sequential, costs cash and increases capacity independently of rack", () => {
  const wing = { type: "upgrade", id: "wing" },
    gallery = { ...wing, id: "gallery" };
  let s = initialState();
  assert.throws(() => applyCommand(s, wing));
  s.xp = 1650;
  assert.throws(() => applyCommand(s, gallery));
  s = applyCommand(s, wing);
  assert.equal(s.cash, 13000000);
  assert.throws(() => applyCommand(s, wing));
  assert.throws(() => applyCommand(s, gallery));
  assert.deepEqual(premises(s), {
    stages: 1,
    extra: 3,
    area: 123,
    warehouse: 40,
    display: 14,
  });
  s = applyCommand({ ...s, cash: 20000000 }, gallery);
  s = applyCommand(s, { ...wing, id: "rack" });
  assert.deepEqual(premises(s), {
    stages: 2,
    extra: 6,
    area: 150,
    warehouse: 50,
    display: 26,
  });
  assert.equal(s.cash, 500000);
  assert.throws(() => applyCommand(s, gallery));
});
test("existing saves start with an empty team", () => {
  const old: Partial<State> = initialState();
  delete old.employees;
  assert.deepEqual(migrateState(old as State).employees, []);
});
test("PNG logo is converted to bounded transparent WebP, persisted, replaced or cleared", async () => {
  const input = await sharp({
    create: { width: 640, height: 320, channels: 4, background: "#00ff0077" },
  })
    .png()
    .toBuffer();
  const prefix = "data:image/png;base64,";
  const logo = await convertLogo(prefix + input.toString("base64"));
  const meta = await sharp(
    Buffer.from(logo.split(",")[1], "base64"),
  ).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, 256);
  assert.equal(meta.height, 128);
  assert.equal(meta.hasAlpha, true);
  await assert.rejects(convertLogo(prefix + "YWJj"));
  await assert.rejects(convertLogo(logo));
  await assert.rejects(
    convertLogo(prefix + Buffer.alloc(2097153).toString("base64")),
  );
  const change = {
    type: "customize",
    name: "Stereo",
    color: "#123456",
    style: "modern",
  };
  let s = applyCommand(initialState(), { ...change, logo });
  s = applyCommand(JSON.parse(JSON.stringify(s)), { ...change, name: "Radio" });
  assert.equal(s.appearance.logo, logo);
  assert.equal(
    applyCommand(s, { ...change, logo: null }).appearance.logo,
    undefined,
  );
});
