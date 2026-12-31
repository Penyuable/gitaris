"use client";
import { create } from "zustand";
import type { State, Command } from "@/game/engine";
export type Panel =
  | "more"
  | "market"
  | "inventory"
  | "orders"
  | "qc"
  | "customers"
  | "finance"
  | "team"
  | "upgrades"
  | "help"
  | "pause"
  | "customize"
  | "dayEnd"
  | null;
interface Store {
  game: State | null;
  panel: Panel;
  linked: boolean;
  invite: string;
  busy: boolean;
  error: string;
  mode: string;
  paused: boolean;
  bloom: boolean;
  setBloom: (value: boolean) => void;
  quality: "Rendah" | "Sedang" | "Tinggi";
  setPanel: (p: Panel) => void;
  setQuality: (q: Store["quality"]) => void;
  load: () => Promise<void>;
  send: (c: Command) => Promise<void>;
  clearError: () => void;
}
let queue = Promise.resolve();
let loading: Promise<void> | undefined;
let pending = 0;
let commandToken = "";

export const useGame = create<Store>((set, get) => ({
  game: null,
  panel: null,
  linked: false,
  invite: "",
  busy: false,
  error: "",
  mode: "Lokal",
  paused: false,
  bloom: false,
  setBloom: (bloom) => {
    set({ bloom });
    try {
      localStorage.setItem("senar.bloom", bloom ? "1" : "0");
    } catch {
      /* Storage can be unavailable in private browsing. */
    }
  },
  quality: "Sedang",
  setQuality: (quality) => set({ quality }),
  setPanel: (panel) => {
    const resume = get().panel === "pause" && panel === null;
    set({ panel, invite: "", paused: panel === "pause" || panel === "dayEnd" });
    if (resume) void get().load();
  },
  clearError: () => set({ error: "" }),
  load: () => {
    // Strict Mode may request the first save twice before the cookie is set.
    if (loading) return loading;
    const read = async () => {
      try {
        const r = await fetch("/api/game", {
          cache: "no-store",
          mode: "same-origin",
          credentials: "same-origin",
          headers: get().game ? { "X-Existing-Save": "1" } : {},
        });
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        commandToken = d.commandToken;
        set({ game: d.state, mode: d.mode, linked: !!d.linked, error: "" });
      } catch (e) {
        set({ error: e instanceof Error ? e.message : "Koneksi gagal." });
      }
    };
    queue = queue.then(read, read);
    loading = queue.finally(() => {
      loading = undefined;
    });
    return loading;
  },
  send: async (command) => {
    const tick = command.type === "tick";
    if (tick && (pending || loading || !get().game?.open)) return;
    pending++;
    const task = async () => {
      if (command.type !== "tick") set({ busy: true, error: "" });
      try {
        const r = await fetch("/api/game", {
          method: "POST",
          mode: "same-origin",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-Senar-Command": commandToken,
          },
          body: JSON.stringify(command),
        });
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        if (command.type === "createInvite") {
          if (get().panel === "pause") set({ invite: d.code });
        } else if (
          command.type === "linkDevice" ||
          command.type === "restoreHome"
        ) {
          commandToken = d.commandToken;
          set({
            game: d.state,
            linked: d.linked,
            invite: "",
            panel: null,
            paused: false,
          });
        } else set({ game: d.state });
      } catch (e) {
        set({ error: e instanceof Error ? e.message : "Koneksi gagal." });
      } finally {
        pending--;
        if (!tick) set({ busy: false });
      }
    };
    queue = queue.then(task, task);
    await queue;
  },
}));
