import { PrismaClient } from "@prisma/client";
import { catalog } from "../src/game/catalog";
const db = new PrismaClient();
async function main() {
  for (const p of catalog) {
    await db.brand.upsert({
      where: { id: p.brand },
      create: { id: p.brand, name: p.brand },
      update: {},
    });
    await db.category.upsert({
      where: { id: p.category },
      create: { id: p.category, name: p.category },
      update: {},
    });
    await db.product.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        name: p.name,
        brandId: p.brand,
        categoryId: p.category,
        purchasePrice: p.purchasePrice,
        marketPrice: p.marketPrice,
        details: JSON.parse(JSON.stringify(p)),
      },
      update: { name: p.name, details: JSON.parse(JSON.stringify(p)) },
    });
  }
  console.log(`Seeded ${catalog.length} products`);
}
main().finally(() => db.$disconnect());
