#!/usr/bin/env python3
"""
Generate the missing 3D collection icons (sidebar / Library strip / Home pills) with Gemini,
matching the existing icons in public/assets/icons/, then cut out the white background to a
transparent 192x192 PNG.

  python3 scripts/generate_collection_icons.py            # all missing icons
  python3 scripts/generate_collection_icons.py asian      # specific ones (overwrites)

Reads GEMINI_API_KEY from .env.local (preferred) or the environment.
"""
import base64, io, json, os, re, sys, urllib.request
from collections import deque
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, 'public', 'assets', 'icons')
MODEL = os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-3-pro-image')

SUBJECTS = {
    'asian': 'a small ceramic bowl of glossy vegetable hakka noodles with chopsticks resting across the rim',
    'breads-rice': 'a small stack of three soft Indian rotis next to a tiny bowl of fluffy white basmati rice',
    'indian-snacks': 'two golden crispy samosas on a small round plate with a little bowl of green chutney',
    'brunch': 'a slice of avocado toast on thick sourdough topped with a sunny-side-up fried egg',
    'chutneys': 'three tiny round bowls side by side holding green mint chutney, white coconut chutney and red tomato chutney',
    'paneer': 'a single wooden skewer of charred paneer tikka cubes alternating with red onion and green capsicum',
}
REFERENCES = ['curry.png', 'south-indian.png', 'desserts.png']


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


def generate(key, subject):
    parts = [{'inline_data': {'mime_type': 'image/png', 'data': on_white(os.path.join(ICONS, r))}} for r in REFERENCES]
    parts.append({'text': (
        'These are icons from an existing set. Create ONE new icon in exactly the same style: a photorealistic, '
        'premium 3D product-render of food, slight three-quarter top-down angle, soft studio lighting, rich but '
        'natural colours, the object centred and filling about 80% of a square frame. '
        f'Subject: {subject}. '
        'Isolated on a perfectly plain pure white (#FFFFFF) background with NO shadow, NO surface, NO props, '
        'no text, no people, no hands.'
    )})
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
    is_white = lambda c: min(c) > 232 and max(c) - min(c) < 18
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
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))  # soft anti-aliased edge
    out = img.convert('RGBA')
    out.putalpha(mask)
    bbox = mask.point(lambda v: 255 if v > 20 else 0).getbbox()
    if bbox:
        out = out.crop(bbox)
    side = int(max(out.size) / 0.86)  # ~7% breathing room, like the existing icons
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(out, ((side - out.width) // 2, (side - out.height) // 2), out)
    return canvas.resize((size, size), Image.LANCZOS)


def main():
    key = load_key()
    if not key:
        sys.exit('GEMINI_API_KEY not found in .env.local')
    names = sys.argv[1:] or [n for n in SUBJECTS if not os.path.exists(os.path.join(ICONS, f'{n}.png'))]
    for n in names:
        try:
            raw = generate(key, SUBJECTS[n])
            raw.save(os.path.join(ROOT, 'scripts', f'.icon-raw-{n}.png'))
            cut_out(raw).save(os.path.join(ICONS, f'{n}.png'))
            print(f'✓ {n}')
        except Exception as e:  # noqa: BLE001
            print(f'✗ {n}: {e}')


if __name__ == '__main__':
    main()
