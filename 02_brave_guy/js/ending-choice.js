// After the ending: where will he go now? Five answers from the script (4-2); none of them is wrong and none changes the result.
const tr3=(lang,line)=>line[lang==='en'?1:lang==='ja'?2:0];
export const CHOICES=[
 ['send',['把那個想法寄出去，署自己的名字','Send that idea out, signed with my own name','あのアイデアを、自分の名前で送る']],
 ['letter',['遞出一封信，去做一直想做的事','Hand in a letter and go do what I always wanted','手紙を出して、ずっとやりたかったことをする']],
 ['guitar',['把吉他從紙箱拿出來','Take the guitar out of its box','段ボールからギターを出す']],
 ['stay',['留在原地，但從今天開始用自己的方式做','Stay here, but do it my own way from today','ここに残る。でも今日から自分のやり方で']],
 ['own',['我自己寫……','I\'ll write my own...','自分で書く……']],
];
export const cleanOwn=text=>String(text||'').replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,24);
export function choiceText(saved,lang){
  if(!saved||typeof saved!=='object')return '';
  if(saved.id==='own')return cleanOwn(saved.text);
  const c=CHOICES.find(x=>x[0]===saved.id);return c?tr3(lang,c[1]):'';
}
export function askEnding(lang,audio){
  return new Promise(done=>{
    const say=l=>tr3(lang,l),root=document.createElement('section');root.id='ending-choice';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','ec-title');
    const title=document.createElement('h2');title.id='ec-title';title.textContent=say(['天亮了。接下來，你想往哪走？','Morning. Where do you want to go next?','朝だ。これから、どこへ行く？']);
    const card=document.createElement('div');card.className='ec-card';card.append(title);root.append(card);
    const finish=value=>{audio?.sfx('ui_confirm');root.remove();done(value);};
    const list=document.createElement('div');list.className='ec-list';card.append(list);
    for(const [id,line] of CHOICES){const b=document.createElement('button');b.type='button';b.dataset.id=id;b.textContent=say(line);b.onclick=()=>id==='own'?own():finish({id});list.append(b);}
    function own(){
      audio?.sfx('ui');list.replaceChildren();
      const input=document.createElement('input');input.type='text';input.maxLength=24;input.autocomplete='off';input.setAttribute('aria-labelledby','ec-title');input.placeholder=say(['寫下你想走的路','Write the road you want','行きたい道を書く']);
      const ok=document.createElement('button');ok.type='button';ok.textContent=say(['就這樣走','This is my road','この道で行く']);ok.disabled=true;
      input.oninput=()=>{ok.disabled=!cleanOwn(input.value);};
      const go=()=>{const text=cleanOwn(input.value);if(text)finish({id:'own',text});};
      input.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing)go();};ok.onclick=go;list.append(input,ok);input.focus({preventScroll:true});
    }
    // Typing must not reach the game's own keys.
    for(const type of['keydown','keyup','pointerdown','pointerup','touchstart'])root.addEventListener(type,ev=>ev.stopPropagation());
    document.body.append(root);list.querySelector('button').focus({preventScroll:true});
  });
}
