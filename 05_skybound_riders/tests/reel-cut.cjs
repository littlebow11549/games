// Build comparisons with both games running at 1× and no interpolated
// frames. Needs ffmpeg/ffprobe, @napi-rs/canvas + local OTFs (Noto Sans CJK
// TC, Bold + Regular) under $SR_WORK/font. Game files stay untouched.
// SR_WORK=... node tests/reel-cut.cjs water [cities nature solo riders]
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync:run}=require('node:child_process');
const work=path.resolve(process.env.SR_WORK||'film'),fp=path.join(work,'cut');
fs.mkdirSync(fp,{recursive:true});
for(const name of ['Bold','Regular'])assert(GlobalFonts.registerFromPath(work+'/font/'+name+'.otf',name));
const dossier={
 boost:['00','衝刺光效',['kick']],
 close:['06','貼地飛行',['sand','bloom']],
 water:['01','掠水與撞水',['surf','impact','river']],
 cities:['02','四城試飛',['taipei','shanghai','tokyo','hollywood']],
 nature:['03','七區探索',['dunes','grove','cascade','frost','canyon','isles','shore']],
 solo:['04','直式航線',['bridge','bay','tower','pier','city']],
 riders:['05','五人動作',['blade','angel','pilot','psy','armor']]
};
const role={blade:'凌霄劍仙',angel:'曦光聖翼',pilot:'逐風駕駛',psy:'超能力者',armor:'極光戰神'};
const cues={
 kick:['台北上空','兩段衝刺','同一路線與操作。加速、轉彎衝刺、切換第一人稱後再衝刺。'],
 sand:['琥珀沙海','貼地飛行','貼近前方沙丘，觀察引擎捲起的尾塵與地面明暗。'],
 bloom:['緋花森林','低掠花田','從追尾切到第一人稱，觀察陽光、草葉與花叢的變化。'],
 surf:['蔚藍群島','貼水側傾','在同一處由 3.1 公尺起步，轉彎後加速拉起。'],
 impact:['蔚藍群島','俯衝撞水','同一高度俯衝，觀察撞水、減速與回彈。'],
 river:['台北淡水河','穿過忠孝橋','同一段河道。新版起飛高度由 10.85 降至 5.64 公尺。'],
 taipei:['台北','信義區俯衝','從同一位置飛向台北 101，施放御劍破空。'],
 shanghai:['上海','浦東夜航','新版從浦東出發，沿黃浦江飛向東方明珠。'],
 tokyo:['東京','東京鐵塔','新版從東京鐵塔南側起飛，開啟雙渦超頻。'],
 hollywood:['洛杉磯','好萊塢山','新版由真實山脊南側起飛，飛越好萊塢字牌。'],
 dunes:['琥珀沙海','迎風加速','沿著沙丘掠過風紋，穿越岩拱。'],
 grove:['緋花森林','穿林飛行','觀察花叢、樹冠與草葉的遠近變化。'],
 cascade:['雲瀑湖','瀑前拉升','從湖面接近瀑布，順著水霧向上拉起。'],
 frost:['雪嶺','冰峰滑翔','按下俯衝，觀察雪線、岩壁和山谷間的光影。'],
 canyon:['赤岩峽谷','沿壁轉彎','沿谷底加速，觀察岩層與近處落石。'],
 isles:['蔚藍群島','群島側傾','向海灣下降，側傾並在岸邊拉起。'],
 shore:['翡翠海岸','海灣下降','向海岸俯衝，觀察深淺水色與岸邊浪花。'],
 blade:['凌霄劍仙','御劍破空','看雙腳與劍身的接觸，以及頭髮和衣襬的回擺。'],
 angel:['曦光聖翼','曦光守護','看翼根、羽尖和長髮如何跟隨傾身。'],
 pilot:['逐風駕駛','雙渦超頻','看雙手握把、腳踏與收油時的重心變化。'],
 psy:['超能力者','念力引潮','看轉向後的肩肘、掌心和念力光暈。'],
 armor:['極光戰神','極光震盪','看收招時的雙臂、手掌和腳底噴口。']
};
const locations={bridge:'上海・南浦大橋',bay:'東京・彩虹大橋',tower:'東京晴空塔',pier:'聖塔莫尼卡碼頭',city:'洛杉磯市區'};
const read=file=>JSON.parse(fs.readFileSync(file));
const media=file=>JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,nb_frames,duration,channels,sample_rate','-of','json',file]));
function encode(args){run('ffmpeg',['-hide_banner','-nostdin','-loglevel','error','-filter_complex_threads','1','-y',...args],{stdio:'inherit'});}
const gradient=(c,x,y,x1,y1,colors)=>{
 const g=c.createLinearGradient(x,y,x1,y1);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
};
function panel(category,clip,index,actor,height){
 const [num,title,list]=dossier[category],[place,what,footer]=cues[clip];
 const w=1040,h=height+292;
 const canvas=createCanvas(w,h),c=canvas.getContext('2d');
 const white='#f3faff',aqua='#7ae7ee',faded='#a3bcd3',gold='#ffd28d';
 const text=(s,x,y,size,fill,weight='Bold',align='left',max=w)=>{
   c.fillStyle=fill;c.textAlign=align;c.font=`${size}px "${weight}"`;
   const width=c.measureText(s).width;
   if(width>max)throw Error([clip,s,width,max].join(' '));
   c.fillText(s,x,y);
 };
 c.fillStyle=gradient(c,0,0,w,h,['#142b45','#091725','#0b1725']);c.fillRect(0,0,w,h);
 c.fillStyle=gradient(c,0,0,w,0,['#48bebd','#85ecff','#ffc26e']);c.fillRect(0,0,w,5);
 c.save();c.translate(28,22);c.fillStyle=aqua;
 c.beginPath();c.moveTo(0,22);c.lineTo(19,0);c.lineTo(39,22);c.lineTo(19,14);c.fill();
 c.restore();
 text('天際行者',83,45,25,white);
 text('SKYBOUND RIDERS',202,44,21,'#9fbacf');
 text(`${num}   /   ${title}     ${index+1}  /  ${list.length}`,1012,45,24,aqua,'Bold','right');
 text(place,28,104,43,white);
 const left=48+c.measureText(place).width;
 text('／  '+what,left,101,36,aqua,'Bold','left',610);
 if(category!=='riders')text(role[actor],1012,100,29,'#dfe9f2','Bold','right');
 const y=166;
 const labels=category==='boost'?[[28,'細線',faded,'原方案'],[532,'疊加光效',gold,'新方案']]:
    [[28,'R5.2',faded,'更新前'],[532,'R5.4',gold,'更新後']];
 for(const [x,t,color,label] of labels){
   c.fillStyle='#ffffff20';c.fillRect(x-1,y-1,482,height+2);
   text(label,x,149,24,color);
   text(t,x+90,149,24,color);
   const d=category==='boost'?206:168;c.fillStyle=color;c.fillRect(x+d,140,480-d,2);
 }
 const base=height+y+51;
 text(footer,28,base,30,white,'Bold','left',990);
 const method=category==='riders'?'AR-122 角色測試  ·  相同輸入與鏡頭  ·  WebGL 逐幀擷取  ·  60 格／秒':
   'Chromium 直式觸控模擬  ·  遊戲逐幀擷取  ·  30 格／秒  ·  新版原音';
 text(method,28,base+46,24,faded,'Regular','left',984);
 fs.writeFileSync(fp+'/'+clip+'.png',canvas.toBuffer('image/png'));
 return [w,h,y];
}
const crf=['-c:v','libx264','-threads','2','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart'];
function cut(category,clip){
 const [,,list]=dossier[category],isPair=category!=='solo',model=category==='riders';
 const get=(side,name)=>work+'/'+(model?'actors/':'')+(category==='boost'&&side==='before'?'old-effect':side)+'/'+clip+'/'+name;
 const meta=side=>read(get(side,'flight.json')),a=meta('after');
 const {width,height,n,fps,options:{id}}=a;
 assert.equal(a.version,'0.5.4');assert.equal(a.rows.length,n);
 if(isPair){
   const b=meta('before');assert.equal(b.version,category==='boost'?'0.5.4':'0.5.2');
   for(const k of ['key','width','height','n','fps','seed','actor','options'])assert.deepEqual(a[k],b[k],clip+' '+k);
   for(let i=0;i<n;i++)for(const k of ['intent','cast','flip','view'])assert.deepEqual(a.rows[i][k],b.rows[i][k],clip+' '+i+' '+k);
   if(['surf','impact','taipei','kick','sand','bloom'].includes(clip))assert.deepEqual(a.initial,b.initial);
 }
 const args=[];
 for(const side of isPair?['before','after']:['after']){
   const f=get(side,'capture.mp4'),m=media(f).streams[0];
   assert.equal(+m.nb_frames,n);assert.equal(m.width,width);assert.equal(m.height,height);
   assert.equal(m.avg_frame_rate,fps+'/1');assert.equal(width,480);
   args.push('-threads','1','-i',f);
 }
 const silent=fp+'/'+clip+'.mp4';
 if(isPair){
   const [, ,y]=panel(category,clip,list.indexOf(clip),id,height);
   const filter=`[2:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[bg];[bg][0:v]overlay=x=28:y=${y}:shortest=1[old];[old][1:v]overlay=x=532:y=${y}:shortest=1[out]`;
   encode([...args,'-loop','1','-framerate',String(fps),'-i',fp+'/'+clip+'.png','-filter_complex',filter,'-map','[out]','-frames:v',String(n),'-an',...crf,silent]);
 }else fs.copyFileSync(get('after','capture.mp4'),silent);
 assert.equal(+media(silent).streams[0].nb_frames,n);
 console.log(clip,n+' frames',Math.round(fs.statSync(silent).size/1024)+' KiB');
}
function combine(category){
 const [num,title,list]=dossier[category],model=category==='riders',solo=category==='solo';
 const batch=fp+'/'+category,product=path.resolve(process.env.SR_DELIVERY||work,`天際行者-R54-${num}${title}.mp4`);
 const chapters=[';FFMETADATA1','title=天際行者 ｜ '+title+' · R5.4','comment='+(model?'實際 AR-122 骨架與裝備，固定測試動作。':'遊戲畫面以 Chromium 觸控模擬逐幀錄製，依遊戲時間播放。軟體繪圖，非實體手機幀率測量。')];
 const files=[],wave=[],rows=[];let total=0,frames=0;
 for(const clip of list){
   const loc=work+'/'+(model?'actors/':'')+'after/'+clip;
   const v=read(loc+'/flight.json'),seconds=v.n/v.fps;
   let description;
   if(!model){
     const pcm=fs.readFileSync(loc+'/game.s16le');
     assert.equal(pcm.length,Math.round(seconds*48000)*4);
     // Ramp only over each editorial cut, leaving flight time intact.
     const fade=2304;
     for(let i=0;i<fade;i++)for(const j of [i,pcm.length/4-1-i])for(const off of [j*4,j*4+2]){
       pcm.writeInt16LE(Math.round(pcm.readInt16LE(off)*i/fade),off);
     }
     wave.push(pcm);description=read(loc+'/audio.json');
   }
   const chapter=solo?locations[clip]:cues[clip].slice(0,2).join(' · ');
   assert.equal(+media(fp+'/'+clip+'.mp4').streams[0].nb_frames,v.n);
   files.push("file '"+clip+".mp4'");
   chapters.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(total*1000),'END='+Math.round((total+seconds)*1000),'title='+chapter);
   rows.push({clip,chapter,start:total,seconds,frames:v.n,quality:v.options.quality,actor:v.actor,first:v.initial,
     hits:v.rows.at(-1).hits,flightMax:Math.max(...v.rows.map(q=>q.speed||0)),audio:description});
   total+=seconds;frames+=v.n;
 }
 fs.writeFileSync(batch+'.txt',files.join('\n')+'\n');
 fs.writeFileSync(batch+'.meta',chapters.join('\n')+'\n');
 const args=['-f','concat','-safe','0','-i',batch+'.txt','-f','ffmetadata','-i',batch+'.meta'];
 if(!model){
   fs.writeFileSync(batch+'.pcm',Buffer.concat(wave));
   args.push('-f','s16le','-ar','48000','-ac','2','-i',batch+'.pcm','-map','0:v:0','-map','2:a:0','-c:a','aac','-b:a','192k');
 }else args.push('-map','0:v:0','-an');
 encode([...args,'-map_metadata','1','-map_chapters','1','-c:v','copy','-movflags','+faststart',product]);
 const stats=media(product),v=stats.streams.find(s=>s.codec_type==='video');
 assert.equal(+v.nb_frames,frames);assert(Math.abs(v.duration-total)<.023);
 if(!model)assert(Math.abs(stats.streams.find(s=>s.codec_type==='audio').duration-total)<.023);
 const bytes=fs.statSync(product).size;
 assert(bytes<95*1024*1024);
 fs.writeFileSync(batch+'.json',JSON.stringify({product:path.basename(product),total,frames,bytes,stats,rows},null,2)+'\n');
 console.log(product,total,frames,bytes);
}
if(require.main===module)for(const k of process.argv.slice(2)){
 const category=Object.keys(dossier).find(q=>dossier[q][2].includes(k));
 if(k in dossier){if(!process.env.SR_JOIN)for(const clip of dossier[k][2])cut(k,clip);combine(k);}
 else if(category)cut(category,k);
 else if(k==='labels'){for(const [key,[,,list]] of Object.entries(dossier))if(key!=='solo')list.forEach((clip,i)=>panel(key,clip,i,'armor',key==='riders'?528:960));}
 else throw Error('Unknown selection '+k);
}
