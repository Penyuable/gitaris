# Verification

Verified in this workspace:

- Guitar display placement: 77 unit tests pass. Every building/rack tier combination fills its purchased capacity with each inventory guitar exactly once. Three displayed guitars populate the newest wing's wall, floor stand and table first. Warehouse stock, accessories and effects remain separate; display removal and serialized saves preserve the mapping. The scene now uses this shared allocation instead of waiting for all old racks to overflow.
- Expanded display browser checks: `DISPLAY_FIXTURE=3` and `DISPLAY_FIXTURE=26` with `scripts/lighting-smoke.mjs` passed in day/night views, camera orbit and player movement without page/shader errors. Screenshots confirm the three fixture types in the newest wing and all 26 allocated guitars at capacity. Production build and strict TypeScript pass.

- Shadow/reflection correction: all 74 unit tests and strict TypeScript pass. New regressions cover immediate camera/zoom/layout reflection refresh, reuse while stationary, excluding sky/stars/people/decals, restoring render state after a failed capture, and disposing stale shadow targets when resolution changes. Character contact shadows move every frame; furniture shadow maps are cached until layout or quality changes. Earlier 12-Hz reflection and 20-Hz shadow limits have been removed.
- WebKit lighting regression (`node --import tsx scripts/lighting-smoke.mjs`): passed in isolated expanded-store day/night fixtures with High quality, Bloom, camera orbit and player movement. No page or shader errors. Resulting screenshots were inspected: the reflected sky/star speckles are absent. This checks rendering behavior, not hardware frame-rate guarantees.

- Production `npm run build`: passed (Next.js 15.5.31).
- Strict TypeScript, including unused local/parameter checks: passed.
- Current full unit suite: 57 tests passed, including five graphics-preference regressions covering preset/Bloom persistence, reload hydration, legacy Bloom settings, corrupt data, and blocked storage. Browser reload behavior is simulated through the game store and storage adapter in these tests.
- After laptop-performance changes, the full suite passes 62 tests. Added checks cover the 1080p Medium pixel budget, 4K limits, progressive desktop effect reduction, sustained sub-50-FPS detection, and shadow/reflection/Bloom refresh gates. These are simulated frame sequences and configuration tests; they are not a physical GTX 1650 Ti benchmark.
- With night mode and daily recruitment, all 69 unit tests pass. New checks cover automatic/manual night boundaries, saved sky mode, deterministic batched stars, 32 unique candidate profiles, daily selection stability and rotation, expired applicant rejection, retained employee wages, role automation, and one active employee per role.
- WebKit browser regression (`scripts/team-smoke.mjs`): passed on a fresh, in-memory level-10 fixture. Verified salary negotiation, hiring four staff, day-2 applicants in the UI, retained employees, applying a starry-night scene, and restoring that scene after reload. No page or shader errors were observed. The night screenshot was visually inspected.
- Store HTTP regression also confirms that the selected night mode survives save/reload, day-end, and subsequent logo edits that omit sky mode.
- Twenty-one tests: passed. Covers catalog uniqueness, purchase/delivery/QC/pricing/display, failed-command rollback, non-replayable checkout, customer refusal, display availability, progression constraints, browser Origin validation, new-game preparation at 08:00, manual opening, manual/automatic day-end transitions, overnight shipments, customization validation, one-time decoration costs, placement ownership, serialization, and compatibility with older saves.
- Prisma schema validation and client generation: passed.
- npm audit after patched dependency overrides: zero reported vulnerabilities.
- HTTP smoke against the production server: passed. A fresh cookie session starts at Rp25.000.000; purchase deducts cost plus shipping; early receiving and invalid prices fail; client-controlled time jumps fail; the order is delivered by the actual server clock; receiving, QC, pricing, display, customer negotiation and a successful sale complete; replayed checkout fails; the final state survives reload exactly.
- Store-management HTTP checks on localhost:3000: passed. A fresh session waits at 08:00; name/color/style changes persist; buying a decoration charges once and rejects duplicate purchases; owned decorations can be stored and placed again; closing advances to exactly 08:00 the following day and makes due shipments receivable; repeated close commands do not skip extra days; all changes survive reload and the shop can be reopened manually.

Not verified: full cross-browser coverage, all movement/camera paths, hardware FPS targets, and a live PostgreSQL integration (no PostgreSQL instance supplied). Local server persistence was exercised end to end; the browser scenario above uses an isolated in-memory fixture.

Run `npm run test:smoke` against a running server to repeat the approximately 30-second HTTP gameplay check. It creates an isolated save cookie and does not touch an existing browser's save.

Run `npm run test:store` to repeat the store-customization and day-transition checks with another isolated save session.
