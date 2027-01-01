import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState,
  applyCommand,
  migrateState,
  advance,
  type State,
} from "../src/game/engine";
import {
  candidates,
  dailyCandidates,
  staffRoles,
  onDutyRole,
  activeFinance,
  wage,
} from "../src/game/business";
import { isNight, starField, skyWeights } from "../src/game/night";

const shop = (): State => ({ ...initialState(), xp: 1350 });
test("32 stable candidate profiles offer up to three applicants per role each day", () => {
  assert.equal(candidates.length, 32);
  assert.equal(new Set(candidates.map((p) => p.id)).size, 32);
  const daily = dailyCandidates(shop());
  assert.equal(daily.length, 12);
  assert.equal(new Set(daily.map((p) => p.id)).size, 12);
  for (const role of staffRoles) {
    assert.equal(candidates.filter((p) => p.roleKey === role).length, 8);
    assert.equal(daily.filter((p) => p.roleKey === role).length, 3);
  }
  for (const id of [
    "receiving",
    "quality",
    "sales",
    "finance-nisa",
    "finance-danu",
    "finance-maya",
  ])
    assert.ok(daily.some((p) => p.id === id));
});
test("daily applicants survive reload and economy RNG changes but rotate on the next day", () => {
  let s = shop();
  const before = dailyCandidates(s).map((p) => p.id);
  s = applyCommand(s, {
    type: "purchase",
    productId: "p1",
    supplierId: "resmi",
  });
  assert.deepEqual(
    dailyCandidates(s).map((p) => p.id),
    before,
  );
  assert.deepEqual(
    dailyCandidates(migrateState(JSON.parse(JSON.stringify(s)))).map(
      (p) => p.id,
    ),
    before,
  );
  s = applyCommand(s, { type: "openStore" });
  s = applyCommand(s, { type: "closeStore" });
  const after = dailyCandidates(s).map((p) => p.id);
  assert.equal(after.length, 12);
  assert.notDeepEqual(after, before);
  assert.equal(after.filter((id) => before.includes(id)).length, 0);
});
test("expired applicants and negotiations cannot be hired through a stale UI", () => {
  let s = applyCommand(shop(), {
    type: "bidSalary",
    id: "finance-nisa",
    price: 120000,
  });
  assert.ok(s.salaryTalks?.["finance-nisa"]);
  s = applyCommand(s, { type: "openStore" });
  s = applyCommand(s, { type: "closeStore" });
  assert.deepEqual(s.salaryTalks, {});
  const before = structuredClone(s);
  for (const type of ["hire", "bidSalary"])
    assert.throws(
      () => applyCommand(s, { type, id: "finance-nisa", price: 120000 }),
      /tidak tersedia hari ini/,
    );
  assert.deepEqual(s, before);
});
test("new QC recruits automate their role and remain employed with the same wage after rotation", () => {
  let s = shop();
  const person = dailyCandidates(s).find(
    (p) => p.roleKey === "quality" && p.id !== "quality",
  )!;
  s = applyCommand(s, { type: "hire", id: person.id });
  const salary = wage(s.employees[0]);
  s = applyCommand(s, { type: "openStore" });
  assert.ok(onDutyRole(s, "quality"));
  s = applyCommand(s, {
    type: "purchase",
    productId: "p1",
    supplierId: "resmi",
  });
  advance(s, 31);
  s = applyCommand(s, { type: "receive", id: s.orders[0].id });
  advance(s, 1);
  assert.equal(s.inventory.at(-1)!.checked, false);
  advance(s, 12);
  assert.equal(s.inventory.at(-1)!.checked, true);
  s = applyCommand(s, { type: "closeStore" });
  assert.equal(s.employees[0].id, person.id);
  assert.equal(wage(s.employees[0]), salary);
  assert.ok(!dailyCandidates(s).some((p) => p.id === person.id));
  const before = s.cash;
  s = applyCommand(s, { type: "openStore" });
  assert.ok(onDutyRole(s, "quality"));
  assert.equal(s.cash, before - salary);
});
test("new finance applicants provide the finance role and duplicate active positions are atomic", () => {
  let s = shop();
  s.minute += 1440;
  const person = dailyCandidates(s).find((p) => p.roleKey === "finance")!;
  assert.ok(
    !["finance-nisa", "finance-danu", "finance-maya"].includes(person.id),
  );
  s = applyCommand(s, { type: "hire", id: person.id });
  s = applyCommand(s, { type: "openStore" });
  assert.equal(activeFinance(s)?.id, person.id);
  const other = dailyCandidates(s).find((p) => p.roleKey === "finance")!;
  const before = structuredClone(s);
  assert.throws(
    () => applyCommand(s, { type: "hire", id: other.id }),
    /Liburkan/,
  );
  assert.deepEqual(s, before);
  let ops = applyCommand(shop(), { type: "hire", id: "quality" });
  const replacement = dailyCandidates(ops).find(
    (p) => p.roleKey === "quality",
  )!;
  assert.throws(
    () => applyCommand(ops, { type: "hire", id: replacement.id }),
    /Liburkan/,
  );
  ops = applyCommand(ops, { type: "schedule", id: "quality", active: false });
  ops = applyCommand(ops, { type: "hire", id: replacement.id });
  assert.equal(ops.employees.length, 2);
});
test("automatic and manual night modes respect clock boundaries and persist with customization", () => {
  assert.equal(isNight("auto", 1079), false);
  assert.equal(isNight("auto", 1080), true);
  assert.equal(isNight("auto", 359), true);
  assert.equal(isNight("auto", 360), false);
  assert.equal(isNight("auto", 1440 + 1080), true);
  assert.equal(isNight("night", 480), true);
  assert.equal(isNight("day", 1200), false);
  let s = applyCommand(shop(), {
    type: "customize",
    name: "Nada Bintang",
    color: "#7186a0",
    style: "modern",
    sky: "night",
  });
  s = migrateState(JSON.parse(JSON.stringify(s)));
  assert.equal(s.appearance.sky, "night");
  s = applyCommand(s, {
    type: "customize",
    name: "Nada Baru",
    color: "#7186a0",
    style: "modern",
  });
  assert.equal(s.appearance.sky, "night");
  assert.throws(() =>
    applyCommand(s, {
      type: "customize",
      name: "Nada",
      color: "#7186a0",
      style: "modern",
      sky: "unknown",
    }),
  );
  const legacy = structuredClone(s);
  Reflect.deleteProperty(legacy.appearance, "sky");
  assert.equal(migrateState(legacy).appearance.sky, "auto");
});
test("automatic sky blends through an orange sunset and dawn instead of snapping", () => {
  assert.deepEqual(skyWeights("day", 1080), { day: 1, sunset: 0, night: 0 });
  assert.deepEqual(skyWeights("night", 480), { day: 0, sunset: 0, night: 1 });
  const dusk = skyWeights("auto", 1072);
  assert.equal(dusk.day, 0);
  assert.ok(dusk.sunset > 0.99);
  assert.ok(dusk.night < 0.01);
  const pink = skyWeights("auto", 1005);
  assert.ok(pink.day > 0.5 && pink.sunset > 0.2 && pink.sunset < 0.5);
  const late = skyWeights("auto", 1110);
  assert.ok(late.sunset > 0.4 && late.night > 0.2);
  assert.equal(skyWeights("auto", 1200).night, 1);
  const dawn = skyWeights("auto", 345);
  assert.ok(dawn.sunset > 0.99);
  for (const minute of [0, 285, 360, 480, 990, 1050, 1080, 1155, 1439])
    for (const w of [skyWeights("auto", minute)]) {
      assert.ok(Math.abs(w.day + w.sunset + w.night - 1) < 1e-9);
      assert.ok(w.day >= 0 && w.sunset >= 0 && w.night >= 0);
    }
});
test("star field is deterministic, bounded and stored in compact batched buffers", () => {
  const stars = starField(6000);
  assert.deepEqual(starField(6000), stars);
  assert.equal(stars.positions.length, 18000);
  assert.equal(stars.sizes.length, 6000);
  for (let i = 0; i < 6000; i++) {
    assert.ok(
      Math.abs(Math.hypot(...stars.positions.slice(i * 3, i * 3 + 3)) - 80) <
        0.001,
    );
    assert.ok(stars.sizes[i] >= 0.8 && stars.sizes[i] <= 2.6);
    assert.ok(stars.brightness[i] >= 0.3 && stars.brightness[i] <= 1);
  }
});
