"use client";
import { useState } from "react";
import { useGame } from "@/stores/game";

export default function DeviceLink() {
  const { linked, invite, busy, send, game } = useGame();
  const [input, setInput] = useState("");
  const code = input.replace(/[\s-]/g, "").toUpperCase();
  return (
    <section className="device-link">
      <h3>{linked ? "Perangkat terhubung" : "Lanjut di perangkat lain"}</h3>
      {linked ? (
        <>
          <p>
            Kamu sedang memainkan <b>{game?.appearance.name}</b>. Perubahan
            tersimpan juga di perangkat pertama.
          </p>
          <button
            className="outline-button"
            disabled={busy}
            onClick={() => void send({ type: "restoreHome" })}
          >
            Kembali ke toko awal perangkat ini
          </button>
        </>
      ) : (
        <>
          <p>
            Untuk uji coba dengan toko sendiri, cukup buka tautan game tanpa
            kode.
          </p>
          <p>
            Untuk melanjutkan toko yang sama, buat kode di perangkat pertama. Di
            perangkat kedua, buka server game yang sama dan masukkan kode di
            menu Jeda.
          </p>
          <div className="button-row">
            <button
              className="outline-button"
              disabled={busy}
              onClick={() => void send({ type: "createInvite" })}
            >
              {invite ? "Buat kode baru" : "Buat kode"}
            </button>
            {invite && <output>{invite.match(/.{4}/g)?.join("-")}</output>}
          </div>
          {invite ? (
            <p>
              Kode sekali pakai berlaku 5 menit. Rahasiakan kode ini karena
              pemegangnya bisa mengubah tokomu.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (code.length === 12 && !busy)
                  void send({ type: "linkDevice", code });
              }}
            >
              <input
                value={input}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={20}
                aria-label="Kode dari perangkat pertama"
                placeholder="XXXX-XXXX-XXXX"
                onChange={(e) => setInput(e.target.value)}
              />
              <button className="primary" disabled={busy || code.length !== 12}>
                Hubungkan
              </button>
            </form>
          )}
          <small>
            Progres toko awal perangkat kedua tetap tersimpan. Gunakan satu
            perangkat pada satu waktu.
          </small>
        </>
      )}
    </section>
  );
}
