#!/usr/bin/env bash
set -euo pipefail
EGL_PLATFORM=surfaceless LP_NUM_THREADS=1 node "$(dirname "$0")/npc.cjs"
for who in miner yanlie guard; do
  montage "anatomy/$who-"{base,new}"-0.webp" "anatomy/$who-"{base,new}"-1.webp" -tile 2x2 -geometry +0+0 -quality 97 "anatomy/npc-$who.webp"
done
