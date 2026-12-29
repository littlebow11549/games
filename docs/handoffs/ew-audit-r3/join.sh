set -eu
W=$(cd "$(dirname "$0")" && pwd);G="$W/../../../03_endless_war";D="$W";cd "$W";mkdir -p qa
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
: > list
i=0
for h in weiyan shenting baizhi yueli hailan shipo;do
  i=$((i+1))
  name=$(node -p "require('$G/data/combat/heroes.json').heroes.find(x=>x.id==='$h').nameZh")
  ffmpeg -loglevel error -y -i play/$h-current.mp4 -i play/$h-candidate.mp4 -filter_complex "[0:v]crop=244:218:74:232,scale=488:436:flags=lanczos[a];[1:v]crop=244:218:74:232,scale=488:436:flags=lanczos[b];[a][b]hstack,pad=976:572:0:77:color=0x0b1523,drawbox=x=487:y=77:w=2:h=436:c=0x0b1523:t=fill,drawtext=fontfile=$font:text='0$i / 06    $name':fontsize=26:x=23:y=26:fontcolor=0xffcd7e,drawtext=fontfile=$font:text='原版':fontsize=22:x=408:y=29:fontcolor=0xb6cade,drawtext=fontfile=$font:text='動作與蒙皮修正':fontsize=22:x=515:y=29:fontcolor=0x7af4db,drawtext=fontfile=$font:text='無盡之戰    1-1  中央車站       /       同一組操作・畫面中央放大 2 倍       /       12 fps':fontsize=18:x=22:y=532:fontcolor=0xb6cade,setsar=1" -threads 3 -an -pix_fmt yuv420p -c:v libx264 -crf 16 qa/scene-$i.mp4
  echo "file qa/scene-$i.mp4" >> list
done
ffmpeg -y -loglevel error -f concat -safe 0 -i list -c copy -movflags +faststart "$D/EW-Game-R3.mp4"
