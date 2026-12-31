// Touch-first devices (including iPad in landscape) always need the touch HUD,
// regardless of how wide the viewport is in CSS pixels.
export const mobileQuery =
  "(max-width: 760px), (max-height: 540px) and (max-width: 1024px), (pointer: coarse)";

export function joystickVector(x: number, y: number, radius: number) {
  const length = Math.hypot(x, y);
  if (length < radius * 0.12 || !radius) return { x: 0, y: 0 };
  const scale = 1 / Math.max(radius, length);
  return { x: x * scale, y: y * scale };
}

// Convert the stick's screen axes to ground-plane movement after orbiting.
export function groundMotion(x: number, y: number, azimuth: number) {
  const cos = Math.cos(azimuth),
    sin = Math.sin(azimuth);
  return { dx: x * cos + y * sin, dz: y * cos - x * sin };
}
export function stationAt(x: number, z: number) {
  if (x > 5.6 || z > 4.15) return "inventory";
  if (x > 2 && z < -1) return "qc";
  if (x > 2 && z > 1) return "orders";
  if (x < -2 && z > 0.8) return "market";
  return "customers";
}
export const stationNames = {
  inventory: "Inventori",
  qc: "Meja quality control",
  orders: "Area pengiriman",
  market: "Komputer · Tokopaedi",
  customers: "Pelanggan & kasir",
};
export const shortNames = {
  inventory: "Stok",
  qc: "Periksa",
  orders: "Paket",
  market: "Belanja",
  customers: "Layani",
};

export function expansionBlocked(x: number, z: number, racks: number) {
  if (x > 5.55 && (z < -2.3 || (z > 2.32 && z < 3.8))) return true;
  if (racks > 0 && Math.abs(x - 2.42) < 1.53 && Math.abs(z - 3.4) < 0.52)
    return true;
  for (let row = 0; row < 2; row++) {
    if (Math.abs(z - (5.8 + row * 3)) > 0.72) continue;
    if (Math.abs(x + 3.15) < 1.75 || Math.abs(x - 7.25) < 1.75) return true;
    if (racks > row + 1 && Math.abs(x - 2.42) < 1.53) return true;
  }
  return false;
}
