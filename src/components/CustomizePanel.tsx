"use client";

import { useState } from "react";
import {
  Check,
  Paintbrush,
  Flower2,
  Disc3,
  Grid2X2,
  Armchair,
  Speaker,
  Lightbulb,
  ShoppingBag,
  Eye,
  EyeOff,
} from "lucide-react";
import { useGame } from "@/stores/game";
import {
  maxLogoBytes,
  accentColors,
  decorations,
  defaultAppearance,
  storeStyles,
  type StoreStyle,
} from "@/game/customization";
import { money } from "@/game/engine";
import type { SkyMode } from "@/game/night";

const icons = {
  plant: Flower2,
  disc: Disc3,
  rug: Grid2X2,
  bench: Armchair,
  speaker: Speaker,
  light: Lightbulb,
};

export default function CustomizePanel() {
  const game = useGame((s) => s.game)!;
  const send = useGame((s) => s.send);
  const busy = useGame((s) => s.busy);
  const appearance = game.appearance ?? defaultAppearance();
  const [name, setName] = useState(appearance.name);
  const [color, setColor] = useState(appearance.color);
  const [style, setStyle] = useState<StoreStyle>(appearance.style);
  const [sky, setSky] = useState<SkyMode>(appearance.sky ?? "auto");
  const [upload, setUpload] = useState<string | null | undefined>(undefined);
  const [reading, setReading] = useState(false);
  const [logoError, setLogoError] = useState("");
  const logo = upload === undefined ? appearance.logo : upload;
  function chooseLogo(file: File) {
    setLogoError("");
    if (file.type !== "image/png" || file.size > maxLogoBytes) {
      setLogoError("Pilih gambar PNG maksimal 2 MB.");
      return;
    }
    setReading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setUpload(String(reader.result));
      setSaved(false);
    };
    reader.onerror = () => setLogoError("Gambar tidak dapat dibaca.");
    reader.onloadend = () => setReading(false);
    reader.readAsDataURL(file);
  }
  const [saved, setSaved] = useState(false);
  const palette = storeStyles.find((s) => s.id === style)!;
  const changed =
    upload !== undefined ||
    name.trim() !== appearance.name ||
    color !== appearance.color ||
    style !== appearance.style ||
    sky !== (appearance.sky ?? "auto");
  return (
    <div className="customize-panel">
      <div className="customize-intro">
        <Paintbrush size={25} />
        <div>
          <h3>Tokomu, karaktermu.</h3>
          <p>
            Ganti identitas dan suasana toko. Hiasan yang dibeli langsung muncul
            di dalam game.
          </p>
        </div>
      </div>
      <form
        className="customize-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (reading || busy || !changed) return;
          await send({
            type: "customize",
            name,
            color,
            style,
            sky,
            logo: upload,
          });
          if (!useGame.getState().error) {
            setSaved(true);
            setUpload(undefined);
          }
        }}
      >
        <label className="setting-row sky-picker">
          <span>
            Suasana toko
            <small>Mode otomatis menjadi malam mulai pukul 18.00.</small>
          </span>
          <select
            aria-label="Suasana toko"
            value={sky}
            onChange={(e) => {
              setSky(e.target.value as SkyMode);
              setSaved(false);
            }}
          >
            <option value="auto">Otomatis</option>
            <option value="day">Siang</option>
            <option value="night">Malam berbintang</option>
          </select>
        </label>
        <div
          className="customize-preview"
          style={{ background: palette.walls }}
        >
          <div className="preview-sign" style={{ background: color }}>
            {logo && <img alt="" src={logo} />}
            <strong>{name.trim() || "Nama tokomu"}</strong>
            <small>GUITARS & GOOD COMPANY</small>
          </div>
          <div
            className="preview-floor"
            style={{ background: palette.floor[1] }}
          />
          <div
            className="preview-counter"
            style={{ background: color, borderTopColor: palette.top }}
          >
            {logo && <img alt="" src={logo} />}
            <span>{name.trim() || "Nama tokomu"}</span>
          </div>
          <span className="preview-caption">PRATINJAU WARNA & GAYA</span>
        </div>
        <label className="customize-field">
          Nama toko
          <input
            value={name}
            maxLength={32}
            minLength={2}
            required
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
            placeholder="Nama toko impianmu"
          />
          <small>
            {name.length}/32 karakter · tampil di HUD dan papan toko
          </small>
        </label>
        <div className="logo-editor">
          {logo && <img src={logo} alt="Logo toko" />}
          <div>
            <strong>Logo toko</strong>
            <p>
              PNG hingga 2 MB · Otomatis disimpan sebagai WebP hingga 256 px
              dengan transparansi.
            </p>
            <div className="button-row">
              <label className="outline-button logo-upload">
                {reading ? "Membaca…" : logo ? "Ganti PNG" : "Pilih PNG"}
                <input
                  type="file"
                  accept="image/png"
                  aria-label="Unggah logo PNG"
                  disabled={busy || reading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) chooseLogo(file);
                  }}
                />
              </label>
              {logo && (
                <button
                  type="button"
                  disabled={busy || reading}
                  className="text-button"
                  onClick={() => {
                    setUpload(appearance.logo ? null : undefined);
                    setSaved(false);
                    setLogoError("");
                  }}
                >
                  Hapus logo
                </button>
              )}
            </div>
            {logoError && (
              <p role="alert" className="expense">
                {logoError}
              </p>
            )}
          </div>
        </div>
        <fieldset className="color-picker">
          <legend>Warna aksen toko</legend>
          <div>
            {accentColors.map((c) => (
              <button
                key={c}
                type="button"
                style={{ background: c }}
                aria-label={`Warna ${c}`}
                aria-pressed={c === color}
                onClick={() => {
                  setColor(c);
                  setSaved(false);
                }}
              >
                {c === color && <Check size={17} />}
              </button>
            ))}
            <label title="Pilih warna sendiri">
              <input
                type="color"
                aria-label="Warna kustom toko"
                value={color}
                onChange={(e) => {
                  setColor(e.target.value);
                  setSaved(false);
                }}
              />
              <span>+</span>
            </label>
          </div>
          <small>Warna dinding display dan meja kasir.</small>
        </fieldset>
        <fieldset className="style-picker">
          <legend>Gaya interior</legend>
          <div>
            {storeStyles.map((s) => (
              <button
                type="button"
                key={s.id}
                aria-pressed={style === s.id}
                onClick={() => {
                  setStyle(s.id);
                  setSaved(false);
                }}
              >
                <span className="style-swatches">
                  <i style={{ background: s.walls }} />
                  <i style={{ background: s.floor[0] }} />
                  <i style={{ background: s.wood }} />
                  {style === s.id && <Check size={15} />}
                </span>
                <strong>{s.name}</strong>
                <small>{s.description}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="customize-save">
          <small>Nama, logo, warna, dan gaya bisa diganti gratis.</small>
          <button
            className="primary"
            disabled={reading || busy || !changed || name.trim().length < 2}
            type="submit"
          >
            <Check size={16} />
            {saved && !changed ? "Tersimpan" : "Terapkan ke toko"}
          </button>
        </div>
      </form>
      <div className="decor-heading">
        <div>
          <h3>Belanja hiasan</h3>
          <p>Sekali beli, bisa dipasang atau disimpan kapan saja.</p>
        </div>
        <span>{money(game.cash)}</span>
      </div>
      <div className="decoration-grid">
        {decorations.map((d) => {
          const Icon = icons[d.icon];
          const owned = appearance.ownedDecorations.includes(d.id);
          const placed = appearance.placedDecorations.includes(d.id);
          return (
            <article
              key={d.id}
              className={
                placed ? "decoration-card installed" : "decoration-card"
              }
            >
              <div className="decoration-art">
                <Icon size={37} strokeWidth={1.3} />
                {owned && (
                  <span>
                    <Check size={11} />
                    Dimiliki
                  </span>
                )}
              </div>
              <div>
                <h3>{d.name}</h3>
                <p>{d.description}</p>
                <strong>
                  {owned
                    ? placed
                      ? "Terpasang di toko"
                      : "Disimpan"
                    : money(d.price)}
                </strong>
                <button
                  className={owned ? "outline-button" : "primary"}
                  disabled={busy || (!owned && game.cash < d.price)}
                  onClick={() =>
                    void send({
                      type: owned ? "toggleDecoration" : "buyDecoration",
                      id: d.id,
                    })
                  }
                >
                  {owned ? (
                    placed ? (
                      <>
                        <EyeOff size={15} />
                        Simpan hiasan
                      </>
                    ) : (
                      <>
                        <Eye size={15} />
                        Pasang lagi
                      </>
                    )
                  ) : (
                    <>
                      <ShoppingBag size={15} />
                      Beli & pasang
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
