# Verification

Verified in this workspace:

- Production `npm run build`: passed (Next.js 15.5.31).
- Strict TypeScript, including unused local/parameter checks: passed.
- Twenty-one tests: passed. Covers catalog uniqueness, purchase/delivery/QC/pricing/display, failed-command rollback, non-replayable checkout, customer refusal, display availability, progression constraints, browser Origin validation, new-game preparation at 08:00, manual opening, manual/automatic day-end transitions, overnight shipments, customization validation, one-time decoration costs, placement ownership, serialization, and compatibility with older saves.
- Prisma schema validation and client generation: passed.
- npm audit after patched dependency overrides: zero reported vulnerabilities.
- HTTP smoke against the production server: passed. A fresh cookie session starts at Rp25.000.000; purchase deducts cost plus shipping; early receiving and invalid prices fail; client-controlled time jumps fail; the order is delivered by the actual server clock; receiving, QC, pricing, display, customer negotiation and a successful sale complete; replayed checkout fails; the final state survives reload exactly.

Not verified: rendered WebGL appearance and keyboard/camera behavior in a real browser (the session's browser host was unavailable), hardware FPS targets, and a live PostgreSQL integration (no PostgreSQL instance supplied). Local server persistence was exercised end to end.

Run `npm run test:smoke` against a running server to repeat the approximately 30-second HTTP gameplay check. It creates an isolated save cookie and does not touch an existing browser's save.
