"""Check an episode's metadata.txt: every section present and filled, title ≤ 100 chars (aim ≤ 70), tags ≤ 500 chars,
3–15 hashtags, no duplicate tags.  usage: python metacheck.py <folder>/metadata.txt"""
import re, sys
p = sys.argv[1]
try: s = open(p, encoding='utf8').read()
except FileNotFoundError: sys.exit(f'metadata: MISSING {p}')
heads = ['TITLE', 'ALTERNATIVE TITLES', 'DESCRIPTION', 'HASHTAGS', 'TAGS', 'PINNED COMMENT']
parts = dict((m.group(1), m.group(2).strip()) for m in re.finditer(r'^(' + '|'.join(heads) + r'):\s*\n(.*?)(?=^\w[\w ]*:\s*$|\Z)', s, re.S | re.M))
bad = [h for h in heads if not parts.get(h) or '<' in parts[h]]
title, tags = parts.get('TITLE', ''), parts.get('TAGS', '').replace('\n', ' ')
tl = [t.strip().lower() for t in tags.split(',') if t.strip()]
hs = re.findall(r'#\w+', parts.get('HASHTAGS', ''))
alts = [l for l in parts.get('ALTERNATIVE TITLES', '').splitlines() if l.strip()]
msg = [f'title {len(title)} chars', f'tags {len(tags)} chars / {len(tl)} tags', f'{len(hs)} hashtags', f'{len(alts)} alt titles']
if bad: msg.append('EMPTY/PLACEHOLDER: ' + ', '.join(bad))
if len(title) > 100: msg.append('TITLE TOO LONG (YouTube max 100)')
if len(tags) > 500: msg.append('TAGS OVER 500')
if len(set(tl)) != len(tl): msg.append('DUPLICATE TAGS')
if not 3 <= len(hs) <= 15: msg.append('HASHTAGS: use 3–15')
if len(alts) != 2: msg.append('NEED 2 ALT TITLES')
print('metadata: ' + ' · '.join(msg))
sys.exit(1 if len(msg) > 4 else 0)
