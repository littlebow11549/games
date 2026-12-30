const {ink,white,grad:G,group,move,rotate,mirror,path:p,line:l,oval:o,glow,flare}=require('./metal.cjs');
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const round=(r,paint,border='none',w=0)=>o(256,256,r,r,paint,border,w);
function disc(c,art,angle=0){
  const [night,shade,base,light,ice]=c;
  // Unequal facets on the inside of the glass lens. Short sectors are
  // deliberately grouped behind the focal point instead of a uniform sunburst.
  const rays=repeat(39,i=>{
    const a=i*137.5+angle,start=95+(i*43)%126,w=4+(i*23)%49;
    return rotate(a,p('M256 '+(256-start)+'L'+(256-w)+' 8H'+(256+w*.32)+'Z',i%4?base:ice,'none',0,.04+.07*(i%3)));
  });
  const sparks=repeat(42,i=>{
    const x=(i*71)%398+57,y=(i*129+43)%404+54,r=1+(i*11%5)*.62;
    return o(x,y,r,r,i%3?light:white,'none',0,.35+i%4*.14);
  });
  const glass=round(236,G('well'))+glow(242,226,263,201,.53)+rays+sparks+round(237,G('lens'));
  const edges=round(248,ink)+round(241,G('ring'),G('edge'),5)+round(234,night,ink,6);
  const lip=round(231,'none',G('ring'),4)+
    l('M74 103A237 237 0 0 1 324 28',white,2.9,.82)+
    l('M411 428A233 233 0 0 1 232 487',light,2.1,.85);
  return edges+'<g clip-path="url(#disc)">'+glass+art+'</g>'+lip;
}
function gem(x,y,w,h,c){
  return move(x,y,group('scale('+w/100+' '+h/100+')',
    p('M0 -100L84 -22L70 43L0 100L-70 43L-84 -22Z',G('iris'),ink,12)+
    p('M0 -100L84 -22L33 -16L-28 -12L-84 -22Z',white)+
    p('M0 -100L33 -16L84 -22Z',c[2])+
    p('M-84 -22L-28 -12L0 100L-70 43Z',c[3])+
    p('M33 -16L84 -22L70 43L0 100Z',c[1])+
    p('M-28 -12L33 -16L21 31L-18 40Z',c[4])+
    l('M0 -100L84 -22L70 43L0 100L-70 43L-84 -22Z',c[4],7)));
}
function blade(c){
  const steel='M256 26L299 120L288 327L256 357L224 327L213 120Z';
  const hilt='M256 267L294 306Q334 316 373 261Q369 339 303 348L256 376L209 348Q143 339 139 261Q178 316 218 306Z';
  const handle=p('M230 332H282L271 422L283 442L256 472L229 442L241 422Z',G('gold'),ink,9)+
    p('M236 354H276L268 424H244Z',G('crystal'),ink,5)+
    repeat(4,i=>move(0,i*14,l('M240 361L271 371',c[0],6)+l('M240 360L271 370',c[3],2)))+
    gem(256,443,20,21,c);
  const sword=glow(256,158,139,300,.94)+
    p(steel,G('face'),c[0],9)+
    p('M256 26L213 120L224 327L240 300L230 117Z',G('silver'))+
    p('M256 26L256 329L286 321L299 120Z',G('fold'))+
    p('M256 26L285 126L278 290L288 327L299 120Z',G('flare'))+
    p('M256 36L246 134L256 292L266 134Z',white)+
    l(steel,c[4],5)+l('M256 147L239 180L256 221L273 180Z',c[4],4)+
    p('M256 210L283 271L256 307L229 271Z',G('crystal'),c[4],3)+
    handle+
    p(hilt,G('gold'),ink,9)+p(hilt,'none','#fff0ba',3)+
    mirror(p('M139 261Q183 324 226 303L256 276L234 336Q163 333 139 261Z',G('amber'))+
      l('M147 286Q180 331 220 318L250 285','#fffcca',5)+
      p('M139 261Q155 324 213 332L211 345Q149 333 139 261Z','#fff1b6'))+
    gem(256,325,39,43,c)+flare(243,310,26,10);
  const arc='M84 358C19 152 222 16 402 110C248 58 93 192 84 358Z';
  const slash='M130 385C324 426 477 222 435 120C523 273 363 497 130 385Z';
  return disc(c,p(arc,G('face'))+rotate(-11,p(arc,c[2],'none',0,.55))+
    l('M66 299Q73 90 295 91',c[4],4)+
    rotate(41,repeat(7,i=>move(72+i*58,0,p('M0 419L7 144L10 117Z',c[3],'none',0,.45)))+sword)+
    glow(382,353,177,114,.64)+p(slash,G('face'))+
    l('M134 386C344 435 473 220 436 126',white,7)+
    l('M185 424Q370 488 447 297',c[3],3)+
    flare(392,336,51,20)+flare(343,102,39,-13)+flare(101,220,25,12),41);
}

function angel(c){
  // Each wing is drawn from the outside in, with swept feather tips,
  // a separate vane, and warm contact shading below the coverts.
  function feather(tx,ty,x,y,bend){
    const a=tx+(x-tx)*.28,b=ty+(y-ty)*.69;
    const d='M'+tx+' '+ty+' Q'+a+' '+(b-bend)+' '+x+' '+y+
      ' L'+(x-4)+' '+(y+49)+' Q'+(tx+13)+' '+(ty+125)+' '+tx+' '+ty+'Z';
    return p(d,G('ivory'),'#763536',5)+
      p('M'+tx+' '+ty+' Q'+(tx+32)+' '+(ty+97)+' '+x+' '+(y+26)+
        ' L'+x+' '+(y+48)+' Q'+(tx+19)+' '+(ty+126)+' '+tx+' '+ty+'Z',G('gold'),'none',0,.62)+
      l('M'+tx+' '+ty+' Q'+a+' '+(b-bend)+' '+x+' '+y,white,4.5);
  }
  const wing=feather(139,302,251,337,37)+feather(89,246,241,299,25)+
    feather(58,177,224,255,8)+feather(54,104,222,216,9)+
    p('M71 149C98 227 174 171 229 245L225 303Q172 263 114 272L132 249Q95 248 82 223L112 217Q85 198 71 149Z',G('ivory'),'#c5773b',4)+
    p('M82 190Q144 247 206 220Q144 265 82 190Z',white)+
    p('M107 234Q133 261 213 243Q169 280 107 234Z',G('gold'))+
    l('M112 245Q149 267 205 247','#fffee7',4);
  const sun=glow(256,163,215,172,.95)+
    repeat(16,i=>rotate(i*22.5,p('M250 117L256 '+(i%2?74:38)+'L262 117Z',c[4],'none',0,.79),256,157))+
    o(256,157,60,60,G('iris'),c[3],5)+o(256,157,52,52,G('flare'),white,4)+
    o(256,119,101,31,'none','#93452e',14)+o(256,114,102,33,'none',G('gold'),15)+
    o(256,112,102,33,'none',white,5);
  const heart='M256 164Q276 215 352 212Q354 331 256 423Q158 331 160 212Q236 215 256 164Z';
  return disc(c,sun+mirror(wing)+
    p(heart,G('gold'),'#682541',9)+p(heart,'none',c[4],4)+
    p('M256 194Q280 231 329 233Q320 312 256 381Q192 312 183 233Q232 231 256 194Z',G('amber'),'#fff2ae',4)+
    p('M256 202Q232 236 187 236Q200 320 256 375Z',G('flare'))+
    p('M256 201L269 251L322 269L272 285L256 361L240 285L190 269L243 251Z',white,'#feb441',4)+
    glow(256,269,80,104,.66,'flash')+
    flare(256,269,42)+flare(159,110,41,-15)+flare(334,225,31,4)+flare(285,380,23,-8));
}

function pilot(c){
  function jet(){
    const body='M-82 204L-70 128L-38 89L38 89L70 128L82 204L65 252H-65Z';
    return glow(0,333,150,287,.79)+
      p('M-64 247L-40 451L-28 406L-9 542L12 469L20 505L63 245Z',G('trail'))+
      p(body,G('titanium'),ink,9)+
      p('M-71 124L-43 83L-28 73H26L44 83L71 124L38 114L-34 114Z',G('steel'),ink,5)+
      p('M-49 94L-35 77H34L53 100L20 94Z',G('face'))+
      mirrorJet()+
      p('M-30 118L-25 104H25L30 118L21 155H-21Z',G('silver'),ink,5)+
      l('M-19 124H19M-17 138H17',ink,7)+
      o(0,223,85,90,G('steel'),ink,9)+
      o(0,223,75,78,G('titanium'),white,2)+
      repeat(12,i=>rotate(i*30,p('M-18 151L10 148L4 171L-9 175Z',i%3?G('silver'):G('gold'),ink,3),0,223))+
      o(0,223,56,58,G('iris'),c[0],9)+
      o(0,223,49,51,'none',c[3],7)+
      p('M-46 228L-37 295L-30 289L-14 415L-3 379L12 445L31 298L38 307L46 228Z',G('trail'))+
      p('M-33 231L-16 316L-13 299L1 385L16 291L23 314L33 231Z',G('flare'))+
      o(0,225,34,35,white)+glow(0,223,106,132,.77,'flash')+
      p('M-24 225L0 337L24 225Z',white)+
      flare(-42,179,31,13);
  }
  function mirrorJet(){
    const part=p('M-77 174L-68 116L-37 105L-48 152Z',G('face'),ink,4)+
      p('M-93 210L-94 158L-73 122L-79 189Z',G('gold'),ink,4)+
      l('M-62 126L-43 120',white,4);
    return part+group('scale(-1 1)',part);
  }
  return disc(c,rotate(29,
    repeat(13,i=>move(44+i*35,66+(i*79)%174,p('M0 0L-5 261H4Z',i%4?c[2]:white,'none',0,.58)))+
    move(157,38,group('scale(.89)',jet()))+
    move(338,-7,jet())+
    flare(380,154,33,4)+flare(111,317,25,0)),30);
}
function psy(c){
  const rock=(x,y,s,r)=>move(x,y,group('rotate('+r+') scale('+s+')',
    p('M-48 -20L-25 -49L24 -40L51 -4L22 45L-34 32Z',G('fold'),c[3],5)+
    p('M-48 -20L-25 -49L24 -40L4 -13L-28 -5Z',G('silver'))+
    p('M-48 -20L-28 -5L4 -13L5 22L-34 32Z','#4e387f')+
    p('M4 -13L51 -4L22 45L5 22Z','#150e3f')+
    p('M4 -13L24 -40L51 -4Z','#aa83e9')+
    p('M-34 32L5 22L22 45Z','#bd49ff')+
    l('M-47 -21L-26 -48L24 -40',c[4],5)));
  const band='M27 231C69 77 295 77 359 162C226 103 101 176 27 231Z';
  const swirl='M45 310C48 398 393 358 458 202C453 337 71 482 45 310Z';
  const flow=repeat(5,i=>rotate(72*i,p(band,G('face'))+l('M72 192Q209 75 338 152',c[3],3)));
  const orbit=rotate(-21,o(256,256,230,104,'none',c[3],4)+o(256,256,186,81,'none',white,2));
  const star='M256 141C268 217 279 231 356 256C279 273 268 288 256 371C240 287 230 273 156 256C230 237 240 217 256 141Z';
  return disc(c,flow+orbit+
    glow(256,256,198,177,.98)+round(126,G('iris'),c[2],3)+
    round(97,ink,c[4],9)+round(89,G('well'))+
    repeat(3,i=>rotate(i*120,p('M154 257C173 154 302 199 276 218Q182 197 154 257Z',c[3])))+
    rotate(14,p(star,white,c[3],6)+glow(256,256,109,118,.82,'flash'))+
    p(swirl,G('face'))+l('M45 310C48 398 393 358 458 202',white,5)+
    rock(128,124,.71,-6)+rock(354,132,.39,31)+rock(396,325,.9,15)+
    rock(92,301,.41,-18)+rock(211,414,.47,41)+
    flare(156,95,33,17)+flare(339,353,32)+flare(307,186,24,12),55);
}

function armor(c){
  function finger(x,y,s,angle){
    return move(x,y,group('rotate('+angle+') scale('+s+')',
      p('M-36 20L-25 0H24L37 21V87L24 125H-28L-37 93Z',G('titanium'),ink,8)+
      p('M-36 20L-25 0H24L37 21L29 70L1 87L-30 70Z',G('steel'),ink,4)+
      p('M-35 21L-24 2H23L35 21L19 31H-19Z',G('silver'))+
      p('M-35 21L-19 31L-13 64L-30 71Z',c[3])+
      p('M35 21L19 31L12 64L29 70Z','#405088')+
      p('M-20 31H20L14 62L0 71L-16 62Z',G('silver'))+
      l('M-24 84L0 96L25 84',c[2],9)+l('M-21 83L0 92L21 83',c[4],4)+
      l('M-19 7L16 6',white,6)));
  }
  const arm='M157 301L197 423L317 487L369 387L346 269Z';
  const fist=rotate(-18,
    p(arm,G('titanium'),ink,10)+
    p('M178 331L193 401L266 472L231 383Z',G('steel'))+
    p('M227 366L266 474L344 406L335 314Z',G('face'),ink,8)+
    p('M249 381L265 442L319 393L310 347Z',ink,c[3],5)+
    p('M256 382L268 416L305 373L294 388L290 368Z',white)+
    p('M104 203L123 293L181 362L304 341L367 293L386 175L308 127L164 129Z',G('titanium'),ink,13)+
    p('M134 250L198 315L286 300L343 255L320 323L195 343Z',G('steel'))+
    finger(344,137,.85,7)+finger(278,98,.99,3)+finger(204,85,1.06,-4)+finger(132,104,.97,-9)+
    p('M351 272L298 321L227 344L148 313L123 266L155 214L204 215L230 246L307 225Z',G('titanium'),ink,9)+
    p('M133 267L157 217L220 220L258 247L224 300L172 305Z',G('silver'),ink,6)+
    p('M172 304L225 299L259 247L316 227L352 253L316 306L229 337Z',G('steel'),ink,8)+
    p('M171 301L225 274L258 248L221 299Z',c[2])+
    l('M145 256L161 229L206 229',white,7)+
    l('M244 308L298 281L315 253',ink,13)+l('M244 307L298 280L315 253',c[3],6)+
    flare(182,102,27,10)+flare(356,165,27,6));
  const burst=repeat(11,i=>rotate(i*32.72,p('M245 201L215 61L262 123L269 5L288 198Z',G('face'),'none',0,.8)));
  return disc(c,burst+glow(256,216,272,224,.91)+
    rotate(-25,o(256,246,223,115,'none',white,9)+o(256,242,233,130,'none',c[3],3))+
    fist+flare(95,168,32,12)+flare(396,294,34,-10)+
    l('M69 322L110 355L125 339L140 371L200 400M357 366L400 313L417 329L449 244',c[3],5),21);
}
module.exports={blade,angel,pilot,psy,armor};
