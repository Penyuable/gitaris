import { isIPv4 } from "node:net";

export const missingSession =
  "Sesi toko tidak terbaca. Aktifkan cookie untuk situs ini dan buka kembali alamat game yang sama.";
export function validSaveId(value?: string) {
  return value && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)
    ? value
    : undefined;
}

export function secureSaveCookie(request: Request) {
  const url = new URL(request.url);
  if (url.protocol !== "http:") return true;
  const host = request.headers.get("host");
  if (!host) return true;
  try {
    const { hostname } = new URL("http://" + host);
    if (
      hostname === "localhost" ||
      hostname === "[::1]" ||
      hostname.endsWith(".local")
    )
      return false;
    if (isIPv4(hostname)) {
      const [a, b] = hostname.split(".").map(Number);
      if (
        a === 127 ||
        a === 10 ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
      )
        return false;
    }
  } catch {
    return true;
  }
  return process.env.NODE_ENV === "production";
}

const invites = new Map<string, { owner: string; expires: number }>();
export function issueInvite(owner: string, now = Date.now()) {
  for (const [code, entry] of invites) {
    if (entry.owner === owner || entry.expires <= now) invites.delete(code);
  }
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code: string;
  do {
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(12)),
      (n) => alphabet[n % 32],
    ).join("");
  } while (invites.has(code));
  invites.set(code, { owner, expires: now + 300000 });
  return code;
}
export function redeemInvite(input: string, current: string, now = Date.now()) {
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  const invite = invites.get(code);
  if (!invite || invite.expires <= now)
    throw Error(
      "Kode salah, kedaluwarsa, atau sudah dipakai. Buat kode baru di perangkat pertama.",
    );
  if (invite.owner === current)
    throw Error("Toko ini sudah aktif di perangkatmu.");
  invites.delete(code);
  return invite.owner;
}
