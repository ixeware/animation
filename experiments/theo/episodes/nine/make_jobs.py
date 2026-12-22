#!/usr/bin/env python3
"""script.json -> tts_jobs.json for tools/el_tts.py: one take per line and per seed, the neighbours given as context."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(os.path.join(D, 'script.json'), encoding='utf-8'))
VO = S['voices']; L = S['lines']; jobs = []
for i, l in enumerate(L):
    for v in l.get('cast', [l['by']]):
        V = VO[v]; near = [x for x in L if x['by'] == l['by']]; j = near.index(l)
        for seed in l.get('seeds', V['seeds']):
            jobs.append({**{k: V[k] for k in ('voice_id', 'voice_name', 'model_ids', 'voice_settings')}, 'public_owner_id': V.get('public_owner_id'), 'seed': seed, 'id': '%s_%s_%d' % (l['id'], v, seed), 'text': l.get('say', l['text']),
                         'previous_text': near[j - 1]['text'] if j and v == 'mike' else None, 'next_text': near[j + 1]['text'] if j + 1 < len(near) and v == 'mike' else None})
json.dump({'out': 'tts_takes_nine', 'jobs': jobs}, open(os.path.join(D, 'tts_jobs.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(jobs), 'takes,', sum(len(j['text']) for j in jobs), 'characters')
