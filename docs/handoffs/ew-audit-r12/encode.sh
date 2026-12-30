#!/usr/bin/env bash
# Run from the capture folder, H points to review/ew-audit/r38.
set -euo pipefail
export MAGICK_THREAD_LIMIT=1
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
ff=(ffmpeg -hide_banner -loglevel error -y -threads 1 -filter_complex_threads 1)
encode=(-map '[final]' -an -pix_fmt yuv420p -c:v libx264 -preset veryfast -crf 16 -threads 2 -movflags +faststart)
if [[ $1 == cast ]]; then
  labels=()
  i=0
  for t in 衛焰 沈霆 白芷 月璃 海瀾 石破; do
    labels+=("drawtext=fontfile=$font:text='$t':fontcolor=white:fontsize=29:x=(w-tw)/2:y=16:enable='between(n,$((i*54)),$((i*54+53)))'")
    i=$((i+1))
  done
  for id in weiyan shenting baizhi yueli hailan shipo; do
    for view in face left right; do
      montage portrait-{base,new}/"$id-$view.webp" -tile 2x1 -geometry +0+0 -quality 97 "$H/$id-$view.webp"
    done
  done
  IFS=,
  "${ff[@]}" -framerate 24 -i portrait-base/%03d.webp -framerate 24 -i portrait-new/%03d.webp -filter_complex "[0:v][1:v]hstack,pad=1120:624:0:64:0x091421,drawtext=fontfile=$font:text='R37    /    原版':fontcolor=0xc4d4e9:fontsize=23:x=22:y=20,drawtext=fontfile=$font:text='R38    /    精細試玩':fontcolor=0x78eddf:fontsize=23:x=w-tw-22:y=20,${labels[*]}[final]" "${encode[@]}" "$H/close.mp4"
else
  # Keep the web video below the upload limit. Same frames, cadence and output resolution.
  encode=(-map "[final]" -an -pix_fmt yuv420p -c:v libx264 -preset medium -crf 22 -threads 2 -movflags +faststart)
  : > clips.txt
  for seg in "$@"; do
    IFS=/ read -r level who frame <<< "$seg"
    "${ff[@]}" -framerate 20 -i "base$level/%03d.png" -framerate 20 -i "new$level/%03d.png" -filter_complex "[0:v][1:v]hstack,pad=780:904:0:60:0x091421,drawtext=fontfile=$font:text='R37    /    原版':fontcolor=0xc4d4e9:fontsize=21:x=16:y=18,drawtext=fontfile=$font:text='$level    $who':fontcolor=white:fontsize=24:x=(w-tw)/2:y=16,drawtext=fontfile=$font:text='R38    /    精細試玩':fontcolor=0x78eddf:fontsize=21:x=w-tw-16:y=18[final]" "${encode[@]}" "$level.mp4"
    echo "file '$level.mp4'" >>clips.txt
    montage {base,new}"$level/$frame.png" -tile 2x1 -geometry +0+0 -quality 98 "$H/play-$level.webp"
  done
  "${ff[@]}" -f concat -safe 0 -i clips.txt -c copy -movflags +faststart "$H/game.mp4"
fi
