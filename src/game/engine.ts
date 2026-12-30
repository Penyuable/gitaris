import { catalog, suppliers } from "./catalog";
import {
  defaultAppearance,
  validateAppearance,
  decorations,
  type Appearance,
} from "./customization";
export const BALANCE = {
  startingCash: 25000000,
  daySeconds: 1200,
  displayCapacity: 8,
  warehouseCapacity: 30,
  xpPerLevel: 150,
  morningMinute: 480,
  closingMinute: 1260,
};
export type Location = "QC" | "Gudang" | "Display" | "Rusak";
export interface Item {
  id: string;
  productId: string;
  cost: number;
  shipping: number;
  repair: number;
  price: number;
  location: Location;
  condition: "Belum diperiksa" | "Excellent" | "Minor Defect";
  checked: boolean;
  defective: boolean;
}
export interface Order {
  id: string;
  productId: string;
  supplier: string;
  cost: number;
  shipping: number;
  arrival: number;
  status: "Dikirim" | "Tiba" | "Diterima";
  defective: boolean;
}
export interface Customer {
  id: string;
  name: string;
  type: string;
  budget: number;
  state: "Browse" | "Negotiate" | "Leave";
  arrived: number;
  patience: number;
  productId?: string;
  offer?: number;
}
export interface Ledger {
  id: string;
  minute: number;
  label: string;
  amount: number;
  cost: number;
  kind: "sale" | "purchase" | "expense" | "refund";
}
export interface State {
  version: 1;
  revision: number;
  cash: number;
  xp: number;
  reputation: number;
  minute: number;
  open: boolean;
  appearance: Appearance;
  inventory: Item[];
  orders: Order[];
  customers: Customer[];
  ledger: Ledger[];
  notifications: string[];
  upgrades: string[];
  sales: number;
  visitors: number;
  seed: number;
  nextCustomer: number;
  tutorial: number;
}
export type Command = { type: string; [key: string]: unknown };
export const level = (s: State) => 1 + Math.floor(s.xp / BALANCE.xpPerLevel);
export const money = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
export function pricing(item: Item) {
  const total = item.cost + item.shipping + item.repair;
  const profit = item.price - total;
  return {
    total,
    profit,
    markup: (profit / total) * 100,
    margin: (profit / item.price) * 100,
  };
}
export function initialState(): State {
  return {
    version: 1,
    revision: 0,
    cash: BALANCE.startingCash,
    xp: 0,
    reputation: 0,
    minute: BALANCE.morningMinute,
    open: false,
    appearance: defaultAppearance(),
    inventory: [
      {
        id: "starter",
        productId: "p6",
        cost: 2100000,
        shipping: 0,
        repair: 0,
        price: 2690000,
        location: "Display",
        condition: "Excellent",
        checked: true,
        defective: false,
      },
      {
        id: "starter2",
        productId: "p9",
        cost: 1700000,
        shipping: 0,
        repair: 0,
        price: 2190000,
        location: "Gudang",
        condition: "Excellent",
        checked: true,
        defective: false,
      },
    ],
    orders: [],
    customers: [],
    ledger: [],
    notifications: [
      "Selamat datang! Toko kecil, mimpi besar. Mulai dengan membeli gitar pertamamu.",
    ],
    upgrades: [],
    sales: 0,
    visitors: 0,
    seed: 8471,
    nextCustomer: BALANCE.morningMinute + 10,
    tutorial: 0,
  };
}
/** Add new appearance fields to existing saves without resetting their economy. */
export function migrateState(state: State): State {
  return {
    ...state,
    appearance: { ...defaultAppearance(), ...state.appearance },
  };
}
function rng(s: State) {
  s.seed = (s.seed * 1664525 + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
function note(s: State, t: string) {
  s.notifications = [t, ...s.notifications].slice(0, 12);
}
function record(
  s: State,
  label: string,
  amount: number,
  kind: Ledger["kind"],
  cost = 0,
) {
  s.ledger.unshift({
    id: crypto.randomUUID(),
    minute: s.minute,
    label,
    amount,
    cost,
    kind,
  });
}
function spend(s: State, n: number) {
  if (s.cash < n) throw Error("Saldo toko tidak cukup.");
  s.cash -= n;
}
function findItem(s: State, id: unknown) {
  const i = s.inventory.find((i) => i.id === id);
  if (!i) throw Error("Barang tidak ditemukan.");
  return i;
}
function deliverOrders(s: State) {
  s.orders.forEach((o) => {
    if (o.status === "Dikirim" && o.arrival <= s.minute) {
      o.status = "Tiba";
      note(s, "Paket tiba! Terima di area pengiriman.");
    }
  });
}
function endDay(s: State) {
  if (!s.open) return;
  const day = Math.floor(s.minute / 1440);
  const revenue = s.ledger
    .filter((l) => l.kind === "sale" && Math.floor(l.minute / 1440) === day)
    .reduce((a, l) => a + l.amount, 0);
  s.open = false;
  s.customers = [];
  s.visitors = 0;
  s.minute = (day + 1) * 1440 + BALANCE.morningMinute;
  s.nextCustomer = s.minute + 10;
  deliverOrders(s);
  note(
    s,
    `Hari ${day + 1} selesai. Omzet ${money(revenue)}. Hari ${day + 2}, pukul 08.00 — buka toko saat siap!`,
  );
}
function openStore(s: State) {
  if (s.open) return;
  s.open = true;
  s.nextCustomer = s.minute + 10;
  note(s, "Toko dibuka. Selamat menjalankan hari baru!");
}
export function advance(s: State, minutes: number) {
  // The morning is preparation time; only opening the shop starts the clock.
  if (!s.open) return;
  s.minute += minutes;
  if (s.minute % 1440 >= BALANCE.closingMinute) {
    endDay(s);
    return;
  }
  deliverOrders(s);
  s.customers = s.customers.filter((c) => {
    if (s.minute - c.arrived > c.patience) {
      note(s, `${c.name} pergi. Waktu menunggu sudah habis.`);
      return false;
    }
    return true;
  });
  if (s.open && s.minute >= s.nextCustomer && s.customers.length < 3) {
    const n = s.visitors++;
    const types = ["Pemula", "Pemburu diskon", "Musisi band"];
    const stock = s.inventory.filter((i) => i.location === "Display");
    const productId = stock.length
      ? stock[Math.floor(rng(s) * stock.length)].productId
      : undefined;
    s.customers.push({
      id: crypto.randomUUID(),
      name: ["Raka", "Nadia", "Dimas", "Alya", "Bagas", "Sinta"][n % 6],
      type: types[n % 3],
      budget: [4000000, 5500000, 9000000][n % 3],
      state: "Browse",
      arrived: s.minute,
      patience: 95,
      productId,
    });
    s.nextCustomer = s.minute + 25 + rng(s) * 20;
    note(s, "Pelanggan baru sedang melihat koleksimu.");
  }
}
export function applyCommand(previous: State, command: Command): State {
  const s = structuredClone(migrateState(previous));
  switch (command.type) {
    case "tick":
      advance(s, Math.max(0, Math.min(2, Number(command.minutes) || 0)));
      break;
    case "open":
      if (s.open) endDay(s);
      else openStore(s);
      break;
    case "openStore":
      openStore(s);
      break;
    case "closeStore":
      endDay(s);
      break;
    case "customize": {
      const changes = validateAppearance(
        command.name,
        command.color,
        command.style,
      );
      s.appearance = { ...s.appearance, ...changes };
      note(s, `Tampilan ${s.appearance.name} diperbarui.`);
      break;
    }
    case "buyDecoration": {
      const decoration = decorations.find((d) => d.id === command.id);
      if (!decoration) throw Error("Hiasan tidak tersedia.");
      if (s.appearance.ownedDecorations.includes(decoration.id))
        throw Error("Hiasan ini sudah dimiliki.");
      spend(s, decoration.price);
      s.appearance.ownedDecorations.push(decoration.id);
      s.appearance.placedDecorations.push(decoration.id);
      record(s, `Hiasan: ${decoration.name}`, -decoration.price, "expense");
      note(s, `${decoration.name} dibeli dan dipasang di toko.`);
      break;
    }
    case "toggleDecoration": {
      const id = String(command.id);
      if (
        !decorations.some((d) => d.id === id) ||
        !s.appearance.ownedDecorations.includes(id)
      )
        throw Error("Hiasan belum dimiliki.");
      s.appearance.placedDecorations = s.appearance.placedDecorations.includes(
        id,
      )
        ? s.appearance.placedDecorations.filter((x) => x !== id)
        : [...s.appearance.placedDecorations, id];
      break;
    }
    case "purchase": {
      const p = catalog.find((p) => p.id === command.productId);
      const supplier = suppliers.find((x) => x.id === command.supplierId);
      if (!p || !supplier) throw Error("Produk atau supplier tidak valid.");
      if (
        s.inventory.length +
          s.orders.filter((o) => o.status !== "Diterima").length >=
        BALANCE.warehouseCapacity
      )
        throw Error("Gudang penuh.");
      const cost = Math.round(p.purchasePrice * supplier.multiplier);
      spend(s, cost + supplier.shipping);
      s.orders.push({
        id: crypto.randomUUID(),
        productId: p.id,
        supplier: supplier.name,
        cost,
        shipping: supplier.shipping,
        arrival: s.minute + supplier.minutes,
        status: "Dikirim",
        defective: rng(s) < supplier.defect,
      });
      record(s, `Pembelian ${p.name}`, -cost - supplier.shipping, "purchase");
      s.tutorial = Math.max(s.tutorial, 1);
      note(s, `${p.name} dipesan. Pengiriman ${supplier.minutes} menit game.`);
      break;
    }
    case "receive": {
      const o = s.orders.find((o) => o.id === command.id);
      if (!o || o.status !== "Tiba")
        throw Error("Paket belum tiba atau sudah diterima.");
      o.status = "Diterima";
      const p = catalog.find((p) => p.id === o.productId)!;
      s.inventory.push({
        id: crypto.randomUUID(),
        productId: o.productId,
        cost: o.cost,
        shipping: o.shipping,
        repair: 0,
        price: p.marketPrice,
        location: "QC",
        condition: "Belum diperiksa",
        checked: false,
        defective: o.defective,
      });
      s.tutorial = Math.max(s.tutorial, 2);
      note(s, "Paket diterima. Periksa barang di meja QC.");
      break;
    }
    case "qc": {
      const i = findItem(s, command.id);
      if (i.checked || i.location !== "QC")
        throw Error("Barang ini tidak menunggu QC.");
      if (
        !Array.isArray(command.checks) ||
        command.checks.length !== 6 ||
        !command.checks.every((x) => x === true)
      )
        throw Error("Selesaikan semua pemeriksaan.");
      i.checked = true;
      i.condition = i.defective ? "Minor Defect" : "Excellent";
      i.location = "Gudang";
      s.xp += 15;
      s.tutorial = Math.max(s.tutorial, 3);
      note(
        s,
        i.defective
          ? "QC: cacat ringan. Perbaiki atau retur sebelum dipajang."
          : "QC selesai. Kondisi Excellent!",
      );
      break;
    }
    case "repair": {
      const i = findItem(s, command.id);
      if (!i.checked || !i.defective)
        throw Error("Barang tidak membutuhkan perbaikan.");
      const cost = 150000;
      spend(s, cost);
      i.repair += cost;
      i.defective = false;
      i.condition = "Excellent";
      record(s, "Perbaikan gitar", -cost, "expense");
      break;
    }
    case "return": {
      const i = findItem(s, command.id);
      if (!i.checked || !i.defective)
        throw Error("Retur hanya untuk barang cacat yang sudah diperiksa.");
      s.cash += i.cost;
      s.inventory = s.inventory.filter((x) => x.id !== i.id);
      record(s, "Retur ke supplier", i.cost, "refund");
      break;
    }
    case "price": {
      const i = findItem(s, command.id);
      const price = Number(command.price);
      if (!Number.isSafeInteger(price) || price < 1000 || price > 1000000000)
        throw Error("Harga harus antara Rp1.000–Rp1 miliar.");
      i.price = price;
      break;
    }
    case "display": {
      const i = findItem(s, command.id);
      if (!i.checked || i.defective)
        throw Error("Selesaikan QC dan perbaikan terlebih dahulu.");
      if (i.location === "Display") {
        i.location = "Gudang";
        break;
      }
      if (
        s.inventory.filter((x) => x.location === "Display").length >=
        BALANCE.displayCapacity + (s.upgrades.includes("rack") ? 6 : 0)
      )
        throw Error("Rak penuh. Tambah rak di menu upgrade.");
      i.location = "Display";
      s.tutorial = Math.max(s.tutorial, 4);
      note(s, "Produk dipajang. Pelanggan sekarang bisa melihatnya.");
      break;
    }
    case "offer": {
      const c = s.customers.find((c) => c.id === command.id);
      if (!c) throw Error("Pelanggan telah pergi.");
      const i =
        s.inventory.find(
          (i) => i.location === "Display" && i.productId === c.productId,
        ) || s.inventory.find((i) => i.location === "Display");
      if (!i) {
        note(s, `${c.name}: Belum ada barang di display, Kak.`);
        break;
      }
      c.productId = i.productId;
      c.state = "Negotiate";
      c.offer = Math.min(
        c.budget,
        Math.round(
          (i.price * (c.type === "Pemburu diskon" ? 0.9 : 0.96)) / 1000,
        ) * 1000,
      );
      break;
    }
    case "sale": {
      const c = s.customers.find((c) => c.id === command.id);
      if (!c || c.state !== "Negotiate" || !c.offer)
        throw Error("Belum ada tawaran aktif.");
      const i = s.inventory.find(
        (i) => i.productId === c.productId && i.location === "Display",
      );
      if (!i) throw Error("Produk tidak lagi tersedia.");
      const p = catalog.find((p) => p.id === i.productId)!;
      const price = command.fullPrice ? i.price : c.offer;
      const interest =
        0.35 * (price <= c.budget ? 1 : 0) +
        0.25 +
        0.15 * Math.min(1, p.marketPrice / price) +
        0.1 +
        (0.1 * s.reputation) / 100 +
        0.05;
      const succeeds =
        price <= c.budget && price <= p.marketPrice * 1.3 && rng(s) < interest;
      if (succeeds) {
        s.cash += price;
        s.inventory = s.inventory.filter((x) => x.id !== i.id);
        record(
          s,
          `Penjualan ${p.name} · ${c.name}`,
          price,
          "sale",
          pricing(i).total,
        );
        s.sales++;
        s.xp += 50;
        s.reputation = Math.min(100, s.reputation + 4);
        s.tutorial = 5;
        note(s, `Terjual! ${p.name} · ${money(price)}. +50 XP`);
      } else {
        note(s, `${c.name}: Saya pikir-pikir dulu ya, Kak. Penjualan batal.`);
      }
      s.customers = s.customers.filter((x) => x.id !== c.id);
      break;
    }
    case "reject":
      s.customers = s.customers.filter((c) => c.id !== command.id);
      note(s, "Tawaran ditolak dengan sopan.");
      break;
    case "upgrade": {
      if (command.id !== "rack" || s.upgrades.includes("rack"))
        throw Error("Upgrade tidak tersedia.");
      if (level(s) < 2) throw Error("Upgrade membutuhkan level 2.");
      spend(s, 1500000);
      s.upgrades.push("rack");
      record(s, "Rak gitar tambahan", -1500000, "expense");
      note(s, "Rak baru terpasang! Kapasitas display +6.");
      break;
    }
    default:
      throw Error("Perintah tidak dikenal.");
  }
  s.revision++;
  return s;
}
