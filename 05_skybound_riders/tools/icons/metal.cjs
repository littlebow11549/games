// AR-SR16A. Original paths in a 512-unit design space. Gradients use local
// bounding boxes so opposing faces of a folded shape can share the same light.
const ink='#081125',white='#ffffff';
const grad=name=>'url(#'+name+')';
const group=(tr,art,alpha=1)=>'<g transform="'+tr+'" opacity="'+alpha+'">'+art+'</g>';
const move=(x,y,art)=>group('translate('+x+' '+y+')',art);
const rotate=(angle,art,x=256,y=256)=>group('rotate('+angle+' '+x+' '+y+')',art);
const mirror=art=>art+group('translate(512 0) scale(-1 1)',art);
const path=(d,color,stroke='none',width=0,alpha=1)=>'<path d="'+d+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+width+'" opacity="'+alpha+'"/>';
const line=(d,c,w,opacity=1)=>path(d,'none',c,w,opacity);
const oval=(x,y,rx,ry,fill,stroke='none',w=0,a=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" opacity="'+a+'"/>';
const glow=(x,y,rx,ry=rx,a=1,id='glow')=>oval(x,y,rx,ry,grad(id),'none',0,a);
function flare(x,y,r,angle=0){
  return glow(x,y,r*1.7,r*1.7,.82,'flash')+move(x,y,group('rotate('+angle+') scale('+r/100+')',
    path('M0 -100Q5 -7 76 0Q6 5 0 100Q-6 5 -76 0Q-5 -7 0 -100',white)+
    path('M-44 -44Q0 -4 44 -44Q4 0 44 44Q0 4 -44 44Q-4 0 -44 -44',white,'none',0,.78)));
}
const colors={
  blade:['#002142','#006568','#00dcba','#85fff1','#f5fffd'],
  angel:['#351346','#ac3b19','#ff9921','#ffe287','#fffee3'],
  pilot:['#230329','#791216','#ff5200','#ffbf2b','#fffeda'],
  psy:['#0e0737','#4805a1','#a034ff','#ec8eff','#fff0ff'],
  armor:['#051539','#043a94','#008aff','#68e6ff','#e2ffff'],
  turbo:['#06273c','#006536','#03dd6f','#c0ff28','#f6ffbf'],
  slow:['#151037','#5f1399','#a23fff','#e699ff','#fff0fc'],
  energy:['#061947','#003aaa','#007fff','#39eeff','#ddffff'],
  shield:['#341123','#a54800','#ff9e08','#ffea43','#fffebc'],
  magnet:['#340821','#9e0821','#fe1525','#ff6444','#ffeac1']
};
function stops(values){
  return values.map((v,i)=>{
    const [color,a=1,offset=i/(values.length-1)]=Array.isArray(v)?v:[v];
    return '<stop offset="'+offset+'" stop-color="'+color+'" stop-opacity="'+a+'"/>';
  }).join('');
}
function gradient(id,values,x=0,y=1){
  return '<linearGradient id="'+id+'" x1="0" y1="0" x2="'+x+'" y2="'+y+'">'+stops(values)+'</linearGradient>';
}
function radial(id,values){
  return '<radialGradient id="'+id+'">'+stops(values)+'</radialGradient>';
}
function document(key,art,size=512){
  const [night,shade,base,light,ice]=colors[key];
  const defs=[
    gradient('steel',['#faffff','#9fbad4','#eaf5ff','#587796','#263852','#7290af','#d6e8fa'],.32,1),
    gradient('silver',['#596e96','#dcfaff','#ffffff','#a0bcdc','#657eaa','#e5faff'],1,.35),
    gradient('titanium',['#a6c2e2','#3a547d','#122743','#476492','#071329'],.25,1),
    gradient('gold',['#fffbce','#ffe56f','#f39917','#863111','#f2a322','#fff8a4','#c26119'],.35,1),
    gradient('amber',['#fff6ba','#ffbe35','#bf510d','#64223d'],.7,.85),
    gradient('ivory',['#fffbe7','#fff','#ffefce','#db9e81','#8f5268'],.33,1),
    gradient('face',[ice,light,base,shade],.24,1),
    gradient('fold',[light,base,shade,night],.2,1),
    gradient('rim',[white,light,base,shade,light,white],.93,.57),
    gradient('flare',[white,ice,light,base],.15,1),
    gradient('edge',[light,white,ice,light,base,shade,base,ice],.82,.52),
    gradient('ring',[white,light,base,shade,night,base,light],.41,.97),
    gradient('crystal',[shade,base,white,light,base,shade,night],1,0),
    gradient('trail',[white,light,[base,.18],[shade,0]]),
    radial('well',[base,shade,night,'#030918']),
    radial('glow',[[ice,.96],[light,.77],[base,.4],[base,.09],[base,0]]),
    radial('flash',[white,[ice,.75],[light,.24],[base,.04],[base,0]]),
    radial('iris',[white,ice,light,base,shade,night]),
    radial('lens',[[light,0],[base,0],[night,.08],[night,.22],[ink,.65]]),
    '<clipPath id="disc"><circle cx="256" cy="256" r="237"/></clipPath>'
  ].join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 512 512" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+'</defs>'+art+'</svg>';
}
module.exports={ink,white,grad,group,move,rotate,mirror,path,line,oval,glow,flare,colors,document};
