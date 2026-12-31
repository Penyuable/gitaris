import type { State } from "./engine";

export const baseCapacity = { warehouseCapacity: 30, displayCapacity: 8 };
export const staff = [
  {
    id: "receiving",
    name: "Rini",
    role: "Staf gudang",
    salary: 120000,
    description: "Menerima paket yang sudah tiba dan meneruskannya ke meja QC.",
    position: [3.5, 0, 2.7],
  },
  {
    id: "quality",
    name: "Bima",
    role: "Teknisi QC",
    salary: 180000,
    description:
      "Memeriksa barang baru dan bekas. Kamu tetap menentukan perbaikan atau retur.",
    position: [4.3, 0, -1.8],
  },
  {
    id: "sales",
    name: "Tari",
    role: "Pramuniaga",
    salary: 150000,
    description:
      "Menyapa pembeli, menyiapkan tawaran dan menambah waktu tunggu 30 menit. Kamu yang menyetujui penjualan.",
    position: [-3, 0, 0.65],
  },
] as const;
export type Employee = {
  id: (typeof staff)[number]["id"];
  scheduled: boolean;
  paidDay?: number;
};
export const hiringLevel = 10;
export const expansions = [
  { id: "wing", name: "Perluasan showroom", level: 10, price: 12000000 },
  { id: "gallery", name: "Galeri tambahan", level: 12, price: 18000000 },
] as const;
export function premises(s: State) {
  const stages = expansions.filter((x) => s.upgrades.includes(x.id)).length;
  const extra = stages * 3;
  return {
    stages,
    extra,
    area: Math.round((11 + extra) * 8.8),
    warehouse: baseCapacity.warehouseCapacity + stages * 10,
    display:
      baseCapacity.displayCapacity +
      (s.upgrades.includes("rack") ? 6 : 0) +
      stages * 6,
  };
}
export function onDuty(s: State, id: Employee["id"]) {
  return (
    s.open &&
    s.employees.some(
      (e) =>
        e.id === id && e.scheduled && e.paidDay === Math.floor(s.minute / 1440),
    )
  );
}
