#!/usr/bin/env bash
# §11 technical checks on out/reel.mp4
set -e
F=${1:-out/reel.mp4}
echo "== streams"
ffprobe -v error -show_entries stream=codec_name,profile,width,height,r_frame_rate,nb_frames,sample_rate,bit_rate,pix_fmt -of compact "$F"
echo "== duration (frames expected: source 1640 + 15 = 1655)"
ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$F"
echo "== loudness / true peak (target: TP <= -1 dBTP)"
ffmpeg -nostats -i "$F" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|LRA:|Peak:"
echo "== frozen stretches >= 2 s (none expected)"
ffmpeg -nostats -i "$F" -vf "freezedetect=n=0.0008:d=2" -an -f null - 2>&1 | grep -E "freeze_(start|duration)" || echo "none"
