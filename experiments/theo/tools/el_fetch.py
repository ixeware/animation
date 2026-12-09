#!/usr/bin/env python3
"""Voice research, step 1: fetch the raw material. Runs where ElevenLabs and YouTube are reachable (the author's PC).

    set ELEVENLABS_API_KEY=...   (environment variable only; this script never prints or stores it)
    python el_fetch.py

Writes ./voice_research/:
    meta/subscription.json, models.json, voices.json, shared_voices.json   (public metadata, no secrets)
    previews.zip                    preview clips of the candidate voices, named <voice_id>.mp3
    reference/                      audio + auto-subtitles of the reference narrator (YouTube, via yt-dlp)
    summary.txt
Standard library only. Safe to re-run: finished downloads are skipped.
"""
import concurrent.futures as cf
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

API = 'https://api.elevenlabs.io'
KEY = os.environ.get('ELEVENLABS_API_KEY') or sys.exit('ELEVENLABS_API_KEY is not set')
OUT = Path(__file__).resolve().parent / 'voice_research'
META, PREV, REF = OUT / 'meta', OUT / 'previews', OUT / 'reference'
for d in (META, PREV, REF):
    d.mkdir(parents=True, exist_ok=True)
LOG = []
REF_CHANNEL = 'https://www.youtube.com/@MikoIf/videos'
REF_TITLES = ['1,000-pound', 'goku']          # videos to take the narrator from (plus the newest upload)
MAX_PREVIEWS = 520


def say(*a):
    s = ' '.join(str(x) for x in a)
    LOG.append(s)
    print(s, flush=True)


def api(path, params=None):
    url = API + path + ('?' + urllib.parse.urlencode(params, doseq=True) if params else '')
    req = urllib.request.Request(url, headers={'xi-api-key': KEY, 'accept': 'application/json', 'user-agent': 'voice-research/1.0'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            body = e.read().decode('utf-8', 'replace')[:300]
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(2 * (attempt + 1)); continue
            return {'_error': e.code, '_body': body}
        except Exception as e:  # noqa: BLE001
            if attempt < 3:
                time.sleep(2 * (attempt + 1)); continue
            return {'_error': type(e).__name__ + ': ' + str(e)[:200]}


def save(name, obj):
    (META / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding='utf-8')


def metadata():
    sub = api('/v1/user/subscription')
    keep = ('tier', 'status', 'character_count', 'character_limit', 'can_extend_character_limit', 'voice_slots_used', 'voice_limit',
            'professional_voice_slots_used', 'professional_voice_limit', 'can_use_instant_voice_cloning', 'can_use_professional_voice_cloning',
            'next_character_count_reset_unix', 'billing_period', 'currency', 'voice_add_edit_counter', 'max_voice_add_edits', '_error', '_body')
    sub = {k: sub.get(k) for k in keep if k in sub}
    save('subscription.json', sub)
    say('subscription:', json.dumps(sub))

    models = api('/v1/models')
    if isinstance(models, list):
        models = [{k: m.get(k) for k in ('model_id', 'name', 'can_do_text_to_speech', 'can_use_style', 'can_use_speaker_boost', 'requires_alpha_access',
                                         'max_characters_request_free_user', 'max_characters_request_subscribed_user', 'maximum_text_length_per_request',
                                         'token_cost_factor', 'model_rates', 'description')} for m in models]
    save('models.json', models)
    say('models:', ', '.join(m['model_id'] for m in models) if isinstance(models, list) else models)

    # voices already in the account (the default ones included)
    mine, token = [], None
    for _ in range(10):
        p = {'page_size': 100, 'include_total_count': 'true'}
        if token: p['next_page_token'] = token
        d = api('/v2/voices', p)
        if '_error' in d:
            say('v2/voices failed:', d); break
        mine += d.get('voices', [])
        token = d.get('next_page_token')
        if not d.get('has_more') or not token: break
    if not mine:
        d = api('/v1/voices')
        mine = d.get('voices', []) if isinstance(d, dict) else []
    slim = [{k: v.get(k) for k in ('voice_id', 'name', 'category', 'labels', 'description', 'preview_url', 'is_owner', 'is_legacy', 'high_quality_base_model_ids',
                                   'available_for_tiers', 'verified_languages', 'sharing', 'voice_type')} for v in mine]
    for s in slim:
        sh = s.get('sharing') or {}
        s['sharing'] = {k: sh.get(k) for k in ('status', 'public_owner_id', 'original_voice_id', 'name', 'category', 'free_users_allowed')} if sh else None
    save('voices.json', slim)
    say('account voices:', len(slim))

    # the public voice library: the most used English voices, several orderings so the popular narrators are all in
    shared, seen, queries = [], set(), []
    for sort, pages in (('usage_character_count_1y', 4), ('trending', 2), ('cloned_by_count', 2)):
        for page in range(pages):
            queries.append({'page_size': 100, 'language': 'en', 'sort': sort, 'page': page})
    for uc in ('narrative_story', 'social_media', 'characters_animation', 'entertainment_tv', 'informative_educational'):
        queries.append({'page_size': 100, 'language': 'en', 'sort': 'usage_character_count_1y', 'use_cases': uc, 'page': 0})
    queries.append({'page_size': 100, 'language': 'en', 'featured': 'true', 'page': 0})
    for q in queries:
        d = api('/v1/shared-voices', q)
        if '_error' in d:
            say('shared-voices failed for', q, '->', d); continue
        for v in d.get('voices', []):
            if v['voice_id'] in seen: continue
            seen.add(v['voice_id'])
            v = {k: v.get(k) for k in ('public_owner_id', 'voice_id', 'name', 'accent', 'gender', 'age', 'descriptive', 'use_case', 'category', 'language', 'locale',
                                       'description', 'preview_url', 'usage_character_count_1y', 'usage_character_count_7d', 'cloned_by_count', 'free_users_allowed',
                                       'live_moderation_enabled', 'featured', 'rate', 'fiat_rate', 'notice_period', 'is_added_by_user', 'verified_languages')}
            v['_query'] = q.get('sort', 'featured') + ('/' + q['use_cases'] if 'use_cases' in q else '')
            shared.append(v)
    save('shared_voices.json', shared)
    say('library voices:', len(shared))
    return slim, shared


def fetch(url, dst):
    if dst.exists() and dst.stat().st_size > 2000:
        return True
    try:
        req = urllib.request.Request(url, headers={'user-agent': 'voice-research/1.0'})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        if len(data) < 2000: return False
        dst.write_bytes(data)
        return True
    except Exception:  # noqa: BLE001
        return False


def previews(mine, shared):
    jobs = {}
    for v in mine + shared[:MAX_PREVIEWS]:
        if v.get('preview_url') and v['voice_id'] not in jobs:
            jobs[v['voice_id']] = v['preview_url']
    ok = 0
    with cf.ThreadPoolExecutor(8) as ex:
        for good in ex.map(lambda kv: fetch(kv[1], PREV / (kv[0] + '.mp3')), jobs.items()):
            ok += bool(good)
    z = OUT / 'previews.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_STORED) as f:
        for p in sorted(PREV.glob('*.mp3')):
            f.write(p, p.name)
    say(f'previews: {ok}/{len(jobs)} downloaded, zip {z.stat().st_size / 1e6:.1f} MB')


def ytdlp():
    exe = shutil.which('yt-dlp')
    if exe: return [exe]
    try:
        subprocess.run([sys.executable, '-m', 'yt_dlp', '--version'], capture_output=True, check=True, timeout=60)
        return [sys.executable, '-m', 'yt_dlp']
    except Exception:  # noqa: BLE001
        return None


def reference():
    y = ytdlp()
    if not y:
        say('reference: yt-dlp not found (looked on PATH and as a python module). Run the equivalent by hand:')
        say(f'  yt-dlp --flat-playlist --playlist-end 40 --print "%(id)s\\t%(title)s\\t%(duration)s\\t%(view_count)s" {REF_CHANNEL}')
        say('  yt-dlp -f "bestaudio[ext=m4a]/bestaudio" --write-auto-subs --sub-langs "en.*" --sub-format vtt -o "voice_research/reference/ref_%(id)s.%(ext)s" <video url>')
        return
    p = subprocess.run(y + ['--flat-playlist', '--playlist-end', '40', '--print', '%(id)s\t%(title)s\t%(duration)s\t%(view_count)s', REF_CHANNEL],
                       capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=300)
    rows = [l.split('\t') for l in p.stdout.splitlines() if '\t' in l]
    (REF / 'videos.tsv').write_text(p.stdout, encoding='utf-8')
    if not rows:
        say('reference: could not list the channel:', p.stderr[-400:]); return
    want = [rows[0][0]]
    for key in REF_TITLES:
        for r in rows:
            if key in r[1].lower() and r[0] not in want:
                want.append(r[0]); break
    say('reference videos:', [(r[0], r[1]) for r in rows if r[0] in want])
    for vid in want:
        if list(REF.glob(f'ref_{vid}.*a')) or list(REF.glob(f'ref_{vid}.webm')) or list(REF.glob(f'ref_{vid}.opus')):
            continue
        r = subprocess.run(y + ['-f', 'bestaudio[ext=m4a]/bestaudio/best', '--no-playlist', '--write-auto-subs', '--sub-langs', 'en.*', '--sub-format', 'vtt',
                                '-o', str(REF / 'ref_%(id)s.%(ext)s'), 'https://www.youtube.com/watch?v=' + vid],
                           capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=1200)
        if r.returncode: say('reference: download failed for', vid, r.stderr[-300:])
    say('reference files:', [(f.name, round(f.stat().st_size / 1e6, 1)) for f in sorted(REF.iterdir())])


def main():
    mine, shared = metadata()
    previews(mine, shared)
    reference()
    (OUT / 'summary.txt').write_text('\n'.join(LOG), encoding='utf-8')
    say('done ->', OUT)


if __name__ == '__main__':
    main()
