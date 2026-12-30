// The loose pickup emblems share a dark contact edge and a cut, lit bevel.
// Their silhouettes also guide the matching in-world models.
const {ink,white,grad:G,group,move,mirror,path:p,line:l,oval,glow,flare,colors}=require('./metal.cjs');
function shell(d,c){
  return move(0,10,p(d,c[0],ink,21))+p(d,c[1],ink,15)+p(d,G('face'),G('edge'),8);
}
function turbo(c){
  const body='M256 48L431 168L437 273L256 168L75 273L81 168Z';
  const arrow=shell(body,c)+
    p('M256 48L256 168L437 273L431 168Z',G('fold'))+
    p('M256 48L81 168L75 273L100 181L256 81L414 181L437 273L431 168Z',G('rim'))+
    p('M75 273L256 134L437 273L256 168Z',G('crystal'))+
    p('M256 70L95 183L92 201L256 106L420 201L417 183Z',G('flare'))+
    l('M81 168L256 48L431 168M256 50V160',white,4,.84)+
    l('M75 273L256 168L437 273',c[3],4);
  return move(0,168,arrow)+arrow+glow(256,93,126,64,.52)+flare(252,51,26,12)+flare(102,346,25);
}
function slow(c){
  const d='M181 155H331V259H432L256 451L80 259H181Z';
  const lights=[0,56].map(y=>move(0,y,
    p('M156 59H356L326 92H186Z',c[1],ink,16)+p('M156 59H356L326 92H186Z',G('face'),c[3],4)+
    p('M158 60H354L339 73H173Z',G('flare'))+l('M193 63H311',white,5))).join('');
  return lights+shell(d,c)+p('M256 155H331V259H432L256 451Z',G('fold'))+
    p('M80 259L256 451L432 259L256 392Z',G('crystal'))+
    p('M181 155H331L309 177H204Z',G('flare'))+
    p('M80 259H181L204 286L146 282L256 409L108 285Z',G('rim'))+
    p('M331 259H432L389 284H309Z',c[2])+
    p('M225 177H287V288H353L256 388L159 288H225Z',G('flare'))+
    l('M256 183V361M80 259H181V155H331',white,5,.87)+
    flare(183,158,38,13)+glow(254,293,125,120,.36);
}
function energy(c){
  const d='M291 42H429L310 207H414L114 466L207 293H85Z';
  return shell(d,c)+
    p('M291 42H429L389 65H303L85 293Z',G('flare'))+
    p('M429 42L310 207L268 226L389 65Z',G('fold'))+
    p('M85 293L207 293L114 466L250 266H136Z',G('fold'))+
    p('M114 466L414 207L359 231L251 313Z',G('rim'))+
    p('M268 226L310 207L414 207L359 231Z',G('flare'))+
    p('M319 65H375L255 230H342L176 395L256 260H154Z',G('flare'))+
    l('M85 293L291 42H429M154 260L319 65M268 226L394 210',white,5)+
    glow(252,248,141,93,.65)+flare(286,51,26,19)+flare(142,287,25);
}
function shield(c){
  const d='M256 48Q344 102 432 107L426 221Q417 363 256 456Q95 363 86 221L80 107Q168 102 256 48Z';
  const inset='M256 103Q327 141 379 146L374 220Q358 328 256 391Q154 328 138 220L133 146Q185 141 256 103Z';
  return shell(d,c)+p('M256 48Q344 102 432 107L426 221Q417 363 256 456Z',G('gold'))+
    mirror(p('M80 107L132 146Q193 140 256 103V48Q168 102 80 107Z',G('flare'))+
      p('M80 107Q82 336 256 456L256 391Q121 314 132 146Z',G('amber'))+
      l('M81 110Q89 243 110 280',white,5))+
    p(inset,G('face'),c[1],16)+p(inset,'none',G('rim'),6)+
    p('M256 109Q327 145 374 150L368 220Q358 322 256 386Z',G('amber'))+
    p('M256 125L286 204L353 217L286 244L256 353L226 244L159 217L226 204Z',G('flare'),c[1],4)+
    p('M256 125L286 204L353 217H256L226 244L256 353Z',white)+
    p('M256 125L226 204L159 217L256 217Z',c[4])+
    glow(256,214,120,120,.65)+flare(104,112,42,-9)+flare(319,343,22);
}
function magnet(c){
  const d='M77 89L100 62H185L203 86V265A53 53 0 0 0 309 265V86L327 62H412L435 89V268A179 179 0 0 1 77 268Z';
  const cap='M77 89L100 62H185L203 86V177L182 195H96L77 176Z';
  return shell(d,c)+
    p('M93 167V267A163 163 0 0 0 419 267V167H340V267A84 84 0 0 1 172 267V167Z',G('face'))+
    p('M172 167V267A84 84 0 0 0 340 267V167H309V265A53 53 0 0 1 203 265V167Z',G('fold'))+
    p('M96 257Q95 412 255 431Q381 399 402 333Q346 395 275 393Q128 401 96 257Z',c[1])+
    l('M108 211V268Q110 365 204 389','#ffb592',10)+l('M398 217V270Q395 321 363 348',c[3],7)+
    mirror(p(cap,G('steel'),ink,8)+p('M77 89L100 62H185L203 86L183 104H96Z',G('silver'),white,4)+
      p('M77 89L96 104V195L77 176Z',G('titanium'))+
      p('M203 86L183 104V195L203 177Z',G('titanium'))+
      l('M95 186V105H176',white,6)+l('M93 199H185',c[1],8)+
      p('M96 216H185V229H96Z',c[1]))+flare(97,96,36,15)+flare(371,374,25);
}
module.exports={turbo,slow,energy,shield,magnet};
