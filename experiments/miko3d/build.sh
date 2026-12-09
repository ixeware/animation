#!/usr/bin/env bash
# Full build of the demo: frames -> video, synthesized soundtrack, loudness -14 LUFS, final H.264 file.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-audit --no-fund
mkdir -p build
node render.mjs --workers "${WORKERS:-3}"
python3 audio/soundtrack.py build/sfx.wav
MEASURED=$(ffmpeg -hide_banner -i build/sfx.wav -af loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json -f null - 2>&1 \
  | sed -n '/^{/,/^}/p' \
  | python3 -c "import json,sys; d=json.load(sys.stdin); print(f\"measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}\")")
ffmpeg -v error -y -i build/video.mp4 -i build/sfx.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11:${MEASURED}:linear=true,aresample=48000" -c:a aac -b:a 192k \
  -movflags +faststart -shortest build/miko_demo_opus.mp4
echo "-> build/miko_demo_opus.mp4"
