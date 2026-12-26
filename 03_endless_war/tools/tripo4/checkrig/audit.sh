#!/bin/bash
# bash audit.sh /path/to/03_endless_war/assets/runtime/models/tripo4
set -eu
export OPENBLAS_NUM_THREADS=1
models="$(cd "$1" && pwd)"
cd "$(dirname "$0")"
files=("$models"/{kui,pao,di,mini}{,-far}.glb)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
node validate.cjs "${files[@]}" >"$tmp/khronos.jsonl"
for i in 0 2 4 6; do
    python3 check.py "${files[@]:i:2}" >"$tmp/$i.jsonl" &
    pids+=($!)
done
for pid in "${pids[@]}"; do wait "$pid"; done
cat "$tmp"/[0246].jsonl >"$tmp/poses.jsonl"
python3 report.py "$tmp/poses.jsonl" "$tmp/khronos.jsonl"
