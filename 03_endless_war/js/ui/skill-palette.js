// Shadows through highlights, sampled in display space. Keep some of the
// original pigments for the painted faces, feathers and metal reflections.
export const pigments = {
  weiyan:   '140b16 400e12 951810 e6380a ff6910 ff9922 ffca56 ffeca5 fffff5',
  shenting: '080921 19134c 382b91 5d44de 846aff a993ff cdbaff e6eaff ffffff',
  baizhi:   '051820 043639 05615c 00947b 11c69b 4de4b8 86ffd6 c5ffed f6ffff',
  yueli:    '180e33 341953 5c358c 8758c4 b482ef e8bbff ffd38d fff0bc fffff7',
  hailan:   '030f2b 042758 064293 0565cf 069ff7 25ceff 73eeff bbfbff f6ffff',
  shipo:    '151419 2c2523 57412e 8e5e31 c48131 e7a637 f8ce62 ffefae fffff3',
};

export function installSkillPalette(doc) {
  if (doc.getElementById('ew-pigments')) return;
  const svg = doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.id = 'ew-pigments';
  svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
  const styles=doc.createElement('style');
  for (const [id, ramp] of Object.entries(pigments)) {
    const filter='ew-paint-'+id;
    const curves=['R','G','B'].map((channel,n)=>{
      const values=ramp.split(' ').map(hex=>(parseInt(hex.slice(n*2,n*2+2),16)/255).toFixed(4));
      return '<feFunc'+channel+' type="table" tableValues="'+values.join(' ')+'"/>';
    });
    svg.insertAdjacentHTML('beforeend','<filter id="'+filter+'" color-interpolation-filters="sRGB">'+
      '<feColorMatrix values=".28 .54 .18 0 0  .28 .54 .18 0 0  .28 .54 .18 0 0  0 0 0 1 0"/>'+
      '<feComponentTransfer>'+curves.join('')+'</feComponentTransfer>'+
      '<feComposite in2="SourceGraphic" operator="arithmetic" k2=".86" k3=".14"/></filter>');
    styles.textContent+='#pad .ico[data-painted][data-asset-id^="icon_skill_'+id+'_"]{--hero-grade:url("#'+filter+'")}\n';
  }
  doc.body.append(svg);
  doc.head.append(styles);
}
