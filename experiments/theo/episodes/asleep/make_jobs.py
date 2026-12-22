#!/usr/bin/env python3
"""script.json -> jobs for tools/el_tts.py: one take per line and per seed, the neighbours given as context.

    python3 make_jobs.py nar                  the narrator -> voice/jobs_nar.json
    python3 make_jobs.py june noon theo ...   the characters, every voice of script.json "cast" -> voice/jobs_cast.json
"""
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(os.path.join(D, 'script.json'), encoding='utf-8')); VO, L, who = S['voices'], S['lines'], sys.argv[1:]; jobs = []
for i, l in enumerate(L):
    if l['by'] not in who: continue
    prev = next((x['text'] for x in reversed(L[:i]) if x['by'] == 'nar'), None); nxt = next((x['text'] for x in L[i + 1:] if x['by'] == 'nar'), None)
    for V in VO[l['by']].get('cast_voices') or [VO[l['by']]]:
        tag = V.get('tag', l['by'])
        for i_, tk in enumerate(V.get('takes') or [{'seed': x} for x in V.get('seeds', [1, 2])], 1):
            st = dict(V['voice_settings'], **({'speed': tk['speed']} if 'speed' in tk else {}))
            jobs.append({**{k: V[k] for k in ('voice_id', 'voice_name', 'model_ids')}, 'voice_settings': st, 'public_owner_id': V.get('public_owner_id'), 'seed': tk['seed'], 'id': '%s_%s_%d' % (l['id'], tag, i_), 'text': l['text'] if tk.get('plain') else l.get('say', l['text']),
                         'previous_text': prev if l['by'] == 'nar' else None, 'next_text': nxt if l['by'] == 'nar' else None})
jobs.sort(key=lambda j: int(j['id'].rsplit('_', 1)[1]))      # the first take of every line, then the second: when the credits end early, nothing is missing
name = 'nar' if who == ['nar'] else 'cast'; os.makedirs(os.path.join(D, 'voice'), exist_ok=True)
json.dump({'out': 'takes_' + name, 'parallel': 3, 'jobs': jobs}, open(os.path.join(D, 'voice', 'jobs_%s.json' % name), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(jobs), 'takes,', sum(len(j['text']) for j in jobs), 'characters')
