#!/bin/bash
set -eu
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
titles=(站前廣場 貨櫃港 風車園 輸送帶坡道 觀測迴廊 倒映之城)
for i in 1 2 3 4 5 6;do
 id="$i-1"; title="${titles[$((i-1))]}"
 frame="[0:v]pad=402:844:0:0:0x09121F[x];[x][1:v]hstack,pad=832:950:20:86:0x09121F,drawbox=x=20:y=78:w=390:h=3:c=0x8796AD:t=fill,drawbox=x=422:y=78:w=390:h=3:c=0x56EEE2:t=fill,drawtext=fontfile=$font:text='$id   $title    /    場景定點觀察':fontsize=22:fontcolor=0xF6F7FA:x=20:y=9,drawtext=fontfile=$font:text='原場景':fontsize=20:fontcolor=0xB2C2D5:x=20:y=45,drawtext=fontfile=$font:text='建築與材質試玩版':fontsize=20:fontcolor=0x69FFEA:x=422:y=45"
 ffmpeg -y -loglevel error -i "old-$id.png" -i "new-$id.png" -filter_complex "$frame" -frames:v 1 -lossless 1 "r37-field-$id.webp"
done
node - <<'NODE'
const fs=require('fs'),assert=require('node:assert');
let result=[];
for(let i=1;i<=6;i++){
 const id=i+'-1',a=require('./old-'+id+'.json'),b=require('./new-'+id+'.json');
 assert.deepStrictEqual(a.pos,b.pos);assert.equal(a.bad+b.bad+a.errors.length+b.errors.length,0);
 result.push({id,room:a.r,pos:a.pos,actor:[a.x,a.z],before:[a.calls,a.tris],after:[b.calls,b.tris],reliefDraws:b.info.filter(m=>m[4]).length,pierDraws:b.info.filter(m=>m[0].startsWith('Pier_')).map(m=>({count:m[3],faces:m[2]/3}))});
}
fs.writeFileSync('field.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
NODE
