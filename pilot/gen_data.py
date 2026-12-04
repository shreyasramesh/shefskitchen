#!/usr/bin/env python3
"""Generate recipes.json for the YesChef card-first pilot.

Reuses the exact parsing / cell assignment code that produced the printed
Notion cards:
- build_card.parse_page / assign / short_label / setup_line  (generic flow,
  also used for Mapo Tofu, which kept the single-flow layout)
- build_subsection.SPECS  (hand-checked two-track strip specs for the 32
  sub-section recipes)
- build_baingan_v2 constants (the approved Maharashtrian Baingan card)
"""
import json, os, re, sys

sys.path.insert(0, '/home/hatch/workspace/recipe-cards/work')
from build_card import parse_page, assign, short_label, setup_line, stem
import build_subsection
import build_baingan_v2 as baingan

RC = '/home/hatch/workspace/recipe-cards'
PAGES = os.path.join(RC, 'work', 'pages')

COLLECTIONS = {
    'asian': 'Asian',
    'breads-rice': 'Breads & Rice',
    'breakfast-snacks': 'Indian Breakfast & Snacks',
    'brunch': 'Brunch',
    'chutneys': 'Chutneys, Raitas & Sides',
    'desserts': 'Desserts',
    'italian': 'Italian & Mediterranean',
    'mexican': 'Mexican',
    'north-indian': 'North Indian',
    'paneer': 'Paneer',
    'recipes-to-try': 'Recipes to Try',
    'south-indian': 'South Indian',
    'work-meals': 'Work Meals',
}


def extract_timer(text):
    """Minutes from a step's stated time, or None. Ranges -> lower bound."""
    if not text:
        return None
    t = text.lower()
    m = re.search(r"(\d+)\s*(?:to|–|-|—)\s*(\d+)\s*(hours?|hrs?|minutes?|mins?)\b", t)
    if m:
        return int(m.group(1)) * (60 if m.group(3).startswith('h') else 1)
    m = re.search(r"(\d+)\s*(hours?|hrs?|minutes?|mins?)\b", t)
    if m:
        return int(m.group(1)) * (60 if m.group(2).startswith('h') else 1)
    if 'half an hour' in t:
        return 30
    if re.search(r"\ban hour\b", t):
        return 60
    if re.search(r"\ba minute\b", t):
        return 1
    return None


def groups_of(lines):
    """Split ingredient lines into groups at header lines."""
    groups = []
    cur = None
    for i, ln in enumerate(lines):
        if ln['h']:
            if cur:
                groups.append(cur)
            cur = {'name': ln['t'].rstrip(':').strip(), 'from': i, 'to': i}
        else:
            if cur is None:
                cur = {'name': None, 'from': i, 'to': i}
            cur['to'] = i
    if cur:
        groups.append(cur)
    return groups


def group_index(groups, line_idx):
    for gi, g in enumerate(groups):
        if g['from'] <= line_idx <= g['to']:
            return gi
    return len(groups) - 1


def finish_cells(cells, groups, multi_track):
    """Set merge flag: first shared cell of a multi-track recipe."""
    if multi_track:
        shared = [c for c in cells if c['shared']]
        if shared:
            shared.sort(key=lambda c: (c['col'], c['span'][0] if c['span'] else 0))
            shared[0]['merge'] = True
    tracks = len({c['track'] for c in cells if not c['shared']}) if cells else 0
    return tracks


def generic_cells(rec):
    """build_card.assign stages -> one cell per column."""
    stages = assign(rec['ingredients'], rec['steps'])
    cells = []
    n = len(rec['steps'])
    for ci, st in enumerate(stages):
        is_final = (ci == len(stages) - 1)
        rows = st['rows']
        full = is_final or not rows
        cells.append({
            'label': short_label(rec['steps'][st['step']], is_final=is_final),
            'col': ci,
            'span': None if full else [min(rows), max(rows)],
            'full': full,
            'track': -1 if full else 0,
            'shared': full,
            'merge': False,
            'timer': extract_timer(rec['steps'][st['step']]),
            'step': st['step'],
        })
    return cells


def spec_cells(rec, strips_spec, groups):
    """build_subsection SPECS strips -> cells with per-group tracks."""
    cells = []
    for ci, strip in enumerate(strips_spec):
        for label, scope in strip:
            if scope[0] == 'F':
                cells.append({
                    'label': label, 'col': ci, 'span': None, 'full': True,
                    'track': -1, 'shared': True, 'merge': False,
                    'timer': None, 'step': None,
                })
            else:
                _t, a, b = scope
                cells.append({
                    'label': label, 'col': ci, 'span': [a, b], 'full': False,
                    'track': group_index(groups, a), 'shared': False,
                    'merge': False, 'timer': None, 'step': None,
                })
    # timer/step heuristic: match the cell's lead verb to a step that states a time
    step_stems = [set(stem(t) for t in re.split(r"[^a-zA-Z']+", s.lower()) if t)
                  for s in rec['steps']]
    for c in cells:
        verb = stem(c['label'].split()[0].strip('&,'))
        for si, ss in enumerate(step_stems):
            if verb in ss:
                tm = extract_timer(rec['steps'][si])
                if tm:
                    c['timer'] = tm
                    c['step'] = si
                break
    return cells


def baingan_recipe(meta):
    lines = [{'t': t, 'h': h} for t, h in baingan.INGREDIENTS]
    groups = groups_of(lines)
    cells = []
    for ci, (_w, strip) in enumerate(baingan.STRIPS):
        for label, region, last_row in strip:
            if region == 'main':
                cells.append({'label': label, 'col': ci,
                              'span': [0, last_row], 'full': False,
                              'track': 0, 'shared': False, 'merge': False,
                              'timer': None, 'step': None})
            elif region == 'paste':
                cells.append({'label': label, 'col': ci,
                              'span': [baingan.HEADER_IDX, len(lines) - 1],
                              'full': False, 'track': 1, 'shared': False,
                              'merge': False, 'timer': None, 'step': None})
            else:
                cells.append({'label': label, 'col': ci, 'span': None,
                              'full': True, 'track': -1, 'shared': True,
                              'merge': False, 'timer': None, 'step': None})
    # timers from the page's steps (simmer step 8 -> 5 min)
    steps = [
        'Cut an X into the bottom of each brinjal and soak in water.',
        'Stuff each brinjal with the roasted masala.',
        'Make the onion-tomato paste: sauté, cool and blend to a smooth paste.',
        'Fry the stuffed brinjals in oil, covered, 2-4 minutes per side.',
        'Splutter mustard seeds, methi and curry leaves; sauté the onion.',
        'Add the onion-tomato paste and cook until oil separates.',
        'Lay the brinjals back in, pour in the tamarind water, add jaggery.',
        'Cover and simmer about 5 minutes, then cook until tender.',
        'Serve with chapathi or roti.',
    ]
    for c in cells:
        if c['label'] == 'simmer':
            c['timer'] = 5
            c['step'] = 7
        if c['label'] == 'fry':
            c['timer'] = 2
            c['step'] = 3
    tracks = finish_cells(cells, groups, multi_track=True)
    return lines, groups, cells, tracks, steps


def main():
    man = json.load(open(os.path.join(RC, 'manifest.json')))
    files = os.listdir(PAGES)
    recipes = []
    problems = []
    for pid, v in man.items():
        slug = v['slug']
        nodash = pid.replace('-', '')
        path = next((os.path.join(PAGES, f) for f in files if f.startswith(nodash)), None)
        rec = parse_page(open(path).read(), page_id=pid)
        lines = [{'t': i['text'], 'h': i['header']} for i in rec['ingredients']]
        groups = groups_of(lines)
        steps = rec['steps']

        if slug == 'maharashtrian-baingan':
            lines, groups, cells, tracks, steps = baingan_recipe(v)
        elif slug in build_subsection.SPECS:
            n_exp, heads_exp, strips = build_subsection.SPECS[slug]
            heads_got = [i for i, ln in enumerate(lines) if ln['h']]
            if len(lines) != n_exp or heads_got != heads_exp:
                problems.append(f'{slug}: parsed {len(lines)} lines / headers {heads_got}, spec expects {n_exp} / {heads_exp}')
            cells = spec_cells(rec, strips, groups)
            tracks = finish_cells(cells, groups, multi_track=len(groups) >= 2)
        else:
            cells = generic_cells(rec)
            tracks = finish_cells(cells, groups, multi_track=False)

        if not cells:
            problems.append(f'{slug}: no cells')
        if not lines:
            problems.append(f'{slug}: no ingredient lines')

        recipes.append({
            'id': pid,
            'slug': slug,
            'title': v['title'],
            'collections': [COLLECTIONS[c] for c in v['collections']],
            'serves': rec['serves'],
            'setup': setup_line(steps, '') if slug != 'maharashtrian-baingan' else '',
            'lines': lines,
            'groups': groups,
            'steps': steps,
            'cells': cells,
            'tracks': tracks,
        })

    recipes.sort(key=lambda r: r['title'].lower())
    out = {'collections': list(COLLECTIONS.values()), 'recipes': recipes}
    dest = '/home/hatch/workspace/yeschef-pilot/recipes.json'
    with open(dest, 'w') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('recipes:', len(recipes))
    print('file size KB:', os.path.getsize(dest) // 1024)
    print('multi-track:', sum(1 for r in recipes if r['tracks'] >= 2))
    print('cells total:', sum(len(r['cells']) for r in recipes))
    print('cells with timers:', sum(1 for r in recipes for c in r['cells'] if c['timer']))
    if problems:
        print('PROBLEMS:')
        for p in problems:
            print(' -', p)


if __name__ == '__main__':
    main()
