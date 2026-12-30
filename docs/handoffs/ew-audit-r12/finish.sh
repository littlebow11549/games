#!/usr/bin/env bash
set -euo pipefail
node "$A/verify.cjs"
test -s play.json
cp play.json "$A/"
bash "$A/encode.sh" 1-1/衛焰/003 1-2/海瀾/003 3-2/沈霆/015 4-2/石破/015 5-2/月璃/015 6-1/白芷/015
bash "$A/sheets.sh"
for v in "$H"/{game,close}.mp4; do
 ffprobe -v error -show_entries stream=width,height,duration,nb_frames "$v"
done
