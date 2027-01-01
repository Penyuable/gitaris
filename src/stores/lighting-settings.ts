export const DEFAULT_LIGHTING = {
  gi: true,
  hdr: true,
  volumetric: false,
  softShadows: true,
  contactShadows: true,
  realtime: true,
  baked: true,
  reflections: true,
};
export type LightingSettings = typeof DEFAULT_LIGHTING;
export type LightingKey = keyof LightingSettings;
export const LIGHTING_SETTINGS_KEY = "senar.lighting";
type SettingsStorage = Pick<Storage, "getItem" | "setItem">;

export function readLightingSettings(
  storage?: SettingsStorage,
): LightingSettings {
  const settings = { ...DEFAULT_LIGHTING };
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(
      LIGHTING_SETTINGS_KEY,
    );
    if (!raw) return settings;
    const saved: unknown = JSON.parse(raw);
    if (
      !saved ||
      typeof saved !== "object" ||
      !("version" in saved) ||
      saved.version !== 1
    )
      return settings;
    for (const key of Object.keys(settings) as LightingKey[])
      if (
        key in saved &&
        typeof (saved as Record<string, unknown>)[key] === "boolean"
      )
        settings[key] = (saved as Record<string, boolean>)[key];
  } catch {
    /* Storage failure must not stop the game. */
  }
  return settings;
}
export function writeLightingSettings(
  settings: LightingSettings,
  storage?: SettingsStorage,
) {
  try {
    (storage ?? globalThis.localStorage).setItem(
      LIGHTING_SETTINGS_KEY,
      JSON.stringify({ version: 1, ...settings }),
    );
    return true;
  } catch {
    return false;
  }
}

export const lightingOptions: {
  key: LightingKey;
  label: string;
  description: string;
}[] = [
  {
    key: "gi",
    label: "Global Illumination · GI hemat",
    description:
      "Pendekatan hemisphere dan IBL dengan warna pantulan ruangan. Bukan simulasi pantulan antarobjek penuh.",
  },
  {
    key: "hdr",
    label: "HDR Lighting",
    description:
      "Pencahayaan berintensitas tinggi dengan tone mapping filmic agar detail terang tetap terjaga.",
  },
  {
    key: "volumetric",
    label: "Volumetric Lighting",
    description:
      "Berkas kabut ringan di bawah lampu; efek transparan, bukan ray marching volumetrik.",
  },
  {
    key: "softShadows",
    label: "Soft Shadows",
    description:
      "Filter lembut untuk bayangan cahaya langsung. Memerlukan Real-Time Lighting dan kualitas Sedang/Tinggi.",
  },
  {
    key: "contactShadows",
    label: "Contact Shadows",
    description:
      "Bayangan kontak karakter dan dasar toko yang mengikuti posisi objek.",
  },
  {
    key: "realtime",
    label: "Real-Time Lighting",
    description:
      "Cahaya matahari dan lampu langsung. Saat dimatikan, pencahayaan lingkungan dan baked AO tetap bisa digunakan.",
  },
  {
    key: "baked",
    label: "Baked Lighting · AO statis",
    description:
      "Peta occlusion lantai dan sudut dinding dihitung saat tata letak berubah, lalu dipakai ulang.",
  },
  {
    key: "reflections",
    label: "Reflection · pantulan lantai",
    description:
      "Pantulan planar barang pada lantai di grafik Tinggi. Resolusi menyesuaikan FPS tanpa mematikan pilihan ini.",
  },
];
