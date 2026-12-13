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

Open each of the two loopback links printed by the server in its own tab.
They grant fixture access only and rotate on restart. Refresh with the new links
after restart. Only enter synthetic text. The demo has one furnished interior layout reused across different numbered houses. Addresses 17 and 42 are public fixture numbers, never login codes.

1. In 17 turn to the door, press E, walk forward with W until outside.
   Drag to look or use arrows. WASD or the four lower buttons move.
   Follow the cobbles and use «رو به بازار» to face the market, then use it again near the plaza. Click the gift shop counter on the right, choose a design and gift,
   enter text and wrap. Click the left postal counter and address 42.
2. In 42 look through the window. Try the letter and open the box.
   Pick up the gift, sidestep right with D past the korsi and walk forward.
   Choose the right alcove and a slot. Try reloading. The wrapped gift can
   also be placed first. Pickup is transient until placement is saved.
3. Press Enter in the prototype terminal to go from one minute before release
   to 2026-12-21 18:00 Tehran. Watch the descent or reopen the recipient tab
   later. Read the letter. Animation never determines eligibility.
4. For a fresh, disposable run use `YALDA_DEMO_MEMORY=1 npm --prefix prototype run dev`.
   Normal runs keep the test clock and fixture packages in ignored prototype/walk.db.
   Stop the process before copying that file for backup. To replay from scratch
   move the stopped fixture database aside. Restore by moving it back while stopped.

Use H to hide or restore the HUD. «خانهٔ تازه» allocates the next free lot
and opens a fresh test identity. There are nine lots (including 17 and 42).
Other clients see the facade update on their next state refresh. The opposite
row is decorative. Only your own interior is playable. Multiple senders can each post one gift to the same household.
Use the sender button to cycle through the inbox. Parcels land inside by the
door. The star through the window highlights under the pointer. The server
withholds all letter bodies until the clock advances. Pick up a parcel or
its contents and approach the right alcove. Click or tap a position to place
it, or use arrows and Enter. Escape returns to carrying. Occupied slots are
protected on the server. All 20 models share the original gift indices.
Local keys are intentionally printed to the terminal on restart, never shared
through the address directory. Restore a backup only with the server stopped.

## Scope and rollback

Three.js is a sandbox experiment for perspective geometry, picking and hinged
objects, with instanced solid geometry, including the sky objects. Text is painted on sign faces.
No production imports of this directory. The two block characters are stand-ins.
This slice is limited to one outgoing package per role, one active 12-slot
alcove and a pre-release posting window. These limits, controls and gestures
are demo choices. No decision on late mail, future scheduling, multiplayer,
commerce, transport, engine adoption, or real identity integration.
The isolated fixture DB gains a residents table. Production has no migration. Stop both servers and switch back to the prior branch after
saving work. Prior to any integration, agree on a tested backup/restore and
additive ownership and placement mapping. Do not copy fixture data into D1.
