# Yaldane — game specification

## Status and scope
Planning only. User confirmed repository: The3ePe1r/yalda-room (13 December 2026).
This document records the requested destination, not implemented capabilities.
Source: current user request and available referenced conversation 6b1ec9bc-3fe0-83e9-94ce-8b41a5bf1357. The available conversation history is partial; assistant suggestions are not additional approved requirements.
No runtime, database, deployment, or production configuration changes belong in this documentation branch.

## Existing foundation to preserve
README describes a pixel-art Yalda room with gifts and timed letters. Current stack is React, PixiJS, GSAP and esbuild; Node.js 24 is required. Local development uses isolated preview.db SQLite. Vercel serves dist/client and forwards API traffic to an existing Sites-hosted Worker and shared D1 database. Keep that origin running.
worker.js currently provides room creation, owner credentials, six-digit login codes, rate limiting, room themes, gift slots, and owner-only timed letter reading. Preserve existing room IDs, private links, credentials, codes, themes, gifts and letter text.
The current gifts table couples gift kind and placement with sender and letter. Its /api/read endpoint gates letter reading; do not unlock its private text to implement immediate gift opening.
Current server unlock is 2026-12-21 at 18:00 +03:30. Preserve this configuration unless separately changed by the user; future annual scheduling needs an explicit decision.
No existing AGENTS.md or other specification was present in the inspected repository tree.

## Confirmed experience
- A genuinely three-dimensional first-person world with pixel/cartoon art direction, varied characters and personal houses.
- Each house has a unique visible number, interactive doors and windows, and a visible sky. Public house numbers must be separate from private owner login codes.
- A physical gift shop offers gifts and multiple envelope designs. Players select an envelope, write a letter, and wrap gifts.
- A physical post office receives prepared letters and gifts addressed to another player's house. Sending must be an in-world interaction.
- Delivered letters magically appear in the recipient's sky, visibly suspended until Yalda. Their text remains unreadable before the release.
- At Yalda, letters descend into the recipient's house and become readable. The sky is part of the mailbox experience, not merely a notification icon.
- Gifts can be opened immediately, including before Yalda. Recipients manually pick up and place gifts on a real three-dimensional alcove/shelf; delivery must not force automatic decorative placement.
- Players can always enter their own home. Opening one's door allows other players to enter directly without requests; closing it blocks new entry. Existing guests can leave. Indoor presence is shared with the owner and guests.
- Gatherings include eating food and Hafez fortunes.
- Matches are used in candle/light interactions. Objects have distinct animations and sounds appropriate to their actions; one generic click effect is insufficient.

## Interaction and delivery contracts
Letter states: draft -> prepared envelope -> accepted by post office -> awaiting Yalda in recipient sky -> delivered inside house -> opened/read.
Gift states: selected -> wrapped -> accepted by post office -> received -> optionally opened immediately; manual alcove placement is independent of the Yalda clock and opening.
Persist item identity, sender/recipient relationship, design, delivery status and placement so reconnecting does not duplicate or lose items. Proposed states are implementation guidance, not a prescribed database schema.
The server owns release eligibility and item ownership. Before release, do not send letter bodies to a client and hide them visually. Visitors must not receive private letter text or owner credentials.
Release must work for offline recipients on their next visit. Reloading must not duplicate delivery, opening, or placement. Animation failure must not block an already eligible letter.
Distinguish public house addressing from existing authentication secrets. Validate recipient existence and report failed delivery without losing the prepared item.
Define authorized shared interactions before multiplayer implementation. Visitors must not move or consume another person's possessions without permission.

## Object presentation
Create an interaction inventory: doors open/close; windows reveal the sky; envelopes prepare, float, descend and open; wrapping unfolds; gifts can be picked up and placed; matches strike and ignite an eligible candle/light; food has an eating action; the Hafez book has a fortune action; transport has departure/arrival feedback.
Each family needs readable visual feedback, an appropriate distinct animation and sound, and explicit success/failure states. Provide mute controls, user-gesture audio startup, reduced-motion handling and readable Persian/RTL text.
Exact assets, transport vehicle, character roster, food menu, fortune source and match consumption rules remain design decisions. Do not invent paid currency, real purchases, voice chat, or unrestricted furniture placement as approved scope.

## Phased implementation proposal
1. Baseline and compatibility: inventory current flows and tests, document API/data contracts, use isolated fixture data, and confirm backup/restore and additive migration strategy before changing persistence.
2. Small first-person prototype: isolated development entry/feature flag with one house, door, window, sky and alcove; two character appearances, a small gift shop/post counter and two test recipient identities. Use placeholder 3D assets and a local test clock.
3. Delivery vertical slice: choose between two envelope designs, write, wrap and post one letter and gift. Show the letter in the recipient sky; gift opens immediately and can be manually placed. Advance only the test clock to demonstrate descent/readability. Persist and reload without duplication.
4. Integration: adapt existing identities and saved gifts/letters using additive, reversible migrations and compatibility adapters. Keep existing room routes functional. Never reset shared D1 or repurpose owner codes as house numbers.
5. Social world: travel between houses and a two-client multiplayer gathering; then food, Hafez fortunes and synchronized match/candle interactions. Establish ownership and reconnect behavior before expanding capacity.
6. Polish: replace placeholders, complete per-object sound/animation inventory, profile target devices and verify accessibility, Persian input and touch/keyboard controls.

Each phase should be a small reviewable change with evidence and rollback instructions. Prototype approval precedes broad world expansion. Engine choice is not confirmed: evaluate a minimal 3D renderer alongside the existing application before proposing replacement of PixiJS. No commitment to Spline or a particular multiplayer service is implied.

## Prototype acceptance checks
- Walk and look around in first person with collision; operate a door and see sky letters through a window.
- Address a test friend's numbered house and post a prepared letter and wrapped gift through the physical counter.
- Before release: recipient sees envelope but cannot retrieve its text, including through direct API calls; gift can already open and be manually placed.
- At release: letter descends and is readable only by the intended authorized recipient; offline/reload cases deliver exactly once.
- Saved gifts, letters, owner links, login, room themes and prior room access still work after an eventual integration.
- Later social milestone: two clients visit the same house and observe shared actions consistently; private letters stay private.
- Demonstrate distinct feedback for door, envelope, gift, food, Hafez book and match/candle interactions as their phases land.

## Decisions still needed before implementation
Target devices and control scheme; final engine; character customization depth; transport form; visitor permissions and room capacity; fortune text source; schedule after the existing event; handling letters posted after release; gift economy and match inventory rules.
These do not block this specification or the isolated prototype proposal. They must not be silently presented as confirmed features.
