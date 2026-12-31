"use client";
import { useState } from "react";
import { useGame } from "@/stores/game";
import { level, money } from "@/game/engine";
import {
  candidates,
  dailyCandidates,
  scheduledRole,
  hiringLevel,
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
  const manager = scheduledRole(game, person.roleKey);
  const finance = person.roleKey === "finance";
  const other = manager && manager.id !== person.id ? manager : null;
  const paid = employee?.paidDay === Math.floor(game.minute / 1440);
  const low = !employee?.scheduled && !paid && game.cash < quote;
  const accepted = talk && talk.offer === talk.quote;
  const negotiating =
    !employee && !locked && !accepted && (talk?.round ?? 0) < 3;
  return (
    <article className={styles.card} data-candidate={person.id}>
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
      <small>
        Pengalaman {person.experience ?? 3} tahun ·{" "}
        {employee
          ? "Anggota tim tetap"
          : `Pelamar hari ${Math.floor(game.minute / 1440) + 1}`}
      </small>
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
      {other && (
        <p>Liburkan {other.name} untuk mengganti petugas pada posisi ini.</p>
      )}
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
  const [tab, setTab] = useState<"finance" | "operations" | "mine">("finance");
  if (!game) return null;
  const day = Math.floor(game.minute / 1440) + 1;
  const finance = tab === "finance";
  const belongs = (p: Candidate) =>
    tab === "mine" ||
    (finance ? p.roleKey === "finance" : p.roleKey !== "finance");
  const team = candidates.filter(
    (p) => belongs(p) && game.employees.some((e) => e.id === p.id),
  );
  const available = dailyCandidates(game).filter(belongs);
  return (
    <div className={styles.team}>
      <div className={styles.summary}>
        <strong>Kas {money(game.cash)}</strong>
        <span>Gaji {money(payroll(game))}/hari</span>
      </div>
      <nav>
        {(
          [
            ["finance", "Keuangan"],
            ["operations", "Operasional"],
            ["mine", "Tim saya"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={label}
            className={tab === value ? "primary" : "outline-button"}
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className={styles.rotation}>
        <strong>Rekrutmen hari {day}</strong>
        <span>32 profil pelamar · hingga 12 kandidat per hari</span>
        <p>
          Daftar pelamar berganti setiap hari game. Karyawan yang sudah direkrut
          tetap menjadi anggota tim dan tidak ikut berganti.
        </p>
      </div>
      <p>
        {level(game) < hiringLevel
          ? "Rekrutmen dan negosiasi terbuka di level 10. "
          : "Tawar hingga 3 kali per kandidat. Konfirmasi rekrut untuk menyepakati gaji. "}
        Gaji dibayar sekali per hari saat mulai bertugas. Libur menghentikan
        gaji berikutnya.
      </p>
      {tab !== "mine" && (
        <small>
          Satu petugas aktif per posisi.{" "}
          {finance
            ? "Diskon berlaku untuk pesanan baru, di luar ongkir."
            : "Liburkan petugas lama sebelum mengaktifkan penggantinya."}
        </small>
      )}
      {team.length > 0 && <h3>Tim tetap</h3>}
      {team.map((p) => (
        <CandidateCard key={p.id} person={p} />
      ))}
      {tab === "mine" && !team.length && (
        <p>
          Belum ada karyawan. Lihat tab Operasional atau Keuangan untuk
          membandingkan pelamar hari ini.
        </p>
      )}
      {tab !== "mine" && (
        <>
          <h3>Pelamar hari ini</h3>
          {!available.length && (
            <p>
              Semua pelamar pada posisi ini sudah direkrut. Cek kembali besok.
            </p>
          )}
          {available.map((p) => (
            <CandidateCard key={`${day}:${p.id}`} person={p} />
          ))}
        </>
      )}
      <button className="outline-button" onClick={() => setPanel("upgrades")}>
        Kembali ke Upgrade
      </button>
    </div>
  );
}
