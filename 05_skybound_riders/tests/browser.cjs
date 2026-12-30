// Playwright offline harness for production markup. No server, test-only screens or external connections.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const out=path.resolve(process.env.SR_OUT||path.join(require('node:os').tmpdir(),'skybound-review'));
fs.mkdirSync(out,{recursive:true});
const origin='https://game.test/';
async function launch(){
  const angle=process.env.SR_MESA?
    ['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--ozone-platform=headless','--disable-software-rasterizer']:
    ['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
  return chromium.launch({
    executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:[...(process.env.SR_CPU_COMPOSITE?['--disable-gpu-compositing']:[]),'--no-sandbox',...angle,'--disable-dev-shm-usage']
  });
}
async function newPage(browser,width,height,touch=false,locale='zh-TW'){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,locale,hasTouch:touch,
    isMobile:touch,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  await page.context().route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin+'/'!==origin)return route.abort();
    let f=path.join(root,decodeURIComponent(url.pathname));
    if(url.pathname.endsWith('/'))f=path.join(f,'index.html');
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){
      errors.push('Missing '+url.pathname);return route.fulfill({status:404});
    }
    return route.fulfill({path:f});
  });
  page.setDefaultTimeout(45000);
  const snap=async name=>{
    await page.evaluate(()=>Promise.all([...document.images].filter(i=>i.src && i.loading!=='lazy').map(i=>i.decode().catch(()=>null))));
    await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  };
  return {page,snap,errors};
}
module.exports={launch,newPage,origin,root,out};
