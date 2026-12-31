export type Category = "Gitar" | "Efek" | "Aksesori";
export interface Product {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: Category;
  subcategory: string;
  color: string;
  purchasePrice: number;
  marketPrice: number;
  rarity: string;
  popularity: number;
  specifications: Record<string, string>;
  description: string;
  modelUrl: string;
  image: string;
}
const entries: [string, string, Category, string, number, string][] = [
  ["Fendi", "Coast 60", "Gitar", "Strat-style", 3500000, "#ad5821"],
  ["Fendi", "Daybreak", "Gitar", "Tele-style", 4200000, "#497b81"],
  ["Gisbon", "Ember One", "Gitar", "Les Paul-style", 6500000, "#b96539"],
  ["Pieres", "Aurora 24", "Gitar", "PRS-style", 8000000, "#818bbf"],
  ["Ibanex", "Velocity", "Gitar", "Superstrat", 3900000, "#636b73"],
  ["Yahema", "Breeze 112", "Gitar", "Double cut", 2100000, "#cfdbc7"],
  ["Squeer", "Sunday Club", "Gitar", "Strat-style", 2600000, "#dc947b"],
  ["Epitone", "Maple Hollow", "Gitar", "Hollow body", 4800000, "#b78041"],
  ["Yahema", "Cedar Folk", "Gitar", "Acoustic", 1700000, "#d5ae75"],
  ["Fendi", "Low Tide", "Gitar", "Bass", 3900000, "#8dada1"],
  ["Pieres", "Midnight SE", "Gitar", "PRS-style", 5600000, "#4e6673"],
  ["Ibanex", "Nova Seven", "Gitar", "Superstrat", 6100000, "#91809e"],
  ["Bossin", "Amber Drive", "Efek", "Overdrive", 650000, "#b99555"],
  ["Bossin", "Iron Dist", "Efek", "Distortion", 720000, "#be7864"],
  ["Nuxon", "Cloud Echo", "Efek", "Delay", 850000, "#7cabb9"],
  ["Nuxon", "Ocean Room", "Efek", "Reverb", 920000, "#748fbc"],
  ["Valetonix", "Prism FX", "Efek", "Multi-effects", 1700000, "#68756a"],
  ["Lino Six", "Orbit Mini", "Efek", "Amp modeler", 2800000, "#747c87"],
  ["Bossin", "Velvet Fuzz", "Efek", "Fuzz", 590000, "#a083ae"],
  ["Nuxon", "Bloom Chorus", "Efek", "Chorus", 680000, "#7db3a8"],
  ["Senara", "Pure Nickel 10", "Aksesori", "Senar", 65000, "#b1bfa0"],
  ["Senara", "Studio Cable", "Aksesori", "Kabel", 110000, "#6b7377"],
  ["Senara", "Canvas Strap", "Aksesori", "Strap", 90000, "#c7a476"],
  ["Senara", "Clip Tune", "Aksesori", "Tuner", 125000, "#555f60"],
  ["Senara", "Soft Grip", "Aksesori", "Capo", 75000, "#ad855e"],
  ["Senara", "Pocket Picks", "Aksesori", "Pick", 20000, "#d3b985"],
  ["Senara", "Home Stand", "Aksesori", "Stand", 145000, "#616b60"],
  ["Senara", "Tour Bag", "Aksesori", "Gig bag", 280000, "#69746a"],
  ["Senara", "Road Case", "Aksesori", "Hard case", 750000, "#876c54"],
  ["Senara", "Power Hub", "Aksesori", "Power supply", 390000, "#647379"],
  ["Fendi", "Drift 62", "Gitar", "Jazzmaster offset", 4600000, "#79bfd0"],
  ["Gisbon", "Devil Twin", "Gitar", "SG-style", 5900000, "#a32737"],
];
export const catalog: Product[] = entries.map(
  (
    [brand, model, category, subcategory, purchasePrice, color],
    i,
  ): Product => ({
    id: `p${i + 1}`,
    name: `${brand} ${model}`,
    brand,
    model,
    category,
    subcategory,
    color,
    purchasePrice,
    marketPrice: Math.round((purchasePrice * 1.28) / 1000) * 1000,
    rarity: i === 3 ? "Langka" : "Reguler",
    popularity: 65 + (i % 30),
    specifications:
      category === "Gitar"
        ? {
            Body: subcategory,
            Neck: "Maple · satin",
            Pickup:
              subcategory === "Double cut" || model === "Coast 60"
                ? "2 single coil + 1 humbucker"
                : subcategory === "Acoustic"
                  ? "Akustik"
                  : subcategory === "Tele-style" ||
                      subcategory === "Jazzmaster offset"
                    ? "2 single coil"
                    : [
                          "Superstrat",
                          "PRS-style",
                          "SG-style",
                          "Les Paul-style",
                          "Hollow body",
                          "Bass",
                        ].includes(subcategory)
                      ? "2 dual coil"
                      : "3 single coil",
            Senar:
              (subcategory === "Bass" ? 4 : model === "Nova Seven" ? 7 : 6) +
              " · nickel",
          }
        : { Material: "Studio grade", Garansi: "12 bulan" },
    description: `${subcategory} pilihan untuk musisi. Desain orisinal, siap menemani perjalanan musikmu.`,
    modelUrl: "procedural",
    image: category === "Gitar" ? `/guitars/p${i + 1}.webp` : "procedural",
  }),
);
export const suppliers = [
  {
    id: "resmi",
    name: "Nada Nusantara",
    rating: 4.9,
    multiplier: 1,
    shipping: 50000,
    minutes: 30,
    defect: 0.06,
  },
  {
    id: "hemat",
    name: "Gudang Melodi",
    rating: 4.4,
    multiplier: 0.92,
    shipping: 75000,
    minutes: 50,
    defect: 0.24,
  },
];
