---
name: yesschef-dish-photos
description: Generate or replace YessChef recipe photos in the app's house style (Gemini "Nano Banana Pro", warm editorial daylight, linen/wood, square, vegetarian, no text) with automatic verification, then review and wire them into the app. Use whenever a recipe needs a photo, a photo is wrong/low quality, a new or imported recipe is added, or the user asks to "generate a dish image", "fix this recipe's photo", or "make photos consistent". Not for UI icons (use scripts/generate_collection_icons.py) or Your Food Lab thumbnails (src/data/yflVideos.ts).
---

# YessChef dish photos

Every generated photo in `public/assets/recipes/` (and every photo the app generates when a recipe is
added) must look like it came from the same shoot. The look is defined in **one place** —
[`shared/dishPhotoStyle.js`](../../../shared/dishPhotoStyle.js) — used by both the CLI script and the
in-app generator (`api/dish-photo.ts`). Never hand-write prompts or call an image model directly, or
the style drifts.

- Script: [`scripts/generate-dish-photos.mjs`](../../../scripts/generate-dish-photos.mjs)
- In the app: **Add recipe → Save** generates a photo the same way and stores it in Vercel Blob
  (`recipe.photoUrl`). Use the script for built-in recipes in `recipes/recipes.json`.
- Reference set (the 25 approved photos): any slug listed in
  [`scripts/dish-photo-audit.json`](../../../scripts/dish-photo-audit.json) that is **not** in
  `src/data/yflVideos.ts`, e.g. `spicy-mango-margarita`, `karauni-basque-cheesecake`, `mushroom-risotto`,
  `veggie-frittata`, `spanakopita`. Look at 2–3 of them before judging new output.

## The house style (what the script enforces — don't override)

| Aspect | Rule |
|---|---|
| Model | `gemini-3-pro-image` (pinned). Changing it means regenerating *all* generated photos. |
| Food | "Professional editorial food photograph of <title> (<collection>)" + up to 10 key ingredients + how it's finished (last recipe step) |
| Plating | Served the traditional way in an appropriate bowl/plate; desserts on simple ceramic; drinks in correct glassware with garnish on dark marble, moody warm side light |
| Light & set | Natural soft daylight, 45° angle, shallow depth of field, neutral linen or warm wood surface |
| Frame | Square 1:1, dish centred and filling most of the frame |
| Hard bans | No meat/poultry/fish/seafood (eggs & dairy OK), no text, labels, logos, packaging, hands, people, cutlery clutter |
| Output | `public/assets/recipes/<slug>.jpg`, 1024 px JPEG q82 |

After generating, Gemini (`gemini-flash-latest`) checks each image: *shows the dish? any meat/fish? any
text?* Failures are retried (max 3), otherwise the old photo is kept.

## Prerequisites

- `GEMINI_API_KEY` in `.env.local` (the script reads it before the shell, so a stale exported key
  can't shadow it). Image generation needs a billing-enabled AI Studio key.
- macOS (`sips` converts PNG → JPEG).

## Workflow

1. **Pick the input.**
   - Recipe already in `recipes/recipes.json` (or one of the 3 starter cocktails) → use its slug.
   - New/imported recipe not in `recipes.json` → use `--title`, `--collection`, `--ingredients`
     (comma-separated, main ones first), optional `--finish "<last step / how it's served>"`, and
     `--slug` (must match the recipe's slug in the app).
2. **Dry run first** to read the prompt and make sure the ingredients/finish describe the dish:
   ```bash
   node scripts/generate-dish-photos.mjs --dry-run <slug>
   ```
   If the recipe's ingredient list is noisy (e.g. starts with water/salt or has long notes), prefer
   the `--title/--ingredients` form with a clean list.
3. **Generate:**
   ```bash
   node scripts/generate-dish-photos.mjs <slug> [<slug> ...]
   # or
   node scripts/generate-dish-photos.mjs --slug mango-lassi --title "Mango Lassi" \
     --collection "Cocktails & Drinks" --ingredients "ripe mango, thick yogurt, cardamom, saffron, pistachio"
   ```
   Add `--note "..."` to steer away from a known failure (e.g. "no packaging in frame",
   "show it as a white coconut-milk stew, not a red curry"). Results are logged and written to
   `scripts/dish-photo-report.json` (git-ignored).
4. **Review every new image yourself** — open each `public/assets/recipes/<slug>.jpg` with
   `read_file`, ideally next to 2–3 reference photos. Reject and rerun with a `--note` if: wrong dish,
   wrong cuisine cues, odd plating, visible text/labels, meat or seafood, harsh/flash lighting, cluttered
   props, or it doesn't match the set's warm daylight look.
5. **Wire it into the app** (only needed for brand-new slugs):
   - Add the slug to `DEDICATED_SLUGS` in [`src/lib/dishPhotos.ts`](../../../src/lib/dishPhotos.ts),
     otherwise the app falls back to a generic collection photo.
   - Photo priority is: recipe's own imported video → Your Food Lab thumbnail
     (`src/data/yflVideos.ts`) → local photo. If a dish has a YFL entry, the generated photo won't show
     unless that entry is removed.
6. **Verify in the browser** (Library card + Home if it's planned this week) and run
   `npx tsc -p tsconfig.json --noEmit`.

## Don'ts

- Don't edit the prompt template or model for a one-off — use `--note`. If the house style itself
  changes, edit `shared/dishPhotoStyle.js` and regenerate every generated photo.
- Don't generate photos for dishes that have a good Your Food Lab video; prefer the real thumbnail.
- Don't commit `scripts/.icon-raw-*` or the report file; old photos are recoverable from git history.
