#!/bin/bash
set -eu
test -s duos/467.png
# Reset the title strip for consistent margins across capture hosts.
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
ffmpeg -y -v error -threads 1 -framerate 30 -i duos/%03d.png -frames:v 468 -vf "drawbox=x=560:y=1:w=240:h=47:c=0x09121f:t=fill,drawtext=fontfile=$font:text=細節試玩版:fontsize=21:x=675:y=16:fontcolor=0x72f6de" -c:v libx264 -crf 18 -threads 2 -preset fast -pix_fmt yuv420p -movflags +faststart -an r37-team.mp4
