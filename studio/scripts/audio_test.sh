#!/usr/bin/env bash
# Render audio only and mux onto an existing video for quick audio scoring.
set -e
npx remotion render src/index.ts Main out/audio_test.wav --codec=wav >/dev/null 2>&1
ffmpeg -v error -y -i "$1" -i out/audio_test.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k "$2"
