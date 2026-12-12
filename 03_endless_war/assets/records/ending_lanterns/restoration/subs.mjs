import fs from 'node:fs'
const lines=[
[.24,2.32,'衛焰　「畢方，最後一次！」'],
[2.62,4.87,'神焰貫穿逆鏡。帝江四翼盡裂。'],
[5.12,7.46,'帝江　「下回下雪……」'],
[7.47,9.91,'「記得把手套戴上。」'],
[10.18,12.47,'衛焰　「……知道了，院長。」'],
[12.52,14.89,'儵　「借給你們的力量，該還了。」'],
[15.15,17.38,'忽　「我們鑿開的裂縫，」'],
[17.39,19.93,'「這次，由我們親手補上。」'],
[20.12,22.47,'天神收回神力，托起破碎的崑崙核心。'],
[22.52,24.91,'最後一片晶石歸位。'],
[25.13,27.66,'白芷　「兩短，一長……聽見了嗎？」'],
[27.71,29.85,'齒輪咬合。世界又往前走了一秒。']]
const stamp=(t)=>'00:00:'+t.toFixed(3).padStart(6,'0')
fs.writeFileSync('EW-DOT-True/captions.srt',lines.map(([a,b,c],i)=>[i+1,stamp(a).replace('.',',')+' --> '+stamp(b).replace('.',','),c,''].join('\n')).join('\n'))
fs.writeFileSync('restoration.zh-Hant.vtt','WEBVTT\n\n'+lines.map(([a,b,c])=>[stamp(a)+' --> '+stamp(b)+' line:86% position:50% align:center size:94%',c,''].join('\n')).join('\n'))
