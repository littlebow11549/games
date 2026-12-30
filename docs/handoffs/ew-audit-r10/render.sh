#!/usr/bin/env bash
set -eu
# Run in the capture directory with ffmpeg and Noto Sans CJK installed.
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
ids=(2-1 2-2 3-1 3-2 4-1 4-2 5-1 5-2 6-1)
titles=('貨櫃港・卸貨區    /    月璃' '九首之井    /    海瀾' '廢棄風車園    /    沈霆' '雷鼓大廳    /    沈霆' '輸送帶坡道    /    白芷' '大坩堝    /    石破' '觀測迴廊    /    月璃' '山海核・燭龍    /    衛焰' '鏡淵之底・封鏡古鐘    /    白芷')
mkdir -p clips
if [ "${1:-}" = duos ];then
  test -s duos/467.png
  ffmpeg -y -v error -threads 1 -framerate 30 -i duos/%03d.png -frames:v 468 -c:v libx264 -crf 18 -threads 2 -preset fast -pix_fmt yuv420p -movflags +faststart -an r36-team.mp4
  exit
fi
for i in "${!ids[@]}";do
  id=${ids[$i]}
  if test -n "${1:-}" && test "$1" != "$id";then continue;fi
  test -s "base$id/steps.json" && test -s "new$id/steps.json" || exit 2
  title="$id    ${titles[$i]}"
  frame="[0:v]pad=402:844:0:0:0x09121F[x];[x][1:v]hstack,pad=832:968:20:104:0x09121F,drawbox=x=20:y=96:w=390:h=3:c=0x8796AD:t=fill,drawbox=x=422:y=96:w=390:h=3:c=0x56EEE2:t=fill,drawtext=fontfile=$font:text='$title':fontsize=24:fontcolor=0xF6F7FA:x=20:y=17,drawtext=fontfile=$font:text='原版':fontsize=22:fontcolor=0xB2C2D5:x=20:y=60,drawtext=fontfile=$font:text='戰鬥試玩版':fontsize=22:fontcolor=0x69FFEA:x=422:y=60,drawtext=fontfile=$font:text='0$((i+1))  /  09':fontsize=18:fontcolor=0x93ADC5:x=w-tw-23:y=21"
  ffmpeg -y -v error -threads 1 -framerate 20 -i "base$id/%03d.png" -threads 1 -framerate 20 -i "new$id/%03d.png" -filter_complex_threads 1 -filter_complex "$frame" -frames:v 48 -an -pix_fmt yuv420p -c:v libx264 -threads 2 -preset medium -crf 25 "clips/$id.mp4"
done
if test -z "${1:-}";then
  printf 'file clips/%s.mp4\n' "${ids[@]}" >segments.txt
  ffmpeg -v error -y -f concat -i segments.txt -an -c copy -movflags +faststart r36-stages.mp4
fi
