import type { SkyMode } from "./night";
export const storeStyles = [
  {
    id: "cozy",
    name: "Cozy klasik",
    description: "Kayu hangat, nuansa santai, dan sentuhan vintage.",
    walls: "#eeeadc",
    floor: ["#c5a47c", "#cdae87", "#c9a980", "#d0b18b"],
    wood: "#aa8962",
    doors: "#bc9e77",
    top: "#e4d7b9",
    trim: "#81745c",
    fixtures: "#717a60",
  },
  {
    id: "modern",
    name: "Studio modern",
    description: "Putih bersih, kayu pucat, dan detail minimalis.",
    walls: "#e5ebec",
    floor: ["#c6c9c3", "#d1d4ce", "#cbd0c9", "#d9dad3"],
    wood: "#9caeae",
    doors: "#bccac7",
    top: "#e9efea",
    trim: "#586c71",
    fixtures: "#465c65",
  },
  {
    id: "industrial",
    name: "Loft industrial",
    description: "Dinding arang, kayu gelap, dan aksen metal.",
    walls: "#68716e",
    floor: ["#8b7967", "#92816d", "#a08c73", "#867663"],
    wood: "#5a625d",
    doors: "#788076",
    top: "#b5ac96",
    trim: "#3e4845",
    fixtures: "#303d3a",
  },
] as const;
export type StoreStyle = (typeof storeStyles)[number]["id"];
export const accentColors = [
  "#69755b",
  "#618c84",
  "#7186a0",
  "#aa7866",
  "#b79a5b",
  "#8b779c",
  "#424f53",
  "#c5c4ad",
];
export const decorations = [
  {
    id: "plants",
    name: "Sudut hijau",
    description: "Dua tanaman tambahan di sudut showroom.",
    price: 250000,
    icon: "plant",
  },
  {
    id: "vinyl",
    name: "Koleksi piringan hitam",
    description: "Tiga piringan dekoratif untuk dinding belakang.",
    price: 180000,
    icon: "disc",
  },
  {
    id: "rug",
    name: "Karpet geometris",
    description: "Karpet bermotif untuk area tengah toko.",
    price: 320000,
    icon: "rug",
  },
  {
    id: "bench",
    name: "Bangku pengunjung",
    description: "Tempat duduk kayu untuk sudut depan toko.",
    price: 800000,
    icon: "bench",
  },
  {
    id: "speakers",
    name: "Speaker showroom",
    description: "Sepasang speaker dekoratif di dekat display.",
    price: 650000,
    icon: "speaker",
  },
  {
    id: "lights",
    name: "Lampu aksen hangat",
    description: "Strip lampu dan cahaya tambahan di dinding gitar.",
    price: 450000,
    icon: "light",
  },
] as const;
export const maxLogoBytes = 2 * 1024 * 1024;
export interface Appearance {
  sky: SkyMode;
  logo?: string;
  name: string;
  color: string;
  style: StoreStyle;
  ownedDecorations: string[];
  placedDecorations: string[];
}
export const defaultAppearance = (): Appearance => ({
  sky: "auto",
  name: "Senar Music Store",
  color: accentColors[0],
  style: "cozy",
  ownedDecorations: [],
  placedDecorations: [],
});
export function validateAppearance(
  name: unknown,
  color: unknown,
  style: unknown,
): Pick<Appearance, "name" | "color" | "style"> {
  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 32 ||
    /[<>\u0000-\u001f\u007f]/.test(name)
  )
    throw Error(
      "Nama toko harus 2–32 karakter, tanpa karakter kontrol atau tanda < >.",
    );
  if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color))
    throw Error("Pilih warna toko yang valid.");
  if (!storeStyles.some((s) => s.id === style))
    throw Error("Gaya toko tidak tersedia.");
  return {
    name: name.trim(),
    color: color.toLowerCase(),
    style: style as StoreStyle,
  };
}
