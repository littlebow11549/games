// A private, portable contact sheet. Only game captures, no reference video pixels.
const fs=require('node:fs'), assert=require('node:assert/strict');
const [base,test,dest,label='R5.2',width='390']=process.argv.slice(2);
const names={
  dunes:'沙丘',grove:'緋林',dive:'台北・信義',cascade:'雲瀑',frost:'雪山',canyon:'赤岩峽谷',
  shore:'海岸',isles:'列島',high:'台北・高空',river:'台北・河岸',tokyo:'東京',shanghai:'上海',hollywood:'好萊塢'
};
const input=dir=>JSON.parse(fs.readFileSync(dir+'/flights-'+width+'-third.json','utf8'));
const before=input(base), after=input(test);
const page=`<!DOCTYPE html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>天際行者　同航線對照</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;background:#0b111b;color:#f4f7fa;font:16px/1.5 system-ui,sans-serif;max-width:${+width<600?860:1740}px}
header{padding:28px 14px 10px}header b{letter-spacing:.18em;color:#ff9265;font-size:13px}h1{font-size:clamp(23px,4vw,35px);margin:3px 0 5px}
p{margin:0;font-size:14px;color:#aec1d6}nav{padding:9px;display:flex;flex-wrap:wrap;gap:5px}a{display:inline-block;padding:7px 11px;color:#fff;text-decoration:none;border-radius:4px;background:#162335}
section{margin:26px 0 50px;padding:0 8px;scroll-margin:10px}section a{float:right;font-size:13px;margin-top:2px}
h2{margin:6px 3px;font-size:21px}figure{margin:8px 0 0}article{display:grid;grid-template-columns:1fr 1fr;gap:6px}
figcaption{font-weight:bold;padding:3px;color:#bbcbda;font-size:14px}figure+figure figcaption{color:#ffab7d}
img{display:block;width:100%;height:auto}footer{margin:0 8px 24px;color:#aab9c9;font-size:13px}
@media(max-width:580px){section{padding:0 4px}article{gap:4px}}
</style>
<header id="top"><b>SKYBOUND RIDERS</b><h1>天際行者　同航線對照</h1>
<p>兩版都從同一起點以相同角色、視角和油門飛行 ${before[0].time} 秒。下方是瀏覽器直接擷取的遊戲畫面，可用雙指放大。</p></header>
<nav>${Object.keys(names).map(k=>`<a href="#${k}">${names[k]}</a>`).join('')}</nav>
${Object.entries(names).map(([k,name])=>{
  const a=before.find(r=>r.key===k),b=after.find(r=>r.key===k);
  for(const x of ['map','id','view','quality','time','departure','mode','zone','x','y','z','yaw','speed','alt'])assert.equal(a[x],b[x],k+' '+x);
  const panel=(dir,text)=>{
    const file=fs.readFileSync(dir+'/fly-'+width+'-'+k+'-third.png');
    const w=file.readUInt32BE(16),h=file.readUInt32BE(20);
    return `<figure><figcaption>${text}</figcaption><img loading="lazy" width="${w}" height="${h}" alt="${name} ${text}" src="data:image/png;base64,${file.toString('base64')}"></figure>`;
  };
  return `<section id="${k}"><a href="#top">回到目錄 ↑</a><h2>${name}</h2><article>${panel(base,'R5.1')+panel(test,label)}</article></section>`;
}).join('')}
<footer>第三人稱，低畫質，固定物理步進。軟體 WebGL 截圖可檢查構圖與細節，手機上的幀率要另外量測。台北街廓資料 © OpenStreetMap contributors，ODbL。</footer>
</html>`;
fs.writeFileSync(dest,page);
console.log(dest,Object.keys(names).length,'routes');
