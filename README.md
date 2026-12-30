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

Development output is stored in `.next-dev/` and production output in `.next/` to prevent a running dev server from overwriting production chunks. If port 3000 is occupied, Next.js development chooses the next available port printed in the terminal.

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

The shop occupies the entire viewport. Floating HUD panels show cash, level/XP, store status, time, reputation, and the current mission. There is no sidebar or scrolling website layout. The bottom item hotbar opens each management feature; the top-right fullscreen button enters browser fullscreen.

WASD moves, Shift runs, mouse drag orbits, scroll zooms, E interacts near stations, Tab opens inventory, and Esc closes a panel or pauses. Keys 1–8 open inventory, marketplace, shipments, QC, customers, finances, upgrades, and shop customization respectively. Clickable station labels provide an alternative. Start with Rp25.000.000 and two starter instruments. Buy from Tokopaedi, wait for delivery, receive the package, complete six QC checks, set a selling price, display stock, and negotiate with arriving customers. A customer can buy or leave. Defects can be repaired or returned. Level 2 unlocks an additional rack.

Management panels contain keyboard focus and their own scroll area. The background world and HUD are inert while a panel is open. Three.js HTML labels live in a clipped, isolated stacking context with bounded z-index ranges, so scene text cannot render over inventory or other menus. Camera orbit and movement are disabled while a panel is open.

Decorative lettering on the wall, cashier desk, poster, and welcome mat uses local canvas textures on depth-tested 3D planes. Its size, perspective, and occlusion follow the furniture; only interactive station labels and the player indicator use HTML overlays. No remote font files are required.

New games begin closed at 08:00. The clock stays still during morning preparation until the player clicks **Buka toko**. Closing via the store status opens an end-of-day summary; confirming immediately advances to the next day at exactly 08:00 with the shop closed, visitors reset, and remaining customers dismissed. Due shipments become receivable the next morning without automatically entering inventory. The clock runs at one full game day per 20 real minutes while the shop is open, and automatically ends the day at 21:00. Pause stops the clock too. Customers have budgets and patience. Supplier prices, delivery times, and defect rates differ. Prices include shipping and repair costs in profit calculations. Finances show the current day's revenue in the HUD and total revenue, COGS, expenses, net profit, chart, and ledger in the dashboard.

**Desain toko** (shortcut 8) changes the shop name, accent color, and interior style for free. Cozy, modern, and industrial palettes alter walls, floorboards, cabinets, countertops, and fixtures. The name appears in the HUD and on the 3D signs. Six purchasable decorations (plants, vinyl records, geometric rug, visitor bench, speakers, and accent lights) appear in fixed positions in the scene, deduct the listed price once, and record the expense. Owned decorations can be stored and placed again for free. Appearance and ownership persist through save/reload and day changes. Older saves receive default customization fields without resetting their business data.

## Verify

```sh
npm test
npm run typecheck
npm run build
npm run test:store
```

## Scope and limits

Implemented: store environment, movement with simple furniture collision, orbit camera, interactions, Indonesian HUD, 30-product catalog, supplier choices, purchases, delayed deliveries, manual receiving, QC, defects/repairs/returns, inventory filtering, pricing/margins, manual display, three customer archetypes, negotiation, atomic checkout, finances, reputation/XP, rack upgrade, server saves, new-game confirmation, pause, graphics options, responsive desktop UI.

Deferred: full employee system, promotions, social media, complex repair simulation, authentication, multiple-save selection UI, GLB/texture pipeline, extensive NPC animations, and audio assets. Audio is silent in this slice. Mobile has responsive dashboards but movement still requires a keyboard. No external audio is fetched or generated. FPS targets have not been benchmarked across hardware.

See `IMPLEMENTATION.md` for the architecture. The Prisma schema models the implemented entities; later-phase domain tables are intentionally deferred. The supplied `PRD.md` remains unchanged.
