import {
  baseCapacity,
  displayLayout,
  facilities,
  facilityKeys,
  tier,
  equipment,
  expansions,
  candidates,
  dailyCandidates,
  scheduledRole,
  onDutyRole,
  onDuty,
  activeFinance,
  stockCost,
  wage,
  salaryResponse,
  type SalaryTalk,
  hiringLevel,
  premises,
  type Employee,
} from "./business";
import { catalog, suppliers } from "./catalog";
import { customerComplaint } from "./customer-speech";
import {
  defaultAppearance,
  validateAppearance,
  decorations,
  type Appearance,
} from "./customization";
import { validateSkyMode } from "./night";
export const BALANCE = {
  startingCash: 25000000,
  daySeconds: 1200,
  gameMinutesPerSecond: 1.2,
  ...baseCapacity,
  xpPerLevel: 150,
  morningMinute: 480,
  closingMinute: 1260,
};
export const QC_SECONDS = 10;
export interface QCJob {
  itemId: string;
  remaining: number;
  workerId?: string;
}
export type Location = "QC" | "Gudang" | "Display" | "Rusak" | "Online";
export interface Item {
  fixture?: "table" | "cabinet";
  listing?: { due: number; bid?: number };
  used?: boolean;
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
  saving?: number;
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
  itemId?: string;
  speech?: string;
  leaveAt?: number;
  aisle?: number;
  id: string;
  name: string;
  type: string;
  budget: number;
  state: "Browse" | "Negotiate" | "Leave";
  arrived: number;
  patience: number;
  productId?: string;
  offer?: number;
  seller?: { ask: number; rounds: number; bid?: number; agreed?: boolean };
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
  qcJob?: QCJob;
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
  employees: Employee[];
  salaryTalks?: Partial<Record<Employee["id"], SalaryTalk>>;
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
    employees: [],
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
    employees: state.employees ?? [],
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
function checkCapacity(s: State) {
  if (
    s.inventory.length +
      s.orders.filter((o) => o.status !== "Diterima").length >=
    premises(s).warehouse
  )
    throw Error("Gudang penuh.");
}
function completeSale(s: State, i: Item, price: number, buyer: string) {
  const p = catalog.find((p) => p.id === i.productId)!;
  s.cash += price;
  s.inventory = s.inventory.filter((x) => x.id !== i.id);
  record(s, `Penjualan ${p.name} · ${buyer}`, price, "sale", pricing(i).total);
  s.sales++;
  s.xp += 50;
  s.reputation = Math.min(100, s.reputation + 4);
  s.tutorial = 5;
  note(s, `Terjual! ${p.name} · ${money(price)}. +50 XP`);
}
function receive(s: State, o: Order) {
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
}
function inspect(s: State, i: Item) {
  i.checked = true;
  i.condition = i.defective ? "Minor Defect" : "Excellent";
  i.location = "Gudang";
  s.xp += 15;
  s.tutorial = Math.max(s.tutorial, 3);
  note(
    s,
    i.defective && i.used
      ? "QC: barang bekas perlu diperbaiki."
      : i.defective
        ? "QC: cacat ringan. Perbaiki atau retur sebelum dipajang."
        : "QC selesai. Kondisi Excellent!",
  );
}
function startQC(s: State, item: Item, workerId?: string) {
  if (s.qcJob)
    throw Error("Meja QC sedang digunakan. Tunggu pemeriksaan selesai.");
  s.qcJob = {
    itemId: item.id,
    remaining: QC_SECONDS,
    ...(workerId ? { workerId } : {}),
  };
  const product = catalog.find((p) => p.id === item.productId)!;
  note(s, `QC ${product.name} dimulai. Tunggu ${QC_SECONDS} detik bermain.`);
}
function advanceQC(s: State, seconds: number) {
  const job = s.qcJob;
  if (!job) return;
  const item = s.inventory.find(
    (i) => i.id === job.itemId && i.location === "QC" && !i.checked,
  );
  if (!item || (job.workerId && !onDuty(s, job.workerId))) {
    delete s.qcJob;
    return;
  }
  job.remaining = Math.max(0, job.remaining - seconds);
  if (job.remaining <= 0.000001) {
    inspect(s, item);
    delete s.qcJob;
  }
}
function offer(c: Customer, i: Item) {
  c.itemId = i.id;
  c.productId = i.productId;
  c.state = "Negotiate";
  c.offer = Math.min(
    c.budget,
    Math.round((i.price * (c.type === "Pemburu diskon" ? 0.9 : 0.96)) / 1000) *
      1000,
  );
}
function retailStock(s: State) {
  return s.inventory.filter(
    (i) => i.location === "Display" && i.checked && !i.defective && !i.listing,
  );
}
function buyerItem(s: State, c: Customer) {
  return retailStock(s).find((i) =>
    c.itemId
      ? i.id === c.itemId
      : c.productId
        ? i.productId === c.productId
        : true,
  );
}
function leaveBuyer(
  s: State,
  c: Customer,
  reason: "empty" | "unavailable" | "budget",
) {
  c.state = "Leave";
  c.speech = customerComplaint(
    reason,
    rng(s),
    catalog.find((p) => p.id === c.productId)?.name,
  );
  c.leaveAt = s.minute + 8;
  delete c.offer;
  note(s, `${c.name}: ${c.speech}`);
}
function checkBuyer(s: State, c: Customer) {
  if (c.seller || c.state === "Leave") return false;
  const item = buyerItem(s, c);
  if (!item) {
    leaveBuyer(s, c, retailStock(s).length ? "unavailable" : "empty");
    return false;
  }
  const product = catalog.find((p) => p.id === item.productId)!;
  if (
    c.state === "Browse" &&
    item.price > product.marketPrice &&
    item.price > c.budget
  ) {
    c.productId = item.productId;
    leaveBuyer(s, c, "budget");
    return false;
  }
  return true;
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
  if (s.qcJob?.workerId) delete s.qcJob;
  s.customers = [];
  s.visitors = 0;
  s.minute = (day + 1) * 1440 + BALANCE.morningMinute;
  s.nextCustomer = s.minute + 10;
  s.salaryTalks = {};
  deliverOrders(s);
  note(
    s,
    `Hari ${day + 1} selesai. Omzet ${money(revenue)}. Hari ${day + 2}, pukul 08.00 — buka toko saat siap!`,
  );
}
function startShift(s: State, e: Employee) {
  const day = Math.floor(s.minute / 1440);
  if (!s.open || !e.scheduled || e.paidDay === day) return;
  const person = candidates.find((p) => p.id === e.id)!;
  const salary = wage(e);
  if (s.cash < salary) {
    e.scheduled = false;
    note(
      s,
      `Kas kurang untuk gaji ${person.name}. Aktifkan kembali di menu Kembangkan toko.`,
    );
    return;
  }
  spend(s, salary);
  e.paidDay = day;
  record(s, `Gaji ${person.name} · ${person.role}`, -salary, "expense");
}
function openStore(s: State) {
  if (s.open) return;
  s.open = true;
  for (const e of s.employees) startShift(s, e);
  s.nextCustomer = s.minute + 10;
  note(s, "Toko dibuka. Selamat menjalankan hari baru!");
}
export function advance(s: State, minutes: number) {
  minutes = Math.max(0, Number.isFinite(minutes) ? minutes : 0);
  const qcMinutes = s.qcJob?.workerId
    ? Math.min(minutes, Math.max(0, BALANCE.closingMinute - (s.minute % 1440)))
    : minutes;
  advanceQC(s, qcMinutes / BALANCE.gameMinutesPerSecond);
  // The morning is preparation time; only opening the shop starts the clock.
  if (!s.open) return;
  s.minute += minutes;
  if (s.minute % 1440 >= BALANCE.closingMinute) {
    endDay(s);
    return;
  }
  deliverOrders(s);
  if (onDutyRole(s, "receiving")) {
    const order = s.orders.find((o) => o.status === "Tiba");
    if (order) receive(s, order);
  }
  if (!s.qcJob && onDutyRole(s, "quality")) {
    const item = s.inventory.find((i) => i.location === "QC" && !i.checked);
    const worker = candidates.find(
      (p) => p.roleKey === "quality" && onDuty(s, p.id),
    );
    if (item && worker) startQC(s, item, worker.id);
  }
  for (const item of s.inventory) {
    const listing = item.listing;
    if (!listing || listing.bid || listing.due > s.minute) continue;
    const p = catalog.find((p) => p.id === item.productId)!;
    listing.bid = Math.min(
      item.price,
      Math.round((p.marketPrice * (0.9 + rng(s) * 0.16)) / 1000) * 1000,
    );
    note(s, `Tokopaedi · Tawaran ${money(listing.bid)} untuk ${p.name}.`);
  }
  s.customers = s.customers.filter((c) => {
    if (c.state === "Leave")
      return s.minute < (c.leaveAt ?? c.arrived + c.patience);
    if (s.minute - c.arrived > c.patience) {
      note(s, `${c.name} pergi. Waktu menunggu sudah habis.`);
      return false;
    }
    return true;
  });
  const seats = 3 + premises(s).stages;
  if (s.open && s.minute >= s.nextCustomer && s.customers.length < seats) {
    const n = s.visitors++;
    const types = ["Pemula", "Pemburu diskon", "Musisi band"];
    const stock = retailStock(s);
    const buyerIndex = (n - Math.floor((n + 1) / 3)) % types.length;
    const selling = n % 3 === 1;
    const used = selling ? catalog[Math.floor(rng(s) * catalog.length)] : null;
    const productId =
      used?.id ??
      (stock.length
        ? stock[Math.floor(rng(s) * stock.length)].productId
        : undefined);
    s.customers.push({
      aisle: Array.from({ length: seats }, (_, i) => (n + i) % seats).find(
        (n) => !s.customers.some((c, i) => (c.aisle ?? i) === n),
      ),
      id: crypto.randomUUID(),
      name: ["Raka", "Nadia", "Dimas", "Alya", "Bagas", "Sinta"][n % 6],
      type: used ? "Penjual barang bekas" : types[buyerIndex],
      ...(used
        ? {
            seller: {
              ask: Math.round((used.marketPrice * 0.82) / 1000) * 1000,
              rounds: 0,
            },
          }
        : {}),
      budget: used ? 0 : [4000000, 5500000, 9000000][buyerIndex],
      state: "Browse",
      arrived: s.minute,
      patience: equipment(s).patience,
      productId,
    });
    s.nextCustomer = s.minute + ((25 + rng(s) * 20) * 3) / seats;
    note(
      s,
      used
        ? `Ada yang mau menjual ${used.name}. Yuk, nego!`
        : "Pelanggan baru sedang melihat koleksimu.",
    );
  }
  for (const customer of s.customers) checkBuyer(s, customer);
  if (onDutyRole(s, "sales")) {
    for (const c of s.customers) {
      if (c.seller || c.state !== "Browse") continue;
      const i = buyerItem(s, c);
      if (i) {
        offer(c, i);
        c.patience += 30;
      }
    }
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
      const sky =
        command.sky === undefined
          ? s.appearance.sky
          : validateSkyMode(command.sky);
      const changes = validateAppearance(
        command.name,
        command.color,
        command.style,
      );
      s.appearance = { ...s.appearance, ...changes, sky };
      if (command.logo === null) delete s.appearance.logo;
      else if (command.logo !== undefined) {
        if (
          typeof command.logo !== "string" ||
          !command.logo.startsWith("data:image/webp;base64,") ||
          command.logo.length > 400000
        )
          throw Error("Logo WebP tidak valid.");
        s.appearance.logo = command.logo;
      }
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
      checkCapacity(s);
      const cost = stockCost(
        p.purchasePrice,
        supplier.multiplier,
        activeFinance(s),
      );
      const minutes = supplier.minutes - equipment(s).faster;
      spend(s, cost + supplier.shipping);
      s.orders.push({
        id: crypto.randomUUID(),
        productId: p.id,
        supplier: supplier.name,
        saving: Math.round(p.purchasePrice * supplier.multiplier) - cost,
        cost,
        shipping: supplier.shipping,
        arrival: s.minute + minutes,
        status: "Dikirim",
        defective: rng(s) < supplier.defect,
      });
      record(s, `Pembelian ${p.name}`, -cost - supplier.shipping, "purchase");
      s.tutorial = Math.max(s.tutorial, 1);
      note(s, `${p.name} dipesan. Pengiriman ${minutes} menit game.`);
      break;
    }
    case "receive": {
      const o = s.orders.find((o) => o.id === command.id);
      if (!o || o.status !== "Tiba")
        throw Error("Paket belum tiba atau sudah diterima.");
      receive(s, o);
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
      startQC(s, i);
      break;
    }
    case "repair": {
      const i = findItem(s, command.id);
      if (!i.checked || !i.defective)
        throw Error("Barang tidak membutuhkan perbaikan.");
      const cost = equipment(s).repair;
      spend(s, cost);
      i.repair += cost;
      i.defective = false;
      i.condition = "Excellent";
      record(s, "Perbaikan barang", -cost, "expense");
      break;
    }
    case "return": {
      const i = findItem(s, command.id);
      if (i.used || !i.checked || !i.defective)
        throw Error("Retur hanya untuk barang cacat yang sudah diperiksa.");
      s.cash += i.cost;
      s.inventory = s.inventory.filter((x) => x.id !== i.id);
      record(s, "Retur ke supplier", i.cost, "refund");
      break;
    }
    case "bidUsed":
    case "buyUsed": {
      const c = s.customers.find((c) => c.id === command.id);
      const seller = c?.seller;
      const p = catalog.find((p) => p.id === c?.productId);
      if (!c || !seller || !p) throw Error("Penjual sudah pergi.");
      if (command.type === "bidUsed") {
        const bid = Number(command.price);
        if (seller.agreed || seller.rounds >= 3)
          throw Error("Negosiasi selesai.");
        if (
          !Number.isSafeInteger(bid) ||
          bid < 1000 ||
          bid > seller.ask ||
          bid <= (seller.bid ?? 0)
        )
          throw Error("Naikkan tawaran tanpa melebihi harga penjual.");
        seller.bid = bid;
        seller.rounds++;
        const floor = Math.round((p.marketPrice * 0.62) / 1000) * 1000;
        if (bid >= Math.max(floor, seller.ask - 0.08 * p.marketPrice)) {
          seller.ask = bid;
          seller.agreed = true;
        } else {
          seller.ask = Math.max(
            floor,
            Math.round((seller.ask + bid) / 2000) * 1000,
          );
        }
        break;
      }
      if (!seller.rounds || command.price !== seller.ask)
        throw Error("Negosiasikan dan konfirmasi harga dulu.");
      checkCapacity(s);
      spend(s, seller.ask);
      s.inventory.push({
        id: crypto.randomUUID(),
        productId: p.id,
        cost: seller.ask,
        shipping: 0,
        repair: 0,
        price: p.marketPrice,
        location: "QC",
        checked: false,
        condition: "Belum diperiksa",
        defective: rng(s) < 0.2,
        used: true,
      });
      record(
        s,
        `Barang bekas · ${p.name} dari ${c.name}`,
        -seller.ask,
        "purchase",
      );
      s.customers = s.customers.filter((x) => x.id !== c.id);
      note(s, `${p.name} dibeli dari ${c.name}. Periksa di meja QC.`);
      break;
    }
    case "listOnline":
    case "unlist":
    case "sellOnline":
    case "declineOnline": {
      const i = findItem(s, command.id);
      if (command.type === "listOnline") {
        if (!i.checked || i.defective || i.listing)
          throw Error("Pilih stok siap jual.");
        i.location = "Online";
        delete i.fixture;
        i.listing = { due: s.minute + 15 };
        note(s, "Iklan aktif di Tokopaedi.");
      } else {
        if (!i.listing) throw Error("Iklan tidak aktif.");
        if (command.type === "unlist") {
          delete i.listing;
          i.location = "Gudang";
        } else {
          const bid = i.listing.bid;
          if (!bid || command.price !== bid)
            throw Error("Tawaran sudah berubah.");
          if (command.type === "sellOnline")
            completeSale(s, i, bid, "Tokopaedi");
          else i.listing = { due: s.minute + 15 };
        }
      }
      break;
    }
    case "price": {
      const i = findItem(s, command.id);
      if (i.listing) throw Error("Tarik iklan untuk mengubah harga.");
      const price = Number(command.price);
      if (!Number.isSafeInteger(price) || price < 1000 || price > 1000000000)
        throw Error("Harga harus antara Rp1.000–Rp1 miliar.");
      i.price = price;
      break;
    }
    case "display": {
      const i = findItem(s, command.id);
      if (i.listing) throw Error("Tarik iklan terlebih dahulu.");
      if (!i.checked || i.defective)
        throw Error("Selesaikan QC dan perbaikan terlebih dahulu.");
      if (i.location === "Display" && command.fixture === undefined) {
        i.location = "Gudang";
        delete i.fixture;
        break;
      }
      const layout = displayLayout(s);
      const product = catalog.find((p) => p.id === i.productId)!;
      if (product.category === "Efek") {
        const capacity = equipment(s);
        const owned = capacity.cabinet > 0;
        const target =
          command.fixture ??
          (owned && layout.table.length >= capacity.table
            ? "cabinet"
            : "table");
        if (target !== "cabinet" && target !== "table")
          throw Error("Tempat pajang tidak tersedia.");
        if (target === "cabinet" && !owned)
          throw Error("Beli lemari pedal di menu Upgrade.");
        const limit = capacity[target];
        if (layout[target].filter((x) => x.id !== i.id).length >= limit)
          throw Error(
            target === "cabinet"
              ? "Lemari pedal penuh."
              : owned
                ? "Meja pedal penuh."
                : "Meja penuh. Beli lemari pedal di menu Upgrade.",
          );
        i.fixture = target;
      } else {
        if (command.fixture !== undefined)
          throw Error("Tempat ini khusus pedal.");
        if (
          layout.guitars.length + layout.accessories.length >=
          premises(s).display
        )
          throw Error("Rak penuh. Tambah rak di menu upgrade.");
      }
      i.location = "Display";
      s.tutorial = Math.max(s.tutorial, 4);
      note(s, "Produk dipajang. Pelanggan sekarang bisa melihatnya.");
      break;
    }
    case "offer": {
      const c = s.customers.find((c) => c.id === command.id);
      if (!c || c.seller || c.state === "Leave")
        throw Error("Pelanggan telah pergi.");
      if (!checkBuyer(s, c)) break;
      const i = buyerItem(s, c)!;
      offer(c, i);
      break;
    }
    case "sale": {
      const c = s.customers.find((c) => c.id === command.id);
      if (!c || c.state !== "Negotiate" || !c.offer)
        throw Error("Belum ada tawaran aktif.");
      const i = buyerItem(s, c);
      if (!i) {
        leaveBuyer(s, c, "unavailable");
        break;
      }
      const price = command.fullPrice === true ? i.price : c.offer;
      if (price > c.budget) {
        leaveBuyer(s, c, "budget");
        break;
      }
      completeSale(s, i, price, c.name);
      s.customers = s.customers.filter((x) => x.id !== c.id);
      break;
    }
    case "reject":
      s.customers = s.customers.filter((c) => c.id !== command.id);
      note(s, "Tawaran ditolak dengan sopan.");
      break;
    case "bidSalary":
    case "hire":
    case "schedule": {
      if (level(s) < hiringLevel)
        throw Error("Rekrutmen dibuka pada level 10.");
      const person = candidates.find((p) => p.id === command.id);
      if (!person) throw Error("Karyawan tidak ditemukan.");
      const manager = scheduledRole(s, person.roleKey);
      let employee = s.employees.find((e) => e.id === person.id);
      if (
        command.type !== "schedule" &&
        !employee &&
        !dailyCandidates(s).some((p) => p.id === person.id)
      )
        throw Error(
          "Kandidat ini tidak tersedia hari ini. Periksa daftar rekrutmen terbaru.",
        );
      const talks = (s.salaryTalks ??= {});
      if (command.type === "bidSalary") {
        if (employee) throw Error("Karyawan sudah direkrut.");
        talks[person.id] = salaryResponse(
          person,
          Number(command.price),
          talks[person.id],
        );
        break;
      }
      if (command.type === "hire") {
        if (employee) throw Error("Karyawan sudah direkrut.");
        const salary = talks[person.id]?.quote ?? person.salary;
        if (command.price !== undefined && command.price !== salary)
          throw Error("Tawaran gaji berubah. Periksa kembali.");
        delete talks[person.id];
        employee = { id: person.id, scheduled: true, salary };
        s.employees.push(employee);
      } else {
        if (!employee || typeof command.active !== "boolean")
          throw Error("Jadwal tidak valid.");
        employee.scheduled = command.active;
      }
      if (employee.scheduled && manager && manager.id !== person.id)
        throw Error(
          "Liburkan " +
            manager.name +
            " sebelum menjadwalkan petugas lain pada posisi yang sama.",
        );
      if (
        employee.scheduled &&
        employee.paidDay !== Math.floor(s.minute / 1440) &&
        s.cash < wage(employee)
      )
        throw Error("Kas tidak cukup untuk membayar gaji.");
      startShift(s, employee);
      note(
        s,
        employee.scheduled
          ? `${person.name} siap bertugas sebagai ${person.role}.`
          : `${person.name} diliburkan.`,
      );
      break;
    }
    case "upgrade": {
      const next = expansions[premises(s).stages];
      if (next && next.id === command.id) {
        if (level(s) < next.level)
          throw Error(`Perlu level ${next.level} untuk ekspansi.`);
        spend(s, next.price);
        s.upgrades.push(next.id);
        record(s, next.name, -next.price, "expense");
        note(
          s,
          `Luas toko sekarang ${premises(s).area} m². Display +6, gudang +10.`,
        );
        break;
      }
      const key = facilityKeys.find(
        (k) => facilities[k].tiers[tier(s, k)]?.id === command.id,
      );
      if (!key) throw Error("Upgrade tidak tersedia.");
      const facility = facilities[key];
      const current = tier(s, key);
      const nextTier = facility.tiers[current];
      if (level(s) < nextTier.level)
        throw Error("Perlu level " + nextTier.level + " untuk upgrade.");
      if (premises(s).stages < nextTier.stage)
        throw Error("Perluas toko terlebih dahulu.");
      spend(s, nextTier.price);
      s.upgrades.push(nextTier.id);
      const name = facility.name + " · Tingkat " + (current + 1);
      record(s, name, -nextTier.price, "expense");
      note(s, name + " terpasang. " + facility.benefit + ".");
      break;
    }
    default:
      throw Error("Perintah tidak dikenal.");
  }
  if (s.qcJob?.workerId && !onDuty(s, s.qcJob.workerId)) delete s.qcJob;
  s.revision++;
  return s;
}
