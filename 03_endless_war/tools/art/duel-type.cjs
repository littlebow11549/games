// Build transparent move wordmarks. Supply NotoSerifCJKtc-Black.otf
// (OFL, same master as ultimate-type.py). Node + sharp; fontTools extracts vector outlines.

const localized = process.argv.includes('--localized');
const {execFileSync} = require('node:child_process');
const {resolve} = require('node:path');
const root = resolve(__dirname,'../..');
const titles = Object.entries(require(root+'/i18n/zh-Hant.json'))
  .filter(([key]) => key.startsWith('duel.move.') && key !== 'duel.move.bifang.big');
const charge = ['zh-Hant','ja','en'].map(lang => [lang,require(root+'/i18n/'+lang+'.json')['dev.kaiju.wait']]);
const translations = localized ? ['en','ja'].map(lang => [lang, require(root+'/i18n/'+lang+'.json')]) : [];
const titleKey = /^(duel\.move\..+|combat\.ono\..+|combat\.(ult|bond)\..+\.name|quick\.divineName)$/;
const words = localized ? translations.flatMap(([,dict]) => Object.entries(dict).filter(([k]) => titleKey.test(k))) : [...titles,...charge];
const chars = [...new Set(words.map(([,title]) => localized ? title+title.toUpperCase() : title).join(''))].join('');
const [outlines,advance,impacts] = JSON.parse(execFileSync('python', ['-c', `
import sys,json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
font=TTFont(sys.argv[1])
glyphs=font.getGlyphSet()
cmap=font.getBestCmap().copy()
# The TC master also carries Japanese-specific shapes, selected via OpenType locl.
if sys.argv[3]=='localized':
    gsub=font['GSUB'].table
    hani=next(s.Script for s in gsub.ScriptList.ScriptRecord if s.ScriptTag=='hani')
    jan=next(s.LangSys for s in hani.LangSysRecord if s.LangSysTag=='JAN ')
    for i in jan.FeatureIndex:
        f=gsub.FeatureList.FeatureRecord[i]
        if f.FeatureTag!='locl': continue
        for j in f.Feature.LookupListIndex:
            for st in gsub.LookupList.Lookup[j].SubTable:
                st=getattr(st,"ExtSubTable",st)
                for c in sys.argv[2]:
                    if ord(c)>=0x3000:
                        cmap[ord(c)]=st.mapping.get(cmap[ord(c)],cmap[ord(c)])
out={}
for c in sys.argv[2]:
    pen=SVGPathPen(glyphs)
    glyphs[cmap[ord(c)]].draw(pen)
    out[c]=pen.getCommands()
widths = {c:font['hmtx'][cmap[ord(c)]][0] for c in sys.argv[2]}
# Fit the impact word into the same 100 em local coordinate system as the
# original single-character drawings. The game adds shear, rim and cast shadow.
impacts={}
for word in json.loads(sys.argv[4]):
    latin=word.isascii()
    total=sum(widths[c]+50 for c in word)-50
    scale=134/total
    pen=SVGPathPen(glyphs,ntos=lambda x: str(round(x,1)).removesuffix('.0'))
    x=-17
    for c in word:
        transform=(scale,0,0,-.084 if latin else -.069,x,82 if latin else 76)
        glyphs[cmap[ord(c)]].draw(TransformPen(pen,transform))
        x+=scale*(widths[c]+50)
    impacts[word]=pen.getCommands()
print(json.dumps([out,widths,impacts],ensure_ascii=False))
`,process.argv[2],chars,localized?'localized':'original',
 JSON.stringify(words.filter(([k])=>k.startsWith('combat.ono.')).map(([,v])=>v))]));
// The longest cuts run with the attack direction. Keep interior counters open.
const cuts = {
 '一':'M-18 440 Q486 421 1020 561 L947 387 Q433 394 -13 297 Z',
 '天':'M34 735 Q493 718 994 867 L906 710 L572 665 L548 480 Q785 488 1043 575 L955 419 L567 366 Q739 88 1070 113 L858 -73 Q554 78 477 294 Q337 7 -112 -103 Q262 100 364 351 Q149 340 -36 289 L-10 423 L391 457 L419 642 Q242 627 78 588 Z',
 '之':'M263 824 Q550 835 663 755 L514 600 Q471 732 263 824 Z M37 542 Q451 533 953 653 Q677 352 284 162 Q550 77 1060 163 L917 -54 Q552 -48 248 93 L-48 -97 L32 139 L160 149 Q478 343 592 485 Q373 476 95 396 Z'
};
// Build in glyph coordinates. Each face has a separate bevel, even where tails overlap.
function letters(title,lang) {
 let pen = 238;
 return Array.from(title, (c,i) => {
   const latin = lang === 'en';
   const x = latin ? pen : [267,1235,2199,3162][i];
   const y = latin ? 1030 - i*16 : [1038,1016,1003,992][i];
   const scale = latin ? 1 : [1.06,1,1,1.075][i];
   pen += advance[c];
   const path = cuts[c] || outlines[c];
   return '<path transform="translate('+x+' '+y+') matrix(.958 -.095 .3 '+(-scale)+' 0 0)" d="'+path+'"/>';
 }).join('');
}
// Low, enamel, mid, reflection and apex for each caster. The glints stay neutral.
const enamel = {
 weiyan: 'bd1801 ff4901 ff8700 ffc000 fff295',
 bifang: 'a90000 ff1300 ff5300 ffa000 ffe763',
 divine: 'ba4700 ff8b00 ffc111 fff17b fffff6',
 zhuyan: '890214 e60712 ff3621 ff8930 ffd692',
 xiangliu: '003e90 008cb8 00d1ce 2dffea cbfffb',
 kui: '420699 7723ea a354ff c68aff f1d9ff',
 paoxiao: '870046 ec006c ff2089 ff70b7 ffd6f3',
 zhulong: 'a80b01 f73400 ff7215 ffb232 fff5ae',
 sijing: '312177 5449ce 8184ff 9cdfff e8fcff',
 dijiang: '490699 8420ff a64fff 56dfff d5ffff',
};
async function render(id,title,lang='zh-Hant') {
 // Keep the original em size and bevel for the two-character charge label.
 const width = title.length === 2 ? 2480 : 4400;
 const [base,red,mid,hot,tip]=enamel[id.split('_')[0]].split(' ');
 const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width/2}" height="660" viewBox="0 0 ${width} 1320">
 <defs>
 <linearGradient id="face" gradientUnits="userSpaceOnUse" x1="0" x2="95" y1="863" y2="-76">
 <stop stop-color="#${base}"/><stop offset=".13" stop-color="#${red}"/>
 <stop offset=".38" stop-color="#${mid}"/><stop offset=".59" stop-color="#${hot}"/>
 <stop offset=".81" stop-color="#${tip}"/><stop offset=".91" stop-color="#${tip}"/>
 <stop offset=".98" stop-color="#ffffff"/><stop offset="1" stop-color="#${hot}"/>
 </linearGradient>
 <linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="844" y2="-86">
 <stop stop-color="#${base}"/><stop offset=".42" stop-color="#${red}"/>
 <stop offset=".77" stop-color="#${hot}"/><stop offset="1" stop-color="#${mid}"/>
 </linearGradient>
 <g id="name" stroke-linejoin="miter" stroke-miterlimit="2.5">${letters(title,lang)}</g>
 </defs>
 <g transform="translate(0 91)">
 <use href="#name" y="14" fill="#120608" stroke="#10050b" stroke-width="84"/>
 <use href="#name" fill="#3a0a03" stroke="#${base}" stroke-width="53"/>
 <use href="#name" fill="url(#rim)" stroke="url(#rim)" stroke-width="25"/>
 <use href="#name" y="-6" x="-3" fill="#${tip}" stroke="#${tip}" stroke-width="11"/>
 <use href="#name" x="-6" y="-9" fill="#ffffff" stroke="#ffffff" stroke-width="5"/>
 <use href="#name" y="3" fill="url(#face)" stroke="url(#face)" stroke-width="0"/>
 </g></svg>`;
 const file=root+'/assets/runtime/pic/ui/ult-gallery/title_duel_'+id+'_'+lang+'.webp';
 await require('sharp')(Buffer.from(svg)).resize(width/4).webp({lossless:true}).toFile(file);
}
if (localized) {
 require('./localized-titles.cjs')({root,translations,outlines:{...outlines,...cuts},advance,enamel,impacts});
} else (async()=>{
 if (!process.argv.includes('--charge-only')) {
   for (const [key,title] of titles) await render(key.split('.').slice(2).join('_'),title);
 }
 for (const actor of Object.keys(enamel)) {
   for (const [lang,title] of charge) await render(actor+'_wait',title,lang);
 }
})();
