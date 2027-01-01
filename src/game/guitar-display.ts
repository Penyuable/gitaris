import { displayLayout, premises, tier } from "./business";
import type { State } from "./engine";

/** Each purchased slot has one owner; new wings receive stock before overflow. */
export function guitarDisplay(s: State) {
  type Unit = ReturnType<typeof displayLayout>["guitars"][number];
  const base: (Unit | undefined)[] = Array(8);
  const racks: (Unit | undefined)[][] = Array.from(
    { length: tier(s, "rack") },
    () => Array(6),
  );
  // Wing slot order alternates wall, floor stand and table, twice.
  const wings: (Unit | undefined)[][] = Array.from(
    { length: premises(s).stages },
    () => Array(6),
  );
  const zones = [...wings].reverse().concat([...racks].reverse(), [base]);
  const slots: { zone: (Unit | undefined)[]; index: number }[] = [];
  for (let start = 0; start < 8; start += 3)
    for (const zone of zones)
      for (let index = start; index < Math.min(start + 3, zone.length); index++)
        slots.push({ zone, index });
  displayLayout(s).guitars.forEach((unit, i) => {
    const slot = slots[i];
    if (slot) slot.zone[slot.index] = unit;
  });
  return { base, racks, wings };
}
