"use client";
import { useGame } from "@/stores/game";
import { DEFAULT_LIGHTING, lightingOptions } from "@/stores/lighting-settings";
import { useMobile } from "./useMobile";
import { lightingProfile } from "@/game/lighting-profile";
import { graphicsProfile } from "@/game/store-lighting";

export default function LightingOptions() {
  const { lighting, setLighting, quality, performanceStep } = useGame();
  const mobile = useMobile();
  const effective = lightingProfile(
    graphicsProfile(mobile, quality, performanceStep),
    lighting,
  );
  return (
    <section
      className="lighting-options"
      aria-labelledby="lighting-options-title"
    >
      <h3 id="lighting-options-title">Pencahayaan</h3>
      <p className="muted">
        Atur tiap efek sesuai selera. Pilihan ini disimpan otomatis di perangkat
        ini.
      </p>
      {lightingOptions.map((option) => (
        <label className="setting-row bloom-option" key={option.key}>
          <span>
            {option.label}
            <small>{option.description}</small>
            {option.key === "reflections" &&
              lighting.reflections &&
              quality !== "Tinggi" && (
                <small>
                  Pilih kualitas Tinggi untuk menampilkan pantulan lantai.
                </small>
              )}
            {option.key === "softShadows" && !effective.dynamic && (
              <small>
                Pilihan tersimpan; bayangan dinamis belum aktif pada mode
                sekarang.
              </small>
            )}
            {option.key === "volumetric" &&
              lighting.volumetric &&
              !effective.volumetric && (
                <small>
                  Aktifkan Real-Time Lighting untuk menampilkan berkas.
                </small>
              )}
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label={option.label}
            checked={lighting[option.key]}
            onChange={(e) => setLighting(option.key, e.target.checked)}
          />
        </label>
      ))}
      <button
        className="text-button"
        onClick={() => {
          for (const option of lightingOptions)
            setLighting(option.key, DEFAULT_LIGHTING[option.key]);
        }}
      >
        Pulihkan pencahayaan standar
      </button>
      <details className="lighting-capabilities">
        <summary>Ray tracing, path tracing, SSR & artefak cahaya</summary>
        <dl>
          {[
            ["Ray Tracing", "Belum diimplementasikan pada renderer game ini."],
            [
              "Path Tracing",
              "Belum diimplementasikan. Game tetap menggunakan rasterisasi PBR.",
            ],
            [
              "Screen Space Reflections (SSR)",
              "Belum diimplementasikan. Pantulan lantai menggunakan refleksi planar, bukan SSR.",
            ],
            [
              "Light Bleeding",
              "Artefak, bukan efek untuk dinyalakan. Shadow bias, batas lantai dan clipping refleksi dipakai untuk mengurangi kebocoran; berkas volumetrik dihentikan di lantai.",
            ],
          ].map(([label, description]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
