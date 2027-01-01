"use client";
import { create } from "zustand";
import type { State, Command } from "@/game/engine";
import {
  DEFAULT_LIGHTING,
  readLightingSettings,
  writeLightingSettings,
  type LightingSettings,
  type LightingKey,
} from "./lighting-settings";
import {
  workflowAlerts,
  mergeWorkflowAlerts,
  type WorkflowAlert,
} from "@/game/workflow-alerts";
import {
  DEFAULT_GRAPHICS,
  isGraphicsQuality,
  readGraphicsSettings,
  writeGraphicsSettings,
  type GraphicsQuality,
} from "./graphics-settings";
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
  lighting: LightingSettings;
  setLighting: (key: LightingKey, value: boolean) => void;
  alerts: WorkflowAlert[];
  dismissAlert: () => void;
  inventoryFilter: string;
  openWarehouse: () => void;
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
  quality: GraphicsQuality;
  loadGraphics: () => void;
  graphicsSaveError: string | null;
  performanceStep: number;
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
  lighting: { ...DEFAULT_LIGHTING },
  setLighting: (key, value) => {
    if (!Object.hasOwn(DEFAULT_LIGHTING, key) || typeof value !== "boolean")
      return;
    const lighting = { ...get().lighting, [key]: value };
    const saved = writeLightingSettings(lighting);
    set({
      lighting,
      graphicsSaveError: saved
        ? null
        : "Pencahayaan diterapkan, tetapi browser memblokir penyimpanan. Pilihan hanya berlaku sampai halaman dimuat ulang.",
    });
  },
  alerts: [],
  dismissAlert: () => set((s) => ({ alerts: s.alerts.slice(1) })),
  inventoryFilter: "Semua",
  openWarehouse: () => {
    get().setPanel("inventory");
    set({ inventoryFilter: "Gudang" });
  },
  game: null,
  panel: null,
  linked: false,
  invite: "",
  busy: false,
  error: "",
  mode: "Lokal",
  paused: false,
  bloom: DEFAULT_GRAPHICS.bloom,
  graphicsSaveError: null,
  performanceStep: 0,
  loadGraphics: () =>
    set({ ...readGraphicsSettings(), lighting: readLightingSettings() }),
  setBloom: (bloom) => {
    const saved = writeGraphicsSettings({ quality: get().quality, bloom });
    set({
      bloom,
      graphicsSaveError: saved
        ? null
        : "Pengaturan diterapkan, tetapi browser memblokir penyimpanan. Pilihan hanya berlaku sampai halaman dimuat ulang.",
    });
  },
  quality: DEFAULT_GRAPHICS.quality,
  setQuality: (quality) => {
    if (!isGraphicsQuality(quality)) return;
    const saved = writeGraphicsSettings({ quality, bloom: get().bloom });
    set({
      quality,
      graphicsSaveError: saved
        ? null
        : "Pengaturan diterapkan, tetapi browser memblokir penyimpanan. Pilihan hanya berlaku sampai halaman dimuat ulang.",
    });
  },
  setPanel: (panel) => {
    const paused = panel === "pause" || panel === "dayEnd";
    const resume = get().paused && !paused;
    set({
      panel,
      invite: "",
      paused,
      inventoryFilter: "Semua",
    });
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
        set((s) => ({
          game: d.state,
          mode: d.mode,
          linked: !!d.linked,
          error: "",
          alerts: mergeWorkflowAlerts(
            s.alerts,
            workflowAlerts(s.game, d.state),
          ),
        }));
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
    if (
      tick &&
      (pending || loading || (!get().game?.open && !get().game?.qcJob))
    )
      return;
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
            alerts: [],
          });
        } else
          set((s) => ({
            game: d.state,
            alerts: mergeWorkflowAlerts(
              s.alerts,
              workflowAlerts(s.game, d.state),
            ),
          }));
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
