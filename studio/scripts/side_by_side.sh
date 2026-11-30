#!/usr/bin/env bash
# Reference (left, time-scaled to our length so sections line up) vs ours (right), with our audio.
set -euo pipefail
REF="$1"; OURS="$2"; OUT="$3"
FONT=/usr/share/fonts/opentype/inter/Inter-Regular.otf
RD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$REF")
OD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OURS")
K=$(python3 -c "print($OD/$RD)")
ffmpeg -v error -y -i "$REF" -i "$OURS" -filter_complex \
 "[0:v]setpts=PTS*$K,fps=30,scale=576:1024,setsar=1,drawtext=fontfile=$FONT:text='REFERENCE (x$(python3 -c "print(round($RD/$OD,2))") speed)':x=12:y=12:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=6[a];\
  [1:v]scale=576:1024,setsar=1,drawtext=fontfile=$FONT:text='OURS':x=12:y=12:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=6[b];\
  [a][b]hstack=inputs=2[v]" -map "[v]" -map 1:a -c:v libx264 -crf 22 -preset veryfast -c:a aac -b:a 160k -t "$OD" "$OUT"
echo "wrote $OUT"
