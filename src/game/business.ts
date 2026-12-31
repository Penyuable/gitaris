import { catalog } from "./catalog";
import type { State } from "./engine";

export const baseCapacity = { warehouseCapacity: 30, displayCapacity: 8 };
export const staff = [
  {
    id: "receiving",
    name: "Rini",
    degree: "Manajemen Logistik",
    school: "Universitas Logistik dan Bisnis Internasional",
    management: 76,
    role: "Staf gudang",
    salary: 120000,
    description: "Menerima paket yang sudah tiba dan meneruskannya ke meja QC.",
  },
  {
    id: "quality",
    name: "Bima",
    degree: "Teknik Elektro",
    school: "Institut Teknologi Sepuluh Nopember",
    management: 82,
    role: "Teknisi QC",
    salary: 180000,
    description:
      "Memeriksa barang baru dan bekas. Kamu tetap menentukan perbaikan atau retur.",
  },
  {
    id: "sales",
    name: "Tari",
    degree: "Manajemen",
    school: "Universitas Padjadjaran",
    management: 79,
    role: "Pramuniaga",
    salary: 150000,
    description:
      "Menyapa pembeli, menyiapkan tawaran dan menambah waktu tunggu 30 menit. Kamu yang menyetujui penjualan.",
  },
] as const;
export const financeCandidates = [
  {
    id: "finance-nisa",
    name: "Nisa",
    role: "Staf keuangan",
    degree: "Akuntansi",
    school: "Universitas Diponegoro",
    management: 72,
    salary: 135000,
    description: "Rekonsiliasi kas, pencatatan biaya dan pemeriksaan faktur.",
  },
  {
    id: "finance-danu",
    name: "Danu",
    role: "Analis keuangan",
    degree: "Manajemen",
    school: "Universitas Gadjah Mada",
    management: 85,
    salary: 195000,
    description:
      "Menyusun anggaran stok, membandingkan pemasok dan menilai margin.",
  },
  {
    id: "finance-maya",
    name: "Maya",
    role: "Manajer keuangan",
    degree: "Akuntansi",
    school: "Universitas Indonesia",
    management: 96,
    salary: 270000,
    description:
      "Perencanaan kas, pengendalian biaya dan negosiasi kontrak pemasok.",
  },
] as const;
export const candidates = [...staff, ...financeCandidates] as const;
export type Candidate = (typeof candidates)[number];
export type SalaryTalk = { offer: number; quote: number; round: number };
export type Employee = {
  id: Candidate["id"];
  salary?: number;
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

export const pedalCabinet = {
  id: "pedalCabinet",
  name: "Lemari pedal",
  price: 950000,
  slots: 6,
} as const;
export const pedalTableSlots = 6;

// Old saves did not record a fixture. Displayed effects default to the table.
export function displayLayout(s: State) {
  const items = s.inventory
    .filter((i) => i.location === "Display")
    .map((i) => ({
      ...i,
      product: catalog.find((p) => p.id === i.productId)!,
    }));
  const pedals = items.filter((i) => i.product.category === "Efek");
  return {
    guitars: items.filter((i) => i.product.category === "Gitar"),
    accessories: items.filter((i) => i.product.category === "Aksesori"),
    table: pedals.filter((i) => i.fixture !== "cabinet"),
    cabinet: pedals.filter((i) => i.fixture === "cabinet"),
  };
}

export function scheduledFinance(s: State) {
  return financeCandidates.find((p) =>
    s.employees.some((e) => e.id === p.id && e.scheduled),
  );
}
export function activeFinance(s: State) {
  const p = scheduledFinance(s);
  return p && onDuty(s, p.id) ? p : undefined;
}
export function discountRate(management: number) {
  return management >= 90 ? 3 : management >= 80 ? 2 : 1;
}
export function stockCost(
  price: number,
  multiplier: number,
  manager: ReturnType<typeof activeFinance>,
) {
  const base = Math.round(price * multiplier);
  return manager
    ? Math.round((base * (100 - discountRate(manager.management))) / 100)
    : base;
}
export function wage(e: Employee) {
  return e.salary ?? candidates.find((p) => p.id === e.id)!.salary;
}
export function payroll(s: State) {
  return s.employees.reduce((sum, e) => sum + (e.scheduled ? wage(e) : 0), 0);
}
export function salaryResponse(
  person: Candidate,
  offer: number,
  previous?: SalaryTalk,
): SalaryTalk {
  const asking = previous?.quote ?? person.salary;
  if (!Number.isSafeInteger(offer) || offer <= 0 || offer > asking)
    throw Error("Masukkan tawaran positif hingga gaji yang diminta.");
  const round = (previous?.round ?? 0) + 1;
  if (round > 3 || (previous && previous.offer === previous.quote))
    throw Error("Negosiasi selesai. Gunakan gaji terakhir untuk merekrut.");
  const floor =
    Math.ceil(
      (person.salary * (0.8 + (person.management - 70) * 0.003)) / 1000,
    ) * 1000;
  const quote =
    offer >= floor
      ? offer
      : Math.max(
          floor,
          asking - Math.ceil((person.salary * 0.05) / 1000) * 1000,
          Math.ceil((asking + offer) / 2000) * 1000,
        );
  return { offer, quote, round };
}
