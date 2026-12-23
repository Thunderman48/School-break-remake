# Stage 1 · 교실 (Classroom) — build spec

Source: the "Stage 1 classroom map" Whiteboard (https://claude.ai/artifact/1yVZ6tXeaPeqneJGvaEYYr).
All positions are game pixels on the 1536 × 864 screen, top-left origin, given as `x, y, w, h`.
This stage is the first stage of the remake. Build it in the web version (`js/`, data in `js/stages.js`).

## Core rules (same as the rest of the game)

- The player sprite (100 × 140) follows the mouse cursor, centred on it.
- Touching an obstacle or an enemy = death → game over screen → retry from the respawn box.
- Existing respawn box behaviour stays: the stage is frozen until the cursor enters the box.

## Layout

| Thing | Kind | x, y, w, h |
|---|---|---|
| Window (left wall) | blocks movement | 0, 0, 100, 864 |
| Right wall | blocks movement, except the exit opening | 1355, 0, 181, 864 |
| Front door (in right wall) | blocks movement | 1355, 116, 120, 100 |
| Blackboard | blocks movement (see "To confirm") | 271, 2, 959, 94 |
| Teacher's desk (교탁) | blocks movement (see "To confirm") | 378, 156, 220, 80 |
| Teacher | enemy: touching = death | 698, 96, 105, 140 |
| Start / respawn box | start | 268, 576, 100, 140 |
| Exit door | goal → next stage | 1355, 697, 120, 100 |

Desks (obstacle, touching = death), each 120 × 80:

| Row | y | x positions |
|---|---|---|
| Row 1 | 256 | 257, 475, 694, 911, 1123 |
| Row 2 | 478 | 257, 475, 694, 911, 1123 |

Seated students (obstacle, touching = death), each 100 × 100:

| Row | y | x positions |
|---|---|---|
| Row 1 | 354 | 268, 485, 704, 921, 1133 |
| Row 2 | 576 | 485, 704, 921, 1133 (the start box takes the first seat) |

Intended path: from the start box, straight down into the open strip below the second row
(y 676–864, 188 px tall, so 48 px to spare for the 140 px player), right along the bottom
to x ≈ 1300, then up into the exit door.

## Walls that block (new mechanic)

The window, the right wall, the front door, the blackboard and the teacher's desk do **not** kill.
They stop the player: each frame, place the player at the cursor, then push it out of any
blocking rect so it stops at the edge. While the cursor is inside a wall, the player stays
at the wall's edge.

The exit door sits inside the right wall, and its opening (100 px) is shorter than the player
(140 px), so the player can never fully overlap it. Count the goal as reached when the player's
rect touches the exit rect **or** a 10 px strip just left of it (goal zone `1345, 697, 130, 100`).

## Gimmick: the teacher

She loops through three phases:

1. **Writing** (back to the class). Chalk writing fills the blackboard bit by bit, e.g. 6 lines
   appearing one after another across the board. When the board is full, she turns around.
   The filling board is the player's warning. The player may move freely.
   - Duration: **4 s, starting value, tune in testing.**
2. **Facing the class.** Lasts a random **1–3 s** (2 ± 1 s), picked fresh each cycle.
   - When this phase starts, store the player's position.
   - If the player moves more than **10 px** (starting value, tune in testing) from that
     position before the phase ends → caught → death.
   - Movement is measured on the player's position after wall blocking, not the raw cursor.
3. **Erasing** (back to the class). Almost instant, **0.2 s**. She wipes the board clean.
   The player may move. Then back to Writing.

When the player respawns, the teacher restarts at the beginning of Writing with an empty board.
While the stage is frozen waiting for the respawn box, the teacher's cycle is frozen too.

## Art and screens (placeholders for now)

- Teacher, two poses: back view (writing or erasing) and front view (facing the class).
  Placeholders are fine: a coloured rect labelled "BACK" / "FRONT".
- Chalk writing on the board: placeholder white lines.
- **New death screen for being caught by the teacher**: placeholder 1536 × 864 image or drawn
  screen, e.g. `assets/deaths/death_caught.png`, a plain screen that reads "CAUGHT".
- Bumping into a desk or student uses the existing `death_hit` screen.
- Background: placeholder classroom floor until art exists.

## To confirm with the team (decided by Claude, not by the designer)

- Blackboard and teacher's desk: the drawing gives them no colour from the legend, so they are
  set to block movement like walls. Could be obstacles (death) instead.
- Bumping a desk or student reuses `death_hit`.
- Writing lasts 4 s and the wiggle limit is 10 px: both are starting values to tune.
- She turns instantly (no turning animation).
- The teacher's cycle restarts on respawn.
- Old stage 1 is replaced by this one; other stages are left as they are for now.
- The row positions were moved up from the drawing to widen the bottom path (designer asked for
  more room): row 1 desks/students by 18 px, row 2 by about 30 px, start box by 26 px.
