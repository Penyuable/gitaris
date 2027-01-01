import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, applyCommand } from "../src/game/engine";
import { expansions, facilities, premises } from "../src/game/business";
import { guitarDisplay } from "../src/game/guitar-display";

test("three displayed guitars fill wall, stand and table in the newest purchased wing", () => {
  let s = initialState();
  s.upgrades = ["wing", "gallery", "rack", "table"];
  s.inventory = Array.from({ length: 3 }, (_, i) => ({
    ...s.inventory[0],
    id: `guitar-${i}`,
    location: "Gudang" as const,
  }));
  for (const item of s.inventory)
    s = applyCommand(s, { type: "display", id: item.id });
  const plan = guitarDisplay(s);
  assert.deepEqual(
    plan.wings[1].slice(0, 3).map((i) => i?.id),
    ["guitar-0", "guitar-1", "guitar-2"],
  );
  assert.equal(plan.wings[0].filter(Boolean).length, 0);
  assert.equal(plan.racks.length, 1);
  s = applyCommand(s, { type: "display", id: "guitar-1" });
  const remaining = guitarDisplay(JSON.parse(JSON.stringify(s)));
  assert.equal(remaining.wings.flat().filter(Boolean).length, 2);
  assert.ok(!remaining.wings.flat().some((i) => i?.id === "guitar-1"));
});

test("all expansion and rack capacities render every guitar once, without gaps or loss", () => {
  for (let stages = 0; stages <= expansions.length; stages++) {
    for (let racks = 0; racks <= facilities.rack.tiers.length; racks++) {
      const s = initialState();
      s.upgrades = [
        ...expansions.slice(0, stages).map((x) => x.id),
        ...facilities.rack.tiers.slice(0, racks).map((x) => x.id),
      ];
      const count = premises(s).display;
      s.inventory = Array.from({ length: count }, (_, i) => ({
        ...s.inventory[0],
        id: `g-${i}`,
      }));
      const before = JSON.stringify(s);
      const plan = guitarDisplay(s);
      const units = [
        ...plan.base,
        ...plan.racks.flat(),
        ...plan.wings.flat(),
      ].filter(Boolean);
      assert.equal(units.length, count, `${stages} wings, ${racks} racks`);
      assert.equal(new Set(units.map((i) => i!.id)).size, count);
      assert.equal(JSON.stringify(s), before);
      for (const wing of plan.wings)
        assert.equal(wing.filter(Boolean).length, 6);
      assert.deepEqual(guitarDisplay(JSON.parse(before)), plan);
    }
  }
});

test("warehouse guitars, accessories and pedals never consume guitar fixtures", () => {
  const s = initialState();
  s.upgrades = ["wing"];
  s.inventory.push(
    { ...s.inventory[0], id: "effect", productId: "p13" },
    { ...s.inventory[0], id: "cable", productId: "p22" },
  );
  const plan = guitarDisplay(s);
  assert.deepEqual(
    plan.wings
      .flat()
      .filter(Boolean)
      .map((i) => i!.id),
    ["starter"],
  );
});
