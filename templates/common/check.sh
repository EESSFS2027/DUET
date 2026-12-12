#!/bin/sh
# Final file checks: duration (≤ 120 s house rule), loudness (−14 LUFS target), black frames, metadata.txt.
# usage: sh check.sh film.mp4      (metadata.txt is expected next to the video)
F="$1"; DIR=$(dirname "$F"); D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F")
echo "duration $D s"; awk "BEGIN{exit !($D>120)}" && echo "WARNING: over the 2-minute house limit"
ffmpeg -nostats -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|LRA:|Peak:)" | tr -s ' '
ffmpeg -nostats -i "$F" -vf blackdetect=d=0.3:pix_th=0.05 -an -f null - 2>&1 | grep -c black_start | sed 's/^/black segments: /'
python "$(dirname "$0")/metacheck.py" "$DIR/metadata.txt"
