import { catalog } from "./catalog";
import type { State } from "./engine";

export const baseCapacity = { warehouseCapacity: 30, displayCapacity: 8 };
export type StaffRole = "receiving" | "quality" | "sales" | "finance";
export interface Candidate {
  id: string;
  name: string;
  roleKey: StaffRole;
  degree: string;
  school: string;
  management: number;
  role: string;
  salary: number;
  description: string;
  experience?: number;
}
export const staff = [
  {
    id: "receiving",
    roleKey: "receiving",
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
    roleKey: "quality",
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
    roleKey: "sales",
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
    roleKey: "finance",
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
    roleKey: "finance",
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
    roleKey: "finance",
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
const moreNames: Record<StaffRole, string[]> = {
  receiving: ["Adi", "Sari", "Fajar", "Putri", "Tegar", "Laras", "Dewi"],
  quality: ["Arga", "Intan", "Rizky", "Mira", "Yoga", "Nanda", "Wulan"],
  sales: ["Raka", "Alya", "Dimas", "Sinta", "Bagas", "Citra", "Reza"],
  finance: ["Gita", "Adit", "Nabila", "Farhan", "Diana"],
};
const extraCandidates: Candidate[] = Object.entries(moreNames).flatMap(
  ([key, names], roleIndex) => {
    const role = key as StaffRole;
    const base =
      role === "finance"
        ? financeCandidates[0]
        : staff.find((p) => p.roleKey === role)!;
    return names.map((name, i) => {
      const management = 65 + ((i * 7 + roleIndex * 5) % 31);
      return {
        ...base,
        id: `${role}-${name.toLowerCase()}`,
        name,
        roleKey: role,
        management,
        experience: 1 + Math.floor((management - 60) / 6),
        salary:
          Math.round(
            (90000 +
              management * 1000 +
              (role === "quality" ? 25000 : role === "finance" ? 15000 : 0)) /
              5000,
          ) * 5000,
      };
    });
  },
);
export const candidates: readonly Candidate[] = [
  ...staff,
  ...financeCandidates,
  ...extraCandidates,
];
export const staffRoles: readonly StaffRole[] = [
  "receiving",
  "quality",
  "sales",
  "finance",
];
export function dailyCandidates(s: State): Candidate[] {
  const day = Math.floor(s.minute / 1440);
  return staffRoles.flatMap((role) => {
    const pool = candidates.filter((p) => p.roleKey === role);
    const offset = (day * 3) % pool.length;
    return [...pool.slice(offset), ...pool.slice(0, offset)]
      .filter((p) => !s.employees.some((e) => e.id === p.id))
      .slice(0, 3);
  });
}
export type SalaryTalk = { offer: number; quote: number; round: number };
export type Employee = {
  id: Candidate["id"];
  salary?: number;
  scheduled: boolean;
  paidDay?: number;
};
export const hiringLevel = 10;
export const expansions = [
  {
    id: "wing",
    name: "Perluasan showroom",
    level: 10,
    price: 12000000,
    extra: 3,
    front: 0,
  },
  {
    id: "gallery",
    name: "Galeri tambahan",
    level: 12,
    price: 18000000,
    extra: 6,
    front: 0,
  },
  {
    id: "studio",
    name: "Ruang demo",
    level: 15,
    price: 24000000,
    extra: 6,
    front: 3,
  },
  {
    id: "hall",
    name: "Aula instrumen",
    level: 18,
    price: 32000000,
    extra: 6,
    front: 6,
  },
  {
    id: "flagship",
    name: "Showroom utama",
    level: 22,
    price: 42000000,
    extra: 9,
    front: 6,
  },
] as const;
export const pedalCabinet = {
  id: "pedalCabinet",
  name: "Lemari pedal",
  price: 950000,
  slots: 6,
} as const;
export const pedalTableSlots = 6;

type Tier = { id: string; level: number; price: number; stage: number };
function tiers(id: string, values: [number, number, number?][]): Tier[] {
  return values.map(([level, price, stage = 0], i) => ({
    id: i === 0 ? id : id + (i + 1),
    level,
    price,
    stage,
  }));
}
export const facilities = {
  rack: {
    name: "Rak gitar",
    benefit: "+6 slot pajang",
    tiers: tiers("rack", [
      [2, 1500000],
      [15, 3000000, 3],
      [18, 4800000, 4],
    ]),
  },
  cabinet: {
    name: pedalCabinet.name,
    benefit: "+6 slot lemari kaca",
    tiers: tiers(pedalCabinet.id, [
      [1, pedalCabinet.price],
      [10, 1650000, 1],
      [12, 2400000, 2],
    ]),
  },
  table: {
    name: "Meja pedal",
    benefit: "+3 slot di atas meja",
    tiers: tiers("table", [
      [3, 650000],
      [7, 1250000],
    ]),
  },
  storage: {
    name: "Gudang",
    benefit: "+10 unit kapasitas stok",
    tiers: tiers("storage", [
      [3, 1800000],
      [8, 3500000],
      [14, 5500000],
    ]),
  },
  qc: {
    name: "Bengkel QC",
    benefit: "Biaya perbaikan turun Rp25.000 per unit",
    tiers: tiers("workshop", [
      [4, 850000],
      [8, 1450000],
      [13, 2150000],
    ]),
  },
  shipping: {
    name: "Pengiriman",
    benefit: "Pesanan baru tiba 5 menit lebih cepat",
    tiers: tiers("shipping", [
      [4, 1200000],
      [9, 2400000],
      [15, 3800000],
    ]),
  },
  cashier: {
    name: "Kasir",
    benefit: "Pelanggan baru mau menunggu 15 menit lebih lama",
    tiers: tiers("cashier", [
      [2, 750000],
      [6, 1500000],
      [11, 2750000],
    ]),
  },
};
export type Facility = keyof typeof facilities;
export const facilityKeys = Object.keys(facilities) as Facility[];
export function tier(s: State, key: Facility) {
  return facilities[key].tiers.filter((t) => s.upgrades.includes(t.id)).length;
}
export function equipment(s: State) {
  return {
    table: pedalTableSlots + 3 * tier(s, "table"),
    cabinet: pedalCabinet.slots * tier(s, "cabinet"),
    repair: 150000 - 25000 * tier(s, "qc"),
    faster: 5 * tier(s, "shipping"),
    patience: 95 + 15 * tier(s, "cashier"),
  };
}
export function floorSize(stages: number) {
  const plan = expansions[stages - 1];
  const extra = plan?.extra ?? 0,
    front = plan?.front ?? 0;
  return { extra, front, area: Math.round((11 + extra) * (8.8 + front)) };
}
export function premises(s: State) {
  const stages = expansions.filter((x) => s.upgrades.includes(x.id)).length;
  const { extra, area } = floorSize(stages);
  return {
    stages,
    extra,
    area,
    warehouse:
      baseCapacity.warehouseCapacity + stages * 10 + tier(s, "storage") * 10,
    display: baseCapacity.displayCapacity + tier(s, "rack") * 6 + stages * 6,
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
export function scheduledRole(s: State, role: StaffRole) {
  return candidates.find(
    (p) =>
      p.roleKey === role &&
      s.employees.some((e) => e.id === p.id && e.scheduled),
  );
}
export function onDutyRole(s: State, role: StaffRole) {
  return candidates.some((p) => p.roleKey === role && onDuty(s, p.id));
}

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
  return scheduledRole(s, "finance");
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
