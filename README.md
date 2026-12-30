# SENAR · Guitar Store Simulator

An Indonesian single-player 3D guitar shop simulation built from the supplied prompt and PRD. The current deliverable is a playable vertical slice, with original procedural low-poly assets and no paid services.

## Run

Requires Node.js 22 and npm.

```sh
npm install
npx prisma generate
npm run dev
```

Open http://localhost:3000. On Windows PowerShell with restricted script execution, use `npm.cmd` / `npx.cmd`.

No database setup is required for local play: the server saves authoritative state atomically in `.data/`, with a unique save cookie per browser. Do not delete this directory or clear the cookie if you want to keep your save. Every successful action is autosaved; the save button reloads the committed state. There is no offline progress.

## PostgreSQL

Copy `.env.example` to `.env`, set `DATABASE_URL` to your own PostgreSQL instance, then run:

```sh
npm run db:push
npm run db:seed
npm run dev
```

Prisma persists the complete simulation snapshot, inventory rows, and immutable financial records in a serializable transaction. The seed creates all 30 products and their brands/categories. The local mode and database mode use separate saves; no automatic migration between them is implemented. Local file mode is intended for one Node process; PostgreSQL mode is the deployment path. Browser save cookies are suitable for this local prototype; authentication, authorization hardening, and multi-instance concurrency are required before public deployment.

## Play

WASD moves, Shift runs, mouse drag orbits, scroll zooms, E interacts near stations, Tab opens inventory, Esc pauses, and 1–6 opens navigation shortcuts. Clickable station labels provide an alternative. Start with Rp25.000.000 and two starter instruments. Buy from Tokopaedi, wait for delivery, receive the package, complete six QC checks, set a selling price, display stock, and negotiate with arriving customers. A customer can buy or leave. Defects can be repaired or returned. Level 2 unlocks an additional rack.

One day is 20 real minutes; store hours are 09:00–21:00. Pause stops the clock. Customers have budgets and patience. Supplier prices, delivery times, and defect rates differ. Prices include shipping and repair costs in profit calculations. Finances show the current day's revenue in the HUD and total revenue, COGS, expenses, net profit, chart, and ledger in the dashboard.

## Verify

```sh
npm test
npm run typecheck
npm run build
```

## Scope and limits

Implemented: store environment, movement with simple furniture collision, orbit camera, interactions, Indonesian HUD, 30-product catalog, supplier choices, purchases, delayed deliveries, manual receiving, QC, defects/repairs/returns, inventory filtering, pricing/margins, manual display, three customer archetypes, negotiation, atomic checkout, finances, reputation/XP, rack upgrade, server saves, new-game confirmation, pause, graphics options, responsive desktop UI.

Deferred: full employee system, promotions, social media, complex repair simulation, authentication, multiple-save selection UI, GLB/texture pipeline, extensive NPC animations, and audio assets. Audio is silent in this slice. Mobile has responsive dashboards but movement still requires a keyboard. No external audio is fetched or generated. FPS targets have not been benchmarked across hardware.

See `IMPLEMENTATION.md` for the architecture. The Prisma schema models the implemented entities; later-phase domain tables are intentionally deferred. The supplied `PRD.md` remains unchanged.
