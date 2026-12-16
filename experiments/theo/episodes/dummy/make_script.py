#!/usr/bin/env python3
"""Builds script.json from script.txt (the narration of the episode, one line of the film per row).
   python3 episodes/dummy/make_script.py        then        python3 tools/narration.py episodes/dummy --estimate"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
words = lambda t: re.findall(r"[A-Za-z0-9]+(?:['’][A-Za-z]+)?", t)
VOICE = {'provider': 'ElevenLabs', 'name': 'Mike Mills - Engaging Social Media', 'voice_id': 'x2Mp3WLNhBEjiIBi4a4f', 'model_id': 'eleven_v4',
         'settings': {'stability': 0.5, 'similarity_boost': 0.8, 'style': 0.2, 'use_speaker_boost': True, 'speed': 1.08}, 'takes': {}}
lines, blocks, cur, ch = [], {}, None, None
for row in open(os.path.join(HERE, 'script.txt'), encoding='utf-8'):
    row = row.rstrip('\n')
    m = re.match(r'^## (\S+)\s+(.*?)\s*\|\s*(.*)$', row)
    if m: cur, ch = m.group(1), m.group(2); blocks[cur] = m.group(3); continue
    m = re.match(r'^(\d{3})  (.*?)(?:\|([\d.]+))?$', row)
    if not m: continue
    text, gap = m.group(2).strip(), float(m.group(3) or 0.3); w = words(text)
    # speech time fitted on the first minute of episode 1 (Mike Mills, speed 1.08; rms error 0.34 s)
    est = round(max(0.45, -0.21 + 0.0569 * sum(len(k) for k in w) + 0.576 * len(re.findall(r'[.!?:]', text))), 2)
    lines.append({'id': 'l' + m.group(1), 'block': cur, 'chapter': ch, 'text': text, 'est': est, 'gap': gap})
json.dump({'episode': 'dummy', 'part': 'whole episode, script v1', 'voice': VOICE, 'blocks': blocks, 'lines': lines}, open(os.path.join(HERE, 'script.json'), 'w'), indent=1, ensure_ascii=False)
tot = sum(l['est'] + l['gap'] for l in lines)
print('%d lines, %d words, about %.1f min' % (len(lines), sum(len(words(l['text'])) for l in lines), tot / 60))
t = 0.3
for l in lines:
    if l['id'] in ('l001', 'l014') or l['chapter'] != lines[lines.index(l) - 1]['chapter']: print('  %d:%04.1f  %s' % (t // 60, t % 60, l['chapter']))
    t += l['est'] + l['gap']
