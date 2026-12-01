# Reel — Remotion project

Vertical reel 1080×1920, 30 fps, built from `../Исходник.mp4` according to `../BRIEF.md` and `../beats.json`.

## Rebuild from scratch

```bash
cd video && npm install
# 1. source: cut the 7.43 s auphonic intro (logo + jingle) at the first picture cut, H.264 + loudnorm
ffmpeg -i ../Исходник.mp4 -ss 7.4333 -c:v libx264 -crf 16 -preset veryfast -pix_fmt yuv420p -r 30 \
  -af loudnorm=I=-14:TP=-1.5:LRA=7 -c:a aac -b:a 320k -ar 48000 public/source.mp4
ffmpeg -sseof -0.2 -i public/source.mp4 -update 1 -q:v 2 public/last_frame.jpg
# 2. word timing (public/whisper_raw.json = faster-whisper small, word_timestamps, initial_prompt = script.txt)
python3 ../tools/match_words.py public/whisper_raw.json ../script.txt public/source.mp4 > public/words.json
python3 ../tools/resolve_beats.py ../beats.json public/words.json > src/timeline.json
# 3. stills (one per beat, 0.5 s in) + cover, then the render and the §11 checks
node scripts/stills.mjs
npx remotion render Reel out/reel.mp4 --codec h264 --crf 16 --audio-bitrate 320k --pixel-format yuv420p
./scripts/check.sh
```

## Map of the code

| File | What |
| --- | --- |
| `src/timeline.json` | beats with resolved anchor / sync frames + all words (generated) |
| `src/plan.ts` | which card each beat shows: rect, URL/tab, camera keys, markers, selections |
| `src/pages.tsx` | page contents of the browser cards (GitHub light theme, text from BRIEF §5.10) |
| `src/CardLayer.tsx` | card frame, morph between layouts, content swap, in-card camera, selection overlays |
| `src/layers.tsx` | captions, FULLFACE, CTA, FaceBox, hub, hook header, TITLE layer |
| `src/ui.tsx` | canvas, chip, marker, selection, header, cursor, RM monogram |
| `src/sfx.ts` | SFX points from beats.json + §8 collision rules |
