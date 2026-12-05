#!/usr/bin/env python3
"""
Generate missing glossy 3D ingredient icons in public/assets/ingredients-3d/ using Gemini
(matching the existing 3D Fluent-style food icons), then cut out the pure white background
to crisp 192x192 transparent PNGs.

Reads GEMINI_API_KEY from .env.local (preferred) or environment.
"""
import base64
import io
import json
import os
import re
import sys
import urllib.request
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'public', 'assets', 'ingredients-3d')
MODEL = os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-3-pro-image')

REFERENCES = ['chilli.png', 'garlic.png', 'cheese.png']

SUBJECTS = {
    'green-chilli': 'one fresh glossy bright green Indian chilli pepper with a curved green stem, cute vibrant 3D emoji icon style',
    'chilli-flakes': 'a neat little pinch-pile of vibrant red crushed chili pepper flakes with tiny golden seeds, glossy 3D icon style',
    'black-pepper': 'a cute glossy black pepper grinder mill with a few whole black peppercorns beside it, 3D icon style',
    'paneer': 'three neat soft creamy-white cubes of fresh Indian paneer stacked slightly together, cute glossy 3D food icon style',
    'tofu': 'two clean pale ivory cubes of firm pressed tofu with subtle texture, cute glossy 3D food icon style',
    'ghee': 'a small rounded clear glass jar filled with glowing golden yellow Indian ghee and a tiny wooden lid, glossy 3D icon style',
    'turmeric': 'a cute tiny ceramic pinch bowl mounded with bright golden-yellow turmeric powder, glossy 3D icon style',
    'cumin': 'a tiny wooden spoon holding warm toasted brown cumin seeds, glossy 3D icon style',
    'garam-masala': 'a tiny ceramic bowl filled with warm brown garam masala spice topped with one star anise, glossy 3D icon style',
    'tamarind': 'one curved warm brown tamarind pod slightly cracked open showing glossy dark brown pulp, cute 3D icon style',
    'soy-sauce': 'a cute miniature glossy glass soy sauce dispenser bottle with dark soy sauce and a bright red cap, 3D icon style',
    'tahini': 'a tiny white ceramic dish filled with smooth creamy beige tahini paste and a swirl on top, glossy 3D icon style',
    'dal': 'a cute small ceramic bowl brimming with bright golden-yellow Indian split dal lentils, glossy 3D icon style',
    'chickpeas': 'a small clustered pile of plump golden-beige chickpeas, cute glossy 3D food icon style',
    'okra': 'two fresh bright green okra (bhindi) pods angled slightly side by side, cute glossy 3D food icon style',
    'curry-leaves': 'one fresh glossy dark green sprig of Indian curry leaves on a thin stem, cute vibrant 3D icon style',
}


def load_key():
    for f in ('.env.local', '.env'):
        p = os.path.join(ROOT, f)
        if os.path.exists(p):
            m = re.search(r'^GEMINI_API_KEY\s*=\s*["\']?([^"\'\n]+)', open(p).read(), re.M)
            if m:
                return m.group(1).strip()
    return os.environ.get('GEMINI_API_KEY')


def on_white(path):
    im = Image.open(path).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    buf = io.BytesIO()
    bg.convert('RGB').save(buf, 'PNG')
    return base64.b64encode(buf.getvalue()).decode()


def generate(key, subject, ref_b64s):
    parts = [{'inline_data': {'mime_type': 'image/png', 'data': b}} for b in ref_b64s]
    parts.append({
        'text': (
            'These are 3D food icons from our existing set (glossy, playful, smooth 3D Fluent-emoji aesthetic, '
            'soft studio lighting, clean vibrant colours). Create ONE new icon in the exact same style, centred '
            'and filling about 80% of a square frame. '
            f'Subject: {subject}. '
            'Isolated on a perfectly plain pure white (#FFFFFF) background with NO shadow, NO floor, NO text, no hands.'
        )
    })
    body = {
        'contents': [{'parts': parts}],
        'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '1:1'}},
    }
    req = urllib.request.Request(
        f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',
        data=json.dumps(body).encode(),
        headers={'Content-Type': 'application/json', 'x-goog-api-key': key},
    )
    data = json.load(urllib.request.urlopen(req, timeout=180))
    for p in data['candidates'][0]['content']['parts']:
        inline = p.get('inlineData') or p.get('inline_data')
        if inline:
            return Image.open(io.BytesIO(base64.b64decode(inline['data']))).convert('RGB')
    raise RuntimeError('no image returned')


def cut_out(img, size=192):
    """Flood-fill the near-white background from the borders and make it transparent."""
    img = img.copy()
    img.thumbnail((768, 768))
    w, h = img.size
    px = img.load()
    bg = [[False] * h for _ in range(w)]
    is_white = lambda c: min(c) > 230 and max(c) - min(c) < 20
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if bg[x][y] or not is_white(px[x, y]):
            continue
        bg[x][y] = True
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[nx][ny]:
                q.append((nx, ny))
    mask = Image.new('L', (w, h), 255)
    mp = mask.load()
    for x in range(w):
        for y in range(h):
            if bg[x][y]:
                mp[x, y] = 0
    mask = mask.filter(ImageFilter.GaussianBlur(1.0))
    out = img.convert('RGBA')
    out.putalpha(mask)
    bbox = mask.point(lambda v: 255 if v > 20 else 0).getbbox()
    if bbox:
        out = out.crop(bbox)
    side = int(max(out.size) / 0.86)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(out, ((side - out.width) // 2, (side - out.height) // 2), out)
    return canvas.resize((size, size), Image.LANCZOS)


def main():
    key = load_key()
    if not key:
        sys.exit('GEMINI_API_KEY not found in .env.local')
    ref_b64s = [on_white(os.path.join(OUT_DIR, r)) for r in REFERENCES if os.path.exists(os.path.join(OUT_DIR, r))]
    force = '--force' in sys.argv
    arg_names = [a for a in sys.argv[1:] if not a.startswith('--')]
    names = arg_names or [n for n in SUBJECTS if force or not os.path.exists(os.path.join(OUT_DIR, f'{n}.png'))]
    print(f'Generating {len(names)} 3D ingredient icons with {MODEL}...')

    def worker(n):
        raw = generate(key, SUBJECTS[n], ref_b64s)
        icon = cut_out(raw, 192)
        dest = os.path.join(OUT_DIR, f'{n}.png')
        icon.save(dest, 'PNG', optimize=True)
        return n

    ok = 0
    failed = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = {pool.submit(worker, n): n for n in names}
        for fut in as_completed(futs):
            n = futs[fut]
            try:
                fut.result()
                ok += 1
                print(f'  ✓ {n}.png')
            except Exception as e:
                failed.append((n, str(e)))
                print(f'  ✗ {n}: {e}')

    print(f'Done: {ok}/{len(names)} generated, {len(failed)} failed.')
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    main()
