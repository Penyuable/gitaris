export type SkyMode = "auto" | "day" | "night";
export function isNight(mode: SkyMode, minute: number) {
  if (mode !== "auto") return mode === "night";
  const hour = ((minute % 1440) + 1440) % 1440;
  return hour >= 1080 || hour < 360;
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
