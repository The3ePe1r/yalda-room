# Codex instructions

## Scope and source of truth
Read README.md and GAME_SPEC.md before changes. GAME_SPEC.md separates confirmed mechanics, proposals and unresolved choices. This branch is documentation only; implement a phase only when requested.

## Preserve the existing product
Keep current room access, private owner links, login codes, themes, gifts, letters and saved data compatible. Never commit user data, private links, credentials or preview.db.
Do not reset or replace the production D1 database, rename existing identifiers, remove the API proxy, or shut down the existing Sites Worker. README describes the separate frontend/backend hosting arrangement.
Use additive migrations with explicit compatibility and rollback plans. Inspect the owning code and tests before changing contracts.
Existing gifts couple letters and gift placement. Immediate gift opening must not bypass the server-side letter release rule. Public house numbers must never expose private login codes.

## Working method
Use separate branches and small reviewable changes. Preserve any future existing instructions rather than overwriting them.
Keep the legacy experience available while developing the 3D prototype behind an isolated entry or flag. Do not replace the renderer or introduce a multiplayer provider without a documented proposal.
Use synthetic local fixtures and an injectable test clock for release testing; do not modify production time or data.
Preserve Persian RTL text/input. Use distinct object animations/sounds with mute and reduced-motion support.
Record assumptions and unresolved decisions; do not promote assistant suggestions into user requirements.
Never merge, deploy, publish the Worker, or alter hosting settings unless explicitly requested.

## Verification
Use Node.js 24. For implementation changes run npm ci, npm test and npm run build, then exercise the affected flow with npm run dev against isolated preview.db.
For documentation-only changes inspect the diff and verify only intended documents changed; runtime tests are unnecessary.
For delivery work test release boundaries, unauthorized reads, reconnects, duplicate submissions, immediate gift opening and persistent manual placement.
For multiplayer work test two clients, permissions and reconnect consistency. Report what actually ran and any limitations.
