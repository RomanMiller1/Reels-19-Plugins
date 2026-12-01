#!/usr/bin/env python3
"""Resolve beats.json anchors and sync words against words.json -> video/src/timeline.json.
usage: python3 tools/resolve_beats.py beats.json video/public/words.json > video/src/timeline.json
"""
import json, re, sys

def norm(s):
    return re.sub(r"[^\wё]", "", s.lower().replace("ё", "е"))

beats = json.load(open(sys.argv[1], encoding="utf-8"))
words = json.load(open(sys.argv[2], encoding="utf-8"))["words"]
W = [norm(w["word"]) for w in words]
FPS = beats["fps"]

def find(phrase, start):
    toks = [norm(t) for t in phrase.split()]
    for i in range(start, len(W) - len(toks) + 1):
        if W[i:i + len(toks)] == toks:
            return i
    raise SystemExit(f"not found: {phrase!r} from word {start}")

out, pos = [], 0
for b in beats["beats"]:
    i = find(b["anchor"], pos)
    b["anchor_i"] = i; b["t"] = words[i]["start"]
    for s in b.get("sync", []):
        j = find(s["word"], i)
        s["i"] = j; s["t"] = words[j]["start"]
    for key in ("header", "name"):
        for k in ("chip_on_word", "on_word", "line2_on_word"):
            if b.get(key, {}).get(k):
                j = find(b[key][k], i); b[key][k + "_t"] = words[j]["start"]
    pos = i + 1
    out.append(b)
for n, b in enumerate(out):
    b["from"] = 0 if n == 0 else round(b["t"] * FPS)
for n, b in enumerate(out):
    b["to"] = out[n + 1]["from"] if n + 1 < len(out) else None
    d = b["t"] - b["t_approx"]
    print(f"{b['id']} {b['layout']:8} {b['anchor']:22} t={b['t']:6.2f} approx={b['t_approx']:5.1f} d={d:+.2f}"
          + ("  <-- CHECK" if abs(d) > 1.5 else ""), file=sys.stderr)
json.dump({"fps": FPS, "beats": out, "words": words}, sys.stdout, ensure_ascii=False, indent=1)
