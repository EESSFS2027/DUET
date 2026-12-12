#!/bin/sh
# Rebuild "POV: You're a Red Blood Cell" from scratch: sh build.sh
# voice → speech check → events/timeline/subtitles → score → mix → render → mux (−14 LUFS) → poster, thumbnail, checks
set -e
LIB=${LIB:-/c/Users/narni/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/Scripts/python.exe"; [ -x "$PY" ] || PY="$LIB/.venv/bin/python"
cd "$LIB"
python "$HERE/mklines.py"                                                   # 0. lines.json from the script
[ "$HERE/voices/dur.json" -nt "$HERE/lines.json" ] || "$PY" core/tts/tts_zh.py "$HERE/lines.json" "$HERE/voices"   # 1. voice (edge-tts, Ava)
[ "$HERE/voices/words.json" -nt "$HERE/voices/dur.json" ] || PYTHONIOENCODING=utf-8 "$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices"   # 2. check + word times
node "$HERE/tools/export.mjs" "$HERE"                                       # 3. events.json, timeline.json, out/srt.json
"$PY" "$HERE/music/score.py"                                                # 4. original score (sampled instruments)
"$PY" "$HERE/mix.py"                                                        # 5. foley + voice + ducking → mix.wav
"$PY" core/render/srt.py "$HERE/out/srt.json" "$HERE/subtitles_en.srt"      # 6. subtitles (also burned into the picture)
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"   # 7. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/red-blood-cell.mp4" 24 0   # 8. mux, −14 LUFS, no grain
node core/render/still.mjs "$HERE"  73 --q nosub=1 --out "$HERE/out" --prefix po_ && cp "$HERE/out/po_73.jpg" "$HERE/poster.jpg"
node core/render/still.mjs "$HERE" 0 --q "f=thumb" --out "$HERE/out" --prefix th_ && "$PY" -c "from PIL import Image;Image.open(r'$HERE/out/th_0.jpg').resize((1280,720)).save(r'$HERE/thumbnail.jpg',quality=92)"
sh "$HERE/../templates/common/check.sh" "$HERE/red-blood-cell.mp4" || true                    # duration (warns: this film is ~5:19 by choice), loudness, black frames, metadata
