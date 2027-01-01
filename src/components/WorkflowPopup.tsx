"use client";
import { Box, CheckCheck, Package, Truck } from "lucide-react";
import { catalog } from "@/game/catalog";
import type { WorkflowAlert } from "@/game/workflow-alerts";
import { useGame } from "@/stores/game";
import GameDialog from "./GameDialog";

export default function WorkflowPopup({ alert }: { alert: WorkflowAlert }) {
  const { game, dismissAlert, setPanel, openWarehouse } = useGame();
  if (!game) return null;
  const arrival = alert.kind === "arrival";
  const records = arrival
    ? game.orders.filter((order) => alert.ids.includes(order.id))
    : game.inventory.filter((item) => alert.ids.includes(item.id));
  const products = records.map((record) =>
    catalog.find((p) => p.id === record.productId)!,
  );
  const defects =
    !arrival &&
    game.inventory.some(
      (item) => alert.ids.includes(item.id) && item.defective,
    );
  const received =
    arrival &&
    records.every(
      (record) => "status" in record && record.status === "Diterima",
    );
  return (
    <GameDialog
      variant="notice"
      panel={arrival ? "orders" : "inventory"}
      title={arrival ? "Barang sudah datang!" : "Quality control selesai!"}
      onClose={dismissAlert}
    >
      <div className="workflow-notice" data-workflow={alert.kind}>
        <div className="workflow-notice-icon">
          {arrival ? <Truck size={34} /> : <CheckCheck size={34} />}
        </div>
        <p className="workflow-notice-lead">
          {alert.ids.length} barang{" "}
          {arrival ? "tiba di toko" : "selesai diperiksa"}
        </p>
        <ul className="workflow-products">
          {products.slice(0, 4).map((product, index) => (
            <li key={index}>
              <Package size={16} />
              {product.name}
            </li>
          ))}
        </ul>
        {products.length > 4 && (
          <p className="muted">Dan {products.length - 4} barang lainnya.</p>
        )}
        <p>
          {arrival
            ? received
              ? "Tim sudah menerima paketmu. Lanjutkan pemeriksaan di meja QC."
              : "Paketmu siap diterima di area pengiriman. Setelah itu, periksa kondisinya di meja QC."
            : defects
              ? "Hasil pemeriksaan tersimpan di gudang. Ada barang yang perlu diperbaiki atau diretur sebelum dipajang."
              : "Barang sudah masuk gudang dan siap dijual. Buka gudang untuk mengatur harga atau memajangnya di toko."}
        </p>
        <div className="button-row">
          <button
            className="primary"
            onClick={() => {
              if (arrival) setPanel(received ? "qc" : "orders");
              else openWarehouse();
              dismissAlert();
            }}
          >
            {arrival ? <Truck size={17} /> : <Box size={17} />}
            {arrival
              ? received
                ? "Lanjut ke QC"
                : "Lihat pengiriman"
              : "Buka gudang"}
          </button>
          <button onClick={dismissAlert}>Nanti dulu</button>
        </div>
      </div>
    </GameDialog>
  );
}
