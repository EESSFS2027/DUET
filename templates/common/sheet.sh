#!/bin/sh
# Contact sheet: render stills at the given film seconds and tile them in time order (5 per row) → <project>/out/sheet.jpg
# usage: sh sheet.sh <project> t1 t2 ...   (LIB defaults to ~/lemo-opuscar). Cheap review: no video render needed.
set -e
LIB=${LIB:-/c/Users/narni/lemo-opuscar}; P=$(cd "$1" && (pwd -W 2>/dev/null || pwd)); shift
rm -rf "$P/out/sheet"; mkdir -p "$P/out/sheet"
( cd "$LIB" && node core/render/still.mjs "$P" "$@" --out "$P/out/sheet" >/dev/null )
cd "$P/out/sheet" && for t in "$@"; do echo "file 't_$t.jpg'"; done > l.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i l.txt -vf "scale=384:-1,tile=5x$(( ($# + 4) / 5 ))" -frames:v 1 ../sheet.jpg
echo "$P/out/sheet.jpg"
