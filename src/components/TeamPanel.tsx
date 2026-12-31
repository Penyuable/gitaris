"use client";
import { useState } from "react";
import { useGame } from "@/stores/game";
import { level, money } from "@/game/engine";
import {
  staff,
  financeCandidates,
  hiringLevel,
  scheduledFinance,
  onDuty,
  discountRate,
  payroll,
  wage,
  type Candidate,
} from "@/game/business";
import styles from "./TeamPanel.module.css";

function CandidateCard({ person }: { person: Candidate }) {
  const { game, busy, send } = useGame();
  const [offer, setOffer] = useState("");
  if (!game) return null;
  const employee = game.employees.find((e) => e.id === person.id);
  const talk = game.salaryTalks?.[person.id];
  const quote = employee ? wage(employee) : (talk?.quote ?? person.salary);
  const locked = level(game) < hiringLevel;
  const manager = scheduledFinance(game);
  const finance = person.id.startsWith("finance-");
  const other = finance && manager && manager.id !== person.id ? manager : null;
  const paid = employee?.paidDay === Math.floor(game.minute / 1440);
  const low = !employee?.scheduled && !paid && game.cash < quote;
  const accepted = talk && talk.offer === talk.quote;
  const negotiating =
    !employee && !locked && !accepted && (talk?.round ?? 0) < 3;
  return (
    <article className={styles.card}>
      <header>
        <div>
          <h3>{person.name}</h3>
          <span>{person.role}</span>
        </div>
        <div className={styles.pay}>
          <strong>{money(quote)}</strong>
          <span>
            {employee
              ? onDuty(game, person.id)
                ? "Bertugas"
                : employee.scheduled
                  ? "Masuk saat buka"
                  : "Libur"
              : "per hari"}
          </span>
        </div>
      </header>
      <p>
        S1 {person.degree} · {person.school}
      </p>
      <div className={styles.rating}>
        <span>Manajemen</span>
        <meter
          min={0}
          max={100}
          value={person.management}
          aria-label="Keahlian manajemen"
        />
        <b>{person.management}/100</b>
      </div>
      <p>{person.description}</p>
      {finance && (
        <strong className={styles.benefit}>
          Diskon pembelian stok {discountRate(person.management)}% saat bertugas
        </strong>
      )}
      {talk && (
        <p className={styles.reply} role="status">
          Tawaranmu {money(talk.offer)}/hari · {talk.round}/3
          <br />
          {accepted
            ? "Saya setuju. Kapan saya mulai?"
            : (talk.round === 3 ? "Tawaran terakhir saya " : "Saya bisa di ") +
              money(quote) +
              "/hari."}
        </p>
      )}
      {negotiating && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && Number(offer) > 0 && Number(offer) <= quote) {
              void send({
                type: "bidSalary",
                id: person.id,
                price: Number(offer),
              });
              setOffer("");
            }
          }}
        >
          <label htmlFor={"salary-" + person.id}>
            Tawaran gaji harian (Rp)
          </label>
          <div className={styles.actions}>
            <input
              id={"salary-" + person.id}
              type="text"
              inputMode="numeric"
              placeholder={String(Math.round((quote * 0.9) / 1000) * 1000)}
              value={offer}
              onChange={(e) =>
                setOffer(e.target.value.replace(/\D/g, "").slice(0, 7))
              }
            />
            <button
              type="submit"
              className="outline-button"
              disabled={busy || !Number(offer) || Number(offer) > quote}
            >
              Tawar
            </button>
          </div>
          {Number(offer) > quote && <small>Maksimal {money(quote)}.</small>}
        </form>
      )}
      {other && <p>Liburkan {other.name} untuk mengganti petugas keuangan.</p>}
      <button
        className={employee?.scheduled ? "outline-button" : "primary"}
        disabled={busy || locked || !!other || low}
        onClick={() =>
          void send(
            employee
              ? { type: "schedule", id: person.id, active: !employee.scheduled }
              : { type: "hire", id: person.id, price: quote },
          )
        }
      >
        {locked
          ? "Terbuka di level 10"
          : other
            ? "Posisi terisi"
            : low
              ? "Kas kurang"
              : employee
                ? employee.scheduled
                  ? "Liburkan"
                  : "Aktifkan"
                : (talk && !accepted ? "Terima & rekrut" : "Rekrut") +
                  " · " +
                  money(quote) +
                  "/hari"}
      </button>
    </article>
  );
}

export default function TeamPanel() {
  const { game, setPanel } = useGame();
  const [finance, setFinance] = useState(true);
  if (!game) return null;
  return (
    <div className={styles.team}>
      <div className={styles.summary}>
        <strong>Kas {money(game.cash)}</strong>
        <span>Gaji {money(payroll(game))}/hari</span>
      </div>
      <nav>
        {["Keuangan", "Operasional"].map((label, i) => (
          <button
            key={label}
            className={finance === (i === 0) ? "primary" : "outline-button"}
            aria-pressed={finance === (i === 0)}
            onClick={() => setFinance(i === 0)}
          >
            {label}
          </button>
        ))}
      </nav>
      <p>
        {level(game) < hiringLevel
          ? "Rekrutmen dan negosiasi terbuka di level 10. "
          : "Tawar hingga 3 kali per kandidat. Konfirmasi rekrut untuk menyepakati gaji. "}
        Gaji dibayar sekali per hari saat mulai bertugas. Libur menghentikan
        gaji berikutnya.
      </p>
      {finance && (
        <small>
          Satu petugas keuangan per shift. Diskon berlaku untuk pesanan baru, di
          luar ongkir.
        </small>
      )}
      {(finance ? financeCandidates : staff).map((p) => (
        <CandidateCard key={p.id} person={p} />
      ))}
      <button className="outline-button" onClick={() => setPanel("upgrades")}>
        Kembali ke Upgrade
      </button>
    </div>
  );
}
