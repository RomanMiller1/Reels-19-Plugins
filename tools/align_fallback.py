#!/usr/bin/env python3
"""Fallback word timing when Whisper is unavailable.

Splits the known script into words, finds voiced stretches with ffmpeg
silencedetect, spreads words across voiced time by syllable count, then
snaps sentence boundaries to the nearest pause. Accuracy is roughly
+-0.15 s per word: good enough for word-by-word captions, but re-check
highlight sync by eye. Prefer Whisper word timestamps when they work.

usage: python3 tools/align_fallback.py source.mp4 script.txt > words.json
"""
import json, re, subprocess, sys

VOW = re.compile(r"[аеёиоуыэюяaeiouy]+", re.I)
NUM = {"1": "один", "2": "два", "3": "три", "4": "четыре", "5": "пять",
       "10": "десять", "20": "двадцать", "25": "двадцать пять"}


def syl(word):
    w = NUM.get(re.sub(r"\W", "", word), word)
    if w.upper() in ("API", "MCP"):
        return 3
    return max(1, len(VOW.findall(w)))


def voiced(path, thr="-32dB", dmin=0.18):
    err = subprocess.run(["ffmpeg", "-i", path, "-af", f"silencedetect=n={thr}:d={dmin}",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err).groups()
    dur = int(h) * 3600 + int(m) * 60 + float(s)
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    segs, cur = [], 0.0
    for s, e in zip(starts, ends + [dur] * (len(starts) - len(ends))):
        if s - cur > 0.05:
            segs.append([cur, s])
        cur = e
    if dur - cur > 0.05:
        segs.append([cur, dur])
    return segs, dur


def main(video, script):
    text = open(script, encoding="utf-8").read()
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]
    segs, dur = voiced(video)
    total_v = sum(b - a for a, b in segs)
    gaps = [(segs[i][1], segs[i + 1][0]) for i in range(len(segs) - 1)]

    def at(frac):
        rem = frac * total_v
        for a, b in segs:
            if rem <= b - a:
                return a + rem
            rem -= b - a
        return segs[-1][1]

    words = [[w for w in s.split()] for s in sents]
    ss = [sum(syl(w) for w in ws) for ws in words]
    tot = sum(ss)
    # predicted sentence boundaries, snapped to the nearest pause within 0.7 s
    bounds, c, used = [segs[0][0]], 0, set()
    for k in ss[:-1]:
        c += k
        t = at(c / tot)
        free = [g for g in gaps if g not in used and g[0] > bounds[-1] + 0.25]
        best = min(free, key=lambda g: abs((g[0] + g[1]) / 2 - t), default=None)
        if best and abs((best[0] + best[1]) / 2 - t) < 1.0:
            t = best[0]
            used.add(best)
        t = max(t, bounds[-1] + 0.25)
        bounds.append(t)
    bounds.append(segs[-1][1])

    out = []
    for i, ws in enumerate(words):
        a, b = bounds[i], bounds[i + 1]
        # sentence may start right after a pause: move start to next voiced onset
        for g0, g1 in gaps:
            if abs(g0 - a) < 0.02:
                a = g1
        n = sum(syl(w) for w in ws)
        cur = a
        for w in ws:
            d = (b - a) * syl(w) / n
            out.append({"word": w, "start": round(cur, 3), "end": round(cur + d, 3), "sentence": i})
            cur += d
    json.dump({"duration": dur, "voiced": segs, "words": out}, sys.stdout, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
