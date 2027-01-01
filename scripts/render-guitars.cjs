// Run with node --import tsx scripts/render-guitars.cjs after updating meshes.
// Supersample the actual Three.js triangles without a browser or a WebGL context.
const {
  buildInstrument,
  mapleGrain,
} = require("../src/components/Instrument.tsx");
const { catalog } = require("../src/game/catalog.ts");
const { Color, Vector3 } = require("three");
const sharp = require("sharp");
const { mkdirSync } = require("node:fs");
mkdirSync("public/guitars", { recursive: true });

async function render(p) {
  const g = buildInstrument(p).rotateY(-0.19);
  const w = 960,
    h = 2160,
    scale = 1030;
  const pixels = Buffer.alloc(w * h * 4),
    depth = new Float32Array(w * h).fill(-Infinity);
  const { position, color, normal } = g.attributes;
  const key = new Vector3(-0.55, 0.7, 0.9).normalize();
  const fill = new Vector3(0.9, 0.3, 0.1).normalize();
  const vertex = (i) => [
    w / 2 + position.getX(i) * scale,
    h / 2 - (position.getY(i) - 0.52) * scale,
    position.getZ(i),
  ];
  const base = new Color(),
    lit = new Color(),
    n = new Vector3();
  for (let i = 0; i < position.count; i += 3) {
    const wood = p.subcategory === "PRS-style" && g.attributes.uv.getX(i) > 0;
    const [ax, ay, az] = vertex(i),
      [bx, by, bz] = vertex(i + 1),
      [cx, cy, cz] = vertex(i + 2);
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (d >= -1e-8) continue;
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      right = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)));
    const top = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      bottom = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
    const mix = (attr, k, a, b, c) =>
      attr.array[i * 3 + k] * a +
      attr.array[i * 3 + k + 3] * b +
      attr.array[i * 3 + k + 6] * c;
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d,
          b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d,
          c = 1 - a - b;
        if (a < 0 || b < 0 || c < 0) continue;
        const l = y * w + x,
          z = az * a + bz * b + cz * c;
        if (z <= depth[l]) continue;
        depth[l] = z;
        n.set(
          mix(normal, 0, a, b, c),
          mix(normal, 1, a, b, c),
          mix(normal, 2, a, b, c),
        ).normalize();
        base.setRGB(
          mix(color, 0, a, b, c),
          mix(color, 1, a, b, c),
          mix(color, 2, a, b, c),
        );
        if (wood) {
          const uv = g.attributes.uv;
          base.multiplyScalar(
            mapleGrain(
              a * uv.getX(i) + b * uv.getX(i + 1) + c * uv.getX(i + 2),
              a * uv.getY(i) + b * uv.getY(i + 1) + c * uv.getY(i + 2),
            ),
          );
        }
        lit
          .copy(base)
          .multiplyScalar(
            0.29 +
              0.9 * Math.max(0, n.dot(key)) +
              0.39 * Math.max(0, n.dot(fill)),
          );
        lit.addScalar(0.33 * Math.pow(Math.max(0, n.dot(key)), 16));
        pixels.writeUIntBE(lit.getHex(), 4 * l, 3);
        pixels[4 * l + 3] = 255;
      }
  }
  g.dispose();
  await sharp(pixels, { raw: { width: w, height: h, channels: 4 } })
    .resize(320, 720)
    .webp({ lossless: true })
    .toFile("public/guitars/" + p.id + ".webp");
}
(async () => {
  for (const product of catalog.filter(
    (p) =>
      p.category === "Gitar" &&
      (!process.env.PRODUCT_ID || p.id === process.env.PRODUCT_ID),
  ))
    await render(product);
})();
