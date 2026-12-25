#!/usr/bin/env python3
"""Regenerate both pages' JSON-LD and the Korean page's list and count.

Run `python3 nyamnyamcheck/generate_static.py` from the repository root or pass
`--check` to check for stale blocks. No build or dependencies are required.
"""
import argparse
import json
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
LIMIT = 100_000


def label(obj, key):
    """Match the Korean UI's existing fallback to English."""
    return obj.get(key) or obj.get(key + '_en') or ''


def text(value):
    return escape(value, quote=False)


def attr(value):
    if value and re.fullmatch(r'[^\s&"\'`=<>]+', value):
        return value
    return '"' + escape(value, quote=True) + '"'


def replace_block(page, key, content):
    start, end = f'<!-- {key}:START -->', f'<!-- {key}:END -->'
    if page.count(start) != 1 or page.count(end) != 1:
        raise ValueError(f'Expected one generated block: {key}')
    before, rest = page.split(start, 1)
    _, after = rest.split(end, 1)
    return before + start + content + end + after


def generate(page, data, lang='ko'):
    english = lang == 'en'

    def localized(obj, key):
        return (obj.get(key + '_en') or obj.get(key) or '') if english else label(obj, key)

    people = {p['id']: p for p in data['people']}
    seen = set()
    cards, items = [], []
    for p in data['places']:
        pid, region = p['id'], localized(p, 'region')
        if not pid or pid in seen:
            raise ValueError(f'Missing or duplicate place ID: {pid!r}')
        seen.add(pid)
        name, menu = localized(p, 'name'), localized(p, 'menu')
        person = localized(people[p['person']], 'name') if p.get('person') else ''
        meta = f'{person} · {region}' if person else region
        image = f'<img src={attr(p["photo"])} alt="" loading=lazy>' if p.get('photo') else ''
        dish = f'<em>{text(menu)}</em>' if menu.strip() else ''
        # The "유명인 단골" badge and list numbers are added by the client
        # script (renderList) from data.json; the pre-rendered snapshot lists
        # every place with its photo, name, person/region and menu to stay
        # under the byte limit.
        cards.append(
            f'<li><button class=card data-id={attr(pid)}>'
            f'{image}'
            f'<span><b>{text(name)}</b>'
            f'<small>{text(meta)}</small>{dish}</span></button>'
        )
        item = {'@type': 'Restaurant', 'name': name, 'address': region}
        # Dish names are text, not the URL or Menu object that hasMenu expects.
        related = person or p.get('en_star')
        details = []
        if menu.strip():
            details.append(menu.strip())
        if related:
            details.append(('Related: ' if english else '관련 인물: ') + related)
        if details:
            item['description'] = ' · '.join(details)
        items.append(item)

    # Schema.org permits Thing entries for an ItemList that doesn't assert a ranking.
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'ItemList',
                     'numberOfItems': len(items), 'itemListElement': items},
                    ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    page = replace_block(page, 'STATIC-JSONLD', '\n<script type="application/ld+json">' + ld + '</script>\n')
    if english:
        return page
    page = replace_block(page, 'STATIC-COUNT', f'<strong>{len(cards)}</strong> 곳')
    # HTML permits </li> to be omitted before another <li>; close the last
    # item explicitly so the end marker stays outside it.
    return replace_block(page, 'STATIC-CARDS', '\n' + '\n'.join(cards) + ('</li>\n' if cards else ''))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = json.loads((ROOT / 'data.json').read_text(encoding='utf-8'))
    outputs = []
    for name, lang in [('index.html', 'ko'), ('en/index.html', 'en')]:
        path = ROOT / name
        before = path.read_bytes()
        result = generate(before.decode('utf-8'), data, lang).encode('utf-8')
        if len(result) > LIMIT:
            raise SystemExit(f'{name}: {len(result):,} bytes exceeds the {LIMIT:,}-byte limit; no files changed.')
        if args.check and before != result:
            raise SystemExit(f'{name} is out of date; rerun without --check.')
        outputs.append((path, before, result))
    for path, before, result in outputs:
        if not args.check and result != before:
            path.write_bytes(result)
        print(f'{path.relative_to(ROOT)}: {len(data["places"])} places, {len(result):,} bytes')


if __name__ == '__main__':
    main()
