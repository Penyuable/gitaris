# SENAR implementation

Playable vertical slice first, following the supplied prompt and PRD.

1. Foundation: Next App Router, strict TypeScript, Tailwind, R3F procedural store, player/camera/interactions.
2. Core simulation: 30 products, supplier choices, delayed orders, manual receiving, QC, pricing, display capacity, NPC offers, atomic sales, reputation and XP.
3. Persistence: server-authoritative commands and simulation clock; local file adapter for zero-configuration development, PostgreSQL/Prisma adapter when DATABASE_URL is present. Multiple save IDs via browser cookie.
4. Interface: Indonesian HUD, guided objectives, inventory, marketplace, customers, finances, upgrades, pause/settings.

Architecture: `src/game` contains pure state transitions and balancing, `src/server` handles serialized persistence, `src/app/api/game` validates commands, `src/stores` synchronizes Zustand, and `src/components` separates UI and 3D rendering. No external models, textures, fonts, or music are required.

Later phases: employee automation, full social-media simulation, promotions, complex repairs, GLB asset pipeline, authentication and multi-device saves. These are deliberately outside this vertical slice.
