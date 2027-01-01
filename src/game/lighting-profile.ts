import type { LightingSettings } from "../stores/lighting-settings";
import type { graphicsProfile } from "./store-lighting";

export function lightingProfile(
  budget: ReturnType<typeof graphicsProfile>,
  settings: LightingSettings,
) {
  return {
    ...budget,
    dynamic: budget.dynamic && settings.realtime,
    lamps: budget.lamps && settings.realtime,
    reflection: budget.reflection && settings.reflections,
    volumetric: settings.volumetric && settings.realtime,
  };
}
