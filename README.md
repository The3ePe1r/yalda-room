# یلدانه | کوچهٔ انار — نسخهٔ سه‌بعدی

This standalone Three.js game is separated from the original 2D Yalda room.
Source snapshot: `eebb4921aaec31fbcf2dc234860dc4b7e08aa8bf` (winter-snow-detail).
Current live site: https://yaldane-alley.vercel.app/

## اجرا در محیط توسعه
Node.js 24 and npm are required. Run these commands from this repository's root:

```sh
npm ci
npm test
npm run dev
```

Open one of the local test links printed by the server.
The local demo uses its own ignored SQLite database (walk.db).
It is not the production multiplayer database. Do not copy production keys,
account records, mail or database backups into this repository.

## Production build
```sh
npm test
node build-live.js
```

On Vercel select the repository root (not the old prototype subdirectory).
The existing vercel.json builds dist and serves the API.
The API in this source uses private Blob storage. The existing hosted
game additionally uses a private Supabase storage adapter installed during
deployment. A new clone does not include that private adapter configuration,
credentials or database contents. Keep the existing deployment connected
until a new deployment has been configured and tested separately.

## Structure
- room.js, village.js, models.js, lighting.js: game world and rendering
- ui.js, controls.js, style.css, index.html: UI and controls
- api/game.js, presence.js, voice.js: multiplayer and backend
- taxi.js, city.js, street.js: travel and layout
- fonts/: shared font assets
- server.js: local test server
- docs/legacy-prototype-notes.md: historical notes; paths and hosting details
  in this document may describe the former combined repository.

## Licensing
Existing asset rights and upstream notices remain unchanged. Review font,
image and branding redistribution permissions before making a new repository
public. No new license is granted by separating the source tree.
