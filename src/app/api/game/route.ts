import { convertLogo } from "@/server/logo";
import { maxLogoBytes } from "@/game/customization";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { gameRequest } from "@/server/persistence";
import { isAllowedOrigin } from "@/server/request-origin";
export const runtime = "nodejs";
const schema = z
  .object({
    type: z.enum([
      "tick",
      "new",
      "open",
      "openStore",
      "closeStore",
      "customize",
      "buyDecoration",
      "toggleDecoration",
      "purchase",
      "listOnline",
      "unlist",
      "sellOnline",
      "declineOnline",
      "bidUsed",
      "buyUsed",
      "receive",
      "qc",
      "repair",
      "return",
      "price",
      "display",
      "offer",
      "sale",
      "reject",
      "upgrade",
      "hire",
      "schedule",
    ]),
    logo: z
      .string()
      .max(4 * Math.ceil(maxLogoBytes / 3) + 22)
      .nullable()
      .optional(),
    active: z.boolean().optional(),
    id: z.string().max(100).optional(),
    productId: z.string().max(30).optional(),
    supplierId: z.string().max(30).optional(),
    price: z.number().int().optional(),
    checks: z.array(z.boolean()).max(6).optional(),
    fullPrice: z.boolean().optional(),
    name: z.string().trim().min(2).max(32).optional(),
    color: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    style: z.enum(["cozy", "modern", "industrial"]).optional(),
  })
  .strict();
async function session() {
  const jar = await cookies();
  let id = jar.get("senar-save")?.value;
  if (!id || !/^[a-f0-9-]{36}$/.test(id)) {
    id = crypto.randomUUID();
    jar.set("senar-save", id, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 31536000,
      path: "/",
    });
  }
  return id;
}
export async function GET() {
  try {
    return NextResponse.json(
      {
        state: await gameRequest(await session()),
        mode: process.env.DATABASE_URL ? "PostgreSQL" : "Lokal",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Penyimpanan tidak dapat dibuka. Periksa konfigurasi server." },
      { status: 500 },
    );
  }
}
export async function POST(req: Request) {
  try {
    if (!isAllowedOrigin(req))
      return NextResponse.json(
        { error: "Origin tidak diizinkan." },
        { status: 403 },
      );
    const command = schema.parse(await req.json());
    if (command.logo !== undefined) {
      if (command.type !== "customize")
        throw Error("Logo hanya dapat diubah lewat Desain toko.");
      if (command.logo !== null) command.logo = await convertLogo(command.logo);
    }
    return NextResponse.json({
      state: await gameRequest(await session(), command),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Perintah gagal." },
      { status: 400 },
    );
  }
}
