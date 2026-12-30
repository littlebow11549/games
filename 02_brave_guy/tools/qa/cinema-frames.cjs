// Exercise the actual canvases at the start, impact, midpoint and end of each shot.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
async function check(origin) {
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-compositing']});
  try {
    const page=await browser.newPage({viewport:{width:320,height:568}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const url=new URL(origin);
    url.searchParams.set('dev','all');
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    const frame=await (await page.waitForSelector('#game-frame')).contentFrame();
    await frame.waitForFunction(()=>window.__booted && window.__game,{},{timeout:90000});
    for(const [width,height,locale] of [[320,568,'en'],[390,844,'ja'],[432,768,'zh-Hant']]){
      await page.setViewportSize({width,height});
      const result=await frame.evaluate(async lang=>{
        const {setLang}=await import('./js/i18n.js?v=20261227rush1');
        const {BOSS_STORYBOARDS}=await import('./js/boss-storyboards.js');
        const {AWAKENING_SHOTS}=await import('./js/cinematics.js');
        setLang(lang);
        await document.fonts.ready;
        const cinema=__game.cinematics, advance=cinema.update;
        // Drive the cutscene clock explicitly so the render loop cannot skip the first frame.
        cinema.update=()=>true;
        const root=document.querySelector('#cinema');
        const header=root.querySelector('.cinema-top'),caption=root.querySelector('.cinema-caption');
        const proto=CanvasRenderingContext2D.prototype, original=proto.drawImage;
        let draws=0, shots=0, label='';
        try{
          proto.drawImage=function(image,...args){
            if(this.canvas.parentElement===root && image instanceof HTMLImageElement && args.length===8 && this.globalAlpha>.99){
              const [sx,sy,sw,sh,x,y,w,h]=args;
              const top=header.offsetTop+header.offsetHeight, bottom=caption.offsetTop;
              if(x<-.01 || x+w>innerWidth+.01 || y<top-.01 || y+h>bottom+.01 ||
                sx<0 || sy<0 || sx+sw>image.naturalWidth || sy+sh>image.naturalHeight || Math.abs(w/h-sw/sh)>.001)
                throw Error(JSON.stringify({label,args,top,bottom,width:innerWidth,height:innerHeight}));
              draws++;
            }
            return original.call(this,image,...args);
          };
          async function sequence(mode,keys,durations){
            cinema.cancel();
            if(keys) cinema[mode](keys,()=>{});
            else cinema[mode](()=>{});
            const deadline=performance.now()+15000;
            while(!cinema.active){
              if(performance.now()>deadline) throw Error(mode+' load timeout '+keys);
              await new Promise(resolve=>setTimeout(resolve,15));
            }
            let start=0;
            for(const length of durations){
              label=mode+' '+keys+' '+start;
              for(const offset of [0,.055,length*.5,length-.04]){
                const before=draws;
                advance(Math.max(0,start+offset-cinema.state.elapsed));
                if(draws===before && offset>0)throw Error('Missing picture '+label+' offset '+offset+' draws '+draws);
              }
              start+=length;
              shots++;
            }
          }
          for(const key of Object.keys(BOSS_STORYBOARDS)){
            await sequence('boss',[key],[4,4,4]);
            await sequence('victory',[key],[2,2,2]);
          }
          await sequence('victory',['xinji','baguashe'],[2,2,2]);
          await sequence('firstStrike',null,[2.2,1.5,2.6]);
          await sequence('awakening',null,AWAKENING_SHOTS.map(s=>s.duration));
          await sequence('defeat',null,[2,2,3,3]);
          await sequence('ending',null,Array(7).fill(4.5));
          return {draws,shots};
        } finally {proto.drawImage=original;cinema.update=advance;cinema.cancel();}
      },locale);
      console.log(width,height,locale,result);
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
check(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1;});
