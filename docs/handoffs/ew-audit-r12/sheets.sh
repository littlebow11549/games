#!/usr/bin/env bash
set -euo pipefail
cd "$H"
export MAGICK_THREAD_LIMIT=1
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
sheet(){
  local title=$1 file=$2 size=$3
  shift 3
  local folder
  folder=$(mktemp -d)
  local -a files=()
  for part;do
    IFS=/ read -r key label <<< "$part"
    local out="$folder/$key.png"
    convert "$key.webp" -resize "$size"x -background '#0d1b2a' -gravity north -splice 0x64 \
      -font "$font" -pointsize 28 -fill '#eff6ff' -annotate +0+11 "$label" \
      -gravity northwest -pointsize 23 -fill '#b4cbe3' -annotate +18+14 'R37' \
      -gravity northeast -fill '#7bf5d7' -annotate +18+14 'R38' "$out"
    files+=("$out")
  done
  montage "${files[@]}" -geometry +4+5 -background '#060d16' -tile 2x "$folder/sheet.png"
  convert "$folder/sheet.png" -background '#060d16' -gravity north -splice 0x108 -font "$font" -pointsize 42 -fill white -annotate +0+19 "無盡之戰　 /　$title　　左 R37　右 R38" -quality 97 "$file.webp"
  rm -r "$folder"
}
for part in face/臉部 left/左手 right/右手; do
 a=${part%/*}
 sheet "${part#*/}近照" "$a-sheet" 1120 "weiyan-$a/衛焰" "shenting-$a/沈霆" "baizhi-$a/白芷" "yueli-$a/月璃" "hailan-$a/海瀾" "shipo-$a/石破"
done
sheet '關卡實錄' play-sheet 780 play-1-1/1-1　衛焰 play-1-2/1-2　海瀾 play-3-2/3-2　沈霆 play-4-2/4-2　石破 play-5-2/5-2　月璃 play-6-1/6-1　白芷
