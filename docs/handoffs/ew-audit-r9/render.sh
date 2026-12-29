set -eu
# Pass a level (1-1 or 1-2) or 'drum'. The left and right inputs are direct Chromium captures.
level=$1
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
case "$level" in
1-1) title='01   站前廣場    /    火拳連擊   ・   焰羽迴踢';;
1-2) title='02   反應爐中庭    /    朱厭預警   ・   反向閃避';;
drum) title='03   反應爐中庭    /    朱厭戰鼓   ・   內圈安全區';;
esac
frame="[0:v]pad=402:844:0:0:0x09121F[x];[x][1:v]hstack,pad=832:968:20:104:0x09121F,drawbox=x=20:y=96:w=390:h=3:c=0x8796AD:t=fill,drawbox=x=422:y=96:w=390:h=3:c=0x56EEE2:t=fill,drawtext=fontfile=$font:text='$title':fontsize=23:fontcolor=0xF6F7FA:x=20:y=16,drawtext=fontfile=$font:text='原版':fontsize=22:fontcolor=0xB2C2D5:x=20:y=60,drawtext=fontfile=$font:text='戰鬥試玩版':fontsize=22:fontcolor=0x69FFEA:x=422:y=60"
if [ "$level" = drum ]; then
 ffmpeg -v error -y -i base-drum-36.png -i new-drum-36.png -filter_complex "$frame" -frames:v 1 -lossless 1 r35-drum.webp
else
 test -s "new$level/071.png"
 ffmpeg -v error -y -framerate 20 -i "base$level/%03d.png" -framerate 20 -i "new$level/%03d.png" -filter_complex "$frame" -an -pix_fmt yuv420p -c:v libx264 -threads 2 -preset medium -crf 17 -movflags +faststart "$level.mp4"
 for i in $2;do
 ffmpeg -v error -y -i "base$level/$i.png" -i "new$level/$i.png" -filter_complex "$frame" -frames:v 1 -lossless 1 "r35-$level-$i.webp"
 done
fi
# Both side-by-side clips use the same dimensions and sampling rate.
if test -f 1-1.mp4 && test -f 1-2.mp4; then
  printf 'file 1-1.mp4\nfile 1-2.mp4\n' > segments.txt
  ffmpeg -v error -y -f concat -i segments.txt -an -c:v libx264 -preset slow -threads 2 -crf 23 -pix_fmt yuv420p -movflags +faststart r35-battle.mp4
fi
