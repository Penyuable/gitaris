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
  Users,
  Box,
  Truck,
  X,
  CheckCheck,
  RotateCcw,
  Search,
  Plus,
  ChevronDown,
} from "lucide-react";
import {
  payroll,
  activeFinance,
  discountRate,
  stockCost,
  displayLayout,
  pedalCabinet,
  pedalTableSlots,
  expansions,
  hiringLevel,
  premises,
} from "@/game/business";
import { useGame, type Panel } from "@/stores/game";
import { catalog, suppliers, type Product } from "@/game/catalog";
import { money, level, pricing, type Item, type Customer } from "@/game/engine";
import DeviceLink from "./DeviceLink";
import { useMobile } from "./useMobile";
import GameHUD, { gameShortcuts, MobileMenu } from "./GameHUD";
import GameDialog from "./GameDialog";
import CustomizePanel from "./CustomizePanel";
import TeamPanel from "./TeamPanel";
import DayEndPanel from "./DayEndPanel";
import { pedalType } from "@/game/instruments";
const Preview = dynamic(() => import("./Preview"), { ssr: false });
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
        <img className="guitar-art" alt={product.name} src={product.image} />
      ) : product.category === "Efek" ? (
        <svg viewBox="-70 -85 140 170">
          <g transform="rotate(-12)">
            <rect x="-34" y="-48" width="68" height="109" rx="6" fill="#0006" />
            <rect
              x="-34"
              y="-54"
              width="68"
              height="109"
              rx="6"
              fill={product.color}
            />
            <rect
              x="-29"
              y="-49"
              width="58"
              height="26"
              rx="3"
              fill="#292934"
            />
            {[-18, 0, 18].map((x) => (
              <circle
                key={x}
                cx={x}
                cy="-36"
                r="6"
                fill="#141419"
                stroke="#ccc"
              />
            ))}
            <text
              textAnchor="middle"
              y="-7"
              fontSize="8"
              fontWeight="bold"
              fill="white"
            >
              {product.brand}
            </text>
            {pedalType(product) === "treadle" ? (
              <rect
                x="-27"
                y="2"
                width="54"
                height="45"
                rx="3"
                fill="#2c292c"
              />
            ) : (
              (pedalType(product) === "board" ? [-19, 0, 19] : [0]).map((x) => (
                <circle
                  key={x}
                  cx={x}
                  cy="28"
                  r="7"
                  stroke="#373439"
                  strokeWidth="3"
                  fill="#eee"
                />
              ))
            )}
          </g>
        </svg>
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
    try {
      useGame.setState({ bloom: localStorage.getItem("senar.bloom") === "1" });
    } catch {
      /* Keep the default on restricted browsers. */
    }
    void load();
    const refresh = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [load]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (
        !document.hidden &&
        !useGame.getState().paused &&
        useGame.getState().game
      )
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
      {/* Keep projected labels inside the clipped world layer. */}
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
  const mobile = useMobile();
  const linked = useGame((s) => s.linked);
  const { game, send, setPanel, busy, quality, setQuality, bloom, setBloom } =
    useGame();
  const [selling, setSelling] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [brand, setBrand] = useState("Semua");
  const [supplier, setSupplier] = useState("resmi");
  const [selected, setSelected] = useState<string | null>(null);
  const [checks, setChecks] = useState<boolean[]>(Array(6).fill(false));
  const [reset, setReset] = useState(false);
  const [filter, setFilter] = useState("Semua");
  if (!game) return null;
  if (panel === "more") return <MobileMenu />;
  if (panel === "customize") return <CustomizePanel />;
  if (panel === "team") return <TeamPanel />;
  const manager = activeFinance(game);
  if (panel === "dayEnd") return <DayEndPanel />;
  const filtered = catalog.filter(
    (p) =>
      (p.name + " " + p.subcategory)
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (category === "Semua" || p.category === category) &&
      (brand === "Semua" || p.brand === brand),
  );
  if (panel === "market")
    return (
      <>
        <div className="button-row market-tabs">
          <button
            className={selling ? "outline-button" : "primary"}
            onClick={() => setSelling(false)}
          >
            Beli stok
          </button>
          <button
            className={selling ? "primary" : "outline-button"}
            onClick={() => setSelling(true)}
          >
            Jual online · {game.inventory.filter((i) => i.listing).length} aktif
          </button>
        </div>
        {selling ? (
          <>
            <p className="muted">
              Simpan harga jual lalu pasang iklan. Barang akan keluar dari
              display. Tawaran masuk setelah 15 menit game saat toko buka.
            </p>
            <div className="inventory-list">
              {game.inventory
                .filter((i) => i.checked && !i.defective)
                .sort((a, b) => Number(!!b.listing) - Number(!!a.listing))
                .map((i) => (
                  <InventoryRow key={i.id} item={i} online />
                ))}
              {!game.inventory.some((i) => i.checked && !i.defective) && (
                <Empty text="Belum ada stok siap jual. Selesaikan QC dan perbaikan." />
              )}
            </div>
          </>
        ) : (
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
                aria-label="Kategori"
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
              {manager && (
                <b>
                  {manager.name} · Diskon stok{" "}
                  {discountRate(manager.management)}%{" "}
                </b>
              )}
              <Truck size={15} /> Pengiriman{" "}
              {suppliers.find((s) => s.id === supplier)!.minutes} menit game ·
              Ongkir {money(suppliers.find((s) => s.id === supplier)!.shipping)}{" "}
              ·{" "}
              {supplier === "resmi"
                ? "Kualitas tepercaya"
                : "Harga hemat, risiko cacat lebih tinggi"}
            </div>
            <div className="catalog-grid">
              {filtered.map((p) => {
                const s = suppliers.find((s) => s.id === supplier)!;
                const cost = stockCost(p.purchasePrice, s.multiplier, manager);
                return (
                  <article className="product-card" key={p.id}>
                    {mobile ? (
                      <button
                        className="item-summary"
                        aria-expanded={selected === p.id}
                        onClick={() =>
                          setSelected(selected === p.id ? null : p.id)
                        }
                      >
                        <ProductArt product={p} small />
                        <span>
                          <small>
                            {p.subcategory}
                            {p.category !== "Aksesori" && " · 3D"}
                          </small>
                          <strong>{p.name}</strong>
                          <b>{money(cost)}</b>
                        </span>
                        <ChevronDown size={19} />
                      </button>
                    ) : (
                      <button
                        className="art-button"
                        onClick={() =>
                          setSelected(selected === p.id ? null : p.id)
                        }
                      >
                        <ProductArt product={p} />
                        <span className="product-tag">
                          {p.category}
                          {p.category !== "Aksesori" ? " · Lihat 3D" : ""}
                        </span>
                      </button>
                    )}
                    {(!mobile || selected === p.id) && (
                      <div className="product-info">
                        {!mobile && (
                          <>
                            <small>
                              {p.brand.toUpperCase()} · {p.subcategory}
                            </small>
                            <h3>{p.model}</h3>
                            <strong>{money(cost)}</strong>
                          </>
                        )}
                        <p>Harga pasar {money(p.marketPrice)}</p>
                        {selected === p.id && p.category !== "Aksesori" && (
                          <>
                            <Preview product={p} />
                            <small>
                              Geser untuk memutar · Cubit untuk zoom
                            </small>
                          </>
                        )}
                        {selected === p.id && (
                          <div className="specs">
                            {!mobile && p.description}
                            {Object.entries(p.specifications).map(([k, v]) => (
                              <p key={k}>
                                {k}: {v}
                              </p>
                            ))}
                          </div>
                        )}
                        <button
                          className="primary"
                          disabled={busy || game.cash < cost + s.shipping}
                          onClick={() =>
                            void send({
                              type: "purchase",
                              productId: p.id,
                              supplierId: supplier,
                            })
                          }
                        >
                          {mobile ? (
                            game.cash < cost + s.shipping ? (
                              "Kas tidak cukup"
                            ) : (
                              "Beli + ongkir · " + money(cost + s.shipping)
                            )
                          ) : (
                            <>
                              <Plus size={15} /> Beli stok{" "}
                              <ShoppingBag size={14} />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            {!filtered.length && <Empty text="Produk tidak ditemukan." />}
          </>
        )}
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
          <select
            aria-label="Lokasi stok"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["Semua", "Display", "Gudang", "QC", "Online"].map((x) => (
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
    const category = catalog.find((p) => p.id === item?.productId)?.category;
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
                {(category === "Efek"
                  ? [
                      "Casing & cat",
                      "Knob & indikator",
                      "Footswitch",
                      "Jack input & output",
                      "Daya & sinyal",
                      "Model & kelengkapan",
                    ]
                  : category === "Aksesori"
                    ? [
                        "Kondisi fisik",
                        "Bahan",
                        "Fungsi",
                        "Ukuran",
                        "Kelengkapan",
                        "Model produk",
                      ]
                    : [
                        "Kondisi body & warna",
                        "Neck, fret & tuning machine",
                        "Pickup, knob & elektronik",
                        "Output jack & koneksi",
                        "Kondisi senar / kelengkapan",
                        "Model sesuai pesanan",
                      ]
                ).map((s, i) => (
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
          Pembeli melihat display. Untuk barang bekas, ajukan tawaran dulu
          sebelum membeli.
        </p>
        {!game.customers.length ? (
          <Empty text="Belum ada pelanggan. Buka toko, pajang produk, dan tunggu sebentar." />
        ) : (
          game.customers.map((c) => {
            const p = catalog.find((p) => p.id === c.productId);
            if (c.seller && p)
              return (
                <Seller
                  key={c.id}
                  customer={c}
                  product={p}
                  minute={game.minute}
                />
              );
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
        <div className="team-summary">
          <div>
            <strong>
              {manager ? manager.name + " · " + manager.role : "Keuangan"}
            </strong>
            <p>
              {manager
                ? "Diskon stok " +
                  discountRate(manager.management) +
                  "% · Kas setelah gaji berikutnya " +
                  money(game.cash - payroll(game))
                : "Jadwalkan staf keuangan untuk mendapatkan diskon stok saat toko buka."}
            </p>
            <small>
              Hemat pembelian{" "}
              {money(game.orders.reduce((sum, o) => sum + (o.saving ?? 0), 0))}{" "}
              · Gaji tim {money(payroll(game))}/hari
            </small>
          </div>
          <button className="outline-button" onClick={() => setPanel("team")}>
            Kelola tim
          </button>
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
  if (panel === "upgrades") {
    const space = premises(game);
    const layout = displayLayout(game);
    const hasCabinet = game.upgrades.includes(pedalCabinet.id);
    return (
      <>
        <div className="summary-strip">
          <b>
            Level {level(game)} · {space.area} m²
          </b>
          <span>
            Rak {layout.guitars.length + layout.accessories.length}/
            {space.display} · Gudang{" "}
            {game.inventory.length +
              game.orders.filter((o) => o.status !== "Diterima").length}
            /{space.warehouse}
          </span>
          <strong>{money(game.cash)}</strong>
        </div>
        <div className="upgrade-card">
          <Users size={28} />
          <div>
            <h3>Tim toko · {game.employees.length} karyawan</h3>
            <p>Gaji terjadwal {money(payroll(game))}/hari</p>
            <small>
              Rekrut mulai level {hiringLevel} · Keuangan dan operasional
            </small>
          </div>
          <button className="primary" onClick={() => setPanel("team")}>
            Kelola tim
          </button>
        </div>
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

        <div className="upgrade-card">
          <Box size={32} />
          <div>
            <h3>{pedalCabinet.name}</h3>
            <p>
              Tambah {pedalCabinet.slots} slot di lemari kaca bawah meja. Pilih
              meja atau lemari di Inventori.
            </p>
            <small>
              Meja {layout.table.length}/{pedalTableSlots} ·{" "}
              {hasCabinet
                ? "Lemari " + layout.cabinet.length + "/" + pedalCabinet.slots
                : money(pedalCabinet.price)}
            </small>
          </div>
          <button
            className="primary"
            disabled={busy || hasCabinet || game.cash < pedalCabinet.price}
            onClick={() => void send({ type: "upgrade", id: pedalCabinet.id })}
          >
            {hasCabinet
              ? "Terpasang"
              : game.cash < pedalCabinet.price
                ? "Kas tidak cukup"
                : "Beli lemari"}
          </button>
        </div>
        {expansions.map((x, index) => {
          const owned = game.upgrades.includes(x.id);
          const locked = level(game) < x.level;
          return (
            <div className="upgrade-card" key={x.id}>
              <Box size={30} />
              <div>
                <h3>
                  {x.name} · {Math.round((14 + index * 3) * 8.8)} m²
                </h3>
                <p>
                  Lebar bangunan +3 m · 6 slot display baru · Kapasitas stok +10
                  unit
                </p>
                <small>
                  Level {x.level} · {money(x.price)}
                </small>
              </div>
              <button
                className="primary"
                disabled={
                  busy ||
                  owned ||
                  locked ||
                  index !== space.stages ||
                  game.cash < x.price
                }
                onClick={() => void send({ type: "upgrade", id: x.id })}
              >
                {owned
                  ? "Terpasang"
                  : locked
                    ? "Level " + x.level
                    : index !== space.stages
                      ? "Perluas dulu"
                      : game.cash < x.price
                        ? "Kas kurang"
                        : "Perluas toko"}
              </button>
            </div>
          );
        })}
      </>
    );
  }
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
        <p>
          <b>Jual online</b> · Pasang iklan dari Tokopaedi. Setelah 15 menit
          game, cek tawaran di tab Jual online.
        </p>
        <p>
          <b>Barang bekas</b> · Tawar hingga tiga kali di Pelanggan. Konfirmasi
          harga untuk membeli, lalu periksa di QC. Barang bekas tidak bisa
          diretur.
        </p>
        <p className="muted">
          {mobile
            ? "Geser joystick kiri untuk berjalan. Ketuk tombol tangan kanan untuk berinteraksi. Geser layar untuk memutar kamera, cubit untuk zoom. Ketuk barang untuk membuka detail dan aksi."
            : "WASD bergerak · Shift berlari · E interaksi · Drag mouse memutar kamera · Scroll zoom · Tab inventori · Esc pause."}{" "}
          Waktu hanya berjalan saat game terbuka, dan berhenti di menu pause.
        </p>
      </>
    );
  if (panel === "pause")
    return (
      <>
        <div className="pause-banner">
          <Pause size={30} />
          <h3>Tokomu menunggu.</h3>
          <p>Permainan dijeda di perangkat ini.</p>
        </div>
        <DeviceLink />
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
        <label className="setting-row bloom-option">
          <span>
            Bloom
            <small>Cahaya lembut di sekitar lampu dan pantulan terang</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label="Bloom"
            checked={bloom}
            onChange={(e) => setBloom(e.target.checked)}
          />
        </label>
        <div className="setting-row">
          <span>Audio</span>
          <span className="muted">Senyap · aset audio belum ditambahkan</span>
        </div>
        <div className="button-row">
          <button className="primary" onClick={() => setPanel(null)}>
            <Play size={16} /> Lanjut bermain
          </button>
          <small className="muted">Progres tersimpan otomatis.</small>
        </div>
        {!linked && (
          <>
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
        )}
      </>
    );
  return null;
}
function Seller({
  customer: c,
  product: p,
  minute,
}: {
  customer: Customer;
  product: Product;
  minute: number;
}) {
  const seller = c.seller!;
  const [bid, setBid] = useState(
    String(Math.round((p.marketPrice * 0.65) / 1000) * 1000),
  );
  const { send, busy } = useGame();
  useEffect(() => {
    if (seller.bid && seller.bid < seller.ask)
      setBid(String(Math.ceil((seller.bid + seller.ask) / 2000) * 1000));
  }, [seller.ask, seller.bid]);
  return (
    <article className="customer-card">
      <div className="customer-head">
        <ProductArt product={p} small />
        <div>
          <h3>{c.name} · Jual barang bekas</h3>
          <small>
            {p.name} · Pasar {money(p.marketPrice)}
          </small>
        </div>
        <span className="status-pill">
          {Math.ceil(c.patience - minute + c.arrived)} menit
        </span>
      </div>
      <div className="chat-bubble">
        {seller.agreed
          ? "Sepakat, Kak!"
          : seller.rounds
            ? "Saya bisa turun ke"
            : "Mau beli punya saya, Kak?"}{" "}
        <b>{money(seller.ask)}</b>
        {seller.rounds === 3 && !seller.agreed ? " harga terakhir." : ""}
      </div>
      <p className="muted">Wajib QC · Ada risiko cacat · Tidak bisa diretur</p>
      {seller.bid && <p>Tawaranmu {money(seller.bid)}</p>}
      {!seller.agreed && seller.rounds < 3 && (
        <div className="price-controls">
          <label>
            Harga tawaran (Rp)
            <input
              type="number"
              inputMode="numeric"
              value={bid}
              onChange={(e) => setBid(e.target.value)}
            />
          </label>
          <button
            className="outline-button"
            disabled={
              busy ||
              Number(bid) < 1000 ||
              Number(bid) <= (seller.bid ?? 0) ||
              Number(bid) > seller.ask
            }
            onClick={() =>
              void send({ type: "bidUsed", id: c.id, price: Number(bid) })
            }
          >
            Tawar · {3 - seller.rounds} kesempatan
          </button>
        </div>
      )}
      <div className="button-row">
        {seller.rounds > 0 && (
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              void send({ type: "buyUsed", id: c.id, price: seller.ask })
            }
          >
            Beli · {money(seller.ask)}
          </button>
        )}
        <button
          className="text-button"
          disabled={busy}
          onClick={() => void send({ type: "reject", id: c.id })}
        >
          Tolak sopan
        </button>
      </div>
    </article>
  );
}
function InventoryRow({
  item,
  online = false,
}: {
  item: Item;
  online?: boolean;
}) {
  const { send, busy, game, setPanel } = useGame();
  const [price, setPrice] = useState(item.price.toString());
  const mobile = useMobile();
  const [expanded, setExpanded] = useState(false);
  const p = catalog.find((p) => p.id === item.productId)!;
  const pedal = p.category === "Efek";
  const displayed = item.location === "Display";
  const inCabinet = displayed && item.fixture === "cabinet";
  const location =
    pedal && displayed
      ? inCabinet
        ? "Lemari pedal"
        : "Meja pedal"
      : item.location;
  const hasCabinet = game?.upgrades.includes(pedalCabinet.id);
  const economics = pricing({ ...item, price: Number(price) || 0 });
  return (
    <article className="inventory-row">
      {mobile && (
        <button
          className="item-summary"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <ProductArt product={p} small />
          <span>
            <small>
              {item.used ? "Bekas · " : ""}
              {location} ·{" "}
              {!item.checked
                ? "Perlu QC"
                : item.defective
                  ? "Perlu perbaikan"
                  : item.listing?.bid
                    ? "Tawaran masuk"
                    : item.listing
                      ? "Iklan aktif"
                      : item.condition}
            </small>
            <strong>{p.name}</strong>
            <b>
              {item.listing?.bid ? "Tawaran " : ""}
              {money(item.listing?.bid ?? item.price)}
            </b>
          </span>
          <ChevronDown size={19} />
        </button>
      )}
      {(!mobile || expanded) && (
        <>
          {mobile ? (
            <p className="item-cost">
              Modal {money(economics.total)} · Pasar {money(p.marketPrice)}
            </p>
          ) : (
            <div className="inventory-top">
              <ProductArt product={p} small />
              <div>
                <h3>{p.name}</h3>
                <p>
                  {item.used ? "Bekas · " : ""}
                  {item.condition} · <b>{location}</b>
                </p>
                <small>
                  Modal {money(economics.total)} · Pasar {money(p.marketPrice)}
                </small>
              </div>
              <span className="status-pill">
                {item.checked ? "QC ✓" : "Perlu QC"}
              </span>
            </div>
          )}
          {item.listing ? (
            <>
              <div className="offer-details">
                Iklan · {money(item.price)}
                {item.listing.bid ? (
                  <>
                    <strong>Tawaran {money(item.listing.bid)}</strong>
                    <span>
                      Laba {money(item.listing.bid - economics.total)}
                    </span>
                  </>
                ) : (
                  <span>Menunggu pembeli Tokopaedi…</span>
                )}
              </div>
              <div className="button-row">
                {item.listing.bid && (
                  <>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() =>
                        void send({
                          type: "sellOnline",
                          id: item.id,
                          price: item.listing?.bid,
                        })
                      }
                    >
                      Terima & jual
                    </button>
                    <button
                      className="outline-button"
                      disabled={busy}
                      onClick={() =>
                        void send({
                          type: "declineOnline",
                          id: item.id,
                          price: item.listing?.bid,
                        })
                      }
                    >
                      Tunggu pembeli lain
                    </button>
                  </>
                )}
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => void send({ type: "unlist", id: item.id })}
                >
                  Tarik ke gudang
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="price-controls">
                <label>
                  Harga jual
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </label>
                <button
                  className="outline-button"
                  disabled={
                    busy ||
                    !Number.isSafeInteger(Number(price)) ||
                    Number(price) < 1000
                  }
                  onClick={() =>
                    void send({
                      type: "price",
                      id: item.id,
                      price: Number(price),
                    })
                  }
                >
                  Simpan harga
                </button>
                <div>
                  <small>Estimasi laba</small>
                  <strong
                    className={economics.profit >= 0 ? "green-text" : "expense"}
                  >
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
                    {!item.used && (
                      <button
                        className="outline-button"
                        disabled={busy}
                        onClick={() =>
                          void send({ type: "return", id: item.id })
                        }
                      >
                        Retur ke supplier
                      </button>
                    )}
                  </>
                ) : online ? (
                  <button
                    className="primary"
                    disabled={busy || Number(price) !== item.price}
                    onClick={() =>
                      void send({ type: "listOnline", id: item.id })
                    }
                  >
                    {Number(price) !== item.price
                      ? "Simpan harga dulu"
                      : "Pasang iklan · " + money(item.price)}
                  </button>
                ) : pedal ? (
                  <>
                    {(!displayed || inCabinet) && (
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() =>
                          void send({
                            type: "display",
                            id: item.id,
                            fixture: "table",
                          })
                        }
                      >
                        {displayed ? "Pindah ke meja" : "Pajang di meja"}
                      </button>
                    )}
                    {!inCabinet &&
                      (hasCabinet ? (
                        <button
                          className="outline-button"
                          disabled={busy}
                          onClick={() =>
                            void send({
                              type: "display",
                              id: item.id,
                              fixture: "cabinet",
                            })
                          }
                        >
                          {displayed ? "Pindah ke lemari" : "Pajang di lemari"}
                        </button>
                      ) : (
                        <button
                          className="outline-button"
                          onClick={() => setPanel("upgrades")}
                        >
                          Lihat lemari
                        </button>
                      ))}
                    {displayed && (
                      <button
                        className="outline-button"
                        disabled={busy}
                        onClick={() =>
                          void send({ type: "display", id: item.id })
                        }
                      >
                        Pindah ke gudang
                      </button>
                    )}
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
            </>
          )}
        </>
      )}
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
