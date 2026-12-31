import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./mobile.css";
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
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
