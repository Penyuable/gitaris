import sharp from "sharp";
import { maxLogoBytes } from "../game/customization";

export async function convertLogo(input: string) {
  const prefix = "data:image/png;base64,";
  if (!input.startsWith(prefix)) throw Error("Gunakan gambar PNG.");
  const bytes = Buffer.from(input.slice(prefix.length), "base64");
  if (bytes.length > maxLogoBytes) throw Error("Logo maksimal 2 MB.");
  if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a")
    throw Error("Berkas bukan PNG.");
  try {
    const result = await sharp(bytes, {
      limitInputPixels: 16777216,
      failOn: "warning",
    })
      .resize(256, 256, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();
    return "data:image/webp;base64," + result.toString("base64");
  } catch {
    throw Error(
      "PNG rusak atau terlalu besar. Gunakan gambar hingga 16 megapiksel.",
    );
  }
}
