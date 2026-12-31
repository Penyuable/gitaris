export type GraphicsQuality = "Rendah" | "Sedang" | "Tinggi";
export interface GraphicsSettings {
  quality: GraphicsQuality;
  bloom: boolean;
}
type SettingsStorage = Pick<Storage, "getItem" | "setItem">;
export const GRAPHICS_SETTINGS_KEY = "senar.graphics";
export const DEFAULT_GRAPHICS: GraphicsSettings = {
  quality: "Sedang",
  bloom: false,
};

export function isGraphicsQuality(value: unknown): value is GraphicsQuality {
  return value === "Rendah" || value === "Sedang" || value === "Tinggi";
}

/** Called after client mount, so local preferences cannot cause SSR mismatches. */
export function readGraphicsSettings(
  storage?: SettingsStorage,
): GraphicsSettings {
  const settings = { ...DEFAULT_GRAPHICS };
  try {
    const local = storage ?? globalThis.localStorage;
    const legacyBloom = local.getItem("senar.bloom");
    if (legacyBloom === "1" || legacyBloom === "0") {
      settings.bloom = legacyBloom === "1";
    }
    const raw = local.getItem(GRAPHICS_SETTINGS_KEY);
    if (!raw) return settings;
    const stored: unknown = JSON.parse(raw);
    if (
      !stored ||
      typeof stored !== "object" ||
      !("version" in stored) ||
      stored.version !== 1
    )
      return settings;
    if ("quality" in stored && isGraphicsQuality(stored.quality))
      settings.quality = stored.quality;
    if ("bloom" in stored && typeof stored.bloom === "boolean")
      settings.bloom = stored.bloom;
  } catch {
    // A corrupt record or blocked storage must not prevent playing the game.
  }
  return settings;
}

export function writeGraphicsSettings(
  settings: GraphicsSettings,
  storage?: SettingsStorage,
): boolean {
  try {
    const local = storage ?? globalThis.localStorage;
    local.setItem(
      GRAPHICS_SETTINGS_KEY,
      JSON.stringify({
        version: 1,
        quality: settings.quality,
        bloom: settings.bloom,
      }),
    );
    return true;
  } catch {
    return false;
  }
}
