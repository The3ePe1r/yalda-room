# Yaldane • local walking study

Use Node 24. From the repository root run `npm ci`, `npm test`, `npm run build` and
`npm run dev` for the original room on port 5173. The original preview uses
preview.db. Its creation, login, owner links, themes, guest view, slot and timed
read handlers are unchanged. In production the existing proxy still targets Sites.

In another terminal run

```sh
npm --prefix prototype ci
npm --prefix prototype test
npm --prefix prototype run dev
```

Open two of the loopback links (17 and 42) printed by the server in its own tab.
They grant fixture access only and rotate on restart. Refresh with the new links
after restart. Only enter synthetic text. The demo has one furnished interior layout reused across different numbered houses. Addresses 17 and 42 are public fixture numbers, never login codes.

1. Choose ورود به خانه in 17. On desktop use mouse look (drag if pointer lock is unavailable),
   WASD, click or E. I opens the bag and Esc or P pauses. On touch rotate to landscape and use the left pad
   while swiping the scene with your other thumb. Tap objects directly.
   Turn around, open the door, walk out and follow the lights toward the square
   (to your left from 17). Walk around the fountain to the three counters.
   Try خانهٔ رنگ for facade and interior themes, choose a gift and write a letter
   at هدیه‌سرا, then address it to 42 at the post office. Repeat for other friends. Search by name or public plate (Persian or Latin digits). The start and pause menu can copy this address without the login link.
2. In 42 look through the window at the distant star. Use the red mailbox inside
   by the door, collect a parcel, then open and pick it up. Walk around the korsi
   to either shelf. Tap a position or use arrows and Enter. Escape cancels placement.
   Wrapped gifts can also be placed. Carrying is transient until placement is saved.
   Try reloading.
3. Press Enter in the prototype terminal to go from one minute before release
   to 2026-12-21 18:00 Tehran. Watch the descent or reopen the recipient tab
   later. Read the letter. Animation never determines eligibility.
4. For a fresh, disposable run use `YALDA_DEMO_MEMORY=1 npm --prefix prototype run dev`.
   Normal runs keep the test clock and fixture packages in ignored prototype/walk.db.
   Stop the process before copying that file for backup. To replay from scratch
   move the stopped fixture database aside. Restore by moving it back while stopped.

Use H to hide or restore the HUD. Each of the 15 local identities has one
numbered home. You can enter your own home or a friend's home after the owner
approves your visit request. Requests expire after two minutes; approved access
lasts 30 minutes, supports up to eight guests, and can be revoked by the owner.
Other clients see facade updates on state refresh. The opposite row is decorative.
The server withholds letter bodies before release and prevents overlapping
placements. All 20 models share the original gift indices. Local keys are
printed to the terminal on restart and never shared through the address directory.

## Scope and rollback

Three.js is a sandbox experiment for perspective geometry, picking and hinged
objects, with instanced solid geometry, including the sky objects. Text is painted on sign faces.
No production imports of this directory. The two block characters are stand-ins.
This slice allows one letter and gift per sender–recipient pair (historical duplicates remain) with one unposted parcel at a time, two
12-slot alcoves, up to 24 deliveries per recipient and a pre-release posting
window. These capacity limits, controls and gestures
are demo choices. No decision on late mail, future scheduling, multiplayer,
commerce, transport, engine adoption, or real identity integration.
The isolated fixture DB keeps residents and old packages and adds deliveries and themes. Production has no migration. Stop both servers and switch back to the prior branch after
saving work. Prior to any integration, agree on a tested backup/restore and
additive ownership and placement mapping. Do not copy fixture data into D1.

## Korsi interactions

Sit by selecting a couch or bench, move to stand. Select a cup, a piece of
fruit, a watermelon slice or the nuts on the korsi. For this local prototype,
one selection starts three automatic bites (4.8 s for fruit and pastry,
3.6 s for nuts). Consumed fruit refills after 12 seconds of active play. The bowl stays put.
Select the green book and open it to reveal one of six Hafez couplets with
a separate, original interpretation. Select the heater beside the entrance
to toggle its fire. These interactions are local, reset on reload and never
change room ownership, inventory, mail or the release clock.


## Winter bazaar

Select the confectionery or nut stall at the sides of the square to sample
a pistachio sweet or nuts. These are free local interactions. The tower
and HUD share Tehran wall time. The hosted game resyncs on state reads.
Two chimes play on each hour during active play if audio is on. The test
release clock remains independent. The houses seen through the
window are scenery and do not allocate additional public addresses.

The two-sided sign hangs from the entrance garland. The two street-facing
wings fill the gaps at the ends of the stalls without placing new obstacles
on the street.

## Sound

The prototype generates short mono effects locally with Web Audio after a
user gesture. Sounds are cached per session and stop on mute or pause.
Steps use actual displacement and approximate floor regions (home, snowy
doorstep, street). Drinking and eating cues follow animation events.
Run `npm --prefix prototype test` from the repository root to check the
waveforms as well as delivery behavior.

## Lantern lighting

The quality slider adjusts resolution and labels the active range. Below 70%
(سبک) the renderer skips the depth-based finishing pass and overhead shadow
map. At 70–84% (متعادل) it uses a 512px indoor shadow map. At 85% and up
(بالا) it uses 1024px. These settings are local to the browser. Decorative
motion controls candle light variation, water shimmer and chimney smoke.
The gallery, carried gifts and sky remain separate from the indoor shadow pass.

The two handleless tea glasses use a turned profile with a separate liquid
mesh. Tap the sugar cube on either saucer to drop it into that glass.
A sip lasts 3.65 seconds. In this local demo each glass tops up over
two seconds after nine idle seconds. Reduced motion keeps the glass on the
saucer and skips the sugar arc and waves. Neither fill level is persisted.
Tap the large dish or empty bowl to pour pomegranate arils. Tap again
to eat three portions and return the empty bowl to the korsi. Reduced motion
skips the pouring arc and keeps the bowl on the table.
Each listed household has a roof vent. The local heater controls its own plume.
Other occupied houses are assumed warm in this demo. Heater state is local,
not stored or synced. Decorative background roofs do not emit smoke.
The sugar and fruit interactions are local demo choices with no inventory cost.

## Independent Vercel game

Deploy this folder alone with Node 24 and a dedicated private Blob store.
The live build accepts a random per-browser secret, never the public plate.
Save the private key in settings before clearing site storage. Names and plates are public. The server
uses the 2026 Yalda release instant. Local demo links and SQLite remain separate.
The single conditional JSON snapshot is intended for small audiences only.

### Personal homes

Choose a public display name on first use. A prior browser keeps its plate,
mail, gifts and theme. Each new plate extends the same street. Only nearby lots
are rendered. Copy the private key in settings to access the same
home on another device. Signing out clears this browser only. Lost keys
cannot be recovered from a display name or a public plate.

### Outdoor presence

The hosted client reports its game coordinates only outdoors. The same
authenticated endpoint verifies the player against the private roster.
A separate conditional Blob snapshot tracks positions. No letter or account
fields are written to it. Only the nearest 20 players within 42 units are
returned. The browser polls every 1.6 seconds and interpolates movement.
Leaving or pausing sends a departure; missed departures expire from views
after 12 seconds. Inactive records are pruned on the next presence write.
This is small-group polling, not frame-accurate multiplayer. For larger
audiences, measure Blob operations before considering a dedicated provider.

### Owner-approved home visits

Use «مقصد و پلاک‌ها» to select a friend's public house number. If you do not
have permission yet, the game sends the owner a visit request and takes you to
their doorstep. The owner opens «مهمان‌ها» and chooses whether to approve or
reject the request. After approval, the visitor sees an «ورود به خانه» action
in the destination list and can enter the shared interior. The owner can revoke
a guest at any time; visitors can leave from the same destination menu.

Requests expire after two minutes. A grant lasts 30 minutes and supports up to
eight simultaneous guests. The live API validates every house-state and
presence request against the owner's grant; changing a public plate or calling
the endpoint directly does not bypass approval. Indoor presence is shared only
with the owner and currently approved visitors. Private letters and account keys
are not included in visitor state.

### Outdoor interactions
Hosted sessions use the existing authenticated presence channel. T opens nearby chat, Space jumps and V opens microphone consent or disconnects. Messages expire from responses after 15 seconds. The private snapshot is pruned on subsequent writes, not by a scheduled deletion. Jump events appear on the next poll.
Voice uses direct WebRTC audio with Google STUN for address discovery, no recording and no TURN relay. Restricted networks may fail. Four nearby participants per client and the 18-unit range are initial tuning choices. SDP is shared only with the addressed, opted-in nearby session. Range uses client-reported locations and is not a security boundary.
