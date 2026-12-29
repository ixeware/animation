"""Counts how a fight is framed, from its written plan: seconds and shares of close, middle and wide views per fight.

    python3 tools/fight_share.py fights_6-7.md

A plan is a Markdown file: `## <fight>` and under it rows `| 0,0–0,7 | К | what is seen |`, К close, С middle, Д wide.
A line in bold that starts a part of a fight ("**Весна, 8,2 с.**") sets the clock back to zero.
Limits (RULES.md, section 5): wide at most 25 %, close at least 25 %, and a third in the main fight of a chapter.
"""
import re
import sys


def read(path):
    fights, name, clock = {}, None, 0.0
    for line in open(path, encoding='utf8'):
        if line.startswith('## '):
            name, clock = line[3:].strip(), 0.0
        elif line.startswith('**') and re.match(r'\*\*[^*]*\d с\.', line):
            clock = 0.0
        else:
            m = re.match(r'\| (\d+,\d+)–(\d+,\d+) \| ([КСД]) \|', line)
            if not m:
                continue
            a, b = (float(x.replace(',', '.')) for x in m.groups()[:2])
            fights.setdefault(name, []).append((a, b, m[3], abs(a - clock) > 1e-6))
            clock = b
    return fights


def main():
    ok = True
    for name, rows in read(sys.argv[1]).items():
        total = sum(b - a for a, b, _, _ in rows)
        part = {k: sum(b - a for a, b, c, _ in rows if c == k) for k in 'КСД'}
        faults = []
        if part['Д'] > total * 0.25 + 1e-6:
            faults.append('too much from afar')
        if part['К'] < total * 0.25 - 1e-6:
            faults.append('too little from near')
        faults += [f'gap before {a:.1f}' for a, _, _, gap in rows if gap]
        ok = ok and not faults
        print(f"{name}: {total:.1f} s, {len(rows)} shots, "
              + ', '.join(f'{k} {100 * v / total:.0f} %' for k, v in part.items())
              + f", longest {max(b - a for a, b, _, _ in rows):.1f} s" + (': ' + '; '.join(faults) if faults else ''))
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
