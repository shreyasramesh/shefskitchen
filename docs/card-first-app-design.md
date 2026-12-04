# YesChef — Card-First App Design

## The one idea

The recipe card is the app. Every screen is a card, a stack of cards, or several cards merged into one card. The app has no recipe text pages and no step lists. The card replaces both.

A recipe exists in the app only as its card: an ingredient column on the left, action cells on the right, one track per component, a merge where the components join. If a piece of information cannot live on the card, it does not live in the app.

## Screens

### Today

- The home screen is a stack of cards: today's planned meals, in order.
- Each card in the stack shows its title, its total time, and its progress ring.
- A card in progress shows at the top of the stack, at the exact cell where the user stopped.
- An empty day shows one empty card outline with a single action: ask Muse to fill it.

### Library

- All recipes appear as mini cards in a grid. A mini card is the full card, scaled down. The user learns one visual language and sees it everywhere.
- Search and filters sit above the grid. Filters are the existing collections: Work Meals, Paneer, South Indian, and the rest.
- Tapping a mini card opens the full card. There is no intermediate detail page.

### Plan

- A week is seven stacks, one stack per day.
- The user drags mini cards from the Library onto a day stack, or asks Muse to build the week.
- A day stack shows its cards in cooking order. The app orders the stack so a shared component, such as a paste or a dough, is made once.
- Work Meals rules from the spec still hold: a work meal card cooked the evening before appears in two stacks, dinner that night and lunch the next day, as one card with two servings.

### Shopping

- The shopping list is one merged card. The app stacks the ingredient columns of every card in the plan and merges duplicate rows into single rows with summed amounts.
- The merged card keeps the store split from the fulfilment model: Jai Ho via Instacart, Trader Joe's or Target in person, Sprouts or Safeway via Instacart.
- The user checks rows off in the store, on the merged card. A checked row checks itself off on every recipe card it came from.

### Cook mode

- Cook mode is Section 21 of the App Build Spec, unchanged: tap cells to complete steps, tracks run separately, the merge cell unlocks when its tracks finish, timers live on cells, state saves continuously.
- Cook mode is not a separate part of the app. Opening a card and tapping Start Cooking is the whole transition.

## Navigation

- The app has three tabs only: Today, Library, Plan. Shopping and Cook are states of a card, not places.
- Every state of a recipe is the same card at a different zoom: mini card in the Library, full card when opened, merged card in Shopping, live card in Cook mode.
- The back button always returns to the stack the card came from, with the card's state intact.

## Muse in a card-only app

- Muse works on cards, never on text. Muse builds stacks, merges shopping cards, splits a merged row back to its recipes, and marks cells during cooking, per Sections 16 and 21.
- The user can hand Muse a video link, per Section 19. Muse returns a draft card, not a draft page. The user approves the card before it enters the Library.
- Muse answers questions from the card state: what is left, what can cook in parallel, which track is blocking the merge.

## What the app deliberately leaves out

- No recipe detail pages. The card is the detail page.
- No numbered step lists. The cells are the steps.
- No separate grocery module. Shopping is the merged card.
- No social feed, no ratings, no discovery content in the pilot.

## Data pipeline

- Source of truth stays in Notion: the 134 recipe pages under Shrey the Cook.
- The card generator that built the Notion cards produces the app data: ingredients, sub-sections as tracks, steps matched to rows, merge points.
- A recipe change in Notion regenerates that recipe's card data. The app never edits the recipe text.

## The first pilot

- Scope: all 134 recipes from Notion, loaded as interactive cards. Library, one recipe card with Shopping mode and Cook mode, cell tapping with the Section 21 animations, progress that survives leaving and returning.
- The pilot runs as a web app, tested on the Oppo Find N5 on both the cover screen and the inner screen, per the spec test rule.
- Out of scope for the pilot: Plan stacks, the merged shopping card across recipes, Muse voice control, timers. Each one joins after the card interaction proves itself.
- Pilot success test: cook three real dinners from three cards, one of them a two-track recipe with a merge, without opening the Notion page once.
