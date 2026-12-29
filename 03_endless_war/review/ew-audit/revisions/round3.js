// New votes use a separate ID. Only asset IDs and implementation descriptions
// are shipped here. Prior decisions and feedback remain in the user's browser.
const effects=[
 ['kaiju-bifang-big','畢方 · 大招','恢復手繪火流的輪廓，從鳥喙方向向外噴發。'],
 ['kaiju-bifang-small','畢方 · 小招','用短促的 2D 火焰打擊，與大招區分。'],
 ['kaiju-xiangliu-big','相柳 · 大招','重畫浪身、浪尖與落水飛沫，保留小招的原效果。'],
 ['kaiju-paoxiao-small','狍鴞 · 小招','以腋眼聚光和四道爪痕區別其他巨獸小招。'],
 ['weiyan_ult','衛焰 · 畢方焚天','移除火焰翅膀，保留核心火勢。'],
 ['bond_weiyan_shenting','雷火同心','移除火焰翅膀，保留雷火交會。'],
 ['baizhi_ult','白芷 · 九尾天狐','拿掉扇狀尾巴，保留技能的主要光效。'],
 ['bond_shenting_baizhi','雷狐淨天','移除尾巴，讓雷光與施術範圍更容易辨認。'],
 ['hailan_ult','海瀾 · 文鰩潮嘯','用雙層捲浪、浪沫與飛濺水珠表現水流推出的方向。'],
 ['bond_hailan_shipo','潮岩共陣','重畫水流與岩石交會的浪形。']
];
const pictures=[['avatar_shipo','石破 · 專屬頭像','成年石破。確認髮型、眉眼、下顎與肩甲。'],['cg16_brief','5-2 · 核心簡報','只調整右側石破的髮型與臉部，保留其他人物、姿勢和原背景。']];
export function makeRevisions(fx,art) {
  return [...effects,...pictures].map(([key,name,description],index)=>{
    const base=index<effects.length?fx.find(row=>row.id===key):art.find(row=>row.source.endsWith('/'+key+'.webp'));
    if(!base)throw Error('Missing review source '+key);
    return {...base,id:'v3/'+base.id,baseId:base.id,name,description,
      kind:base.url?'插畫對照':'特效對照',url:base.url?'revisions/art/prior/'+key+'.webp':undefined,alt:base.url?base.url+'?v=20261229r31':null,
      order:base.url?index+1-effects.length:index+1};
  });
}
export function attachTools(card,item,original){
  card.classList.add('revision');
  const flag=card.querySelector('.flag');
  flag.textContent=String(item.order).padStart(2,'0')+(item.alt?' / 02':' / 10');
  const nav=document.createElement('div');nav.className='choices';
  for(const [side,label] of [['both','並排'],['left','更新前'],['right','正式版']]){
    const b=document.createElement('button');
    b.textContent=label;
    b.setAttribute('aria-pressed',side==='both');
    b.onclick=()=>{
      card.dataset.side=side;
      for(const option of nav.children)option.setAttribute('aria-pressed',option===b);
    };
    nav.append(b);
  }
  card.querySelector('.media').after(nav);
  const link=card.querySelector('.source');
  if(item.alt){link.href=item.alt;link.textContent='開啟正式圖 ↗'}
  else link.remove();
  if(original.note){
    const prev=document.createElement('p');prev.className='previous';
    prev.textContent='上輪備註　'+original.note;
    card.querySelector('.description').after(prev);
  }
  card.querySelector('textarea').placeholder='給正式版的備註';
}
