"use client";

import { Moon, Sun, DoorClosed, Users, TrendingUp, Wallet } from "lucide-react";
import { useGame } from "@/stores/game";
import { money } from "@/game/engine";

export default function DayEndPanel() {
  const { game, send, setPanel, busy } = useGame();
  if (!game) return null;
  const day = Math.floor(game.minute / 1440);
  const records = game.ledger.filter(
    (l) => Math.floor(l.minute / 1440) === day,
  );
  const sales = records.filter((l) => l.kind === "sale");
  const revenue = sales.reduce((a, l) => a + l.amount, 0);
  const profit =
    sales.reduce((a, l) => a + l.amount - l.cost, 0) +
    records
      .filter((l) => l.kind === "expense")
      .reduce((a, l) => a + l.amount, 0);
  return (
    <div className="day-end-panel">
      <div className="day-end-icon">
        <Moon size={33} />
      </div>
      <h3>Akhiri hari {day + 1}?</h3>
      <p>
        Setelah toko ditutup, hari langsung berganti ke{" "}
        <b>hari {day + 2}, pukul 08.00</b>. Toko tetap tutup sampai kamu
        membukanya sendiri.
      </p>
      <div className="day-end-stats">
        <div>
          <TrendingUp size={18} />
          <span>Omzet hari ini</span>
          <strong>{money(revenue)}</strong>
        </div>
        <div>
          <Wallet size={18} />
          <span>Laba setelah biaya</span>
          <strong className={profit < 0 ? "expense" : ""}>
            {money(profit)}
          </strong>
        </div>
        <div>
          <Users size={18} />
          <span>Pelanggan hari ini</span>
          <strong>{game.visitors} orang</strong>
        </div>
      </div>
      <div className="day-end-note">
        <Sun size={20} />
        <p>
          Waktu berhenti saat toko tutup, jadi kamu bisa menata toko sebelum
          mulai berjualan. Pelanggan yang tersisa akan pulang; paket yang sudah
          waktunya tiba akan tersedia keesokan pagi.
        </p>
      </div>
      <div className="button-row">
        <button className="outline-button" onClick={() => setPanel(null)}>
          Lanjut berjualan
        </button>
        <button
          className="primary"
          disabled={busy || !game.open}
          onClick={async () => {
            await send({ type: "closeStore" });
            if (!useGame.getState().error) setPanel(null);
          }}
        >
          <DoorClosed size={16} />
          Tutup & lanjut hari
        </button>
      </div>
    </div>
  );
}
