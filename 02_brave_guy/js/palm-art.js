// Classic2D extension: a single skill slot variant, plus a 3-column title strip.
const labels={'zh-Hant':'勇氣推掌',en:'Courage Palm!',ja:'勇気の掌打！'};
const columns=['zh-Hant','en','ja'];
export const palmLabelFor=lang=>labels[lang]??labels['zh-Hant'];
export const palmTitleURL='assets/runtime/lossless/pic/titles/brave_guy_dialogue04_勇氣推掌_三語.webp?v=classic-palm-comic4';
export function palmTitleFor(lang){
 const i=Math.max(0,columns.indexOf(lang));
 const el=document.createElement('span');el.className='word-art character-title-art';
 el.dataset.character='brave';el.dataset.action='pushPalm';el.dataset.locale=columns[i];
 el.setAttribute('role','img');el.setAttribute('aria-label',palmLabelFor(lang));
 el.style.aspectRatio='512 / 220';el.style.backgroundImage=`url("${palmTitleURL}")`;
 el.style.backgroundSize='300% 100%';el.style.backgroundPosition=`${50*i}% 0%`;
 return el;
}
