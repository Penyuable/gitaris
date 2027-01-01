// Floor-space ambient occlusion. Approximate static furniture with its bounds,
// sampling only the texels close enough to be shaded by that object.
export type Blocker = {
  left: number;
  right: number;
  back: number;
  front: number;
  height: number;
};
export function floorLightmap(
  extra: number,
  blockers: Blocker[],
  projected: boolean,
  front = 0,
  density = 24,
) {
  const width = 11 + extra,
    depth = 8.8 + front;
  const w = Math.round(width * density),
    h = Math.round(depth * density);
  const pixels = new Uint8Array(w * h * 4);
  for (const b of blockers) {
    const reach = Math.min(0.85, b.height + 0.16);
    const dx = projected ? b.height / 3 : 0,
      dz = projected ? (-b.height * 7) / 12 : 0;
    const firstX = Math.max(
      0,
      Math.floor(((b.left + 5.5 - reach) * w) / width),
    );
    const lastX = Math.min(
      w,
      Math.ceil(((b.right + 5.5 + reach + dx) * w) / width),
    );
    const firstY = Math.max(
      0,
      Math.floor(((4.4 + front - b.front - reach) * h) / depth),
    );
    const lastY = Math.min(
      h,
      Math.ceil(((4.4 + front - b.back + reach - dz) * h) / depth),
    );
    for (let row = firstY; row < lastY; row++) {
      const z = 4.4 + front - ((row + 0.5) * depth) / h;
      for (let col = firstX; col < lastX; col++) {
        const x = ((col + 0.5) * width) / w - 5.5;
        const u = Math.max(b.left - x, 0, x - b.right);
        const v = Math.max(b.back - z, 0, z - b.front);
        const distance = Math.sqrt(u * u + v * v);
        // A tight contact lobe plus a wider, softer falloff anchors furniture
        // without making its entire surrounding floor uniformly dark.
        const occlusion = Math.max(0, 1 - distance / reach);
        let shade = 0.48 * occlusion ** 3 + 0.14 * occlusion ** 1.5;
        if (projected) {
          // Sweep the footprint away from the key light. The penumbra
          // widens as the projecting surface rises above the floor.
          const t = Math.min(
            1,
            Math.max(0, (x - b.right) / dx, (z - b.back) / dz),
          );
          const gap = Math.max(
            0,
            b.left + dx * t - x,
            z - b.front - dz * t,
            x - b.right - dx * t,
            b.back + dz * t - z,
          );
          const shadow = Math.max(0, 1 - gap / (0.1 + 0.14 * t));
          shade += 0.18 * shadow * (1 - shade);
        }
        const i = (row * w + col) * 4;
        pixels[i] = 40;
        pixels[i + 1] = 26;
        pixels[i + 2] = 18;
        const previous = pixels[i + 3] / 255;
        const strongest = Math.max(previous, shade);
        const combined =
          strongest + 0.2 * Math.min(previous, shade) * (1 - strongest);
        pixels[i + 3] = Math.round(Math.min(0.74, combined) * 255);
      }
    }
  }
  return { pixels, w, h };
}

/** Static wall/base and inside-corner AO; no depth/normal scene render required. */
export function wallLightmap(
  width: number,
  height: number,
  corner: "left" | "right",
) {
  const w = Math.ceil(width * 24),
    h = Math.ceil(height * 32);
  const pixels = new Uint8Array(w * h * 4);
  for (let row = 0; row < h; row++) {
    const y = ((row + 0.5) * height) / h;
    for (let col = 0; col < w; col++) {
      const x = (((corner === "left" ? col : w - 1 - col) + 0.5) * width) / w;
      const shade = 0.27 * Math.exp(-y / 0.24) + 0.19 * Math.exp(-x / 0.22);
      const i = (row * w + col) * 4;
      pixels[i] = 38;
      pixels[i + 1] = 33;
      pixels[i + 2] = 28;
      pixels[i + 3] = Math.round(Math.min(0.46, shade) * 255);
    }
  }
  return { pixels, w, h };
}

export function graphicsProfile(
  mobile: boolean,
  quality: "Rendah" | "Sedang" | "Tinggi",
  step: number,
  viewport = { width: 1920, height: 1080 },
) {
  const high = quality === "Tinggi";
  const light = quality === "Rendah" || step >= 2 || (mobile && step >= 1);
  const baseDpr = mobile
    ? Math.max(1.25, (high ? 2.5 : quality === "Sedang" ? 2 : 1.5) - step * 0.5)
    : high && step === 0
      ? 1.25
      : 1;
  // Bound total pixels as well as DPR: a 4K desktop should not silently cost
  // four times as much GPU work as the 1080p laptop this profile targets.
  const area = Number.isFinite(viewport.width * viewport.height)
    ? Math.max(1, viewport.width * viewport.height)
    : 1920 * 1080;
  const maxPixels = high && step === 0 ? 2560 * 1440 : 1920 * 1080;
  return {
    dynamic: !light && (!mobile || high),
    dpr: mobile ? baseDpr : Math.min(baseDpr, Math.sqrt(maxPixels / area)),
    mapSize: mobile || step > 0 ? 768 : 1024,
    lamps: high && step === 0,
    aoDensity: high && !mobile ? 48 : mobile ? 24 : 32,
    detail: high,
    // High keeps its defining effect even when automatic FPS adaptation runs.
    reflection: high,
    reflectionSize: mobile
      ? step > 0
        ? 128
        : 192
      : step >= 2
        ? 128
        : step === 1
          ? 192
          : 384,
    bloom: step < 2,
    bloomSize: mobile ? 256 : high ? 384 : 256,
    bloomFPS: mobile ? 15 : high ? 30 : 20,
  };
}

// Count sustained slow frames, ignoring tab switches and loading stalls.
export function frameMonitor(minFPS = 27) {
  let seconds = 0,
    frames = 0,
    slowWindows = 0;
  return (dt: number) => {
    if (dt <= 0 || dt > 0.5) {
      seconds = frames = slowWindows = 0;
      return false;
    }
    seconds += dt;
    frames++;
    if (seconds < 2) return false;
    slowWindows = frames / seconds < minFPS ? slowWindows + 1 : 0;
    frames = seconds = 0;
    if (slowWindows < 2) return false;
    slowWindows = 0;
    return true;
  };
}

/** Separate expensive render passes from the display's animation refresh rate. */
export function frameThrottle(fps: number) {
  let next = -Infinity;
  return (now: number) => {
    if (
      !Number.isFinite(now) ||
      !Number.isFinite(fps) ||
      fps <= 0 ||
      now < next
    )
      return false;
    next = now + 1000 / fps;
    return true;
  };
}
