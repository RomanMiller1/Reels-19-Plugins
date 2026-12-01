#!/usr/bin/env python3
"""Map Whisper word timings onto the exact words of script.txt.

usage: python3 tools/match_words.py whisper_raw.json script.txt [audio] > video/public/words.json
With [audio], word starts that fall inside a detected pause are moved to the voice onset.
Text always comes from script.txt; Whisper contributes only timing.
Unmatched stretches get Whisper times of the same stretch spread by length.
"""
import difflib, json, re, sys

def norm(s):
    return re.sub(r"[^\wё]", "", s.lower().replace("ё", "е"))

raw = json.load(open(sys.argv[1], encoding="utf-8"))
# glue whisper pieces that start with '-' (e.g. 'вайб' '-код')
ww = []
for w in raw:
    if ww and w["w"].startswith("-"):
        ww[-1]["w"] += w["w"]; ww[-1]["end"] = w["end"]
    else:
        ww.append(dict(w))
text = open(sys.argv[2], encoding="utf-8").read()
sw = text.split()
sents, k = [], 0
for w in sw:
    sents.append(k)
    if re.search(r"[.!?]$", w):
        k += 1
a = [norm(x) for x in sw]; b = [norm(x["w"]) for x in ww]
out = [None] * len(sw)
sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
        for d in range(i2 - i1):
            out[i1 + d] = (ww[j1 + d]["start"], ww[j1 + d]["end"], tag)
    elif tag == "replace":
        t0, t1 = ww[j1]["start"], ww[j2 - 1]["end"]
        L = [max(1, len(a[i])) for i in range(i1, i2)]; tot = sum(L); c = t0
        for n, i in enumerate(range(i1, i2)):
            d = (t1 - t0) * L[n] / tot
            out[i] = (round(c, 3), round(c + d, 3), "spread"); c += d
# a one-letter preposition glued to the next word by Whisper ("слинки" = "с LinkedIn"):
# keep the preposition short and give the rest of the token to the next word
for i in range(len(sw) - 1):
    if len(a[i]) == 1 and a[i].isalpha() and out[i] and out[i][2] == "replace" and out[i + 1] and out[i][1] - out[i][0] > 0.2:
        cut = round(out[i][0] + 0.08, 3)
        out[i] = (out[i][0], cut, "split"); out[i + 1] = (cut, out[i + 1][1], "split")
for i, o in enumerate(out):  # deletions: squeeze between neighbours
    if o is None:
        p = out[i - 1][1] if i else 0
        out[i] = (p, p + 0.1, "interp")
if len(sys.argv) > 3:
    import subprocess
    err = subprocess.run(["ffmpeg", "-i", sys.argv[3], "-af", "silencedetect=n=-35dB:d=0.12", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    for i, o in enumerate(out):
        for g0, g1 in zip(st, en):
            if g0 - 0.02 <= o[0] < g1 and g1 < o[1]:
                out[i] = (round(g1, 3), o[1], o[2] + "+onset")
words = [{"word": sw[i], "start": out[i][0], "end": out[i][1], "sentence": sents[i], "src": out[i][2]} for i in range(len(sw))]
json.dump({"source": "faster-whisper small + script.txt", "words": words}, sys.stdout, ensure_ascii=False, indent=1)
