const face='M35 4H65Q75 4 80 13L97 42Q101 50 97 58L80 87Q75 96 65 96H35Q25 96 20 87L3 58Q-1 50 3 42L20 13Q25 4 35 4Z';
const icons={
  dodge:'M4 30L28 12L20 13L43 5L32 25L33 16L12 34L20 23ZM5 39L29 28L18 37ZM7 19L22 8L15 18Z',
  switch:'M4 25Q10 8 29 11L30 5L42 18L26 22L28 17Q14 14 4 25M44 23Q38 40 19 37L18 43L6 30L22 26L20 31Q34 34 44 23',
  cycleTarget:'M20 4H28V11H20ZM20 37H28V44H20ZM4 20H11V28H4ZM37 20H44V28H37ZM8 17Q10 10 17 8V12Q14 14 12 17ZM31 8Q38 10 40 17H36L31 12ZM8 31H12L17 36V40Q10 38 8 31M31 40V36L36 31H40Q38 38 31 40M15 24L24 15L33 24L24 33Z',
  attack:'M7 16Q7 12 11 12T15 16V25H7ZM17 11Q17 7 21 7T25 11V25H17ZM27 12Q27 8 31 8T35 12V21L32 25H27ZM37 16Q37 12 40 13T43 17V26L37 29L35 25ZM7 27H22L20 32H10ZM12 34H23L26 27H33L31 32H28V36H35L40 31V35L32 42H16Z',
  skill:'M24 2C29 15 7 16 12 32Q6 28 7 20C-2 40 22 45 22 45C12 34 27 31 25 21C31 27 25 34 31 34L36 24Q41 35 27 45C50 39 42 17 34 11Q35 18 31 19Q34 10 24 2',
  ult:'M2 6L16 15L24 24L23 16L31 9L38 12L30 15L27 24L35 16L46 6L42 19L30 25L42 23L37 29L29 30L35 33L30 36L24 45L18 36L13 33L19 30L11 29L6 23L18 25L6 19Z',
  bond:'M20 14L16 10L2 24L16 38L32 22M28 34L32 38L46 24L32 10L16 26',
  thunder:'M23 4H39L28 19H42L12 46L21 28H7Z',
  flower:'M22 32Q9 14 24 3Q38 15 26 32L26 20ZM19 34Q3 31 3 14Q17 15 19 34M29 34Q31 15 45 14Q45 31 29 34M23 40Q8 44 3 30Q12 32 23 40M25 40Q36 32 45 30Q40 44 25 40',
  wave:'M1 27Q18 -4 40 16Q25 10 23 22Q20 30 33 29L46 24Q32 45 18 35L9 28ZM3 34L20 41Q9 45 3 34',
  moon:'M24 4Q11 33 43 29A20 20 0 1 1 24 4M34 3L36 11L43 13L36 15L34 22L32 15L25 13L32 11Z',
  shell:'M24 3L41 11V24Q40 36 24 45Q8 36 7 24V11ZM24 10L14 15V24Q15 31 24 37Q33 31 34 24V15Z'
};
// Keep the guide's skill example and the HUD's mounted paths on the same vocabulary.
export const SKILL_SIGIL=Object.freeze({weiyan:'skill',shenting:'thunder',baizhi:'flower',yueli:'moon',shipo:'shell',hailan:'wave'});
export function mountHex(doc){
  const pad=doc.querySelector('#pad');
  pad.insertAdjacentHTML('beforeend','<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs><linearGradient id="reef" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#8ffff8" stop-opacity=".16"/><stop offset=".68" stop-color="#46dacc" stop-opacity=".03"/><stop offset="1" stop-color="#001119" stop-opacity=".8"/></linearGradient></defs></svg>');
  for(const b of pad.querySelectorAll('button:not(.interact)')){
    const key=b.dataset.act;
    const mark=key==='skill'?Object.values(SKILL_SIGIL):[key];
    b.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="cell" viewBox="0 0 100 100"><path class="plate" d="'+face+'"/><path d="'+face+'" fill="url(#reef)"/></svg>'+
      '<svg aria-hidden="true" class="sigil" viewBox="0 0 48 48">'+mark.map(k=>'<path class="s-'+k+'" d="'+icons[k]+'" fill="currentColor" fill-rule="evenodd"/>').join('')+'</svg>');
  }
  for(const p of pad.querySelectorAll('#bond-meter path:not(.link)'))p.setAttribute('d',face);
  pad.insertAdjacentHTML('beforeend','<div class="power" aria-hidden="true"><span></span><div><i></i></div><svg viewBox="0 0 28 24"><path d="M1 2L9 12L1 22H7L15 12L7 2ZM12 2L20 12L12 22H18L26 12L18 2Z" fill="currentColor"/></svg></div>');
  const meter=pad.querySelector('.power'),value=meter.querySelector('span'),charge=pad.querySelector('#ult-meter .charge');
  const sync=()=>{
    const n=100-Number(charge.getAttribute('stroke-dashoffset'));
    value.textContent=n+'%';
    meter.style.setProperty('--power',n+'%');
  };
  new MutationObserver(sync).observe(charge,{attributes:true,attributeFilter:['stroke-dashoffset']});
  sync();
}
