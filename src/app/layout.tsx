import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "SENAR — Guitar Store Simulator",
  description: "Bangun toko musik impianmu. Simulasi bisnis gitar 3D.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
