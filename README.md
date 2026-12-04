# yeschef

YesChef is a card-first cooking app. The recipe card is the whole interface: an ingredient column on the left, action cells on the right, one track per recipe component, and a merge where the components join. There are no recipe text pages and no step lists. The card replaces both.

## Contents

- `docs/card-first-app-design.md` — the full app design, built on the one card idea: Today, Library, and Plan tabs; shopping as a merged card; what the app deliberately leaves out; the pilot scope.
- `docs/cook-mode-spec-section-21.md` — Section 21 of the App Build Spec: cells and selection, tracks and the merge, animations, timers, state, and the data source.
- `pilot/` — the working pilot web app. All 134 recipes from the Notion cookbook "Shrey the Cook" as live interactive cards: Library grid with search and collection filters, Shopping mode, Cook mode with tappable cells, locked merge cells, timers, and progress saved in the browser. Serve the folder over HTTP (`python3 -m http.server`) and open `index.html`.
- `ui-concepts/` — a UI concept page for the card: Airbnb-style line icons, spring cell fills with drawn check marks, a streak and points system, segmented stage pills, a dissolving divider at the merge, and a haze-scrub animation on serving-size changes.
- `recipes/recipes.json` — the structured data for all 134 recipes: ingredient groups, rows, cells, tracks, merges, and timers, generated from the Notion pages.
- `recipes/cards/` — the printable flowchart card for every recipe, as SVG (the same artwork attached to each Notion page).

## Data source

The source of truth is the Notion cookbook "Shrey the Cook" (134 recipe pages). The card generator in `pilot/gen_data.py` reuses the parsing that produced the printed cards, so the app's cells match the printed cards exactly.
