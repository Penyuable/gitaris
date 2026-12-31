export type SkyMode = "auto" | "day" | "night";
export type SkyWeights = { day: number; sunset: number; night: number };
export function isNight(mode: SkyMode, minute: number) {
  if (mode !== "auto") return mode === "night";
  const hour = ((minute % 1440) + 1440) % 1440;
  return hour >= 1080 || hour < 360;
}
// Blended day/sunset/night weights, with warm orange windows around sunrise
// and sunset so automatic mode transitions gradually instead of snapping.
const skyStops: [number, number, number, number][] = [
  [0, 0, 0, 1],
  [270, 0, 0, 1],
  [315, 0, 0.5, 0.5],
  [345, 0, 1, 0],
  [360, 0.08, 0.92, 0],
  [390, 0.45, 0.55, 0],
  [420, 0.85, 0.15, 0],
  [450, 1, 0, 0],
  [960, 1, 0, 0],
  [1005, 0.65, 0.35, 0],
  [1050, 0.15, 0.85, 0],
  [1072, 0, 1, 0],
  [1080, 0, 0.92, 0.08],
  [1110, 0, 0.6, 0.4],
  [1155, 0, 0.15, 0.85],
  [1200, 0, 0, 1],
  [1440, 0, 0, 1],
];
export function skyWeights(mode: SkyMode, minute: number): SkyWeights {
  if (mode === "day") return { day: 1, sunset: 0, night: 0 };
  if (mode === "night") return { day: 0, sunset: 0, night: 1 };
  const hour = ((minute % 1440) + 1440) % 1440;
  for (let i = 0; i < skyStops.length - 1; i++) {
    const a = skyStops[i],
      b = skyStops[i + 1];
    if (hour < a[0] || hour > b[0]) continue;
    const raw = (hour - a[0]) / (b[0] - a[0]);
    const t = raw * raw * (3 - 2 * raw);
    return {
      day: a[1] + (b[1] - a[1]) * t,
      sunset: a[2] + (b[2] - a[2]) * t,
      night: a[3] + (b[3] - a[3]) * t,
    };
  }
  return { day: 0, sunset: 0, night: 1 };
}
export function validateSkyMode(value: unknown): SkyMode {
  if (value !== "auto" && value !== "day" && value !== "night")
    throw Error("Pilih suasana otomatis, siang, atau malam.");
  return value;
}
export function starField(count: number) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const brightness = new Float32Array(count);
  let seed = 18371;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const y = random() * 2 - 1,
      angle = random() * Math.PI * 2,
      radius = 80;
    const ring = Math.sqrt(1 - y * y);
    positions.set(
      [
        Math.cos(angle) * ring * radius,
        y * radius,
        Math.sin(angle) * ring * radius,
      ],
      i * 3,
    );
    sizes[i] = 0.8 + random() * 1.8;
    brightness[i] = 0.3 + random() * 0.7;
  }
  return { positions, sizes, brightness };
}
