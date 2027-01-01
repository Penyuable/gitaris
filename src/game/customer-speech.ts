export function customerComplaint(
  reason: "empty" | "unavailable" | "budget",
  random: number,
  product = "barang ini",
) {
  const lines =
    reason === "empty"
      ? [
          "Wah, kok belum ada barang yang dipajang ya?",
          "Kapan restock, Bang? Saya mampir lagi nanti.",
          "Etalasenya masih kosong nih. Belanja lagi kapan, Kak?",
          "Belum ada yang dijual? Oke, saya balik lagi nanti!",
          "Mau cari gitar, tapi display-nya kosong. Ditunggu stok barunya!",
        ]
      : reason === "unavailable"  
        ? [
            `${product} sudah tidak tersedia ya? Saya kembali lain waktu.`,
            `Yah, ${product} sudah habis. Kabari kalau restock, Bang!`,
            `Saya cari ${product}, tapi stoknya belum ada. Nanti mampir lagi.`,
            `Belum rezeki dapat ${product} hari ini. Saya pamit dulu, Kak.`,
          ]
        : [
            `Harga ${product} bikin dompet saya menjerit, Bang!`,
            `${product} keren, tapi harganya di luar budget saya. Saya pamit dulu.`,
            `Waduh, ${product} belum terjangkau. Saya nabung dulu ya, Kak.`,
            `Budget saya belum cukup buat ${product}. Balik lagi lain waktu!`,
            `${product} harganya tinggi banget buat saya. Cari yang lain dulu, Bang.`,
          ];
  const index = Math.min(
    lines.length - 1,
    Math.max(0, Math.floor(random * lines.length)),
  );
  return lines[index];
}
