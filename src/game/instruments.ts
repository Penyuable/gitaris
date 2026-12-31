import type { Product } from "./catalog";

// Front elevation. The centreline is x=0, the nut y=-80 and the bridge y=88.
// Each row is a cubic Bézier from the previous endpoint.
type Curve = [number, number, number, number, number, number];
export const outlines: Record<string, Curve[]> = {
  Strat: [
    [-36, 130, -56, 110, -34, 76],
    [-19, 51, -45, 41, -25, 6],
    [-18, -6, -12, 0, -14, 13],
    [-16, 31, -10, 32, 0, 32],
    [18, 35, 13, 22, 18, 18],
    [26, 10, 36, 34, 29, 49],
    [19, 73, 42, 77, 42, 98],
    [42, 119, 25, 130, 0, 130],
  ],
  Tele: [
    [-35, 130, -51, 112, -34, 77],
    [-21, 52, -42, 45, -30, 24],
    [-24, 14, -10, 11, 0, 14],
    [7, 16, 5, 37, 16, 33],
    [24, 31, 22, 18, 29, 23],
    [41, 35, 25, 51, 29, 63],
    [33, 77, 43, 81, 42, 102],
    [41, 124, 23, 130, 0, 130],
  ],
  Jazz: [
    [-29, 126, -57, 111, -37, 84],
    [-25, 68, -26, 66, -34, 48],
    [-40, 26, -18, -4, -14, 7],
    [-10, 16, -24, 38, 0, 33],
    [15, 31, 14, 20, 24, 15],
    [38, 6, 41, 24, 29, 39],
    [9, 61, 51, 73, 46, 105],
    [43, 127, 25, 135, 0, 130],
  ],
  PRS: [
    [-37, 130, -50, 103, -31, 75],
    [-16, 54, -44, 43, -24, 11],
    [-12, -3, -21, 12, -14, 23],
    [-10, 32, -6, 31, 0, 31],
    [16, 34, 21, 22, 19, 12],
    [30, 16, 31, 35, 25, 45],
    [13, 67, 41, 72, 41, 96],
    [41, 116, 24, 130, 0, 130],
  ],
  LP: [
    [-37, 130, -52, 97, -30, 72],
    [-16, 55, -39, 48, -30, 29],
    [-25, 17, -11, 12, 0, 14],
    [8, 14, 4, 36, 16, 36],
    [26, 36, 24, 22, 30, 24],
    [38, 27, 21, 49, 25, 61],
    [27, 71, 43, 80, 42, 98],
    [41, 118, 23, 130, 0, 130],
  ],
  SG: [
    [-30, 130, -47, 110, -35, 80],
    [-23, 53, -49, 34, -25, 7],
    [-28, 28, -14, 43, 0, 36],
    [15, 42, 29, 28, 25, 9],
    [49, 36, 23, 52, 35, 79],
    [47, 111, 28, 130, 0, 130],
  ],
  Folk: [
    [-40, 130, -55, 100, -33, 72],
    [-14, 50, -41, 46, -30, 25],
    [-20, 7, 20, 7, 30, 25],
    [41, 46, 14, 50, 33, 72],
    [55, 100, 40, 130, 0, 130],
  ],
};
export function style(p: Product) {
  switch (p.subcategory) {
    case "Tele-style":
      return "Tele";
    case "Jazzmaster offset":
      return "Jazz";
    case "PRS-style":
      return "PRS";
    case "Les Paul-style":
      return "LP";
    case "SG-style":
      return "SG";
    case "Acoustic":
      return "Folk";
    case "Hollow body":
      return "LP";
    default:
      return "Strat";
  }
}
export function pedalType(p: Product) {
  return p.brand === "Bossin"
    ? "treadle"
    : p.subcategory === "Multi-effects" || p.subcategory === "Amp modeler"
      ? "board"
      : "compact";
}
export function pickups(p: Product) {
  const body = style(p);
  return body === "Folk"
    ? []
    : body === "PRS"
      ? [54, 75]
      : body === "Strat" && p.subcategory !== "Bass"
        ? [44, 61, 77]
        : [45, 75];
}
