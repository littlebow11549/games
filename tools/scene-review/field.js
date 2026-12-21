// Local, isolated scene fixture. Use the game's real camera, sprites and combat model.
async ({region, time}) => {
  const {createScene}=await import('./js/scene.js')
  const {createState,act}=await import('./js/model.js')
  const {DUNGEONS}=await import('./js/dungeons.js')
  const state=createState(true)
  const canvas=document.querySelector('canvas')
  const ctx=canvas.getContext('2d',{alpha:false})
  for(const [slot,id] of ['frostbear','yaocen','queen','kuroha'].entries())
    act(state,'swap',{slot,id})
  const scene=createScene(canvas,{party:state.party})
  const i=region-1
  Object.assign(state,{stage:region*3,distance:region*300-32,phase:'march',
    enemy:null,mainNodeIndex:i*50+46})
  const draw=t=>scene.render(state,t)
  const warm=async()=>{
    for(let n=0;n<120;n++){
      draw(time-1+n*.1)
      await new Promise(requestAnimationFrame)
      if(n>=3 && canvas.hasAttribute('data-painted-field') &&
         [...window.reviewImages].every(im=>im.complete)) {
        await Promise.all([...window.reviewImages].filter(im=>im.src).map(im=>im.decode()))
        return
      }
    }
    throw Error('Missing landscape or actors')
  }
  await warm()
  const start=state.distance
  window.fieldShot=async mode=>{
    if(mode==='battle'){
      const visit=act(state,'visitDungeon',{index:i})
      if(!visit.ok || state.phase!=='battle')throw Error('Boss entry failed')
      state.enemy.windup=1
      await warm()
    }
    if(mode!=='battle')state.distance=start+(mode==='advance'?4:0)
    draw(time-.2)
    draw(time)
    return {region:DUNGEONS[i].name,party:state.party.map(h=>h.id),enemy:state.enemy?.name,
      distance:state.distance,phase:state.phase,time,width:canvas.width,height:canvas.height}
  }
  // Cost of a moving frame, including a synchronous pixel read. This is not device FPS.
  window.bench=()=>{
    const samples=[]
    for(let i=0;i<30;i++){
      state.distance=start+i*.11
      const a=performance.now()
      draw(time+1+i/20)
      ctx.getImageData(2,2,1,1)
      if(i>=5)samples.push(performance.now()-a)
    }
    samples.sort((a,b)=>a-b)
    state.distance=start
    return {n:samples.length,p50ms:samples[12],p95ms:samples[23]}
  }
}
