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

## Independent playtests via VS Code Ports

Share the forwarded HTTPS URL for this server with your testers. Each tester should open the URL in a separate browser profile or on their own device, with cookies enabled. No device code or shared Wi-Fi is needed. The shop belongs to that browser session on that hostname. Changing the tunnel hostname or clearing cookies can start a different shop. Keep the server and tunnel running during the test.

The optional device code below grants access to an existing shop. Keep it private when arranging independent playtests.

## Continue on another device

Keep the game server running. On the browser that has your shop, choose **Pause → Buat kode**. On the second device, open the same server using its LAN IP on your trusted Wi-Fi network, then enter the code under **Pause → Hubungkan**. Use HTTPS outside the local network. Each code grants access to the shop, works once and expires after five minutes. A replacement code or a server restart invalidates the previous code. Invitations require a single server process.

Play on one device at a time. Leave the other device paused. Resuming reloads the shared shop. On the second device, **Kembali ke toko awal perangkat ini** switches back to its own save. Keep cookies enabled and use the same browser and host each time.

## PostgreSQL

Copy `.env.example` to `.env`, set `DATABASE_URL` to your own PostgreSQL instance, then run:

```sh
npm run db:push
npm run db:seed
npm run dev
```

Prisma persists the complete simulation snapshot, inventory rows, and immutable financial records in a serializable transaction. The seed creates all 32 products and their brands/categories. Existing PostgreSQL installations should rerun `npm run db:seed` to register Drift 62 and Devil Twin before playing. The local mode and database mode use separate saves; no automatic migration between them is implemented. Local file mode is intended for one Node process; PostgreSQL mode is the deployment path. Browser save cookies are suitable for this local prototype; authentication, authorization hardening, and multi-instance concurrency are required before public deployment.

## Play

The shop occupies the entire viewport. Floating HUD panels show cash, level/XP, store status, time, reputation, and the current mission. There is no sidebar or scrolling website layout. The bottom item hotbar opens each management feature; the top-right fullscreen button enters browser fullscreen.

WASD moves, Shift runs, mouse drag orbits, scroll zooms, E interacts near stations, Tab opens inventory, and Esc closes a panel or pauses. Keys 1–8 open inventory, marketplace, shipments, QC, customers, finances, upgrades, and shop customization respectively. Clickable station labels provide an alternative. Start with Rp25.000.000 and two starter instruments. Buy from Tokopaedi, wait for delivery, receive the package, complete six QC checks, set a selling price, display stock, and negotiate with arriving customers. Click a guitar or pedal in the catalog to rotate its 3D preview. The **Jual online** tab reserves a unit for online offers. After 15 game minutes, accept the offer, wait for another buyer or withdraw the listing. Some visitors sell used gear. Make up to three bids and confirm the agreed price before QC. Only defective supplier stock can be returned. Used items require repair if defective. Level 2 unlocks an additional rack.

On phones, drag the left stick to walk. Tap the right action button to interact with the nearby station. Tap an item in Pasar or Stok to expand its details. Menu contains QC, upgrades, store design and help. Rotate the device to switch layouts without reloading.

With the development server running, install WebKit once with `npx playwright install webkit` and run `npm run test:mobile`. The smoke test uses a fresh browser session on localhost, checks portrait and landscape layouts, and completes a purchase and QC cycle. Set `SHOTS` to a directory to save screenshots.

Management panels contain keyboard focus and their own scroll area. The background world and HUD are inert while a panel is open. Three.js HTML labels live in a clipped, isolated stacking context with bounded z-index ranges, so scene text cannot render over inventory or other menus. Camera orbit and movement are disabled while a panel is open.

Decorative lettering on the wall, cashier desk, poster, and welcome mat uses local canvas textures on depth-tested 3D planes. Its size, perspective, and occlusion follow the furniture; only interactive station labels and the player indicator use HTML overlays. No remote font files are required.

New games begin closed at 08:00. The clock stays still during morning preparation until the player clicks **Buka toko**. Closing via the store status opens an end-of-day summary; confirming immediately advances to the next day at exactly 08:00 with the shop closed, visitors reset, and remaining customers dismissed. Due shipments become receivable the next morning without automatically entering inventory. The clock runs at one full game day per 20 real minutes while the shop is open, and automatically ends the day at 21:00. Pause stops the clock too. Customers have budgets and patience. Supplier prices, delivery times, and defect rates differ. Prices include shipping and repair costs in profit calculations. Finances show the current day's revenue in the HUD and total revenue, COGS, expenses, net profit, chart, and ledger in the dashboard.

Open **Kelola tim** from **Upgrade** (shortcut 7) or **Keuangan** to compare applicants from 32 fictional profiles. Up to 12 applicants are available each day: three per operational/finance role. The selection rotates with the game day and stays stable across reloads; hired people remain permanently available under **Tim saya** and are excluded from the applicant list. Level 10 unlocks hiring and up to three salary offers per candidate per day. Unfinished talks expire at day-end, and the server refuses bids or hires for unavailable applicants. Accepting a counteroffer requires a separate hire action. Agreed wages persist across daily rotations. One employee per role can be scheduled at a time. Finance staff provide a 1%, 2% or 3% stock discount based on management skill, excluding shipping. The finance panel shows cumulative purchase savings and scheduled wages.

Employees walk routes near their stations, and visitors pause at different displays. Run `node --import tsx scripts/team-smoke.mjs` with the dev server running and Playwright WebKit installed to test the hiring flow using an in-memory level-10 save.

If the test browser is installed in the project's ignored `.playwright/` directory, set PowerShell's `$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) '.playwright'` before running that script. It also checks daily candidate rotation and applying/reloading the starry-night scene without changing your real save.

A receiving clerk, QC technician and sales assistant initially request Rp120,000, Rp180,000 and Rp150,000 per workday respectively. Scheduled staff are paid once at opening or when activated during the day. You can suspend their shifts. Insufficient funds suspend a shift until reactivated. The owner decides whether to accept offers, handle repairs or return stock.

The level 10 showroom expansion costs Rp12 million and the level 12 gallery costs Rp18 million. Each adds 3 metres of width, six display slots and ten inventory slots.

**Desain toko** (shortcut 8) accepts PNG logos up to 2 MB and 16 megapixels. The server converts the logo to a WebP image at most 256 pixels on its longest side. It appears on the HUD and both shop signs. This menu also changes the shop name, accent color, and interior style for free. Cozy, modern, and industrial palettes alter walls, floorboards, cabinets, countertops, and fixtures. The name appears in the HUD and on the 3D signs. Six purchasable decorations (plants, vinyl records, geometric rug, visitor bench, speakers, and accent lights) appear in fixed positions in the scene, deduct the listed price once, and record the expense. Owned decorations can be stored and placed again for free. Appearance and ownership persist through save/reload and day changes. Older saves receive default customization fields without resetting their business data.

The **Suasana toko** selector offers **Otomatis**, **Siang**, and **Malam berbintang**. Apply the choice to save it with the shop. Automatic mode switches to night at 18:00 and back to daylight at 06:00; a forced night remains active after a new day or reload. Night uses a dark star-filled background and warmer shop lighting. All stars are batched into one point-cloud draw with no per-star lights or animation objects, retaining the existing rendering budgets.

## Verify

Graphics quality and Bloom changes are saved automatically in this browser under `senar.graphics`, and restored after reload. The older Bloom preference is still recognized. These preferences belong to the current browser/device, so linking another device does not force the same graphics settings onto different hardware. They are separate from the store save and are not reset by starting a new game. If browser storage rejects a write, the pause menu explains that the setting applies only for the current page session.

For a laptop-class GPU such as GTX 1650 Ti, use **Mode lancar · 1080p → Gunakan** in the pause menu. This saves Medium quality with Bloom disabled. Medium desktop rendering uses DPR 1 instead of the previous 1.5 (1× instead of 2.25× screen pixels) and omits the additional floor-mirror scene render. High quality caps DPR at 1.25, bounds total rendered pixels, and uses a softly blurred 384-pixel floor reflection. Reflections refresh immediately when the camera, zoom, lighting or shop layout changes, then reuse the captured furniture view while stationary. Sky, stars, moving people and contact decals are excluded from the reflection. Static furniture shadows reuse maps capped at 1024 pixels; character contact shadows follow movement every frame. Shadow targets are recreated when the quality changes their resolution. Bloom refreshes its reduced-resolution highlight texture at 20–30 Hz while reusing it between updates.

Desktop adaptation now reduces effects after sustained FPS below 50; mobile retains its lower-FPS threshold. Additional lights are removed first, then shadow maps and Bloom if overload continues. High quality retains floor reflections throughout adaptation, reducing their resolution to 192 and then 128 pixels instead of disabling them. Contact shading remains as a lightweight fallback. These adjustments do not overwrite the saved quality/Bloom choices, and the pause menu indicates when adaptation is active. Desktop pixel budgets also constrain 4K displays. These are tested rendering budgets, not a measured FPS guarantee: GTX 1650 Ti hardware benchmarking remains to be performed.

Ambient occlusion now combines tight furniture contacts, soft surrounding shade and baked wall/base/corner gradients. High desktop AO uses 48 texels per world unit, Medium 32 and mobile 24; these maps are rebuilt on layout changes rather than every frame. High also enables a five-tap, neighborhood-clamped HD sharpening composite. It shares the framebuffer capture/composite with Bloom, works with Bloom off, and preserves the existing render-pixel budget and floor reflections.

PBR surfaces use shared 128×128 procedural base-color, roughness and tangent normal maps with mipmaps and anisotropic filtering. Wood, flooring, plaster, metal, plastic, fabric, ceramic and paper have separate physical properties; color maps use sRGB and material-data maps stay linear. Instruments retain one merged mesh/draw call with per-vertex roughness, metalness and clearcoat factors: chrome hardware is metallic while painted bodies, wood and pickup plastics remain dielectric. High adds a clearcoat layer to lacquered bodies, and both the store and 3D product preview use the same material shader and filtered studio environment.

Arriving shipments and completed QC show a centered popup with product names and the next action. Simultaneous items are grouped, including work completed by hired staff. QC results retain automatic warehouse storage; **Buka gudang** opens inventory filtered to warehouse stock. Existing events do not replay after page reload. Run `node --import tsx scripts/workflow-smoke.mjs` against a running server to exercise delivery, QC and warehouse navigation in isolated desktop/mobile fixtures.

QC now starts a persisted, server-timed 10-second job instead of immediately awarding its result. Manual QC works during closed-shop preparation; closing the panel keeps it running, while pause/reload preserves the remaining active-play time. Only one item can occupy the bench, and staff use the same duration and queue. The on-duty QC worker stays at the QC table, with a working pose, physical check/progress marker and world countdown. Results, warehouse transfer and +15 XP happen once at completion. Top green notices render in a dedicated body-level overlay above management dialogs and center popups, including buyer messages on mobile.

The pause menu now has eight lighting controls saved independently in `senar.lighting`: approximate GI (hemisphere/IBL), filmic HDR lighting, lightweight volumetric shafts, soft shadows, character contact shadows, direct real-time lights, baked static AO, and High-quality planar floor reflections. HDR reflections use half-float targets when supported and fall back to RGBA8 otherwise. Preset changes preserve these choices. Ray tracing, path tracing and SSR are explicitly listed as unimplemented; the current floor reflection is planar. Light bleeding is described as an artifact to mitigate, rather than an effect to enable. `scripts/lighting-options-smoke.mjs` checks controls, renderer modes, dependencies and reload behavior.

The initial shop view is slightly wider (10% smaller framing on desktop, 5% on mobile), with manual zoom preserved. QC offers **Centang semua box / Hapus semua centang** and still requires all six checks before submission. Only checked, non-defective, non-reserved Display units can be sold. Empty-stock or unaffordable above-market visits show varied in-world speech bubbles before departure. Offers bind to a specific unit, so a missing unit cannot silently be replaced by another. Market prices are guidance: the former 130% sale cap and random refusal were removed. A valid full-price sale succeeds when the unit is available and the buyer can afford it. Run `scripts/retail-smoke.mjs` for isolated desktop/mobile retail scenarios.

```sh
npm test
npm run typecheck
npm run build
npm run test:store
node scripts/device-smoke.mjs
node scripts/tunnel-smoke.mjs
```

## Scope and limits

Implemented: store environment, movement with simple furniture collision, orbit camera, interactions, Indonesian HUD, 32-product catalog, supplier choices, purchases, delayed deliveries, manual receiving, QC, defects/repairs/returns, inventory filtering, pricing/margins, manual display, three customer archetypes, negotiation, atomic checkout, finances, reputation/XP, rack upgrade, server saves, new-game confirmation, pause, graphics options, responsive desktop UI.

Deferred: promotions, social media, complex repair simulation, authentication, multiple-save selection UI, GLB/texture pipeline, extensive NPC animations, and audio assets. Audio is silent in this slice. No external audio is fetched or generated. FPS targets have not been benchmarked across hardware.

See `IMPLEMENTATION.md` for the architecture. The Prisma schema models the implemented entities; later-phase domain tables are intentionally deferred. The supplied `PRD.md` remains unchanged.
