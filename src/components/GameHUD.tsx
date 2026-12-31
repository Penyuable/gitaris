"use client";

import { useEffect, useRef, useState } from "react";
import {
  Guitar,
  Package,
  ShoppingBag,
  Truck,
  CheckCheck,
  MessageCircle,
  ChartNoAxesCombined,
  ArrowUpRight,
  Star,
  Users,
  Sun,
  Pause,
  Save,
  Maximize2,
  Minimize2,
  HelpCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Paintbrush,
  DoorOpen,
  LayoutGrid,
  ChevronRight,
} from "lucide-react";
import { useGame, type Panel } from "@/stores/game";
import { useMobile } from "./useMobile";
import { level, money } from "@/game/engine";
import { defaultAppearance } from "@/game/customization";

export const gameShortcuts: {
  id: Panel;
  label: string;
  icon: typeof Package;
  key: string;
}[] = [
  { id: "inventory", label: "Inventori", icon: Package, key: "1" },
  { id: "market", label: "Tokopaedi", icon: ShoppingBag, key: "2" },
  { id: "orders", label: "Pengiriman", icon: Truck, key: "3" },
  { id: "qc", label: "Periksa barang", icon: CheckCheck, key: "4" },
  { id: "customers", label: "Pelanggan", icon: MessageCircle, key: "5" },
  { id: "finance", label: "Keuangan", icon: ChartNoAxesCombined, key: "6" },
  { id: "upgrades", label: "Upgrade", icon: ArrowUpRight, key: "7" },
  { id: "customize", label: "Desain toko", icon: Paintbrush, key: "8" },
];
const missions: { label: string; panel: Panel }[] = [
  { label: "Beli gitar di Tokopaedi", panel: "market" },
  { label: "Terima paket pengiriman", panel: "orders" },
  { label: "Periksa gitar di meja QC", panel: "qc" },
  { label: "Pajang gitar di toko", panel: "inventory" },
  { label: "Selesaikan penjualan pertama", panel: "customers" },
];

export default function GameHUD() {
  const mobile = useMobile();
  const game = useGame((s) => s.game)!;
  const appearance = game.appearance ?? defaultAppearance();
  const busy = useGame((s) => s.busy);
  const panel = useGame((s) => s.panel);
  const setPanel = useGame((s) => s.setPanel);
  const send = useGame((s) => s.send);
  const load = useGame((s) => s.load);
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const [notice, setNotice] = useState("");
  const previousNotice = useRef(game.notifications[0]);
  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  useEffect(() => {
    const latest = game.notifications[0];
    if (!latest || latest === previousNotice.current) return;
    previousNotice.current = latest;
    setNotice(latest);
    const timer = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(timer);
  }, [game.notifications[0]]);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);
  async function toggleFullscreen() {
    try {
      setFullscreenError("");
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenError(
        "Browser tidak mengizinkan fullscreen. Coba tombol F11.",
      );
    }
  }
  const day = Math.floor(game.minute / 1440) + 1;
  const time = `${String(Math.floor((game.minute % 1440) / 60)).padStart(2, "0")}:${String(Math.floor(game.minute % 60)).padStart(2, "0")}`;
  const objective = missions[Math.min(game.tutorial, missions.length - 1)];
  const badges: Record<string, number> = {
    market: game.inventory.filter((i) => i.listing?.bid).length,
    orders: game.orders.filter((o) => o.status === "Tiba").length,
    qc: game.inventory.filter((i) => !i.checked).length,
    customers: game.customers.length,
  };
  if (mobile) {
    const shortcuts = [
      ["inventory", "Stok"],
      ["market", "Pasar"],
      ["orders", "Paket"],
      ["customers", "Pembeli"],
    ] as const;
    return (
      <div
        className="game-hud mobile-hud"
        inert={panel !== null}
        aria-hidden={panel !== null}
      >
        <header className="mobile-status game-glass">
          <button
            className="mobile-balance"
            onClick={() => setPanel("finance")}
            aria-label={"Keuangan · " + money(game.cash)}
          >
            {appearance.logo ? (
              <img src={appearance.logo} alt="" />
            ) : (
              <Guitar size={22} />
            )}
            <span>
              <small>{appearance.name}</small>
              <strong>{money(game.cash)}</strong>
            </span>
          </button>
          <div className="mobile-time">
            <small>Hari {day}</small>
            <b>{time}</b>
          </div>
          <button
            className="mobile-open"
            data-open={game.open}
            disabled={busy}
            onClick={() =>
              game.open ? setPanel("dayEnd") : void send({ type: "openStore" })
            }
          >
            <DoorOpen size={17} />
            {game.open ? "Tutup" : "Buka"} toko
          </button>
          <button
            className="mobile-pause"
            aria-label="Jeda"
            onClick={() => setPanel("pause")}
          >
            <Pause size={20} />
          </button>
        </header>
        {notice ? (
          <div className="mobile-message" role="status">
            {notice}
          </div>
        ) : (
          game.tutorial < 5 && (
            <button
              className="mobile-mission"
              onClick={() => setPanel(objective.panel)}
            >
              <b>{game.tutorial + 1}/5</b>
              {objective.label}
              <ChevronRight size={15} />
            </button>
          )
        )}
        <nav className="mobile-dock game-glass" aria-label="Fitur permainan">
          {shortcuts.map(([id, label]) => {
            const shortcut = gameShortcuts.find((s) => s.id === id)!;
            return (
              <button
                key={id}
                onClick={() => setPanel(id)}
                aria-label={shortcut.label}
              >
                <shortcut.icon size={21} />
                {label}
                {badges[id] > 0 && <b>{badges[id]}</b>}
              </button>
            );
          })}
          <button onClick={() => setPanel("more")}>
            <LayoutGrid size={21} />
            Menu{badges.qc > 0 && <b>{badges.qc}</b>}
          </button>
        </nav>
      </div>
    );
  }
  return (
    <div
      className="game-hud"
      inert={panel !== null}
      aria-hidden={panel !== null}
    >
      <div className="hud-top-left">
        <div className="hud-store game-glass">
          <div className="hud-emblem">
            {appearance.logo ? (
              <img src={appearance.logo} alt="Logo toko" />
            ) : (
              <Guitar size={26} />
            )}
          </div>
          <div className="hud-store-name">
            <span>TOKO MILIKMU</span>
            <strong title={appearance.name}>{appearance.name}</strong>
            <button
              className={`hud-store-status ${game.open ? "" : "is-closed"}`}
              disabled={busy}
              onClick={() =>
                game.open
                  ? setPanel("dayEnd")
                  : void send({ type: "openStore" })
              }
              title={
                game.open
                  ? "Tutup toko & akhiri hari"
                  : "Buka toko dan mulai hari"
              }
            >
              <i />
              {game.open ? "BUKA · TUTUP TOKO?" : "TUTUP · BUKA TOKO"}
            </button>
          </div>
          <div className="hud-level">
            <b>{level(game)}</b>
            <span>LEVEL</span>
          </div>
          <div className="hud-xp" title={`${game.xp % 150} / 150 XP`}>
            <i style={{ width: `${((game.xp % 150) / 150) * 100}%` }} />
          </div>
        </div>
        <div className="hud-wallet game-glass">
          <span>Rp</span>
          <strong>{new Intl.NumberFormat("id-ID").format(game.cash)}</strong>
          <small>KAS TOKO</small>
        </div>
      </div>
      <div className="hud-top-right">
        <div className="hud-clock game-glass">
          <Sun size={24} />
          <div>
            <span>
              HARI {day} ·{" "}
              {
                [
                  "SENIN",
                  "SELASA",
                  "RABU",
                  "KAMIS",
                  "JUMAT",
                  "SABTU",
                  "MINGGU",
                ][(day - 1) % 7]
              }
            </span>
            <strong>
              {time}
              <small>WIB</small>
            </strong>
          </div>
        </div>
        <div className="hud-menu-buttons">
          <button
            className="game-icon-button"
            title={saved ? "Progres tersimpan" : "Simpan progres"}
            onClick={async () => {
              await load();
              if (!useGame.getState().error) setSaved(true);
            }}
          >
            {saved ? <Check size={19} /> : <Save size={19} />}
          </button>
          <button
            className="game-icon-button"
            title={fullscreen ? "Keluar layar penuh" : "Layar penuh"}
            onClick={() => void toggleFullscreen()}
          >
            {fullscreen ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
          </button>
          <button
            className="game-icon-button"
            title="Panduan bermain"
            onClick={() => setPanel("help")}
          >
            <HelpCircle size={19} />
          </button>
          <button
            className="game-icon-button pause-button"
            title="Pause · Esc"
            onClick={() => setPanel("pause")}
          >
            <Pause size={19} />
          </button>
        </div>
        <div className="hud-store-metrics game-glass">
          <span>
            <Star size={14} />
            {game.reputation}
            <small>/100</small>
          </span>
          <i />
          <span>
            <Users size={15} />
            {game.customers.length}
            <small>di toko</small>
          </span>
        </div>
      </div>
      <div className="hud-objectives game-glass">
        <button
          className="objective-heading"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
        >
          <span>✦</span>
          <strong>LANGKAH PERTAMA</strong>
          <small>{Math.min(game.tutorial, 5)}/5</small>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        {game.tutorial >= 5 ? (
          <div className="objective-complete">
            <Check size={17} />
            <span>
              Penjualan pertama selesai!
              <small>Terus kembangkan toko impianmu.</small>
            </span>
          </div>
        ) : (
          <button
            className="current-objective"
            onClick={() => setPanel(objective.panel)}
          >
            <span className="objective-number">{game.tutorial + 1}</span>
            <span>
              {objective.label}
              <small>Klik untuk membuka</small>
            </span>
            <ArrowUpRight size={15} />
          </button>
        )}
        {expanded && (
          <div className="objective-list">
            {missions.map((m, i) => (
              <button
                key={m.label}
                onClick={() => setPanel(m.panel)}
                className={game.tutorial > i ? "is-done" : ""}
              >
                <span>{game.tutorial > i ? <Check size={12} /> : i + 1}</span>
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {(notice || saved || fullscreenError) && (
        <div className="game-notice" role="status">
          {fullscreenError || (saved ? "Progres toko tersimpan" : notice)}
          {fullscreenError && (
            <button
              onClick={() => setFullscreenError("")}
              aria-label="Tutup pesan"
            >
              ×
            </button>
          )}
        </div>
      )}
      <div className="hud-bottom-left">
        <span className="hud-location-marker">
          {Array.from(appearance.name)[0]?.toUpperCase()}
        </span>
        <div>
          JL. MELODI NO. 12<strong>TOKO MILIKMU</strong>
        </div>
      </div>
      <div className="hud-bottom-center">
        {!game.open && (
          <button
            className="open-store-button"
            disabled={busy}
            onClick={() => void send({ type: "openStore" })}
          >
            <DoorOpen size={20} />
            <span>
              Buka toko<small>Mulai melayani pelanggan</small>
            </span>
            <span>▶</span>
          </button>
        )}
        <div className="game-controls">
          <span>
            <kbd>W A S D</kbd> Gerak
          </span>
          <span>
            <kbd>E</kbd> Interaksi
          </span>
          <span>Drag mouse · Kamera</span>
          <span>
            <kbd>SHIFT</kbd> Lari
          </span>
        </div>
        <nav className="game-hotbar" aria-label="Fitur permainan">
          {gameShortcuts.map((s) => (
            <button
              key={s.key}
              onClick={() => setPanel(s.id)}
              title={`${s.label} · ${s.key}`}
              aria-label={s.label}
            >
              <kbd>{s.key}</kbd>
              <s.icon size={23} />
              <span>{s.label}</span>
              {badges[s.id!] > 0 && <b>{badges[s.id!]}</b>}
            </button>
          ))}
        </nav>
      </div>
      <div className="hud-bottom-right">
        <span className="autosave-spark" /> AUTOSAVE AKTIF
        <small>
          {money(
            game.ledger
              .filter(
                (l) =>
                  l.kind === "sale" && Math.floor(l.minute / 1440) === day - 1,
              )
              .reduce((a, l) => a + l.amount, 0),
          )}{" "}
          omzet hari ini
        </small>
      </div>
    </div>
  );
}

export function MobileMenu() {
  const { game, setPanel, load, busy } = useGame();
  const [saved, setSaved] = useState(false);
  if (!game) return null;
  const waiting = game.inventory.filter((i) => !i.checked).length;
  return (
    <>
      <div className="mobile-progress">
        <strong>Level {level(game)}</strong>
        <span>{game.xp % 150}/150 XP</span>
        <span>
          <Star size={14} /> {game.reputation}/100
        </span>
      </div>
      <div className="mobile-menu-grid">
        {gameShortcuts.map((entry) => (
          <button key={entry.key} onClick={() => setPanel(entry.id)}>
            <entry.icon size={21} />
            {entry.id === "qc" ? "QC barang" : entry.label}
            {entry.id === "qc" && waiting > 0 && <b>{waiting}</b>}
          </button>
        ))}
        <button onClick={() => setPanel("help")}>
          <HelpCircle size={21} />
          Panduan
        </button>
        <button
          disabled={busy}
          onClick={async () => {
            await load();
            setSaved(!useGame.getState().error);
          }}
        >
          {saved ? <Check size={21} /> : <Save size={21} />}
          {saved ? "Tersimpan" : "Simpan"}
        </button>
        {typeof document !== "undefined" && document.fullscreenEnabled && (
          <button
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                useGame.setState({ error: "Layar penuh tidak tersedia." });
              }
            }}
          >
            <Maximize2 size={21} />
            Layar penuh
          </button>
        )}
        <button onClick={() => setPanel("pause")}>
          <Pause size={21} />
          Jeda & setelan
        </button>
      </div>
    </>
  );
}
