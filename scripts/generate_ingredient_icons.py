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
    'cinnamon': 'two warm brown rolled cinnamon sticks resting neatly crossed, cute glossy 3D food icon style',
    'cardamom': 'three plump fresh pale-green cardamom pods clustered together, cute glossy 3D food icon style',
    'clove': 'a small neat cluster of five aromatic dark brown whole cloves, glossy 3D food icon style',
    'bay-leaf': 'two smooth glossy olive-green bay leaves overlapping slightly, cute 3D food icon style',
    'star-anise': 'one sculptural warm reddish-brown eight-pointed star anise spice pod, glossy 3D food icon style',
    'saffron': 'a tiny white porcelain pinch dish holding vibrant crimson-red saffron threads, glossy 3D icon style',
    'mustard-seeds': 'a tiny wooden scoop filled with glossy dark brown-black mustard seeds, 3D food icon style',
    'chilli-powder': 'a tiny white ceramic pinch bowl mounded with vibrant bright crimson Kashmiri red chilli powder, glossy 3D icon style',
    'coriander-powder': 'a tiny white ceramic pinch bowl mounded with warm golden-tan ground coriander powder, glossy 3D icon style',
    'hing': 'a cute tiny round yellow-label spice jar filled with pale golden asafoetida (hing) powder, glossy 3D icon style',
    'vinegar': 'a sleek miniature clear glass bottle of rich ruby-amber vinegar with a cork stopper, glossy 3D icon style',
    'sriracha': 'a cute miniature glossy bright red sriracha hot sauce squeeze bottle with a green nozzle cap, 3D icon style',
    'mayo': 'a cute miniature glass jar of creamy white mayonnaise with a clean white lid, glossy 3D icon style',
    'ketchup': 'a cute miniature glossy bright red tomato ketchup bottle with a classic cap, 3D icon style',
    'miso': 'a tiny round wooden bowl filled with rich dark amber Japanese miso paste, glossy 3D icon style',
    'cilantro': 'a fresh lush bright-green leafy bunch of cilantro coriander tied gently at the stems, glossy 3D icon style',
    'mint': 'a fresh glossy vibrant-green sprig of garden mint leaves, cute 3D food icon style',
    'basil': 'three glossy deep-green cupped sweet Italian basil leaves on a short stem, cute 3D food icon style',
    'cabbage': 'one crisp round glossy pale-green cabbage head with layered outer leaves, cute 3D food icon style',
    'broccoli': 'one lush cute bright-green broccoli crown floret, glossy 3D food icon style',
    'pumpkin': 'a cute plump glossy orange pumpkin with a little curved green stem, 3D food icon style',
    'radish': 'a crisp glossy ruby-pink radish with a white tip and tiny fresh green leafy top, 3D food icon style',
    'pomegranate': 'a half-cut glossy ruby-red pomegranate showing sparkling jewel-like red seeds, cute 3D icon style',
    'spring-onion': 'two crisp fresh green-and-white spring onions (scallions) angled neatly together, glossy 3D icon style',
    'flour': 'a cute miniature rolled-top kraft paper bag of fine white flour with a tiny wooden scoop, glossy 3D icon style',
    'milk': 'a cute miniature clear glass milk bottle filled with fresh white milk and a light blue cap, glossy 3D icon style',
    'coconut-milk': 'a small ceramic bowl filled with silky white coconut milk beside a small fresh coconut wedge, glossy 3D icon style',
    'jaggery': 'two warm golden-brown rustic cubes of Indian jaggery (gur), cute glossy 3D food icon style',
    'cashew': 'three plump curved creamy-golden whole cashew nuts clustered neatly, glossy 3D food icon style',
    'peanut': 'two roasted peanuts, one in a textured golden shell and one shelled, cute glossy 3D food icon style',
    'almond': 'three glossy warm-brown whole almonds clustered neatly together, cute 3D food icon style',
    'salmon': 'two neatly folded vibrant coral-pink smoked salmon slices with a tiny green dill sprig, glossy 3D icon style',
    'oil': 'a sleek miniature clear glass cruet bottle filled with glowing golden olive cooking oil and a cork pour spout, glossy 3D icon style',
    'cauliflower': 'a cute plump creamy-white cauliflower head nestled in crisp light-green outer leaves, glossy 3D food icon style',
    'curd': 'a cute small ceramic bowl filled with thick creamy white Indian curd yogurt with a gentle swirl and tiny spoon, glossy 3D icon style',
    'sugar': 'a tiny clear glass sugar bowl filled with sparkling fine white sugar crystals and a miniature spoon, glossy 3D icon style',
    'seeds': 'a tiny wooden pinch dish filled with mixed aromatic whole seeds (fennel, sesame, and carom seeds), glossy 3D icon style',
    'spice-jar': 'a cute miniature clear glass spice jar filled with warm amber-gold spice blend and a rounded wooden lid, glossy 3D icon style',
    'mushroom': 'two cute fresh warm-brown cremini button mushrooms (one whole, one sliced in half), glossy 3D food icon style',
    'zucchini': 'one smooth glossy dark-green zucchini with two crisp pale-green sliced rounds beside it, cute 3D food icon style',
    'bagel': 'one golden-brown freshly baked sesame bagel sliced slightly at an angle, cute glossy 3D food icon style',
    'pesto': 'a tiny white ceramic bowl filled with vibrant emerald-green basil pesto sauce drizzled with olive oil, glossy 3D icon style',
    'nuts': 'a small neat cluster of green pistachios, a walnut half, and golden pine nuts together, glossy 3D food icon style',
    'urad-dal': 'a cute small dark-terracotta ceramic bowl brimming with creamy ivory-white split urad dal lentils (distinctive pale white lentils), glossy 3D food icon style',
    'black-urad-dal': 'a cute small white ceramic bowl brimming with glossy charcoal-black whole urad dal lentils (kaali dal), glossy 3D food icon style',
    'masoor-dal': 'a cute small white ceramic bowl brimming with vibrant coral-orange red masoor dal split lentils, glossy 3D food icon style',
    'chana-dal': 'a cute small warm wooden bowl brimming with large plump bright-yellow split chana dal chickpeas, glossy 3D food icon style',
    'green-moong': 'a cute small white ceramic bowl brimming with fresh olive-green whole moong beans and tiny white sprouts, glossy 3D food icon style',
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
    with ThreadPoolExecutor(max_workers=6) as pool:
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
