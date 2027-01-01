"use client";
import { createPortal } from "react-dom";

export default function NoticeLayer({
  children,
  mobile = false,
}: {
  children: React.ReactNode;
  mobile?: boolean;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className={`game-notice notice-above-dialogs${mobile ? " mobile-notice" : ""}`}
      data-top-notice
      role="status"
    >
      {children}
    </div>,
    document.body,
  );
}
