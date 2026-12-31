"use client";
import {
  Users,
  Guitar,
  Warehouse,
  Truck,
  Armchair,
  PanelsTopLeft,
  ScanLine,
  Wrench,
  Store,
} from "lucide-react";
import { useGame } from "@/stores/game";
import { level, money } from "@/game/engine";
import {
  displayLayout,
  premises,
  payroll,
  hiringLevel,
  expansions,
  floorSize,
  equipment,
  tier,
  facilities,
  facilityKeys,
} from "@/game/business";
import styles from "./UpgradePanel.module.css";

const icons = {
  rack: Guitar,
  storage: Warehouse,
  cabinet: PanelsTopLeft,
  table: Armchair,
  qc: Wrench,
  shipping: Truck,
  cashier: ScanLine,
};

export default function UpgradePanel() {
  const { game, busy, send, setPanel } = useGame();
  if (!game) return null;
  const space = premises(game);
  const stage = space.stages;
  const layout = displayLayout(game);
  const capacity = equipment(game);
  const next = expansions[stage];
  const rank = level(game);
  const status = {
    rack:
      layout.guitars.length +
      layout.accessories.length +
      " / " +
      space.display +
      " slot",
    storage:
      game.inventory.length +
      game.orders.filter((o) => o.status !== "Diterima").length +
      " / " +
      space.warehouse +
      " unit",
    cabinet: capacity.cabinet
      ? layout.cabinet.length + " / " + capacity.cabinet + " pedal"
      : "Belum terpasang",
    table: layout.table.length + " / " + capacity.table + " pedal",
    qc: money(capacity.repair) + " per perbaikan",
    shipping: "Pemasok resmi · " + (30 - capacity.faster) + " menit",
    cashier: "Waktu tunggu " + capacity.patience + " menit",
  };
  function buy(id: string) {
    void send({ type: "upgrade", id });
  }
  return (
    <div className={styles.upgrades}>
      <div className={styles.balance}>
        <strong>Level {rank}</strong>
        <strong>{money(game.cash)}</strong>
      </div>
      <section className={styles.building}>
        <header>
          <Store size={21} /> Bangunan · {stage}/{expansions.length}
        </header>
        <h3>
          {space.area} m² {next && <>→ {floorSize(stage + 1).area} m²</>}
        </h3>
        <div className={styles.steps}>
          {expansions.map((e, i) => (
            <span key={e.id} data-built={i < stage} />
          ))}
        </div>
        {next ? (
          <>
            <strong>{next.name}</strong>
            <p>
              {next.extra > space.extra ? "Lebar" : "Panjang"} +3 m · Rak +6 ·
              Gudang +10 · Pengunjung +1
            </p>
            <button
              key={next.id}
              className="primary"
              disabled={busy || rank < next.level || game.cash < next.price}
              onClick={() => buy(next.id)}
            >
              {rank < next.level
                ? "Level " + next.level
                : game.cash < next.price
                  ? "Kas kurang"
                  : "Perluas toko"}{" "}
              · {money(next.price)}
            </button>
          </>
        ) : (
          <p>Bangunan maksimal · 8 pengunjung sekaligus</p>
        )}
        <details>
          <summary>Semua tahap perluasan</summary>
          {expansions.map((e, i) => (
            <p key={e.id}>
              <b>
                {e.name} · {floorSize(i + 1).area} m²
              </b>
              <br />
              {i < stage
                ? "Terpasang"
                : "Level " + e.level + " · " + money(e.price)}
            </p>
          ))}
        </details>
      </section>
      <div className="upgrade-card">
        <Users size={24} />
        <div>
          <h3>Tim toko · {game.employees.length} karyawan</h3>
          <p>
            {rank < hiringLevel
              ? "Rekrut mulai level " + hiringLevel
              : "Gaji " + money(payroll(game)) + "/hari"}
          </p>
        </div>
        <button className="outline-button" onClick={() => setPanel("team")}>
          Kelola tim
        </button>
      </div>
      <h3>Fasilitas toko</h3>
      {facilityKeys.map((key) => {
        const Icon = icons[key],
          facility = facilities[key],
          current = tier(game, key),
          item = facility.tiers[current];
        const requirement =
          item?.stage > stage ? expansions[item.stage - 1] : null;
        const lock = !item
          ? "Maksimal"
          : requirement
            ? "Perlu ekspansi"
            : rank < item.level
              ? "Level " + item.level
              : game.cash < item.price
                ? "Kas kurang"
                : "";
        return (
          <div className="upgrade-card" key={key}>
            <Icon size={24} />
            <div>
              <h3>
                {facility.name} · {current}/{facility.tiers.length}
              </h3>
              <p>
                {status[key]}
                {current > 0 && (
                  <>
                    {" "}
                    · <span>Terpasang</span>
                  </>
                )}
              </p>
              {item && (
                <>
                  <p>{facility.benefit}</p>
                  <small>
                    {money(item.price)} · Level {item.level}
                    {requirement ? " · Perlu " + requirement.name : ""}
                  </small>
                </>
              )}
            </div>
            <button
              className="primary"
              disabled={busy || !!lock}
              key={current}
              onClick={() => buy(item.id)}
            >
              {lock ||
                (!current && key === "cabinet"
                  ? "Beli lemari"
                  : !current && key === "rack"
                    ? "Pasang rak"
                    : "Upgrade")}
            </button>
          </div>
        );
      })}
    </div>
  );
}
