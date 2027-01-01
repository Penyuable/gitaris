export const surfaceProfiles = {
  wood: { roughness: 0.57, metalness: 0, normal: 0.15 },
  floor: { roughness: 0.42, metalness: 0, normal: 0.12 },
  plaster: { roughness: 0.94, metalness: 0, normal: 0.11 },
  metal: { roughness: 0.27, metalness: 0.94, normal: 0.05 },
  plastic: { roughness: 0.43, metalness: 0, normal: 0.035 },
  fabric: { roughness: 0.97, metalness: 0, normal: 0.12 },
  ceramic: { roughness: 0.24, metalness: 0, normal: 0.035 },
  paper: { roughness: 0.91, metalness: 0, normal: 0.08 },
} as const;
export type Surface = keyof typeof surfaceProfiles;

/** Seamless, deterministic tint/roughness/normal data, shared by surface type. */
export function surfaceMapData(surface: Surface, size = 128) {
  const heights = new Float32Array(size * size);
  const tau = Math.PI * 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      const fine =
        Math.sin(tau * (u * 37 + v * 29)) * Math.cos(tau * (v * 41 - u * 11));
      heights[y * size + x] =
        surface === "wood" || surface === "floor"
          ? 0.5 +
            0.27 * Math.sin(tau * (u * 13 + 0.22 * Math.sin(v * tau))) +
            0.09 * fine
          : surface === "fabric"
            ? 0.5 + 0.2 * Math.sin(tau * u * 32) * Math.sin(tau * v * 32)
            : 0.5 + fine * (surface === "metal" ? 0.08 : 0.18);
    }
  const albedo = new Uint8Array(size * size * 4),
    roughness = new Uint8Array(albedo.length),
    normal = new Uint8Array(albedo.length);
  const at = (x: number, y: number) =>
    heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        height = at(x, y);
      const shade = Math.round(255 * (0.91 + height * 0.09));
      albedo.set([shade, shade, shade, 255], i);
      const rough = Math.round(255 * (0.83 + height * 0.17));
      roughness.set([rough, rough, rough, 255], i);
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5,
        dy = (at(x, y + 1) - at(x, y - 1)) * 0.5;
      const length = Math.hypot(dx, dy, 1);
      normal.set(
        [
          Math.round((0.5 - (dx / length) * 0.5) * 255),
          Math.round((0.5 - (dy / length) * 0.5) * 255),
          Math.round((0.5 + 0.5 / length) * 255),
          255,
        ],
        i,
      );
    }
  return { size, albedo, roughness, normal };
}

/** Per-part material factors keep merged instruments at one draw call. */
export function instrumentSurface(
  color: string,
  finish = false,
): [number, number, number] {
  if (finish) return [0.22, 0, 1];
  if (
    [
      "#c2c9cc",
      "#88878a",
      "#939799",
      "#929694",
      "#686663",
      "#888379",
      "#82837a",
      "#858986",
    ].includes(color.toLowerCase())
  )
    return [0.24, 0.96, 0];
  if (
    ["#dfa867", "#e1b880", "#39251e", "#edbe80", "#43291d"].includes(
      color.toLowerCase(),
    )
  )
    return [0.59, 0, 0.08];
  return [0.42, 0, 0];
}
