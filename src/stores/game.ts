"use client";
import { create } from "zustand";
import type { State, Command } from "@/game/engine";
export type Panel =
  | "market"
  | "inventory"
  | "orders"
  | "qc"
  | "customers"
  | "finance"
  | "upgrades"
  | "help"
  | "pause"
  | "customize"
  | "dayEnd"
  | null;
interface Store {
  game: State | null;
  panel: Panel;
  busy: boolean;
  error: string;
  mode: string;
  paused: boolean;
  quality: "Rendah" | "Sedang" | "Tinggi";
  setPanel: (p: Panel) => void;
  setQuality: (q: Store["quality"]) => void;
  load: () => Promise<void>;
  send: (c: Command) => Promise<void>;
  clearError: () => void;
}
let queue = Promise.resolve();
export const useGame = create<Store>((set) => ({
  game: null,
  panel: null,
  busy: false,
  error: "",
  mode: "Lokal",
  paused: false,
  quality: "Sedang",
  setQuality: (quality) => set({ quality }),
  setPanel: (panel) =>
    set({ panel, paused: panel === "pause" || panel === "dayEnd" }),
  clearError: () => set({ error: "" }),
  load: async () => {
    try {
      const r = await fetch("/api/game");
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      set({ game: d.state, mode: d.mode, error: "" });
    } catch (e) {
      set({ error: String(e) });
    }
  },
  send: async (command) => {
    const task = async () => {
      if (command.type !== "tick") set({ busy: true, error: "" });
      try {
        const r = await fetch("/api/game", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(command),
        });
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        set({ game: d.state });
      } catch (e) {
        set({ error: e instanceof Error ? e.message : "Koneksi gagal." });
      } finally {
        set({ busy: false });
      }
    };
    queue = queue.then(task, task);
    await queue;
  },
}));
