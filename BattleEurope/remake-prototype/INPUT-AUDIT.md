# Keyboard input audit

## Current co-op routing

The table below describes the SINGLE profile. MULTI has one latch per player: P1 WASD + Space/F, Q/E AIR; P2 arrows/numpad 8/4/2/6 + Enter/NumpadEnter/Num0/Backslash, Slash/NumpadDecimal AIR. Only P1 receives the KeyA/Backspace chatter signal. Each latch uses 30 ms direction qualification, immediate release, and the paired-A guard. Heading changes immediately on keydown, including blocked cells and unfinished settling.

Screen transitions fence held keys until release; Ready requires both players to confirm and release controls. Enter confirms menus and fires P2 only during play. Death/respawn fences only that actor. MULTI focus loss pauses and clears both latches; pause/HELP do not tick the world. Schema-2 logs identify run, mode, actor and life; independent trackers report visual headings. Automated tests cover these paths; real keyboard ghosting/rollover remains unverified.

## Original single-player audit

The two Max playtest exports were described in the bug reports. The raw
exports are absent from the project, so the observations below are the
reported observations. `reverse-engineering/right-space-input-trace.json`
is from an earlier automated simulation and does not provide independent
evidence of physical-key chatter.

| Key or equivalent bindings | Effect when the browser delivers keydown | Hold, overlap and release | Playtest log evidence |
| --- | --- | --- | --- |
| W / ↑ | Faces Up in the keydown handler. A step can commit after 30 ms. | A shorter tap restores the prior heading without starting a step. The newest accepted direction wins, and release falls back to a still-held key. OS repeats do not change priority. | Log 2 reported 9 W presses lasting 39–2,685 ms. All took effect under the old filter, with 25–42 ms facing latency. Gaps without W events do not establish what happened outside the browser. No ↑ timing samples were supplied. |
| A / ← | ← faces Left on keydown. Physical A also faces Left on keydown provisionally, unless Backspace already flagged the press. The step waits 30 ms, or more than 100 ms if Backspace arrived within 25 ms of A. | A short or paired pulse never starts a step. The provisional heading rolls back on rejection. Qualified holds resume normal movement and fallback. | Log 1 reported 17 of 18 A presses at 0–10 ms, many paired with Backspace, and one 679 ms hold. Log 2 reported 67 A presses, including 0–17 ms chatter and four 89–91 ms holds. No ← chatter was reported. |
| S / ↓ | Faces Down on keydown. Movement qualifies at 30 ms. | Same rollback, hold and fallback as ↑. | No timings or chatter reported. |
| D / → | Faces Right on keydown. Movement qualifies at 30 ms. | Same rollback, hold and fallback as ↑. | D was held during reported A interference. No D or → chatter was reported. |
| Space / Ctrl left / Ctrl right | A ready shot starts on keydown and is visible on the next frame. Projectile motion and collisions use simulation ticks. | A press during cooldown queues one shot. Holding fires on the four-tick cooldown (about 440 ms at 9.1 Hz). Additional repeat keydowns do not fire. Releasing one fire key leaves another held fire key active. | Space was reported alongside A chatter. No fire-code chatter or Ctrl timings were supplied. |
| Alt left / Alt right / Shift left / Shift right / X | One airstrike request per physical press, consumed on the next simulation tick (up to about 110 ms at 9.1 Hz when frames run normally). | Holds and OS repeats spend no extra charge. A distinct second key press can queue another charge. Release rearms the binding and has no direction effect. | No timings or chatter reported. |
| Esc | Pauses, resumes, backs out or advances an interstitial on keydown, depending on screen. | Repeat suppressed. Pausing clears held gameplay inputs and queued actions. | No timings or chatter reported. |
| Enter / Space in menus | Confirms selection or types a space in name entry on keydown. | Repeat suppressed across screen changes. Space used to confirm does not carry into gameplay as fire. | No timings or chatter reported for menu use. |
| N / F8 / F9 | Toggle smoothing / toggle input indicator / export log on keydown. | Each ignores OS repeat. Release has no effect. F9 requests one download. | No timings or chatter reported. |
| Menu arrows / WASD | Navigate on keydown. Left/right and A/D select faction or toggle a pause item where applicable. | Navigation can repeat. Pause toggles ignore repeats. Menu actions have no direction fallback. | No menu chatter reported. |
| Digits 0–9, Backspace, A–Z and period in entry screens | Digits enter a password or copy-protection code. In name entry, letters, digits and period append. Backspace deletes. | Editing can repeat within field limits. In gameplay, Backspace only supplies the KeyA pairing signal and prevents the browser default. | Backspace paired with A during reported gameplay chatter. No editing-field timings were supplied. |

The input indicator shows the last raw keydown code and its age on all
screens. Repeats and releases do not replace the displayed code. If a
physical press produces no browser event, it cannot update the HUD or
the F9 log. Browser shortcuts and keyboard/OS remaps can intercept keys
before delivery.

Regression evidence is from the input, flow, turn, and rendering suites.
Timed cases cover each physical direction, short-tap rollback, mixed
holds and release order, the reported A+Backspace patterns, same-frame
fire for each binding, airstrike edges, and menu and diagnostic controls.

## Log 3 movement replay (09:52Z)

The replay used the six reported positions on the shipped level-0 map.
The raw export and live tile states at those times were not available.
The supplied positions all face solid terrain in the shipped data.

| Reported position and direction | Cell ahead | Initial tile | Height | Result in replay |
| --- | --- | ---: | ---: | --- |
| (20,13) W | (19,13) | 52 | 16 | Blocked until shots expose rubble |
| (17,13) A | (17,14) | 38 | 8 | Blocked until a shot exposes rubble |
| (16,15) W | (15,15) | 46 | 16 | Blocked until shots expose rubble |
| (14,13) W | (13,13) | 37 | 8 | Blocked until a shot exposes rubble |
| (12,14) S | (13,14) | 37 | 8 | Blocked until a shot exposes rubble |
| (17,17) A | (17,18) | 7 | 0 | Cactus is passable; tank arrival clears it to sand; shells pass through |

In the replay the destructible cells become enterable on the first
movement tick after their tile is cleared. Enemy occupancy can also block
movement. Shells and items are diagnostic occupants and do not block
tank movement. On clear terrain, holding a direction with Space starts
cells exactly four ticks apart in all headings at normal speed.

The F9 log now includes `moveBlocked` events sampled at the movement
decision, before enemy movement and shell impacts. They report heading,
tile ahead, raw passability and height, occupancy, ticks remaining to
arrival, the HQ gate timer, fire cooldown, and settle status. A separate
`visualHeading` event records the heading used by the actual player
sprite draw. For immediate keys, the logical heading changes in the
keydown handler and reaches the first rendered frame. The input rules have since been updated for the Log 4 replay below.

## Log 4 startup hold (09:59Z)

The prior KeyA path waited 30 ms plus the next animation frame before
applying heading. The reported 35 ms is consistent with that guard. The
startup case now logs the heading in the keydown handler and draws it on
the next frame. Movement qualification and the A+Backspace guard still
control whether the provisional heading can start a step.

Previously, a second non-repeat down on held KeyA was ignored, so its
keyup deleted the original held press. A 90 ms grace period on its own
would still expire after the final chatter at 5513 ms, before the real
release at 7867 ms. The new code consumes short duplicate down/up pairs
without releasing the original press, and defers other qualified
direction releases for 90 ms. The regression reconstructs the supplied
event times and reported pairs on the original level-0 spawn lane. The
raw Log 4 export was not present for byte-for-byte replay.

The phantom-A regression found that the duplicate filter could swallow
the only keyup of an unqualified press. It now preserves only holds
that already qualified. Keyup ends held movement immediately, so a late
repeat cannot rearm a released direction and a sustained hold cannot
start an extra step during the former 90 ms grace period.

## Log 5 blocked W turns

The report records four W presses. In all four, the requested heading
changed in the keydown millisecond and the actual draw reported Up on
the next frame (2–16 ms in that log). The renderer selects the player
sprite directly from the current heading. It interpolates position only.
The draw log now updates only after the chosen sprite was drawn.

On the shipped level-0 map, W at (20,9) faces wall tile 52 (sprite 481,
height 16) at (19,9), and W at (18,22) faces wall tile 50 (sprite 416,
height 16) at (17,22). Replays draw the Up sprite on the first frame with
no simulation tick, then report impassable terrain and no movement.
Blocked movement is a plausible explanation for the reported feel. The
raw Log 5 export and a recording of the playtest were unavailable.

The frame regression also starts W during old-direction traversal on
both sides of the settle midpoint, with a stale turret heading. A single
keydown must draw Up on the first frame (2 or 16 ms after input) and
every subsequent 10 ms frame through qualification, nearest-cell settle
and blocked movement. It checks the actual tank image passed to canvas,
not only the logical heading or diagnostic log.
