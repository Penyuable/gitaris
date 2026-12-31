import { convertLogo } from "@/server/logo";
import { maxLogoBytes } from "@/game/customization";
import {
  issueInvite,
  redeemInvite,
  missingSession,
  secureSaveCookie,
  validSaveId,
} from "@/server/save-session";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { gameRequest } from "@/server/persistence";
import { isAllowedOrigin, commandToken } from "@/server/request-origin";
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
      "bidSalary",
      "hire",
      "schedule",
    ]),
    logo: z
      .string()
      .max(4 * Math.ceil(maxLogoBytes / 3) + 22)
      .nullable()
      .optional(),
    fixture: z.enum(["table", "cabinet"]).optional(),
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
    sky: z.enum(["auto", "day", "night"]).optional(),
  })
  .strict();
const pairing = z.discriminatedUnion("type", [
  z.object({ type: z.literal("createInvite") }).strict(),
  z
    .object({ type: z.literal("linkDevice"), code: z.string().min(1).max(32) })
    .strict(),
  z.object({ type: z.literal("restoreHome") }).strict(),
]);
function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: secureSaveCookie(req),
    maxAge: 31536000,
    path: "/",
  };
}
function noSession() {
  return NextResponse.json(
    { error: missingSession },
    {
      status: 401,
      headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
    },
  );
}
export async function GET(req: Request) {
  try {
    const jar = await cookies();
    let id = validSaveId(jar.get("senar-save")?.value);
    if (!id) {
      if (req.headers.get("x-existing-save") === "1") return noSession();
      id = crypto.randomUUID();
      jar.set("senar-save", id, cookieOptions(req));
    }
    return NextResponse.json(
      {
        state: await gameRequest(id),
        commandToken: commandToken(id),
        linked: !!validSaveId(jar.get("senar-home")?.value),
        mode: process.env.DATABASE_URL ? "PostgreSQL" : "Lokal",
      },
      { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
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
    const jar = await cookies();
    const id = validSaveId(jar.get("senar-save")?.value);
    if (!isAllowedOrigin(req, id))
      return NextResponse.json(
        {
          error:
            "Permintaan ditolak. Muat ulang game di tab browser lewat tautan asli.",
        },
        { status: 403 },
      );
    if (!id) return noSession();
    const body = await req.json();
    const action = pairing.safeParse(body);
    if (action.success) {
      if (
        !req.headers.has("origin") ||
        req.headers.get("content-type")?.split(";")[0] !== "application/json"
      )
        return NextResponse.json(
          { error: "Permintaan perangkat tidak valid." },
          { status: 403 },
        );
      const home = validSaveId(jar.get("senar-home")?.value);
      const data = action.data;
      const options = cookieOptions(req);
      const headers = { "Cache-Control": "no-store" };
      if (data.type === "restoreHome") {
        if (!home) throw Error("Tidak ada toko sebelumnya.");
        const state = await gameRequest(home);
        jar.set("senar-save", home, options);
        jar.set("senar-home", "", { ...options, maxAge: 0 });
        return NextResponse.json(
          { state, linked: false, commandToken: commandToken(home) },
          { headers },
        );
      }
      if (home)
        throw Error(
          "Kembali ke toko awal sebelum menghubungkan perangkat lain.",
        );
      if (data.type === "createInvite") {
        return NextResponse.json({ code: issueInvite(id) }, { headers });
      }
      const owner = redeemInvite(data.code, id);
      const state = await gameRequest(owner);
      jar.set("senar-home", id, options);
      jar.set("senar-save", owner, options);
      return NextResponse.json(
        { state, linked: true, commandToken: commandToken(owner) },
        { headers },
      );
    }
    const command = schema.parse(body);
    if (command.type === "new" && validSaveId(jar.get("senar-home")?.value))
      throw Error("Mulai ulang dari perangkat pertama.");
    if (command.logo !== undefined) {
      if (command.type !== "customize")
        throw Error("Logo hanya dapat diubah lewat Desain toko.");
      if (command.logo !== null) command.logo = await convertLogo(command.logo);
    }
    return NextResponse.json({
      state: await gameRequest(id, command),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Perintah gagal." },
      { status: 400 },
    );
  }
}
