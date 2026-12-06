#!/usr/bin/env python3
"""
Generate unified overhead mise-en-place studio food photography icons for every
ingredient category in Shef's Kitchen using Gemini (gemini-3-pro-image).

Outputs 256x256 pure-#FFFFFF-normalized studio tiles to:
  public/assets/ingredients-mise/<slug>.png

Usage:
  python3 scripts/generate_mise_en_place_icons.py            # generate all missing
  python3 scripts/generate_mise_en_place_icons.py --force    # regenerate all
  python3 scripts/generate_mise_en_place_icons.py avocado paneer
"""
import base64
import concurrent.futures
import json
import os
import sys
import time
import urllib.request
from io import BytesIO
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "assets" / "ingredients-mise"
OUT_DIR.mkdir(parents=True, exist_ok=True)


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
    "isolated single subject, NO text, NO labels, NO hands, NO utensils, NO extra props, NO borders."
)

# Complete catalog of ~135 studio mise-en-place icons spanning all 9 Kitchen categories
ICONS: dict[str, str] = {
    # ── Fruit & Veg ──
    "avocado": "a fresh ripe green avocado cut cleanly in half showing bright green flesh and brown pit, angled neatly",
    "bell-pepper": "a single fresh glossy green bell pepper with short stem",
    "red-bell-pepper": "a single fresh glossy crimson-red bell pepper with short green stem",
    "broccoli": "a single fresh crisp green broccoli crown",
    "cabbage": "a single fresh pale-green cabbage head cut neatly in half showing crisp layered leaves",
    "carrot": "two fresh bright orange carrots with short trimmed green tops side by side",
    "cauliflower": "a single fresh creamy-white cauliflower crown with tiny green base leaves",
    "celery": "three crisp pale-green fresh celery stalks arranged neatly together",
    "cherry-tomato": "a small cluster of glossy ripe red cherry tomatoes on the vine",
    "chilli": "three glossy bright red dried whole Kashmiri red chillies arranged neatly",
    "corn": "bright golden sweet corn kernels filling a small clean white ceramic pinch bowl",
    "cucumber": "a crisp green English cucumber alongside three neat fresh cucumber slices",
    "eggplant": "a single glossy deep-purple Indian eggplant with green calyx",
    "garlic": "three peeled ivory-white garlic cloves arranged neatly together",
    "ginger": "a fresh knobby tan ginger root piece with one clean pale-yellow cut slice",
    "green-beans": "a neat small bundle of fresh crisp green French beans",
    "green-chilli": "three slender glossy fresh bright-green Indian green chillies with stems",
    "jalapeno": "two glossy dark-green fresh jalapeno peppers with short stems",
    "kale": "fresh dark-green curly kale leaves nestled inside a small clean white ceramic pinch bowl",
    "lemon": "a single bright vibrant yellow lemon",
    "lime": "a single bright fresh green lime",
    "mango": "a ripe golden-orange Alphonso mango alongside a scored mango cheek",
    "mushroom": "four fresh clean cremini button mushrooms arranged neatly",
    "okra": "four fresh crisp green okra pods (bhindi) aligned neatly side by side",
    "olive": "glossy dark purple Kalamata olives inside a small clean white ceramic pinch bowl",
    "onion": "a single fresh red onion with papery ruby skin",
    "pear": "a single fresh ripe green Bartlett pear with tiny brown stem",
    "peas": "vibrant bright-green sweet green peas filling a small clean white ceramic pinch bowl",
    "pineapple": "bright golden fresh diced pineapple chunks inside a small clean white ceramic pinch bowl",
    "pomegranate": "ruby-red glistening pomegranate arils filling a small clean white ceramic pinch bowl",
    "potato": "two clean golden Yukon gold potatoes side by side",
    "pumpkin": "vibrant orange diced pumpkin cubes inside a small clean white ceramic pinch bowl",
    "radish": "three crisp bright-red radishes with tiny green leaves",
    "spinach": "fresh vibrant dark-green baby spinach leaves nestled inside a small clean white ceramic pinch bowl",
    "spring-onion": "three crisp fresh green spring onions (scallions) trimmed neatly side by side",
    "sweet-potato": "a single clean reddish-orange sweet potato alongside one bright orange slice",
    "tomato": "a single ripe glossy vine-ripened red tomato with tiny green stem",
    "zucchini": "two fresh glossy dark-green zucchini aligned neatly side by side",
    "blueberry": "plump dusty-blue fresh blueberries filling a small clean white ceramic pinch bowl",

    # ── Herbs ──
    "basil": "fresh glossy green sweet basil leaves nestled inside a small clean white ceramic pinch bowl",
    "cilantro": "fresh crisp green cilantro coriander leaves nestled inside a small clean white ceramic pinch bowl",
    "curry-leaves": "fresh glossy dark-green Indian curry leaves on two slender stems inside a small clean white ceramic pinch bowl",
    "dill": "feathery fresh bright-green dill fronds inside a small clean white ceramic pinch bowl",
    "herbs": "mixed fresh green culinary herbs (parsley, thyme, rosemary) inside a small clean white ceramic pinch bowl",
    "lemongrass": "two pale-green trimmed fresh lemongrass stalks side by side",
    "mint": "fresh vibrant green mint leaves nestled inside a small clean white ceramic pinch bowl",
    "parsley": "fresh flat-leaf Italian parsley leaves inside a small clean white ceramic pinch bowl",
    "thyme": "fresh green thyme sprigs nestled inside a small clean white ceramic pinch bowl",

    # ── Dairy & Eggs ──
    "butter": "a neat pale-yellow square pat of fresh unsalted butter inside a small clean white ceramic pinch bowl",
    "cheese": "golden shredded cheddar cheese mounded inside a small clean white ceramic pinch bowl",
    "coconut-milk": "rich creamy pure-white coconut milk inside a small clean white ceramic pinch bowl",
    "cream-cheese": "smooth soft white whipped cream cheese swirled inside a small clean white ceramic pinch bowl",
    "curd": "thick creamy white plain yogurt (Indian dahi) swirled inside a small clean white ceramic pinch bowl",
    "egg": "two clean farm-fresh brown eggs resting neatly side by side",
    "feta": "crumbled snowy-white Greek feta cheese inside a small clean white ceramic pinch bowl",
    "ghee": "luminous rich golden clarified butter (Indian desi ghee) inside a small clean white ceramic pinch bowl",
    "milk": "fresh creamy white whole milk inside a small clean white ceramic pinch bowl",
    "mozzarella": "fresh glossy white mozzarella pearls (bocconcini) inside a small clean white ceramic pinch bowl",
    "paneer": "neatly cut fresh ivory-white Indian paneer cheese cubes inside a small clean white ceramic pinch bowl",
    "parmesan": "finely grated pale-ivory Parmesan cheese inside a small clean white ceramic pinch bowl",
    "peanut-butter": "smooth creamy golden-tan peanut butter swirled inside a small clean white ceramic pinch bowl",
    "ricotta": "fluffy snow-white fresh ricotta cheese mounded inside a small clean white ceramic pinch bowl",
    "tofu": "neatly cut ivory-white firm tofu cubes inside a small clean white ceramic pinch bowl",

    # ── Spices & Masalas ──
    "bay-leaf": "two dried olive-green whole bay leaves resting neatly side by side",
    "black-pepper": "coarsely cracked black pepper inside a small clean white ceramic pinch bowl",
    "cardamom": "five plump pale-green whole green cardamom pods arranged neatly",
    "chilli-flakes": "vibrant crushed red chilli pepper flakes inside a small clean white ceramic pinch bowl",
    "chilli-powder": "deep vibrant crimson Kashmiri red chilli powder mounded inside a small clean white ceramic pinch bowl",
    "cinnamon": "two rolled warm-brown Ceylon cinnamon sticks resting neatly side by side",
    "clove": "a small cluster of dark-brown whole dried cloves inside a small clean white ceramic pinch bowl",
    "cocoa-powder": "rich dark velvety unsweetened cocoa powder inside a small clean white ceramic pinch bowl",
    "coriander-powder": "warm tan-gold ground coriander (dhania) powder inside a small clean white ceramic pinch bowl",
    "cumin": "toasted warm-brown whole cumin seeds (jeera) inside a small clean white ceramic pinch bowl",
    "fennel-seeds": "pale-green aromatic whole fennel seeds (saunf) inside a small clean white ceramic pinch bowl",
    "garam-masala": "warm aromatic brown Indian garam masala spice blend mounded inside a small clean white ceramic pinch bowl",
    "hing": "pale golden-yellow fine asafoetida (hing) powder inside a small clean white ceramic pinch bowl",
    "kasuri-methi": "crushed dried olive-green fenugreek leaves (kasuri methi) inside a small clean white ceramic pinch bowl",
    "mustard-seeds": "tiny glossy dark brown-black Indian mustard seeds (rai) inside a small clean white ceramic pinch bowl",
    "saffron": "delicate crimson-red saffron threads inside a small clean white ceramic pinch bowl",
    "salt": "crisp sparkling white flaky sea salt crystals inside a small clean white ceramic pinch bowl",
    "seeds": "toasted ivory-white and golden sesame seeds inside a small clean white ceramic pinch bowl",
    "spice-jar": "warm colorful ground Indian spice blend inside a small clean white ceramic pinch bowl",
    "star-anise": "two warm mahogany-brown whole star anise pods side by side",
    "turmeric": "vivid golden-yellow ground turmeric powder mounded inside a small clean white ceramic pinch bowl",

    # ── Grains, Dals & Flours ──
    "beans": "glossy dark-red kidney beans (rajma) filling a small clean white ceramic pinch bowl",
    "black-beans": "glossy jet-black beans filling a small clean white ceramic pinch bowl",
    "black-urad-dal": "whole dark charcoal-black urad dal lentils filling a small clean white ceramic pinch bowl",
    "chana-dal": "bright golden-yellow split chickpeas (chana dal) filling a small clean white ceramic pinch bowl",
    "chickpeas": "plump creamy-beige cooked chickpeas (chole) filling a small clean white ceramic pinch bowl",
    "dal": "bright yellow split pigeon peas (Indian toor dal) filling a small clean white ceramic pinch bowl",
    "flour": "soft powdery white all-purpose flour mounded inside a small clean white ceramic pinch bowl",
    "gnocchi": "pillowy ridged pale-gold potato gnocchi inside a small clean white ceramic pinch bowl",
    "green-moong": "small shiny olive-green whole moong beans filling a small clean white ceramic pinch bowl",
    "masoor-dal": "vivid coral-orange split red lentils (masoor dal) filling a small clean white ceramic pinch bowl",
    "noodles": "a neat coiled nest of pale golden dried ramen/rice noodles",
    "oats": "rustic creamy-tan rolled oats filling a small clean white ceramic pinch bowl",
    "pasta": "golden ridged dry penne pasta pieces inside a small clean white ceramic pinch bowl",
    "poha": "flat ivory-white flattened rice flakes (Indian poha) inside a small clean white ceramic pinch bowl",
    "quinoa": "tiny ivory-gold uncooked quinoa grains filling a small clean white ceramic pinch bowl",
    "rice": "slender pearly-white long-grain basmati rice grains filling a small clean white ceramic pinch bowl",
    "sprouts": "fresh crisp white mung bean sprouts nestled inside a small clean white ceramic pinch bowl",
    "urad-dal": "creamy ivory-white split skinless urad dal lentils filling a small clean white ceramic pinch bowl",

    # ── Oils, Sauces & Condiments ──
    "broth": "clear warm golden vegetable stock inside a small clean white ceramic pinch bowl",
    "chilli-oil": "ruby-red chili crisp oil with toasted chili flakes inside a small clean white ceramic pinch bowl",
    "dijon": "creamy pale-gold Dijon mustard inside a small clean white ceramic pinch bowl",
    "ginger-garlic-paste": "smooth pale-ivory freshly ground ginger-garlic paste inside a small clean white ceramic pinch bowl",
    "hummus": "creamy swirled chickpea hummus with a drop of olive oil inside a small clean white ceramic pinch bowl",
    "ketchup": "glossy bright-red tomato ketchup inside a small clean white ceramic pinch bowl",
    "mayo": "glossy creamy white mayonnaise swirled inside a small clean white ceramic pinch bowl",
    "miso": "rich caramel-amber fermented miso paste inside a small clean white ceramic pinch bowl",
    "oil": "luminous golden-green extra-virgin olive oil inside a small clean white ceramic pinch bowl",
    "pesto": "vibrant green rustic basil pesto with visible pine-nut and herb texture inside a small clean white ceramic pinch bowl",
    "soy-sauce": "deep glossy dark-mahogany soy sauce inside a small clean white ceramic pinch bowl",
    "sriracha": "vibrant glossy chili-red sriracha hot sauce inside a small clean white ceramic pinch bowl",
    "tahini": "smooth silky pale-beige sesame tahini swirled inside a small clean white ceramic pinch bowl",
    "tamarind": "rich dark glossy brown tamarind chutney paste inside a small clean white ceramic pinch bowl",
    "tomato-paste": "deep concentrated crimson tomato paste inside a small clean white ceramic pinch bowl",
    "vinegar": "clear pale-amber vinegar inside a small clean white ceramic pinch bowl",

    # ── Bakery & Snacks ──
    "bagel": "a single golden-brown crusty sesame bagel",
    "bread": "two neat golden crusty slices of artisan sourdough bread",
    "croissant": "a single flaky golden-brown French butter croissant",
    "flatbread": "a single warm blistered golden-brown Indian naan flatbread",
    "tortilla-chips": "a small neat stack of crispy golden triangular corn tortilla chips",

    # ── Nuts & Sweeteners ──
    "almond": "whole raw brown-skinned almonds filling a small clean white ceramic pinch bowl",
    "cashew": "creamy curved ivory whole cashew nuts filling a small clean white ceramic pinch bowl",
    "coconut": "snowy-white freshly grated coconut flakes filling a small clean white ceramic pinch bowl",
    "chocolate": "three neat glossy dark chocolate squares stacked slightly",
    "dates": "three glossy caramel-brown plump Medjool dates arranged neatly",
    "honey": "luminous golden amber honey inside a small clean white ceramic pinch bowl",
    "jaggery": "warm golden-brown crumbled Indian jaggery chunks inside a small clean white ceramic pinch bowl",
    "nuts": "shelled vibrant-green pistachios and walnut halves inside a small clean white ceramic pinch bowl",
    "peanut": "golden roasted skinless peanuts filling a small clean white ceramic pinch bowl",
    "pistachio": "vibrant emerald-green shelled pistachios filling a small clean white ceramic pinch bowl",
    "raisin": "plump golden and dark raisins filling a small clean white ceramic pinch bowl",
    "sugar": "sparkling white granulated cane sugar inside a small clean white ceramic pinch bowl",

    # ── Other (Drinks, Seafood, Specialty) ──
    "espresso": "dark rich freshly pulled espresso with golden crema inside a small clean white ceramic pinch bowl",
    "ice": "three crystal-clear sparkling ice cubes arranged neatly",
    "rose-petals": "fragrant dried pink edible rose petals inside a small clean white ceramic pinch bowl",
    "salmon": "neatly folded glossy coral-pink smoked salmon slices",
    "spirit": "clear crystal spirits pour inside a small clean white ceramic pinch bowl",
    "vanilla": "dark amber pure vanilla extract inside a small clean white ceramic pinch bowl",
    "water": "crystal-clear pure water inside a small clean white ceramic pinch bowl",
}


def normalize_white_bg(im: Image.Image) -> Image.Image:
    """Normalize near-white studio background to exact #FFFFFF and tightly center in 256x256."""
    im = im.convert("RGB")
    w, h = im.size
    px = im.load()

    # Sample the 4 corners to estimate the studio backdrop brightness
    corners = [px[4, 4], px[w - 5, 4], px[4, h - 5], px[w - 5, h - 5]]
    bg_luma = sum(min(c) for c in corners) / 4.0

    # Gentle white-point lift so off-white #F4F4F4 studio paper becomes exact #FFFFFF
    # while keeping contact shadows and food highlights completely natural
    if bg_luma < 253:
        scale = 255.0 / max(225.0, bg_luma - 2.0)
        lut = [min(255, int(i * scale)) for i in range(256)]
        im = im.point(lut * 3)
        px = im.load()

    # Tight bounding box around subject + soft contact shadow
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


def generate_one(slug: str, subject: str, api_key: str, force: bool) -> tuple[str, bool, str]:
    out = OUT_DIR / f"{slug}.png"
    if out.exists() and not force:
        return slug, True, "skip"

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
            last_err = "no inlineData in response"
        except Exception as e:
            last_err = str(e)
            time.sleep(2 * attempt)
    return slug, False, last_err


def main():
    args = sys.argv[1:]
    force = "--force" in args
    targets = [a for a in args if not a.startswith("--")]
    keys = targets if targets else list(ICONS.keys())
    unknown = [k for k in keys if k not in ICONS]
    if unknown:
        raise SystemExit(f"Unknown icon keys: {', '.join(unknown)}")

    api_key = load_api_key()
    print(f"Generating {len(keys)} overhead mise-en-place icons into {OUT_DIR} ...")
    ok = 0
    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(generate_one, k, ICONS[k], api_key, force): k for k in keys}
        for i, fut in enumerate(concurrent.futures.as_completed(futs), 1):
            slug, success, msg = fut.result()
            if success:
                ok += 1
                if msg != "skip":
                    print(f"[{i}/{len(keys)}] OK: {slug} ({msg})", flush=True)
            else:
                failed.append((slug, msg))
                print(f"[{i}/{len(keys)}] FAIL: {slug} — {msg}", flush=True)

    print(f"\nDone: {ok}/{len(keys)} ready.")
    if failed:
        print("Failed:", ", ".join(s for s, _ in failed))
        sys.exit(1)


if __name__ == "__main__":
    main()
