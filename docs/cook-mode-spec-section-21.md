## 21. Recipe Card Cook Mode

The recipe card is the center of the cooking experience. The card is not a picture of the recipe. The card is the interface. The user cooks by touching the card.

### 21.1 The two modes

- Shopping mode comes first. The card shows the ingredient column only, at full width. The user taps each ingredient row while shopping. A tapped row checks off and dims. The shopping list for the recipe is this column, nothing else.
- Cook mode starts when the user taps Start Cooking. The action columns slide in from the right. The ingredient column shrinks to its card width. The same rows stay checked or unchecked as they were.
- One card serves both modes. The user never leaves the card to see a separate list or a separate steps page.

### 21.2 Cells and selection

- Every action block on the card is a cell. A cell covers one step for the ingredient rows it spans.
- The user taps a cell when that step is done. The tap marks the step complete for every row the cell spans.
- A completed cell fills with green from left to right. Its label gains a check mark. The ingredient rows it covers dim and strike through when all their cells are done.
- The user taps a completed cell again to undo it. Undo restores the cell and its rows.
- Cells are large. The minimum touch target is the full cell, never smaller than 48 points in any dimension. Cooking hands are wet or greasy, so no gesture is required anywhere in cook mode. Every action is a single tap.

### 21.3 Order, tracks, and the merge

- Cells light up in order. The next available cell in each track pulses gently. A cell that is not yet reachable stays flat and muted.
- A recipe with sub-sections runs as separate tracks, one track per component. Each track advances on its own. Tapping a cell in one track never affects the other track.
- The merge cell stays locked until every track that feeds it is complete. A locked merge cell shows a small lock and the names of the tracks it waits for.
- When the last feeding track completes, the merge cell unlocks with an animation: the divider line between the tracks dissolves, the two tracks slide together, and the merge cell fills in. From the merge on, the card is one track to the end.
- The divider rule from the printed card holds on screen. A divider never crosses a shared column. After the merge there is no division anywhere.

### 21.4 Animations

- Cell completion: a green fill sweeps across the cell in about 300 ms. The rows it completes fade to their dim state in the same motion.
- Track progress: a thin progress line runs along the top of the card. The line fills as cells complete, in the order the user completes them. The percentage counts completed cells over total cells.
- Merge: the dissolve and slide animation in 21.3 runs about 500 ms. It is the one big animation in the app. It marks the moment the dish comes together.
- Finish: when the last cell completes, the full card border pulses green once and the card shows the total cook time against the recipe estimate. No confetti. The card itself is the reward.
- All animations respect the system reduce-motion setting. With reduce motion on, fills and fades are instant and the merge is a simple crossfade.
- No animation blocks input. The user can tap the next cell while the previous animation still runs.

### 21.5 Timers inside the card

- A cell whose step carries a time, such as simmer 5 minutes or bake 30 to 40 minutes, shows a small clock badge.
- Tapping the badge starts a timer for that cell without completing the cell. The cell border counts down as a draining outline.
- When the timer ends, the cell pulses and the phone vibrates. The user still taps the cell to mark it done.
- Several timers can run at once. Each one lives on its own cell.

### 21.6 State and recovery

- Cook mode state saves continuously. Leaving the app and returning restores the card exactly as it was, with timers adjusted to real elapsed time.
- A finished card archives to the meal plan entry for that day. The archived card shows the completion pattern and the actual total time.
- Muse reads cook mode state like every other feature, per Section 16. The user can say a step is done out loud and Muse marks the cell. Muse can also answer where the user is in the card and what comes next.

### 21.7 Data source

- The app builds the interactive card from the same structure as the Notion recipe card: ingredients, ingredient sub-sections, and steps, with each step matched to the rows it uses.
- Sub-sections become tracks. The first step that uses two components together becomes the merge cell.
- A step that uses a component defined outside the ingredient list, such as a masala from a modifications note, adds that component as a row in the track that uses it.
- The card generator that produced the 134 Notion cards is the reference implementation for this matching. The app renders the same card as live cells instead of a static image.
