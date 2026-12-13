#!/usr/bin/env bash
# 在遊戲目錄執行。只用既有無台詞換氣母檔，依受擊者各做兩種長短及音高。
set -euo pipefail
take() {
  local id="hero_breath_v$1"
  local master="assets/source/sfx/endless_war_$id.wav"
  local runtime="assets/runtime/audio/sfx/$id.mp3"
  ffmpeg -v error -y -i "assets/source/sfx/endless_war_story_breath_$2.wav" \
    -af "atrim=start=$3,asetpts=PTS-STARTPTS,asetrate=$4,aresample=44100,highpass=f=170,lowpass=f=9200,afade=t=in:d=0.004,areverse,afade=t=in:d=0.045,areverse,volume=6dB,alimiter=limit=0.68:level=0:latency=1,apad=whole_dur=0.41,loudnorm=I=-14:TP=-1.9:LRA=6,aresample=44100" \
    -ac 1 -ar 44100 -c:a pcm_s16le "$master"
  ffmpeg -v error -y -i "$master" -codec:a libmp3lame -b:a 96k "$runtime"
}
take 01 m 0 25800
take 02 m 0.058 24700
take 03 m 0 22700
take 04 m 0.076 22000
take 05 f 0 25300
take 06 f 0.083 26800
