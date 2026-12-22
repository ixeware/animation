#!/usr/bin/env python3
"""Candidates for a part from the ElevenLabs voice library: their cards and previews, for casting without spending credits.

  set ELEVENLABS_API_KEY in the environment, then:   python el_find.py casting.json

casting.json: { "out": "voices_ep03", "keep": 14, "parts": { "june": [ { "gender": "female", "age": "old", "accent": "american", "search": "grandmother" }, ... ] } }
Every query is one GET /v1/shared-voices, sorted by use. Writes <out>/voices.json (all cards found, best first), the previews of the first `keep`
voices of each part and <out>.zip. The key is read from the environment only and is never written or printed. Standard library only.
"""
import json, os, sys, time, urllib.parse, urllib.request, urllib.error, zipfile
from concurrent.futures import ThreadPoolExecutor

API = 'https://api.elevenlabs.io'
KEY = os.environ.get('ELEVENLABS_API_KEY', '')
FIELDS = ('voice_id', 'public_owner_id', 'name', 'gender', 'age', 'accent', 'descriptive', 'use_case', 'category', 'description', 'usage_character_count_1y', 'cloned_by_count', 'rate', 'fiat_rate', 'free_users_allowed', 'live_moderation_enabled', 'featured', 'notice_period', 'preview_url', 'verified_languages')


def get(url, key=True, raw=False):
    req = urllib.request.Request(url, headers={**({'xi-api-key': KEY} if key else {}), 'accept': '*/*'})
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: b = r.read(); return b if raw else json.loads(b.decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503): time.sleep(3 + 3 * i); continue
            return {'error': e.code, 'raw': e.read().decode('utf-8', 'replace')[:300]} if not raw else b''
        except Exception as e:
            if i == 2: return {'error': 0, 'raw': repr(e)[:200]} if not raw else b''
            time.sleep(2)
    return {'error': 'gave up'} if not raw else b''


def main():
    spec = json.load(open(sys.argv[1], encoding='utf-8')); out = spec['out']; os.makedirs(os.path.join(out, 'prev'), exist_ok=True); res = {}; log = []; todo = {}
    for part, queries in spec['parts'].items():
        got = {}
        for q in queries:
            p = {'page_size': 60, 'language': 'en', 'sort': 'usage_character_count_1y', **q}; d = get(API + '/v1/shared-voices?' + urllib.parse.urlencode(p)); v = d.get('voices') if isinstance(d, dict) else None
            log.append({'part': part, 'query': q, 'found': len(v or []), 'error': None if v is not None else d})
            for x in v or []: got.setdefault(x['voice_id'], {**{k: x.get(k) for k in FIELDS}, 'queries': []})['queries'].append(q.get('search') or q.get('descriptives') or '')
        rows = sorted(got.values(), key=lambda x: (-len(x['queries']), -(x['usage_character_count_1y'] or 0))); res[part] = rows
        for x in rows[:spec.get('keep', 14)]:
            if x.get('preview_url'): todo[x['voice_id']] = x['preview_url']
    def one(it):
        f = os.path.join(out, 'prev', it[0] + '.mp3')
        if not os.path.exists(f):
            b = get(it[1], key=False, raw=True)
            if b: open(f, 'wb').write(b)
    with ThreadPoolExecutor(6) as ex: list(ex.map(one, todo.items()))
    json.dump({'parts': res, 'log': log}, open(os.path.join(out, 'voices.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    with zipfile.ZipFile(out + '.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for d, _, fs in os.walk(out):
            for f in sorted(fs): z.write(os.path.join(d, f), os.path.relpath(os.path.join(d, f), out))
    print('voices found:', {k: len(v) for k, v in res.items()}, 'previews:', len(os.listdir(os.path.join(out, 'prev'))), 'zip: %s (%.1f MB)' % (out + '.zip', os.path.getsize(out + '.zip') / 1e6))
    for l in log:
        if l['error']: print('  FAILED', l['part'], l['query'], json.dumps(l['error'])[:300])


if __name__ == '__main__':
    main()
