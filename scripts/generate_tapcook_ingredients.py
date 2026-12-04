#!/usr/bin/env python3
"""
Batch-generate 100%-uniform TapCook-style overhead studio ingredient icons
(white ceramic ramekins & isolated whole produce with soft lower-right studio shadow)
into public/assets/ingredients-studio/<key>.png.

Supports:
  - GEMINI_API_KEY (uses gemini-2.5-flash-image / imagen-3.0-generate-002)
  - OPENAI_API_KEY (uses gpt-image-1 with native background="transparent")

Usage:
  GEMINI_API_KEY=your_key python3 scripts/generate_tapcook_ingredients.py
  # or
  OPENAI_API_KEY=your_key python3 scripts/generate_tapcook_ingredients.py
"""
import base64
import json
import os
import sys
import urllib.request
from collections import deque

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "ingredients-studio")
os.makedirs(OUT_DIR, exist_ok=True)

# Top pantry, dairy, fat, spice & produce staples from Shrey's 134 Notion recipes
STUDIO_INGREDIENTS = {
    "paneer": "neatly cut cubes of fresh white Indian paneer in a small plain white ceramic ramekin bowl",
    "ghee": "golden melted Indian ghee clarified butter in a small plain white ceramic ramekin bowl",
    "oil": "golden extra-virgin olive oil in a small plain white ceramic ramekin bowl",
    "butter": "a neat square pat of pale yellow unsalted butter in a small plain white ceramic ramekin bowl",
    "curd": "thick creamy whisked white Indian curd yogurt with a gentle swirl in a small plain white ceramic ramekin bowl",
    "cheese": "creamy white ricotta and grated parmesan cheese in a small plain white ceramic ramekin bowl",
    "pesto": "vibrant green basil pesto emulsion in a small plain white ceramic ramekin bowl",
    "turmeric": "bright golden-yellow turmeric powder mound in a small plain white ceramic ramekin bowl",
    "chilli-flakes": "vibrant Kashmiri red chilli flakes and crimson spice powder in a small plain white ceramic ramekin bowl",
    "cumin": "toasted brown cumin seeds in a small plain white ceramic ramekin bowl",
    "salt": "flaky white kosher sea salt crystals in a small plain white ceramic ramekin bowl",
    "pepper": "freshly cracked black peppercorns in a small plain white ceramic ramekin bowl",
    "dal": "bright yellow split toor dal lentils in a small plain white ceramic ramekin bowl",
    "chickpea": "plump beige cooked chickpeas in a small plain white ceramic ramekin bowl",
    "beans": "glossy dark black beans in a small plain white ceramic ramekin bowl",
    "rice": "long-grain white basmati rice grains in a small plain white ceramic ramekin bowl",
    "pasta": "dry artisan penne pasta pieces in a small plain white ceramic ramekin bowl",
    "nuts": "whole roasted cashews and green pistachios in a small plain white ceramic ramekin bowl",
    "chocolate": "rich dark chocolate chunks in a small plain white ceramic ramekin bowl",
    "coconut": "freshly grated white coconut flakes in a small plain white ceramic ramekin bowl",
    "herbs": "fresh vibrant green coriander and basil leaves in a small plain white ceramic ramekin bowl",
    "spinach": "fresh baby spinach leaves in a small plain white ceramic ramekin bowl",
    "curry-leaves": "fresh glossy green Indian curry leaves in a small plain white ceramic ramekin bowl",
    "tamarind": "rich dark tamarind pulp in a small plain white ceramic ramekin bowl",
    "flour": "soft whole-wheat atta flour mound in a small plain white ceramic ramekin bowl",
    "sugar": "golden organic jaggery and raw sugar crystals in a small plain white ceramic ramekin bowl",
}

PROMPT_TEMPLATE = (
    "Top-down 90-degree flat-lay studio product photograph of {subject}, "
    "centered with generous margin on a PURE SOLID WHITE (#FFFFFF) background. "
    "Soft diffused daylight from the top-left casting a subtle realistic soft shadow to the bottom-right. "
    "Minimalist editorial cookbook mise-en-place photography, razor-sharp, no text, no labels, no hands, square 1:1."
)


def strip_white_bg_to_png(raw_bytes: bytes, dst_path: str):
    try:
        from PIL import Image
        import io
    except ImportError:
        with open(dst_path, "wb") as f:
            f.write(raw_bytes)
        return

    img = Image.open(io.BytesIO(raw_bytes)).convert("RGBA")
    w, h = img.size
    px = img.load()
    visited = [[False] * w for _ in range(h)]
    bg = [[False] * w for _ in range(h)]
    q = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])

    while q:
        x, y = q.popleft()
        if x < 0 or x >= w or y < 0 or y >= h or visited[y][x]:
            continue
        visited[y][x] = True
        r, g, b, _ = px[x, y]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        sat = max(r, g, b) - min(r, g, b)
        if lum > 226 and sat < 22:
            bg[y][x] = True
            q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])

    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                r, g, b, _ = px[x, y]
                lum = 0.299 * r + 0.587 * g + 0.114 * b
                if lum >= 245:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    alpha = int(max(0, min(255, (245 - lum) * 5)))
                    px[x, y] = (35, 32, 30, alpha)

    bbox = img.getbbox()
    if bbox:
        cropped = img.crop(bbox)
        side = int(max(cropped.size) * 1.15)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(cropped, ((side - cropped.width) // 2, (side - cropped.height) // 2), cropped)
        canvas.resize((192, 192), Image.LANCZOS).save(dst_path, "PNG", optimize=True)
    else:
        img.resize((192, 192), Image.LANCZOS).save(dst_path, "PNG", optimize=True)


def generate_openai(prompt: str, api_key: str) -> bytes:
    payload = json.dumps({
        "model": "gpt-image-1",
        "prompt": prompt,
        "size": "1024x1024",
        "background": "transparent",
        "output_format": "png",
    }).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=payload,
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
    )
    res = json.loads(urllib.request.urlopen(req, timeout=60).read())
    return base64.b64decode(res["data"][0]["b64_json"])


def generate_gemini(prompt: str, api_key: str) -> bytes:
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }).encode()
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key={api_key}",
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    res = json.loads(urllib.request.urlopen(req, timeout=60).read())
    for part in res["candidates"][0]["content"]["parts"]:
        if "inlineData" in part:
            return base64.b64decode(part["inlineData"]["data"])
    raise RuntimeError("No image returned from Gemini")


def main():
    openai_key = os.environ.get("OPENAI_API_KEY")
    gemini_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not openai_key and not gemini_key:
        print("Set OPENAI_API_KEY or GEMINI_API_KEY to generate studio PNGs.")
        sys.exit(1)

    for key, subject in STUDIO_INGREDIENTS.items():
        dst = os.path.join(OUT_DIR, f"{key}.png")
        if os.path.exists(dst) and os.path.getsize(dst) > 4000:
            print(f"SKIP (cached): {key}")
            continue
        prompt = PROMPT_TEMPLATE.format(subject=subject)
        try:
            if openai_key:
                raw = generate_openai(prompt, openai_key)
                open(dst, "wb").write(raw)
            else:
                raw = generate_gemini(prompt, gemini_key)
                strip_white_bg_to_png(raw, dst)
            print(f"OK: {dst} ({os.path.getsize(dst)//1024}KB)")
        except Exception as e:
            print(f"ERR {key}: {e}")


if __name__ == "__main__":
    main()
