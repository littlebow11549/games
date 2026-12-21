#!/usr/bin/env bash
# Source sheets are 1254 square. Exclude four pixels around landscape cells
# to keep neighbouring paint outside the bilinear sampling footprint.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=assets/runtime/pic/expedition-25e
mkdir -p "$dest"
for id in a b c d; do
  src=assets/source/pic/expedition-25e/idle_party_expedition25e-$id.png
  case "$id" in
    a) parts=(dawn-gate star-observatory stone wood);;
    b) parts=(mist-pass broken-ferry copper-mine echo-well);;
    c) parts=(glass-marsh ember-kiln wind-viaduct moon-belfry);;
    d) parts=(sun-pillar prism-pillar port-lantern reeds);;
  esac
  test "$(magick identify -format %wx%h "$src")" = 1254x1254
  margin=4
  if [[ $id = d ]]; then margin=0; fi
  size=$((627-2*margin))
  for i in 0 1 2 3; do
    target="$dest/${parts[i]}.webp"
    box="${size}x$size+$((margin+i%2*627))+$((margin+i/2*627))"
    magick "$src" -crop "$box" +repage -define webp:lossless=true -define webp:exact=true "$target"
    magick compare -metric AE "$src[$box]" "$target" null:
    echo " changed pixels in $target"
  done
done
