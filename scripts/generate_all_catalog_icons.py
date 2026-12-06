#!/usr/bin/env python3
"""
Generate a dedicated overhead mise-en-place studio photo icon for EVERY ingredient
in the catalog JSON (skipping slugs that already exist in public/assets/ingredients-mise/).

Outputs 256x256 pure-#FFFFFF-normalized studio tiles to:
  public/assets/ingredients-mise/<slug>.png
"""
import base64
import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.request
from io import BytesIO
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "assets" / "ingredients-mise"
OUT_DIR.mkdir(parents=True, exist_ok=True)
CATALOG_JSON = Path(
    "/Users/shrey/.gemini/antigravity/brain/aa1625c6-005c-4e51-a724-a81e4828ebf2/scratch/catalog-icons.json"
)


def load_api_key() -> str:
    for fname in (".env.local", ".env"):
        p = ROOT / fname
        if p.exists():
            for line in p.read_text().splitlines():
                s = line.strip()
                if s.startswith("GEMINI_API_KEY="):
                    val = s.split("=", 1)[1].strip().strip("\"'")
                    if val:
                        return val
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise SystemExit("Missing GEMINI_API_KEY in .env.local or environment")
    return key


STYLE = (
    "Hyper-realistic overhead top-down 90-degree flat-lay studio food photograph of {subject}, "
    "centered and filling 82% of a square frame on a seamless pure solid #FFFFFF white background, "
    "crisp natural directional daylight from upper-left casting a soft subtle contact shadow to lower-right, "
    "Bon Appetit / NYT Cooking mise-en-place photography style, sharp macro texture, "
    "isolated single subject, NO text, NO labels, NO bottles with labels, NO packaging, NO hands, NO utensils, NO borders."
)

WHOLE_PRODUCE_RE = re.compile(
    r"\b(gourd|brinjal|drumstick|cabbage|carrot|lettuce|shallot|serrano|jalape|chilli|chili|"
    r"potato|beans|peas|pear|orange peel|orange twist|mushroom|olive|sprout|onion|garlic|ginger|"
    r"galangal|ladyfinger|pumpkin|radish|bell pepper|capsicum|tomato|mango cube|banana|apple)\b",
    re.I,
)
BAKERY_RE = re.compile(
    r"\b(bread|bagel|tortilla|pita|pav|naan|roti|wrap|pastry|filo|papdi|biscuit|wonton|rice paper|sourdough|fry|fries)\b",
    re.I,
)
LIQUID_BOWL_RE = re.compile(
    r"\b(oil|sauce|vinegar|syrup|juice|milk|cream|stock|broth|wine|gin|vodka|tequila|rum|"
    r"bourbon|whiskey|scotch|mezcal|vermouth|aperol|aperitif|prosecco|brut|amaro|liqueur|"
    r"cointreau|amaretto|dram|bitter|espresso|tea|soda|aquafaba|water|rosewater|rose water|"
    r"extract|paste|puree|pulp|passata|chutney|shrub|nectar|jam|molasses|honey|ghee|slurry)\b",
    re.I,
)


def build_subject(name: str, aisle: str) -> str:
    low = name.lower()
    if LIQUID_BOWL_RE.search(low):
        return f"authentic {name} (showing its true natural color and liquid/sauce consistency) inside a small clean white ceramic pinch bowl"
    if BAKERY_RE.search(low):
        return f"fresh authentic {name} arranged neatly on a clean studio surface"
    if aisle == "Fruit & Veg" and WHOLE_PRODUCE_RE.search(low) and not re.search(r"\b(paste|puree|pulp|syrup|juice|powder|oil)\b", low):
        return f"fresh authentic {name} arranged neatly"
    if aisle == "Herbs":
        if "dried" in low:
            return f"aromatic {name} inside a small clean white ceramic pinch bowl"
        return f"fresh crisp green {name} nestled inside a small clean white ceramic pinch bowl"
    if aisle in ("Spices & Masalas", "Grains, Dals & Flours", "Oils, Sauces & Condiments", "Nuts & Sweeteners", "Dairy & Eggs"):
        return f"authentic {name} (showing its true natural color and texture) neatly filling a small clean white ceramic pinch bowl"
    return f"authentic culinary {name} neatly presented inside a small clean white ceramic pinch bowl"


def normalize_white_bg(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    w, h = im.size
    px = im.load()
    corners = [px[4, 4], px[w - 5, 4], px[4, h - 5], px[w - 5, h - 5]]
    bg_luma = sum(min(c) for c in corners) / 4.0
    if bg_luma < 253:
        scale = 255.0 / max(225.0, bg_luma - 2.0)
        lut = [min(255, int(i * scale)) for i in range(256)]
        im = im.point(lut * 3)
        px = im.load()

    minx, miny, maxx, maxy = w, h, 0, 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            if r < 244 or g < 244 or b < 244:
                if x < minx:
                    minx = x
                if y < miny:
                    miny = y
                if x > maxx:
                    maxx = x
                if y > maxy:
                    maxy = y
    if maxx > minx and maxy > miny:
        span = max(maxx - minx, maxy - miny)
        pad = int(span * 0.08)
        x0 = max(0, minx - pad)
        y0 = max(0, miny - pad)
        x1 = min(w, maxx + pad)
        y1 = min(h, maxy + pad)
        im = im.crop((x0, y0, x1, y1))

    side = max(im.size)
    sq = Image.new("RGB", (side, side), (255, 255, 255))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return sq.resize((256, 256), Image.LANCZOS)


def generate_one(item: dict, api_key: str) -> tuple[str, bool, str]:
    slug = item["slug"]
    out = OUT_DIR / f"{slug}.png"
    if out.exists():
        return slug, True, "skip"

    subject = build_subject(item["name"], item["aisle"])
    prompt = STYLE.format(subject=subject)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image:generateContent?key={api_key}"
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }).encode()

    last_err = ""
    for attempt in range(1, 4):
        try:
            req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = json.loads(resp.read())
            for cand in data.get("candidates", []):
                for part in cand.get("content", {}).get("parts", []):
                    if "inlineData" in part:
                        raw = base64.b64decode(part["inlineData"]["data"])
                        im = Image.open(BytesIO(raw))
                        clean = normalize_white_bg(im)
                        clean.save(out, optimize=True)
                        return slug, True, f"ok (try {attempt})"
            last_err = "no inlineData"
        except Exception as e:
            last_err = str(e)
            time.sleep(2 * attempt)
    return slug, False, last_err


def main():
    items = json.loads(CATALOG_JSON.read_text())
    missing = [it for it in items if not (OUT_DIR / f"{it['slug']}.png").exists()]
    print(f"Total catalog items: {len(items)}, Missing PNGs to generate: {len(missing)}", flush=True)
    if not missing:
        print("All catalog icons already exist!")
        return

    api_key = load_api_key()
    ok = 0
    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        futs = {ex.submit(generate_one, it, api_key): it["slug"] for it in missing}
        for i, fut in enumerate(concurrent.futures.as_completed(futs), 1):
            slug, success, msg = fut.result()
            if success:
                ok += 1
                if i % 20 == 0 or i == len(missing):
                    print(f"[{i}/{len(missing)}] Progress: {ok} OK, {len(failed)} failed (latest: {slug})", flush=True)
            else:
                failed.append((slug, msg))
                print(f"[{i}/{len(missing)}] FAIL: {slug} — {msg}", flush=True)

    print(f"\nBatch complete: {ok}/{len(missing)} generated.")
    if failed:
        print("Failed:", ", ".join(s for s, _ in failed))
        sys.exit(1)


if __name__ == "__main__":
    main()
