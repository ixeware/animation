#!/usr/bin/env python3
"""script.json -> jobs for tools/el_tts.py: one take per line and per seed, the neighbours given as context.

    python3 make_jobs.py mike                 the narrator -> voice/jobs_mike.json
    python3 make_jobs.py june noon theo ...   the characters, every voice of script.json "cast" -> voice/jobs_cast.json
"""
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(os.path.join(D, 'script.json'), encoding='utf-8')); VO, L, who = S['voices'], S['lines'], sys.argv[1:]; jobs = []
for i, l in enumerate(L):
    if l['by'] not in who: continue
    prev = next((x['text'] for x in reversed(L[:i]) if x['by'] == 'mike'), None); nxt = next((x['text'] for x in L[i + 1:] if x['by'] == 'mike'), None)
    for V in VO[l['by']].get('cast_voices') or [VO[l['by']]]:
        tag = V.get('tag', l['by'])
        for seed in V.get('seeds', [1, 2]):
            jobs.append({**{k: V[k] for k in ('voice_id', 'voice_name', 'model_ids', 'voice_settings')}, 'public_owner_id': V.get('public_owner_id'), 'seed': seed, 'id': '%s_%s_%d' % (l['id'], tag, seed), 'text': l.get('say', l['text']),
                         'previous_text': prev if l['by'] == 'mike' else None, 'next_text': nxt if l['by'] == 'mike' else None})
name = 'mike' if who == ['mike'] else 'cast'; os.makedirs(os.path.join(D, 'voice'), exist_ok=True)
json.dump({'out': 'takes_' + name, 'parallel': 3, 'jobs': jobs}, open(os.path.join(D, 'voice', 'jobs_%s.json' % name), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(jobs), 'takes,', sum(len(j['text']) for j in jobs), 'characters')
