// SR_WEBKIT=1 node tests/survey-browser.cjs
// Exercise module workers, transferred buffers and relative URLs on a Pages-style
// subpath. No flight canvas, WebGL context, debug flags or external network.
const {launch}=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const game=path.resolve(__dirname,'..'),prefix='/games/05_skybound_riders/';
const requests=[],errors=[];
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),name=url.pathname.slice(prefix.length);
  if(url.pathname.startsWith(prefix)){
    if(!name){
      res.writeHead(200,{'Content-Type':'text/html'});
      return res.end('<!doctype html><title>Survey</title><link rel="icon" href="data:,">');
    }
    const file=path.resolve(game,name);
    if(file.startsWith(game+path.sep)&&/\.(js|bin)$/.test(file)&&fs.existsSync(file)){
      requests.push(name);
      res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':'application/octet-stream',
        'Content-Length':fs.statSync(file).size});
      return fs.createReadStream(file).pipe(res);
    }
  }
  errors.push(url.pathname);
  res.writeHead(404);res.end();
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await launch();
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    page.on('pageerror',error=>errors.push(String(error)));
    await page.goto('http://127.0.0.1:'+server.address().port+prefix);
    const run=()=>page.evaluate(async()=>{
      const {geoField}=await import('./js/cities/geo-field.js');
      const field=await geoField(undefined,undefined,'taipei');
      return [field.count,field.routes,field.heightAt(4017,1144),field.walks.length];
    });
    const native=await run();
    assert(!requests.some(x=>/survey-gzip|fflate/.test(x)));
    await page.evaluate(()=>Object.defineProperty(globalThis,'DecompressionStream',{value:undefined}));
    const legacy=await run();
    assert.deepEqual(legacy,native);
    assert(requests.includes('js/cities/survey-gzip.js'));
    assert(requests.includes('vendor/fflate/gunzip.js'));
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),browser.version(),{native,legacy,requests});
  }finally{
    await browser?.close();server.close();
  }
})().catch(error=>{console.error(error,errors,requests);process.exitCode=1;});
