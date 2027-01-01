import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { PrismaClient, Prisma } from "@prisma/client";
import {
  applyCommand,
  initialState,
  migrateState,
  BALANCE,
  type State,
  type Command,
} from "@/game/engine";
const globalDB = globalThis as unknown as {
  senarDB?: PrismaClient;
  senarLock?: Promise<unknown>;
  senarTicks?: Map<string, number>;
};
const db = process.env.DATABASE_URL
  ? (globalDB.senarDB ??= new PrismaClient())
  : null;
const root = path.join(process.cwd(), ".data");
const json = (x: unknown) =>
  JSON.parse(JSON.stringify(x)) as Prisma.InputJsonValue;
async function read(id: string): Promise<State> {
  if (db) {
    const row = await db.gameSave.findUnique({ where: { id } });
    return row ? migrateState(row.state as unknown as State) : initialState();
  }
  try {
    return migrateState(
      JSON.parse(await readFile(path.join(root, `${id}.json`), "utf8")),
    );
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return initialState();
  }
}
async function persist(id: string, s: State) {
  if (db) {
    await db.$transaction(
      async (tx) => {
        await tx.gameSave.upsert({
          where: { id },
          create: { id, state: json(s), revision: s.revision },
          update: { state: json(s), revision: s.revision },
        });
        await tx.inventoryItem.deleteMany({ where: { saveId: id } });
        if (s.inventory.length)
          await tx.inventoryItem.createMany({
            data: s.inventory.map((i) => ({
              id: `${id}:${i.id}`,
              saveId: id,
              productId: i.productId,
              location: i.location,
              sellingPrice: i.price,
              details: json(i),
            })),
          });
        await tx.transaction.deleteMany({
          where: {
            saveId: id,
            id: { notIn: s.ledger.map((l) => `${id}:${l.id}`) },
          },
        });
        for (const l of s.ledger)
          await tx.transaction.upsert({
            where: { id: `${id}:${l.id}` },
            create: {
              id: `${id}:${l.id}`,
              saveId: id,
              amount: l.amount,
              cost: l.cost,
              kind: l.kind,
              gameMinute: l.minute,
              label: l.label,
            },
            update: {},
          });
      },
      { isolationLevel: "Serializable" },
    );
  } else {
    await mkdir(root, { recursive: true });
    const file = path.join(root, `${id}.json`);
    await writeFile(`${file}.tmp`, JSON.stringify(s));
    await rename(`${file}.tmp`, file);
  }
}
export async function gameRequest(id: string, command?: Command) {
  const task = async () => {
    let state = await read(id);
    const ticks = (globalDB.senarTicks ??= new Map());
    if (command?.type === "new") {
      state = initialState();
      ticks.set(id, Date.now());
      await persist(id, state);
    } else if (command) {
      if (command.type === "tick") {
        const now = Date.now();
        const last = ticks.get(id) ?? now;
        ticks.set(id, now);
        command = {
          type: "tick",
          minutes: Math.min(
            2,
            ((now - last) / 1000) * BALANCE.gameMinutesPerSecond,
          ),
        };
      }
      state = applyCommand(state, command);
      if (command.type === "qc" && state.qcJob) ticks.set(id, Date.now());
      await persist(id, state);
    } else {
      ticks.set(id, Date.now());
      await persist(id, state);
    }
    return state;
  };
  const result = (globalDB.senarLock ?? Promise.resolve()).then(task, task);
  globalDB.senarLock = result.catch(() => {});
  return result;
}
