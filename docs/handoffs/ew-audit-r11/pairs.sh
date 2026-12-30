#!/bin/bash
# Run in the replay folder with output set to the review folder's pairs directory.
set -eu
for path in beasts/*-new.png extra/*-new.png;do
  base=${path%-new.png}
  ffmpeg -nostdin -v error -y -i "$base-base.png" -i "$path" -filter_complex_threads 1 -filter_complex hstack -c:v libwebp -quality 96 "$output/${base##*/}.webp"
done
for i in 0 1 2 3 4 5;do
  ffmpeg -nostdin -v error -y -i "hero/$i-0-1.png" -i "hero/$i-1-1.png" -i "hero/$i-0-0.png" -i "hero/$i-1-0.png" -filter_complex_threads 1 -filter_complex '[0][1]hstack[x];[2][3]hstack[y];[x][y]vstack' -c:v libwebp -quality 96 "$output/hero$i.webp"
done
