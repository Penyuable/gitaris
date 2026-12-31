import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInstrument } from "../src/components/Instrument";
import { catalog } from "../src/game/catalog";
import { style, pedalType } from "../src/game/instruments";
test("all catalogue instruments produce complete 3D meshes", () => {
  const guitars = new Set(),
    pedals = new Set();
  for (const p of catalog) {
    if (p.category === "Aksesori") continue;
    if (p.category === "Efek") pedals.add(pedalType(p));
    else guitars.add(style(p));
    const g = buildInstrument(p);
    g.computeBoundingSphere();
    assert.ok(g.boundingSphere!.radius > 0);
    assert.equal(g.attributes.position.count, g.attributes.color.count);
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    g.dispose();
  }
  assert.equal(pedals.size, 3);
  assert.equal(guitars.size, 7);
});
