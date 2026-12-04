# YessChef Design System (21st.dev Context)

- **Brand:** YessChef — card-first recipe studio for meals, desserts, and cocktails.
- **Surfaces:** 3 themes — Atelier (Warm Editorial Linen), Hairline (Swiss Precision), Hearth (Evening Kitchen Dark).
- **Navigation:** 3 primary tabs (`Cook`, `Library`, `Today`) + `⌘K` instant recipe palette.
- **Organization:** Mirrors the 13 Notion collections from *Shrey the Cook* plus `Cocktails & Drinks`.
- **Signature Craft:**
  - Strict 4px rhythm (`4, 8, 12, 16, 20, 24px`).
  - Specular top-edge card rim (`inset 0 1px 0 var(--specular)`).
  - `@media (hover: hover) and (pointer: fine)` gated hover states for native phone feel.
  - GPU-composited animations (`transform`, `opacity`) with `prefers-reduced-motion` support.
