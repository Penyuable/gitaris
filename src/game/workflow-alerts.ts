import type { State } from "./engine";

export type WorkflowAlert = { kind: "arrival" | "qc"; ids: string[] };

/** Compare server snapshots, including arrivals/QC completed by hired staff. */
export function workflowAlerts(
  previous: State | null,
  next: State,
): WorkflowAlert[] {
  if (!previous) return [];
  const oldOrders = new Map(
    previous.orders.map((order) => [order.id, order.status]),
  );
  const oldItems = new Map(
    previous.inventory.map((item) => [item.id, item.checked]),
  );
  const arrivals = next.orders
    .filter(
      (order) =>
        order.status !== "Dikirim" && oldOrders.get(order.id) === "Dikirim",
    )
    .map((order) => order.id);
  const checked = next.inventory
    .filter((item) => item.checked && !oldItems.get(item.id))
    .map((item) => item.id);
  return [
    ...(arrivals.length ? [{ kind: "arrival" as const, ids: arrivals }] : []),
    ...(checked.length ? [{ kind: "qc" as const, ids: checked }] : []),
  ];
}

export function mergeWorkflowAlerts(
  queue: WorkflowAlert[],
  updates: WorkflowAlert[],
) {
  const result = queue.map((alert) => ({ ...alert, ids: [...alert.ids] }));
  for (const update of updates) {
    const existing = result.find((alert) => alert.kind === update.kind);
    if (existing) existing.ids = [...new Set([...existing.ids, ...update.ids])];
    else result.push({ ...update, ids: [...update.ids] });
  }
  return result;
}
