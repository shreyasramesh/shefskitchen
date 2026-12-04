# YesChef — Card-First Pilot

A working pilot of the card-first cooking app designed in the Notion doc
"YesChef — Card-First App Design" and Section 21 of the App Build Spec.
The recipe card is the whole interface: you shop from it, then you cook by
tapping its cells.

## Open it

The app is two static files (`index.html` + `recipes.json`) with no build
step and no external dependencies. Browsers block `fetch` from `file://`,
so serve the folder over HTTP:

```bash
cd ~/workspace/yeschef-pilot
python3 -m http.server 8000
# then open http://localhost:8000
```

Once loaded it works offline; all state is kept in `localStorage` on the
device.

## What's in the pilot

- **All 134 recipes** from the "Shrey the Cook" Notion cookbook, generated
  from the same parsing and cell assignment that produced the printed
  Notion cards (`gen_data.py` reuses `build_card.py`, the hand-checked
  `build_subsection.py` strip specs for the 32 two-part recipes, and the
  approved Maharashtrian Baingan builder). Every ingredient line is
  verbatim from its Notion page.
- **Library** — grid of 134 mini cards (title, ingredient/step counts,
  serves line, collection), text search (titles and ingredients),
  collection filter chips, chunked rendering (36 at a time on scroll).
- **Today strip** — tap `+` on any recipe to add it to Today; open it from
  the strip, remove it with ×. Persisted across visits.
- **Shopping mode** — the ingredient column at full width, grouped by the
  recipe's own sub-sections; tap rows to check off, with a progress bar.
- **Cook mode** — the full card in the established style (white, dark
  green #2e7d32, sans-serif):
  - Tap a cell to complete that step: the cell fills green and the
    ingredient rows it spans dim. Tap again to undo.
  - Sub-sections are separate tracks. A thick divider separates the parts
    and stops at the first shared column, exactly like the printed cards.
  - The merge cell stays locked ("waiting for both parts") until every
    track that feeds it is complete; on unlock the divider dissolves and
    the merge cell pops. Tracks are independent — a cell never waits on a
    different track's cells, only on its own track and on shared steps.
  - Progress bar + percentage count completed cells.
  - Cells whose step states a time carry a timer badge: tap it to start a
    countdown on the cell (it does not complete the cell); the cell pulses
    when the timer ends. Timers survive a reload.
  - "Full step text" under the card shows the recipe's steps verbatim.
  - Start over clears shopping, cooking, and timer state for the recipe.
- **Persistence** — mode, check-offs, completed cells, timers, and the
  Today list all survive leaving and returning.
- **Touch & motion** — single taps only, all targets ≥ 48px, and
  `prefers-reduced-motion` disables every animation.

## Responsive

The library grid and Today strip adapt to any width. The cook card uses a
flexible grid (ingredient column + one column per stage); on a ~380px
cover screen wide cards (e.g. Baingan, 8 stages) scroll horizontally
inside the card frame, and at ~800px they fit in full. Layout was verified
structurally (DOM-level); no pixel-level screenshot check was run.

## Data

`recipes.json` (250 KB): for each recipe — title, slug, collections,
serves/prep/cook line, setup line, ingredient lines with group headers,
groups, verbatim steps, and cells. Each cell has a label, column, the
ingredient-line span it covers (or full-height), its track, shared/merge
flags, an optional timer in minutes, and its source step index.

Counts: 134 recipes, 500 cells, 29 recipes with 2+ independent tracks,
158 cells with timers. Mapo Tofu intentionally keeps its original
single-flow cell structure (its sub-sections are categories, not tracks).

Timers for the 32 hand-spec'd two-part recipes are matched heuristically
(cell's lead verb → first step containing it that states a time); all
other timers come straight from the cell's own step text.

## Out of scope (per the design doc's pilot scope)

Plan stacks / week planning, cross-recipe merged shopping lists, accounts
or sync, Muse voice control of cells, and native app packaging. State is
per-device localStorage only.

## Verification

Verified with a jsdom DOM-level test (32 checks, all passing): library
renders all 134, search filters, Today add/persist, Baingan merge
locks/unlocks with divider dissolve and row dimming, undo, timer
countdown, state survival across a simulated reload, Fudge Brownie
Cheesecake Bars (3 tracks) merge, Guacamole shopping → cook flow, and
Mapo Tofu's single-flow structure. jsdom has no layout engine, so visual
layout at 380px/800px was checked by construction (flexible grid +
horizontal card scroll), not by screenshot.
