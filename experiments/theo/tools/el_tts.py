#!/usr/bin/env python3
"""Text-to-speech takes from ElevenLabs, saved raw (audio + character timings) for tools/narration.py.

  set ELEVENLABS_API_KEY in the environment, then:   python el_tts.py jobs.json
  or keep one or more keys in a text file on this computer, one per line:   python el_tts.py jobs.json --keys keys.txt
  (when the credits of one key are used up, the next one goes on from the same take; --plan only tells what is left)

jobs.json: { "out": "tts_takes", "jobs": [ { "id", "voice_id", "voice_name", "public_owner_id", "model_ids": [...],
             "text", "voice_settings", "seed", "previous_text", "next_text" } ], "parallel": 1 }
Each job tries its models in order and, when the API refuses a parameter, retries with fewer optional ones.
A take that already exists is not requested again (no credits spent twice). A key is never written anywhere or
printed: messages name it by its number in the list. Standard library only.
"""
import json, os, re, sys, threading, time, urllib.parse, urllib.request, urllib.error, zipfile
from concurrent.futures import ThreadPoolExecutor

API = 'https://api.elevenlabs.io'
KEYS = [k for k in [os.environ.get('ELEVENLABS_API_KEY', '').strip()] if k]


def read_keys(path):
    """every ElevenLabs key in a text file, in its order: the words around it and the way Notepad saved it do not matter"""
    raw = open(path, 'rb').read()
    text = raw.decode('utf-16') if raw[:2] in (b'\xff\xfe', b'\xfe\xff') else raw.decode('utf-8-sig', 'replace')
    return list(dict.fromkeys(re.findall(r'(?<![A-Za-z0-9_])sk_[A-Za-z0-9]{20,}', text)))


if '--keys' in sys.argv: KEYS = read_keys(sys.argv[sys.argv.index('--keys') + 1])
NOW = [0]      # which key is in use


def call(method, path, body=None, timeout=180, key=None):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'xi-api-key': KEYS[NOW[0] if key is None else key], 'content-type': 'application/json', 'accept': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        raw = e.read().decode('utf-8', 'replace')
        try: return e.code, json.loads(raw)
        except Exception: return e.code, {'raw': raw[:600]}
    except Exception as e:
        return 0, {'raw': repr(e)[:300]}


def err_text(d):
    det = d.get('detail') if isinstance(d, dict) else None
    if isinstance(det, dict): return '%s / %s / %s' % (det.get('status') or det.get('code'), det.get('type'), str(det.get('message'))[:300])
    return json.dumps(d)[:400]


def plan(k):
    """how much of a key is left: numbers only"""
    st, d = call('GET', '/v1/user/subscription', key=k, timeout=30)
    if st != 200: return 'plan not readable with this key (%s)' % st
    used, limit = d.get('character_count') or 0, d.get('character_limit') or 0
    return '%s, %d of %d credits used, %d left' % (d.get('tier'), used, limit, limit - used)


def owner(job):
    """the owner id of a library voice, looked up by its name"""
    st, d = call('GET', '/v1/shared-voices?page_size=30&search=' + urllib.parse.quote(job.get('voice_name') or ''))
    return next((v.get('public_owner_id') for v in d.get('voices', []) if v.get('voice_id') == job['voice_id']), None) if st == 200 else None


def main():
    if not KEYS: sys.exit('no key: set ELEVENLABS_API_KEY or pass --keys file')
    for k in range(len(KEYS)): print('  key', k + 1, 'of', len(KEYS), 'before:', plan(k), flush=True)
    if '--plan' in sys.argv: return
    spec = json.load(open(sys.argv[1], encoding='utf-8'))
    out = spec.get('out', 'tts_takes'); os.makedirs(out, exist_ok=True)
    log, added, lock = [], {}, threading.Lock(); chars, stop = 0, False

    def one(job):
        nonlocal chars, stop
        path = os.path.join(out, job['id'] + '.json')
        if os.path.exists(path): log.append({'id': job['id'], 'ok': True, 'cached': True}); return
        if stop: log.append({'id': job['id'], 'ok': False, 'error': 'skipped after a fatal error'}); return
        done = False; last = None
        vid = added.get(job['voice_id'], job['voice_id'])
        for model in job['model_ids']:
            base = {'text': job['text'], 'model_id': model}
            if job.get('seed') is not None: base['seed'] = job['seed']
            full = dict(base)
            if job.get('voice_settings'): full['voice_settings'] = job['voice_settings']
            if job.get('previous_text'): full['previous_text'] = job['previous_text']
            if job.get('next_text'): full['next_text'] = job['next_text']
            variants = [full]
            if job.get('voice_settings') and 'speed' in job['voice_settings']:
                v = json.loads(json.dumps(full)); v['voice_settings'].pop('speed'); variants.append(v)
            v = dict(full); v.pop('previous_text', None); v.pop('next_text', None); variants.append(v)
            v = dict(base); variants.append(v)
            tried_add = False; i = 0
            while i < len(variants):
                body, k = variants[i], NOW[0]; vid = added.get(job['voice_id'], job['voice_id'])
                # a busy moment of the service is waited out; only a real refusal moves on to a request with fewer parameters
                for wait in (4, 8, 15, 30, 0):
                    st, d = call('POST', '/v1/text-to-speech/%s/with-timestamps' % vid, body, key=k)
                    if st not in (429, 0, 500, 502, 503) or not wait or 'quota' in err_text(d).lower(): break
                    time.sleep(wait)
                if st == 200 and d.get('audio_base64'):
                    d['_meta'] = {'job': job['id'], 'voice_id': vid, 'voice_name': job.get('voice_name'), 'model_id': model, 'variant': i, 'request': {k: body[k] for k in body if k != 'text'}, 'text': job['text'], 'chars': len(job['text'])}
                    json.dump(d, open(path, 'w', encoding='utf-8')); done = True
                    with lock: chars += len(job['text'])
                    log.append({'id': job['id'], 'ok': True, 'model': model, 'variant': i, 'voice_id': vid}); break
                last = {'status': st, 'error': err_text(d), 'model': model, 'variant': i}
                msg = last['error'].lower()
                if 'quota' in msg or st in (401, 402):      # this key is used up or refused: the next one takes the same request
                    with lock:
                        if NOW[0] == k:
                            log.append({'id': job['id'], 'key': k + 1, 'why': last['error'][:160]})
                            if k + 1 < len(KEYS): NOW[0] = k + 1; added.clear()
                            else: stop = True
                    if stop: break
                    tried_add = False; continue
                # a library voice that is not in "My Voices" yet: add it once, then repeat the same request
                if not tried_add and not job.get('public_owner_id') and 'voice' in msg: job['public_owner_id'] = owner(job)
                if not tried_add and job.get('public_owner_id') and ('voice' in msg and ('not found' in msg or 'not_found' in msg or 'does not exist' in msg or 'add' in msg or 'library' in msg)):
                    tried_add = True
                    with lock:
                        if job['voice_id'] in added: continue      # another thread has just added it
                        sa, da = call('POST', '/v1/voices/add/%s/%s' % (job['public_owner_id'], job['voice_id']), {'new_name': job.get('voice_name') or job['voice_id']})
                        log.append({'id': job['id'], 'add_voice': sa, 'detail': err_text(da) if sa != 200 else 'added'})
                        if sa == 200 and da.get('voice_id'): added[job['voice_id']] = da['voice_id']
                    if job['voice_id'] in added: continue
                i += 1
            if done or stop: break
        if not done: log.append({'id': job['id'], 'ok': False, **(last or {})})

    with ThreadPoolExecutor(max(1, int(spec.get('parallel', 1)))) as ex: list(ex.map(one, spec['jobs']))
    json.dump(log, open(os.path.join(out, '_log.json'), 'w', encoding='utf-8'), indent=1)
    with zipfile.ZipFile(out + '.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(os.listdir(out)): z.write(os.path.join(out, f), f)
    ok = sum(1 for l in log if l.get('ok')); bad = [l for l in log if l.get('ok') is False]
    print('takes ok: %d of %d, new characters sent: %d, zip: %s (%.1f MB)' % (ok, len(spec['jobs']), chars, out + '.zip', os.path.getsize(out + '.zip') / 1e6))
    for l in log:
        if 'add_voice' in l: print('  add voice for', l['id'], '->', l['add_voice'], l['detail'])
        if 'why' in l: print('  key', l['key'], 'of', len(KEYS), 'stopped at', l['id'], '->', l['why'])
    for k in range(NOW[0] + 1): print('  key', k + 1, 'of', len(KEYS), 'after:', plan(k))
    for l in bad: print('  FAILED', l['id'], l.get('status'), l.get('model'), l.get('error'))


if __name__ == '__main__':
    main()
