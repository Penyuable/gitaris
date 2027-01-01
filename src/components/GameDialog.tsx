"use client";

import { useEffect, useRef } from "react";
import { money } from "@/game/engine";
import { useMobile } from "./useMobile";
import { X } from "lucide-react";
import { useGame, type Panel } from "@/stores/game";

const titles = {
  more: "Menu toko",
  market: "Tokopaedi",
  inventory: "Inventori toko",
  orders: "Pengiriman",
  qc: "Quality control",
  customers: "Pelanggan & kasir",
  finance: "Keuangan toko",
  team: "Tim & rekrutmen",
  upgrades: "Kembangkan toko",
  help: "Panduan bermain",
  pause: "Permainan dijeda",
  customize: "Desain tokomu",
  dayEnd: "Tutup toko",
};

export default function GameDialog({
  panel,
  children,
  title,
  onClose,
  variant,
}: {
  panel: NonNullable<Panel>;
  children: React.ReactNode;
  title?: string;
  onClose?: () => void;
  variant?: "notice";
}) {
  const mobile = useMobile();
  const balance = useGame((s) =>
    panel === "market" && mobile ? s.game?.cash : undefined,
  );
  const setPanel = useGame((s) => s.setPanel);
  const dismiss = onClose ?? (() => setPanel(null));
  const dialog = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    close.current?.focus();
    const trapFocus = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const targets = Array.from(
        dialog.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]',
        ) ?? [],
      ).filter((el) => el.getClientRects().length > 0);
      if (!targets.length) {
        e.preventDefault();
        return;
      }
      const first = targets[0],
        last = targets[targets.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first ||
          !dialog.current?.contains(document.activeElement))
      ) {
        e.preventDefault();
        last.focus();
      } else if (
        !e.shiftKey &&
        (document.activeElement === last ||
          !dialog.current?.contains(document.activeElement))
      ) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, [panel]);
  return (
    <div
      className={`modal-backdrop${variant === "notice" ? " workflow-backdrop" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <section
        ref={dialog}
        className={`modal ${panel === "market" ? "wide" : ""}${variant === "notice" ? " workflow-dialog" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-dialog-title"
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {panel === "pause"
                ? "ISTIRAHAT SEJENAK"
                : "SENAR · MANAJEMEN TOKO"}
            </span>
            <h2 id="game-dialog-title">{title ?? titles[panel]}</h2>
            {balance !== undefined && (
              <div className="market-cash" role="status">
                Kas toko {money(balance)}
              </div>
            )}
          </div>
          <button
            ref={close}
            className="icon-button"
            onClick={dismiss}
            aria-label="Tutup panel"
          >
            <X size={21} />
            <kbd>ESC</kbd>
          </button>
        </div>
        <div className="modal-content" key={panel} data-panel={panel}>
          {children}
        </div>
      </section>
    </div>
  );
}
