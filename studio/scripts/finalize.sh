#!/usr/bin/env bash
# Two-pass loudness normalization to the reference's level (-14.4 LUFS, -1 dBTP); video stream copied.
set -euo pipefail
IN="$1"; OUT="$2"; TARGET="${3:--14.4}"
J=$(ffmpeg -hide_banner -i "$IN" -af loudnorm=I=$TARGET:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$IN" -c:v copy -af "loudnorm=I=$TARGET:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 -c:a aac -b:a 192k "$OUT"
echo "wrote $OUT"
