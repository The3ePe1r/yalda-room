# یلدانه | کوچهٔ انار
An interactive Persian Yalda-night pixel-art 3D game. The current game is in `prototype/`. The repository root also contains the original, separate Yalda room prototype.

**Live game:** https://yaldane-alley.vercel.app/

## Features
- A snowy shared alley, personal homes, Yalda gifts and timed letters.
- First-person walking, taxi travel, a square and a gathering camp.
- Nearby multiplayer chat, optional voice, snowballs and emotes.

## Local development
Requires Node.js 24 and npm. From this repository's root:
```sh
npm --prefix prototype ci
npm --prefix prototype test
npm --prefix prototype run dev
```
Use the local fixture links printed by the server, not production credentials.
Desktop: WASD, E to interact, I for the bag, M for taxi, Esc or P for pause.
On a phone, use landscape orientation and the touch controls.

See [the prototype documentation](prototype/README.md) for additional local
fixture details. Some historical architecture notes in that file predate
the current hosted game.

## Independent deployment
Build and deploy the `prototype` directory with its own storage and credentials.
The source backend supports private Vercel Blob storage; the hosted deployment
has additional private infrastructure configuration. A clone is not a copy of
the live database. Never reuse live keys, private login links or player data.

## License and publication status
This branch prepares an MIT release of the original project code and
documentation, subject to the rights of their respective authors. Third-party
assets, fonts, dependencies and their notices are governed by their own terms.
See [third-party notices](THIRD_PARTY_NOTICES.md).

**Release preparation only:** font/image redistribution rights and the full
repository history must be reviewed before public distribution.
See [release checklist](OPEN_SOURCE_RELEASE.md).
