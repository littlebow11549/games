// Reproduce cancelling a slow model/map while the old request can still fail.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors}=await newPage(b,390,844,true);
  p.setDefaultTimeout(165000);
  await p.addInitScript(()=>{
    const net=window.fetch.bind(window);
    window.pendingQA={signals:[],files:[]};
    window.fetch=(input,opt)=>{
      const url=String(input);
      if(/\.glb$/.test(url))pendingQA.files.push(url.split('/').at(-1));
      if(/_blade_ar122_low.glb$|_map01_taipei.bin$/.test(url)&&pendingQA.signals.length<2){
        const model=url.endsWith('glb');
        pendingQA.signals.push(opt?.signal);
        return new Promise((resolve,reject)=>{
          if(model)opt.signal.addEventListener('abort',()=>reject(opt.signal.reason),{once:true});
          else pendingQA.reject=reject;
        });
      }
      return net(input,opt);
    };
  });
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{
    srReview.freeze();
    srReview.state.settings.audio=false;
    window.oldFlight=srReview.fly({map:'taipei',mode:'free',quality:'low',id:'blade'});
  });
  await p.waitForFunction(()=>pendingQA.signals.length===2);
  await p.locator('[data-do=back].load-back').tap();
  assert.deepEqual(await p.evaluate(()=>[srReview.state.page,...pendingQA.signals.map(s=>s?.aborted)]),['maps',true,true]);
  const status=await p.evaluate(async()=>{
    await srReview.fly({map:'wild',zone:'isles',mode:'free',quality:'low',id:'angel'});
    const s=srReview.session;
    if(!s)throw Error('No new flight');
    const elapsed=s.f.time;
    pendingQA.reject(new Error('late first attempt'));
    await oldFlight;
    srReview.step(.31,{turn:.14});
    return [srReview.state.page,s===srReview.session,s.f.id,s.f.time>elapsed,s.rider.body.name,pendingQA.files.length];
  });
  assert.deepEqual(status,['flight',true,'angel',true,'angel • AR-122',2]);
  assert.deepEqual(errors,[]);
  console.log('PASS request abort, stale failure and second launch',status);
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
