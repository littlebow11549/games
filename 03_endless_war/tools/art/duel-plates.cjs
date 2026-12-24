// Original vector constructions. No baked-in copy; stage.js supplies live labels.
// Render at 2x. Individual masters plus one lossless runtime sheet per usage group.
const sharp = require('sharp'), fs = require('node:fs'), path = require('node:path');
process.chdir(path.join(__dirname,'../..'));
const digest=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const record={source:'tools/art/duel-plates.cjs', status:'review', consumer:'css/duel.css', format:'RGBA PNG', scale:2, layout:'one row, left to right, no gutter, centered, no baked labels', sheets:[]};
const dest='assets/source/pic/ui/ar040_v2/endless_war_ui_', rt='assets/runtime/pic/ui/v2/';
const grad=(name,colors)=>'<linearGradient id="'+name+'" x2="0%" y2="100%">'+colors.split(' ').map((c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>';
const metal=grad('brass','fff5c5 f1b558 8a3f18 ffe696 b55a21')+grad('gem','ffffed 97fff1 1db3b6 094461');
const star=(x,y,s)=>`<path transform="translate(${x} ${y})scale(${s})" fill="#fffbe0" d="M0 -14 2 -2 10 0 2 2 0 14 -2 2 -10 0 -2 -2Z"/>`;
const pair=(w,art)=>art+`<g transform="translate(${w} 0)scale(-1 1)">${art}</g>`;
const wing=`<path d="M48 35Q31 31 2 17L10 29 22 36 11 33 17 42 31 47 20 45 26 53 41 59 48 56" fill="url(#brass)" stroke="#432316" stroke-width="1.4"/>
<path d="M5 20Q20 30 43 36L46 40 12 28ZM16 37 38 43 44 49 21 42ZM24 47 41 52 44 56Z" fill="#fff2a1"/>`;
const palettes=['fff4a2 f8bc46 923314 ffaf21','e4ffff 83fff0 116270 29c7c1','dff7ff 91c9ff 37429d 988fff','fff4d8 d4895b 692a24 d66338'];
function badge(i){
 const ring=(r,fill,stroke,w)=>`<circle cx="48" cy="46" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
 return grad('ore',palettes[i])+pair(96,`<path d="M28 60L18 90 31 83 38 93 47 62Z" fill="#702920" stroke="#ffcd75"/><path d="M31 65 22 85 33 76 40 65" fill="#ca5935"/>`)+
 `<path fill="url(#ore)" stroke="#562718" d="M48 1 58 15 80 12 78 31 95 46 80 59 79 77 61 76 48 88 34 76 17 77 16 59 1 46 18 31 16 12 38 15Z"/>`+
 ring(35,'#0a1920','url(#ore)',4)+ring(31,'#132534','url(#brass)',1.6)+ring(27,'#081723','url(#ore)',1)+
 Array.from({length:12},(_,k)=>`<path transform="rotate(${30*k} 48 46)" d="M41 16 49 11 56 16 49 14Z" fill="url(#ore)"/>`).join('')+
 pair(96,'<g transform="translate(0 10)scale(.59 .88)">'+wing+'</g>')+star(69,21,.7)+star(23,66,.38);
}
function strike(i,cpu){
 if(cpu) return [0,1,2].slice(0,i+1).map((k)=>`<g transform="translate(${20*k-17} ${8*k-10})"><path fill="#5a0d13" stroke="#fa3e1f" stroke-width="3" d="M126 19Q72 54 54 88L64 81Q40 121 38 160L56 125 55 134Q70 82 126 19Z"/><path fill="#ff8d3a" d="M126 19Q60 74 47 137L62 100 59 113Q72 77 126 19Z"/><path fill="#fff6bd" d="M115 31Q79 65 62 100Q91 58 115 31"/></g>`).join('');
 return Array.from({length:16},(_,n)=>`<g transform="rotate(${n*22.5+i*6} 85 85)"><path fill="${n%2?'#48f0ef':'#fff9ba'}" d="M82 ${58-i*11}l3 -${n%3?22:35} 3 18 -3 18Z"/></g>`).join('')+star(85,85,3.5-i);
}
function collar(i){
 const n=[8,4,3][i];
 return Array.from({length:n},(_,k)=>`<g transform="rotate(${k*360/n+(i===1?45:0)} 85 85)"><path fill="url(#brass)" stroke="#5f3017" stroke-width="1.4" d="M65 8 78 8 85 0 92 8 105 8 98 13 92 13 85 20 78 13 72 13Z"/><path fill="url(#gem)" stroke="#51321b" d="M79 10 85 4 91 10 85 16Z"/></g>`).join('');
}
const plate=pair(360,`<path fill="#081823" fill-opacity=".9" stroke="url(#brass)" d="M181 9H53L42 20H13L26 34 7 45 26 56 13 70H42L53 81H181"/>
<path fill="url(#brass)" d="M151 9H51L41 19H1L23 31 10 21H44L54 12ZM37 30 49 45 37 60 40 45Z M19 65 47 65 57 76H139L55 79 44 68H10Z"/>
<path fill="none" stroke="#cf964b" d="M61 17H49V29H58V22H54V25M61 72H49V60H58V67H54V64"/><path fill="url(#gem)" d="M20 45 31 34 39 45 31 56Z"/>`)+star(31,45,.66)+star(329,45,.66);
const crest=pair(260,`<g transform="translate(0 0)scale(1.65 1.65)">${wing}</g>`)+
 `<path d="M31 39L109 41 130 9 151 41 229 39 240 57 217 84 150 84 130 111 110 84 43 84 20 57Z" fill="#083235" stroke="url(#brass)" stroke-width="3"/>
 <path fill="url(#gem)" d="M45 46H115L130 25 145 46H215L148 49 130 34 112 49ZM49 76H113L130 91 147 76H211L150 80 130 100 110 80Z"/>`+star(130,27,.84);
async function row(name,keys,w,h,draw){
 const images=[];
 for(const [i,key] of keys.entries()){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${2*w}" height="${2*h}" viewBox="0 0 ${w} ${h}"><defs>${metal}</defs>${draw(i)}</svg>`;
  const input=await sharp(Buffer.from(svg)).png({compressionLevel:9}).toBuffer();
  fs.writeFileSync(dest+key+'.png',input);images.push({input,top:0,left:i*w*2});
 }
 const file=rt+name+'.png';
 const stride=2*w*4, bytes=Buffer.alloc(2*h*stride*keys.length);
 for(const {input,left} of images){
  const rgba=await sharp(input).raw().toBuffer();
  for(let y=0;y<2*h;y++) rgba.copy(bytes,y*stride*keys.length+left*4,y*stride,(y+1)*stride);
 }
 await sharp(bytes,{raw:{width:2*w*keys.length,height:2*h,channels:4}}).png({compressionLevel:9}).toFile(file);
 record.sheets.push({file,sha256:digest(file),columns:images.length,cell:[2*w,2*h],
   slots:keys.map((key,i)=>{const file=dest+key+'.png';return {key,file,x:i*w*2,sha256:digest(file)};})});
 for(const {input,left} of images){
  const rect={left,top:0,width:2*w,height:2*h};
  const pixels=await sharp(file).extract(rect).raw().toBuffer();
  if(!pixels.equals(await sharp(input).raw().toBuffer())) throw Error('RGBA mismatch '+name);
 }
}
(async()=>{
 const hud=[
  '<path fill="url(#brass)" d="M2 3H8L12 1 17 3 22 1V20L17 22 12 20 7 23 2 21Z"/><path fill="#072132" d="M4 5 8 6V20L4 19ZM10 5 13 4 16 5V19L13 18 10 19ZM18 5 20 4V18L18 19Z"/><path fill="url(#gem)" d="M12 4 18 10 12 19 6 10Z"/><circle cx="12" cy="10" r="2" fill="#fff"/>',
  '<path fill="url(#brass)" d="M12 0 22 9 20 18 12 24 4 18 2 9Z"/><path fill="#0a2532" d="M12 3 20 10 18 17 12 21 6 17 4 10Z"/><path fill="#ffebad" d="M10 7H14L13 14H11ZM10 15H14V18H10Z"/>',
  '<circle cx="12" cy="12" r="8" fill="none" stroke="url(#brass)" stroke-width="2"/><path fill="#ffce7b" d="M11 0H13V6H11ZM11 18H13V24H11ZM0 11H6V13H0ZM18 11H24V13H18Z"/><path fill="url(#gem)" d="M12 6 17 12 12 18 7 12Z"/>'
 ];
 await row('duel_hud',['hud_room','hud_notice','hud_goal'],24,24,i=>hud[i]);
 await row('duel_ranks',['s','a','b','c'].map(x=>'result_badge_'+x),96,96,badge);
 await row('duel_rims',['l','m','s'].map(x=>'kaiju_target_rim_'+x),170,170,collar);
 for(const [name,cpu] of [['target_hit',false],['cpu_claw',true]])
  await row('duel_'+name,[1,2,3].map(x=>'kaiju_'+name+'_'+x),170,170,i=>strike(i,cpu));
 await row('duel_round',['kaiju_round_plate'],360,90,()=>plate);
 await row('duel_perfect',['kaiju_perfect_stamp'],260,120,()=>crest);
 fs.writeFileSync('assets/records/ar040_duel.json',JSON.stringify(record,null,2)+'\n');
})()
