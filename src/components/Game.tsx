"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  Guitar,
  Package,
  ShoppingBag,
  ArrowUpRight,
  ArrowRight,
  Pause,
  Play,
  Save,
  Users,
  Box,
  Truck,
  X,
  CheckCheck,
  RotateCcw,
  Search,
  Plus,
} from "lucide-react";
import { useGame, type Panel } from "@/stores/game";
import { catalog, suppliers, type Product } from "@/game/catalog";
import { money, level, pricing, type Item } from "@/game/engine";
import GameHUD, { gameShortcuts } from "./GameHUD";
import GameDialog from "./GameDialog";
import CustomizePanel from "./CustomizePanel";
import DayEndPanel from "./DayEndPanel";
const Scene = dynamic(() => import("./StoreScene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading">
      <Guitar size={40} />
      <p>Menyiapkan panggung kecilmu…</p>
    </div>
  ),
});
const goals = [
  "Beli gitar dari Tokopaedi",
  "Terima paket pengiriman",
  "Lakukan quality control",
  "Pajang gitar di toko",
  "Selesaikan penjualan pertama",
];
function ProductArt({
  product,
  small = false,
}: {
  product: Product;
  small?: boolean;
}) {
  return (
    <div
      className={`product-art ${small ? "small" : ""}`}
      style={{ "--product-color": product.color } as React.CSSProperties}
    >
      {product.category === "Gitar" ? (
        <svg viewBox="0 0 120 180" fill="none">
          <ellipse cx="61" cy="166" rx="27" ry="4" fill="#000" opacity=".06" />
          <g transform="rotate(21 60 95)">
            <path
              d="M48 102C35 95 28 108 31 118C32 126 20 137 28 150C36 165 65 169 79 155C90 144 77 133 78 121C80 107 70 99 65 104L62 114L52 113Z"
              fill="var(--product-color)"
              stroke="#444"
              strokeOpacity=".2"
            />
            <path d="M49 112Q45 133 56 146L69 140L65 111Z" fill="#f2eddd" />
            <path d="M54 49H62V127H54Z" fill="#6d513b" />
            <path d="M54 30L64 25L67 50L54 54Z" fill="#c7a16b" />
            <path
              d="M55 56H61M55 64H61M55 72H61M55 80H61M55 88H61M55 96H61M55 104H61"
              stroke="#b8ac97"
            />
            <path d="M58 35V147M60 35V147" stroke="#ddd5bd" strokeWidth=".6" />
            <path
              d="M49 145H65M50 129H65M50 117H65"
              stroke="#77786c"
              strokeWidth="4"
            />
            <circle cx="72" cy="147" r="3" fill="#e5d1a6" />
            <path
              d="M65 31H70M65 39H70M65 47H70"
              stroke="#92968a"
              strokeWidth="3"
            />
          </g>
        </svg>
      ) : product.category === "Efek" ? (
        <div className="pedal-art">
          <span>● ● ●</span>
          <strong>{product.brand}</strong>
          <i />
          <small>{product.subcategory}</small>
        </div>
      ) : (
        <Package size={small ? 30 : 58} strokeWidth={1} />
      )}
    </div>
  );
}
export default function Game() {
  const { game, panel, setPanel, load, send, error, clearError, busy } =
    useGame();
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!useGame.getState().paused && useGame.getState().game)
        void send({ type: "tick" });
    }, 1000);
    return () => clearInterval(timer);
  }, [send]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        setPanel(useGame.getState().panel ? null : "pause");
        return;
      }
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      // Within a dialog, Tab belongs to the focus trap, not the inventory shortcut.
      if (useGame.getState().panel) return;
      if (e.code === "Tab") {
        e.preventDefault();
        setPanel("inventory");
        return;
      }
      const shortcut = gameShortcuts.find((s) => s.key === e.key);
      if (shortcut) setPanel(shortcut.id);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [setPanel]);
  if (!game)
    return (
      <main className="boot">
        <div className="brand-mark">
          <Guitar />
        </div>
        <h1>
          senar<span>music store</span>
        </h1>
        <p>{error || "Menyiapkan toko musikmu…"}</p>
        {error && (
          <button className="primary" onClick={() => void load()}>
            Coba lagi
          </button>
        )}
      </main>
    );
  return (
    <main className="game-shell">
      {/* Keep all Drei Html portals inside an isolated, clipped world layer. */}
      <div
        className="game-world"
        data-obscured={panel !== null}
        inert={panel !== null}
        aria-hidden={panel !== null}
      >
        <Scene />
      </div>
      <GameHUD />
      {panel && (
        <GameDialog panel={panel}>
          <Panels key={panel} panel={panel} />
        </GameDialog>
      )}
      {error && (
        <div className="error-toast" role="alert">
          {error}
          <button onClick={clearError} aria-label="Tutup pesan error">
            <X size={16} />
          </button>
        </div>
      )}
      {busy && <div className="busy-indicator">Menyimpan perubahan…</div>}
    </main>
  );
}

function Panels({ panel }: { panel: Panel }) {
  const { game, send, setPanel, busy, quality, setQuality, load } = useGame();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [brand, setBrand] = useState("Semua");
  const [supplier, setSupplier] = useState("resmi");
  const [selected, setSelected] = useState<string | null>(null);
  const [checks, setChecks] = useState<boolean[]>(Array(6).fill(false));
  const [reset, setReset] = useState(false);
  const [filter, setFilter] = useState("Semua");
  if (!game) return null;
  if (panel === "customize") return <CustomizePanel />;
  if (panel === "dayEnd") return <DayEndPanel />;
  const filtered = catalog.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "Semua" || p.category === category) &&
      (brand === "Semua" || p.brand === brand),
  );
  if (panel === "market")
    return (
      <>
        <div className="market-banner">
          <ShoppingBag size={27} />
          <div>
            <strong>Stok baru, kemungkinan baru.</strong>
            <p>Temukan alat musik pilihan dari penjual terpercaya.</p>
          </div>
          <span>100% UANG VIRTUAL</span>
        </div>
        <div className="filter-bar">
          <label className="search-input">
            <Search size={17} />
            <input
              placeholder="Cari gitar, efek, atau merek…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {["Semua", "Gitar", "Efek", "Aksesori"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Supplier"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · ★ {s.rating}
              </option>
            ))}
          </select>
        </div>
        <div className="supplier-note">
          <Truck size={15} /> Pengiriman{" "}
          {suppliers.find((s) => s.id === supplier)!.minutes} menit game ·
          Ongkir {money(suppliers.find((s) => s.id === supplier)!.shipping)} ·{" "}
          {supplier === "resmi"
            ? "Kualitas tepercaya"
            : "Harga hemat, risiko cacat lebih tinggi"}
        </div>
        <div className="catalog-grid">
          {filtered.map((p) => {
            const s = suppliers.find((s) => s.id === supplier)!;
            return (
              <article className="product-card" key={p.id}>
                <button
                  className="art-button"
                  onClick={() => setSelected(selected === p.id ? null : p.id)}
                >
                  <ProductArt product={p} />
                  <span className="product-tag">{p.category}</span>
                </button>
                <div className="product-info">
                  <small>
                    {p.brand.toUpperCase()} · {p.subcategory}
                  </small>
                  <h3>{p.model}</h3>
                  <strong>
                    {money(Math.round(p.purchasePrice * s.multiplier))}
                  </strong>
                  <p>Harga pasar {money(p.marketPrice)}</p>
                  {selected === p.id && (
                    <div className="specs">
                      {p.description}
                      {Object.entries(p.specifications).map(([k, v]) => (
                        <p key={k}>
                          {k}: {v}
                        </p>
                      ))}
                    </div>
                  )}
                  <button
                    className="primary"
                    disabled={
                      busy ||
                      game.cash < p.purchasePrice * s.multiplier + s.shipping
                    }
                    onClick={() =>
                      void send({
                        type: "purchase",
                        productId: p.id,
                        supplierId: supplier,
                      })
                    }
                  >
                    <Plus size={15} /> Beli stok <ShoppingBag size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        {!filtered.length && <Empty text="Produk tidak ditemukan." />}
      </>
    );
  if (panel === "inventory")
    return (
      <>
        <div className="summary-strip">
          <span>{game.inventory.length} unit dalam inventori</span>
          <strong>
            Nilai modal{" "}
            {money(game.inventory.reduce((a, i) => a + pricing(i).total, 0))}
          </strong>
        </div>
        <div className="filter-bar">
          <label className="search-input">
            <Search size={16} />
            <input
              placeholder="Cari produk…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {["Semua", "Display", "Gudang", "QC"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Merek"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          >
            {["Semua", ...new Set(catalog.map((p) => p.brand))].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div className="inventory-list">
          {game.inventory
            .filter(
              (i) =>
                filtered.some((p) => p.id === i.productId) &&
                (filter === "Semua" || i.location === filter),
            )
            .map((i) => (
              <InventoryRow key={i.id} item={i} />
            ))}
          {!game.inventory.length && (
            <Empty text="Rak masih kosong. Beli stok pertamamu di Tokopaedi." />
          )}
        </div>
      </>
    );
  if (panel === "orders")
    return (
      <>
        <p className="muted">
          Pengiriman berjalan mengikuti waktu game. Satu menit game ≈ 0,83 detik
          nyata. Paket harus diterima sebelum QC.
        </p>
        {game.orders.length === 0 ? (
          <Empty text="Belum ada pesanan. Temukan stok baru di Tokopaedi." />
        ) : (
          game.orders
            .slice()
            .reverse()
            .map((o) => {
              const p = catalog.find((p) => p.id === o.productId)!;
              return (
                <div className="order-row" key={o.id}>
                  <ProductArt product={p} small />
                  <div>
                    <h3>{p.name}</h3>
                    <p>
                      {o.supplier} · {money(o.cost + o.shipping)}
                    </p>
                    <span className="status-pill">
                      {o.status === "Dikirim"
                        ? `Tiba dalam ${Math.max(0, Math.ceil(o.arrival - game.minute))} menit game`
                        : o.status}
                    </span>
                  </div>
                  {o.status === "Tiba" ? (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => void send({ type: "receive", id: o.id })}
                    >
                      Terima paket
                    </button>
                  ) : o.status === "Diterima" ? (
                    <CheckCheck size={23} />
                  ) : (
                    <Truck size={24} />
                  )}
                </div>
              );
            })
        )}
        <button className="outline-button" onClick={() => setPanel("market")}>
          <ShoppingBag size={16} /> Beli stok lagi
        </button>
      </>
    );
  if (panel === "qc") {
    const pending = game.inventory.filter((i) => !i.checked);
    const item = pending.find((i) => i.id === selected) || pending[0];
    return (
      <>
        <p className="muted">
          Kualitas baik dimulai dari pemeriksaan yang teliti. Periksa setiap
          bagian sebelum menerima produk.
        </p>
        {!item ? (
          <Empty text="Semua barang sudah diperiksa. Terima paket baru untuk memulai QC." />
        ) : (
          <>
            <select
              className="full-select"
              value={item.id}
              onChange={(e) => {
                setSelected(e.target.value);
                setChecks(Array(6).fill(false));
              }}
            >
              {pending.map((i) => (
                <option key={i.id} value={i.id}>
                  {catalog.find((p) => p.id === i.productId)!.name}
                </option>
              ))}
            </select>
            <div className="qc-layout">
              <ProductArt
                product={catalog.find((p) => p.id === item.productId)!}
              />
              <div className="qc-checks">
                {[
                  "Kondisi body & warna",
                  "Neck, fret & tuning machine",
                  "Pickup, knob & elektronik",
                  "Output jack & koneksi",
                  "Kondisi senar / kelengkapan",
                  "Model sesuai pesanan",
                ].map((s, i) => (
                  <label key={s}>
                    <input
                      type="checkbox"
                      checked={checks[i]}
                      onChange={() =>
                        setChecks(checks.map((c, j) => (j === i ? !c : c)))
                      }
                    />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </div>
            <button
              className="primary"
              disabled={busy || !checks.every(Boolean)}
              onClick={async () => {
                await send({ type: "qc", id: item.id, checks });
                setChecks(Array(6).fill(false));
              }}
            >
              <CheckCheck size={17} /> Selesaikan pemeriksaan · +15 XP
            </button>
          </>
        )}
        <button className="text-button" onClick={() => setPanel("inventory")}>
          Lihat hasil & atur display <ArrowRight size={15} />
        </button>
      </>
    );
  }
  if (panel === "customers")
    return (
      <>
        <p className="muted">
          Sapa pelanggan, dengarkan kebutuhannya, lalu proses tawaran di kasir.
          Barang harus ada di display.
        </p>
        {!game.customers.length ? (
          <Empty text="Belum ada pelanggan. Buka toko, pajang produk, dan tunggu sebentar." />
        ) : (
          game.customers.map((c) => {
            const p = catalog.find((p) => p.id === c.productId);
            return (
              <article className="customer-card" key={c.id}>
                <div className="customer-head">
                  <div className="avatar">{c.name[0]}</div>
                  <div>
                    <h3>{c.name}</h3>
                    <small>
                      {c.type} · Budget {money(c.budget)}
                    </small>
                  </div>
                  <span className="status-pill">
                    {Math.max(
                      0,
                      Math.ceil(c.patience - (game.minute - c.arrived)),
                    )}{" "}
                    menit
                  </span>
                </div>
                <div className="chat-bubble">
                  {c.state === "Browse"
                    ? `Halo, Kak! ${p ? `Boleh lihat ${p.name}?` : "Ada rekomendasi gitar untuk saya?"} Lagi cari yang enak buat latihan.`
                    : `Saya suka ${p?.name}. Kalau ${money(c.offer!)} boleh, Kak?`}
                </div>
                {c.state === "Browse" ? (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => void send({ type: "offer", id: c.id })}
                  >
                    Rekomendasikan & layani <ArrowRight size={15} />
                  </button>
                ) : (
                  <>
                    <div className="offer-details">
                      Tawaran <strong>{money(c.offer!)}</strong>
                      <span>Pembayaran: transfer bank virtual</span>
                    </div>
                    <div className="button-row">
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => void send({ type: "sale", id: c.id })}
                      >
                        Terima & proses kasir
                      </button>
                      <button
                        className="outline-button"
                        disabled={busy}
                        onClick={() =>
                          void send({ type: "sale", id: c.id, fullPrice: true })
                        }
                      >
                        Tawarkan harga penuh
                      </button>
                      <button
                        className="text-button"
                        onClick={() => void send({ type: "reject", id: c.id })}
                      >
                        Tolak sopan
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })
        )}
      </>
    );
  if (panel === "finance") {
    const sales = game.ledger.filter((l) => l.kind === "sale");
    const revenue = sales.reduce((a, l) => a + l.amount, 0);
    const cogs = sales.reduce((a, l) => a + l.cost, 0);
    const expenses = game.ledger
      .filter((l) => l.kind === "expense")
      .reduce((a, l) => a - l.amount, 0);
    return (
      <>
        <div className="finance-grid">
          {[
            ["Kas tersedia", game.cash],
            ["Omzet total", revenue],
            ["Harga pokok penjualan", cogs],
            ["Laba bersih", revenue - cogs - expenses],
          ].map(([name, value]) => (
            <div key={name}>
              <small>{name}</small>
              <strong>{money(Number(value))}</strong>
            </div>
          ))}
        </div>
        <h3>Arus kas · 7 hari terakhir</h3>
        <div className="chart">
          {Array.from({ length: 7 }, (_, i) => {
            const d = Math.max(0, Math.floor(game.minute / 1440) - 6) + i;
            const total = sales
              .filter((l) => Math.floor(l.minute / 1440) === d)
              .reduce((a, l) => a + l.amount, 0);
            return (
              <div key={i} title={money(total)}>
                <span>{total ? money(total) : "—"}</span>
                <i
                  style={{
                    height: Math.max(3, (total / Math.max(1, revenue)) * 120),
                  }}
                />
                <small>Hari {d + 1}</small>
              </div>
            );
          })}
        </div>
        <div className="filter-bar">
          <h3>Riwayat transaksi</h3>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {["Semua", "sale", "purchase", "expense", "refund"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        {game.ledger
          .filter((l) => filter === "Semua" || l.kind === filter)
          .map((l) => (
            <div className="ledger-row" key={l.id}>
              <div>
                <strong>{l.label}</strong>
                <small>
                  Hari {Math.floor(l.minute / 1440) + 1} ·{" "}
                  {String(Math.floor((l.minute % 1440) / 60)).padStart(2, "0")}.
                  {String(Math.floor(l.minute % 60)).padStart(2, "0")}
                </small>
              </div>
              <span className={l.amount >= 0 ? "green-text" : "expense"}>
                {l.amount >= 0 ? "+" : ""}
                {money(l.amount)}
              </span>
            </div>
          ))}
        {!game.ledger.length && (
          <Empty text="Belum ada transaksi. Perjalanan bisnismu dimulai di sini." />
        )}
      </>
    );
  }
  if (panel === "upgrades")
    return (
      <>
        <p className="muted">Level membuka kesempatan. Saldo mewujudkannya.</p>
        <div className="upgrade-card">
          <Package size={32} />
          <div>
            <h3>Rak gitar tambahan</h3>
            <p>Tambah 6 slot display dan rak baru di dalam toko.</p>
            <small>Level 2 · {money(1500000)}</small>
          </div>
          <button
            className="primary"
            disabled={busy || level(game) < 2 || game.upgrades.includes("rack")}
            onClick={() => void send({ type: "upgrade", id: "rack" })}
          >
            {game.upgrades.includes("rack")
              ? "Terpasang"
              : level(game) < 2
                ? "Level 2"
                : "Pasang rak"}
          </button>
        </div>
        <div className="future-feature">
          <Users size={25} />
          <div>
            <h3>Tim impianmu</h3>
            <p>
              Rekrutmen karyawan direncanakan untuk fase ekspansi, mulai level
              5.
            </p>
          </div>
          <span className="status-pill">Segera hadir</span>
        </div>
      </>
    );
  if (panel === "help")
    return (
      <>
        <p>
          Selamat datang di <b>Senar Music Store</b>. Modal awalmu Rp25.000.000,
          dua instrumen awal, dan kesempatan untuk membangun toko sendiri.
        </p>
        <ol className="guide-list">
          {goals.map((g, i) => (
            <li key={g}>
              <b>{g}</b>
              <p>
                {
                  [
                    "Buka komputer toko atau menu Tokopaedi. Pilih produk dan penjual, lalu beli stok.",
                    "Pesanan memerlukan waktu game. Buka Pengiriman dan klik Terima paket saat tiba.",
                    "Buka Quality control dan centang keenam pemeriksaan. Perbaiki atau retur barang cacat di Inventori.",
                    "Atur harga jual di Inventori, simpan harganya, lalu klik Pajang. Pelanggan hanya melihat stok display.",
                    "Buka Pelanggan, rekomendasikan produk, dan tanggapi tawaran. Keputusan bergantung pada harga, budget, dan reputasi.",
                  ][i]
                }
              </p>
            </li>
          ))}
        </ol>
        <p className="muted">
          WASD bergerak · Shift berlari · E interaksi · Drag mouse memutar
          kamera · Scroll zoom · Tab inventori · Esc pause. Waktu hanya berjalan
          saat game terbuka, dan berhenti di menu pause.
        </p>
      </>
    );
  if (panel === "pause")
    return (
      <>
        <div className="pause-banner">
          <Pause size={30} />
          <h3>Tokomu menunggu.</h3>
          <p>Waktu game berhenti selama menu ini terbuka.</p>
        </div>
        <label className="setting-row">
          Kualitas grafis
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as typeof quality)}
          >
            {["Rendah", "Sedang", "Tinggi"].map((q) => (
              <option key={q}>{q}</option>
            ))}
          </select>
        </label>
        <div className="setting-row">
          <span>Audio</span>
          <span className="muted">Senyap · aset audio belum ditambahkan</span>
        </div>
        <div className="button-row">
          <button className="primary" onClick={() => setPanel(null)}>
            <Play size={16} /> Lanjut bermain
          </button>
          <button
            className="outline-button"
            onClick={async () => {
              await load();
              setPanel(null);
            }}
          >
            <Save size={16} /> Simpan & lanjut
          </button>
        </div>
        <hr />
        <button className="danger-button" onClick={() => setReset(!reset)}>
          <RotateCcw size={15} /> Mulai permainan baru
        </button>
        {reset && (
          <div className="reset-confirm">
            <p>
              Hapus progres toko ini dan mulai kembali dengan Rp25.000.000?
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <button
              className="danger-button"
              onClick={async () => {
                await send({ type: "new" });
                setPanel(null);
              }}
            >
              Ya, mulai dari awal
            </button>
            <button className="text-button" onClick={() => setReset(false)}>
              Batal
            </button>
          </div>
        )}
      </>
    );
  return null;
}
function InventoryRow({ item }: { item: Item }) {
  const { send, busy } = useGame();
  const [price, setPrice] = useState(item.price.toString());
  const p = catalog.find((p) => p.id === item.productId)!;
  const economics = pricing({ ...item, price: Number(price) || 0 });
  return (
    <article className="inventory-row">
      <div className="inventory-top">
        <ProductArt product={p} small />
        <div>
          <h3>{p.name}</h3>
          <p>
            {item.condition} · <b>{item.location}</b>
          </p>
          <small>
            Modal {money(economics.total)} · Pasar {money(p.marketPrice)}
          </small>
        </div>
        <span className="status-pill">
          {item.checked ? "QC ✓" : "Perlu QC"}
        </span>
      </div>
      <div className="price-controls">
        <label>
          Harga jual
          <input
            type="number"
            min={1000}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <button
          className="outline-button"
          disabled={
            busy || !Number.isSafeInteger(Number(price)) || Number(price) < 1000
          }
          onClick={() =>
            void send({ type: "price", id: item.id, price: Number(price) })
          }
        >
          Simpan harga
        </button>
        <div>
          <small>Estimasi laba</small>
          <strong className={economics.profit >= 0 ? "green-text" : "expense"}>
            {money(economics.profit)}
          </strong>
          <small>
            Margin{" "}
            {Number.isFinite(economics.margin)
              ? economics.margin.toFixed(1)
              : "0"}
            % · Markup {economics.markup.toFixed(1)}%
          </small>
        </div>
      </div>
      <div className="button-row">
        {!item.checked ? (
          <button
            className="primary"
            onClick={() => useGame.getState().setPanel("qc")}
          >
            Periksa di QC
          </button>
        ) : item.defective ? (
          <>
            <button
              className="primary"
              disabled={busy}
              onClick={() => void send({ type: "repair", id: item.id })}
            >
              Perbaiki · Rp150.000
            </button>
            <button
              className="outline-button"
              disabled={busy}
              onClick={() => void send({ type: "return", id: item.id })}
            >
              Retur ke supplier
            </button>
          </>
        ) : (
          <button
            className={
              item.location === "Display" ? "outline-button" : "primary"
            }
            disabled={busy}
            onClick={() => void send({ type: "display", id: item.id })}
          >
            {item.location === "Display"
              ? "Pindah ke gudang"
              : "Pajang di toko"}{" "}
            <ArrowUpRight size={14} />
          </button>
        )}
        <span className="muted">
          Minat pelanggan:{" "}
          {Number(price) > p.marketPrice * 1.3
            ? "Rendah"
            : Number(price) > p.marketPrice
              ? "Sedang"
              : "Tinggi"}
        </span>
      </div>
    </article>
  );
}
function Empty({ text }: { text: string }) {
  return (
    <div className="empty-state">
      <Box size={36} strokeWidth={1.2} />
      <p>{text}</p>
    </div>
  );
}
