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
  accentColors,
  decorations,
  defaultAppearance,
  storeStyles,
  type StoreStyle,
} from "@/game/customization";
import { money } from "@/game/engine";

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
  const [saved, setSaved] = useState(false);
  const palette = storeStyles.find((s) => s.id === style)!;
  const changed =
    name.trim() !== appearance.name ||
    color !== appearance.color ||
    style !== appearance.style;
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
          await send({ type: "customize", name, color, style });
          if (!useGame.getState().error) setSaved(true);
        }}
      >
        <div
          className="customize-preview"
          style={{ background: palette.walls }}
        >
          <div className="preview-sign" style={{ background: color }}>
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
          <small>Nama, warna, dan gaya bisa diganti gratis.</small>
          <button
            className="primary"
            disabled={busy || !changed || name.trim().length < 2}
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
