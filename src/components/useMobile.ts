"use client";
import { useSyncExternalStore } from "react";
import { mobileQuery } from "@/game/mobile";
function subscribe(change: () => void) {
  const query = window.matchMedia(mobileQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}
// iPadOS can request the desktop site and report a fine pointer when a
// trackpad is attached, so also detect the hardware directly.
export function isIPad() {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}
function snapshot() {
  return window.matchMedia(mobileQuery).matches || isIPad();
}
export function useMobile() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
