"""Recount the numbers in the "Sodium" video from GothamChess's public Chess.com archive.

    python3 episodes/sodium/count.py <cache_dir>

Downloads every monthly archive of the account (the current month is always fetched again) and the list of accounts
Chess.com marks GM, then prints the counts used on screen. Standard chess only (rules == "chess"); a game's first move
is White's first move in the PGN.
"""
import collections
import datetime
import glob
import json
import os
import re
import sys
import time
import urllib.request

UA = {"User-Agent": "the64files-stats/1.0 (python urllib)"}
API = "https://api.chess.com/pub"


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:  # network hiccup or rate limit
            print("retry", url, e, file=sys.stderr)
            time.sleep(3 + 3 * i)
    raise SystemExit("failed: " + url)


def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    month = datetime.datetime.now(datetime.timezone.utc).strftime("%Y/%m")
    for u in json.loads(get(f"{API}/player/gothamchess/games/archives"))["archives"]:
        y, m = u.rstrip("/").split("/")[-2:]
        fn = os.path.join(cache, f"{y}_{m}.json")
        if not os.path.exists(fn) or u.endswith(month):
            open(fn, "wb").write(get(u))
            time.sleep(0.4)
    open(os.path.join(cache, "_gm.json"), "wb").write(get(f"{API}/titled/GM"))


def games(cache):
    for fn in sorted(glob.glob(os.path.join(cache, "20*.json"))):
        for g in json.load(open(fn, encoding="utf-8")).get("games", []):
            if g.get("rules") != "chess":
                continue
            w, b = g["white"], g["black"]
            if w["username"].lower() == "gothamchess":
                me, op, col = w, b, "W"
            elif b["username"].lower() == "gothamchess":
                me, op, col = b, w, "B"
            else:
                continue
            draws = ("agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient")
            res = "win" if me["result"] == "win" else "draw" if me["result"] in draws else "loss"
            body = re.sub(r"\{[^}]*\}", "", g.get("pgn", "").split("\n\n", 1)[-1])
            moves = [t for t in body.split() if not re.match(r"^\d+\.+$", t)][:2]
            yield dict(col=col, res=res, op=op["username"].lower(), first=moves[0] if moves else None,
                       reply=moves[1] if len(moves) > 1 else None, url=g.get("url"),
                       day=datetime.datetime.fromtimestamp(g["end_time"], datetime.timezone.utc).strftime("%Y-%m-%d"))


def line(name, xs):
    c = collections.Counter(x["res"] for x in xs)
    n = len(xs) or 1
    print(f"{name}: {len(xs)} games, {c['win']} W / {c['draw']} D / {c['loss']} L, "
          f"wins {100 * c['win'] / n:.1f} %, score {100 * (c['win'] + c['draw'] / 2) / n:.1f} %")


def main(cache):
    fetch(cache)
    gms = {u.lower() for u in json.load(open(os.path.join(cache, "_gm.json")))["players"]}
    G = list(games(cache))
    year = datetime.datetime.now(datetime.timezone.utc).strftime("%Y")
    print("standard games:", len(G), "| latest:", max(g["day"] for g in G))
    white = [g for g in G if g["col"] == "W"]
    w_year = [g for g in white if g["day"].startswith(year)]
    na3 = [g for g in white if g["first"] == "Na3"]
    nh3 = [g for g in white if g["first"] == "Nh3"]
    rim = [g for g in w_year if g["first"] in ("Na3", "Nh3")]
    print(f"{year}: games with White {len(w_year)}, opened with a rim knight {len(rim)} "
          f"(Na3 {sum(g['first'] == 'Na3' for g in rim)}, Nh3 {sum(g['first'] == 'Nh3' for g in rim)})")
    line("1.Na3 (Sodium Attack), all years", na3)
    line(f"1.Na3 in {year}", [g for g in na3 if g["day"].startswith(year)])
    line("1.Nh3 (Ammonia), all years", nh3)
    line(f"1.Nh3 in {year}", [g for g in nh3 if g["day"].startswith(year)])
    line(f"all games with White in {year}", w_year)
    vs = [g for g in na3 if g["op"] in gms]
    beaten = sorted({g["op"] for g in vs if g["res"] == "win"})
    line("1.Na3 against GM accounts", vs)
    print("GM accounts beaten with 1.Na3:", len(beaten))
    last = max((g for g in vs if g["res"] == "win"), key=lambda g: g["day"])
    print("latest GM beaten with 1.Na3:", last["day"], last["op"], last["url"])
    black_e4 = [g for g in G if g["col"] == "B" and g["first"] == "e4"]
    caro = [g for g in black_e4 if g["reply"] == "c6"]
    print(f"answers to 1.e4: {len(black_e4)}; 1...c6 (Caro-Kann) {len(caro)} = {100 * len(caro) / len(black_e4):.1f} %")


if __name__ == "__main__":
    main(sys.argv[1])
