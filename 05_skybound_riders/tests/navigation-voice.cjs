// Use production audio files, Web Audio and switches. No microphone, network or speech service.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const b=await launch();
  try{
    const {page:p,snap,errors}=await newPage(b,390,844,true);
    const go=key=>p.locator('[data-do="'+key+'"]').first().click();
    const calls=[];
    p.on('request',q=>{if(q.url().endsWith('.mp3'))calls.push(new URL(q.url()).pathname.split('/').pop())});
    p.on('pageerror',e=>console.log(e.stack));
    await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
    await p.locator('.title-stack').waitFor();
    await go('settings');await go('voice');
    assert.equal(await p.locator('[data-do=voice]').getAttribute('aria-checked'),'false');
    await snap('voice-off');
    assert.equal(await p.evaluate(async()=>{
      const q=srReview.sound;
      await q.preload();return !!q.voice.bank;
    }),false);
    assert.deepEqual(calls,[]);
    await go('voice');
    const report=[];
    for(const [lang,total] of [['zh-Hant',18],['en',18],['ja',19]]){
      await p.selectOption('[data-pref=lang]',lang);
      const row=await p.evaluate(async()=>{
        const {banks}=await import('./js/navigation-cues.js'),{callout}=await import('./js/navigator.js');
        const a=srReview.sound,voice=a.voice,lang=a.settings.lang;
        const gates={index:6,gates:new Array(8)};
        if(callout('gate','',gates)!==null||callout('gate','',{...gates,index:7})!=='last')throw Error('Gates');
        if(callout('collect','energy')!=='energy'||callout('skill','pilot')!=='pilot')throw Error('Key');
        await voice.load();
        if(!voice.bank)throw Error('No bank for '+lang);
        const prior=voice.count,pcm=voice.bank.getChannelData(0),rate=voice.bank.sampleRate;
        const levels=[];
        const lines=banks[lang].segments;
        for(const [key,[offset,len]] of Object.entries(lines)){
          const from=Math.round(offset*rate),to=Math.round((offset+len)*rate);
          if(to>pcm.length)throw Error('Short buffer '+lang+key);
          let s=0,p=0,mid=0;
          for(let i=from;i<to;i++){s+=pcm[i]*pcm[i];p=Math.max(p,Math.abs(pcm[i]));}
          for(let i=to+Math.round(rate*.07);i<to+Math.round(rate*.16);i++)mid=Math.max(mid,Math.abs(pcm[i]));
          if(s/(to-from)<.001||p>=1||!(mid<.003))throw Error([lang,key,s/(to-from),p,mid].join(' '));
          levels.push({key,peak:p,rms:Math.sqrt(s/(to-from)),separator:mid});
        }
        voice.stop();
        a.start('blade',true);a.play('launch');
        const sequence=[voice.busy?.key];
        a.play('collect','energy');sequence.push(voice.busy?.key);
        a.play('warning','flock');sequence.push(voice.busy?.key);
        a.play('warning','flock');sequence.push(voice.count-prior);
        const span=voice.busy.until-voice.busy.starts;
        if((lang==='en')!==(span<1))throw Error('Wrong bird warning '+lang);
        a.stop();sequence.push(voice.busy?.key??'silent');
        a.start('blade',true);a.play('skill','blade');sequence.push(voice.busy?.key);
        a.stop();
        const warnings={};
        for(const hazard of ['water','ground','plane']){
          a.start('pilot',true);
          a.play('skill','pilot');
          const skill=voice.busy;
          if(skill?.key!=='pilot'||skill.starts<a.ctx.currentTime+.15)throw Error('No skill lead-in '+lang);
          a.play('warning',hazard);
          const busy=voice.busy,span=busy.until-busy.starts;
          if(busy.key!=='danger'||busy.starts>=skill.starts||((hazard==='plane')!==(span>1)))throw Error('Cut-in '+lang+hazard);
          a.play('collect','energy');
          if(voice.busy!==busy)throw Error('Warning interrupted');
          warnings[hazard]=Number(span.toFixed(3));
          a.stop();
        }
        return {lang,total:levels.length,duration:voice.bank.duration,sequence,warnings,levels};
      });
      console.log(lang,row.total,row.duration,row.sequence,row.warnings);
      assert.equal(row.total,total);
      assert.deepEqual(row.sequence,['launch','launch','danger',2,'silent','blade']);
      report.push(row);
    }
    await snap('voice-on');
    await go('sound');
    const disabled=await p.evaluate(()=>{
      const a=srReview.sound;a.start('blade',true);a.play('skill','blade');a.play('warning','plane');
      return a.settings.audio||!!a.voice.busy;
    });
    assert(!disabled);
    await go('sound');await go('voice');
    assert(!await p.evaluate(()=>srReview.sound.voice.say('launch')));
    assert.equal(calls.length,3);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(out+'/voice.json',JSON.stringify({calls,report},null,2)+'\n');
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
