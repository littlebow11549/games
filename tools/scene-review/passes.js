// Render three views of one live frame synchronously. No gameplay update in between.
// Keep alpha-tested cards, glass and VFX out of the opaque geometry inspection.
() => {
  const {THREE:T,scene,renderer,camera}=window.review3D
  const dom=renderer.domElement, oldBackground=scene.background, oldFog=scene.fog
  const clay=new T.MeshStandardMaterial({color:0xb6b6b6,roughness:.84,side:T.DoubleSide})
  const wire=new T.MeshBasicMaterial({color:0x93dcff,wireframe:true})
  const changes=[], hidden=[], lights=[], images={}
  const frame=name=>{
    renderer.render(scene,camera)
    images[name]=dom.toDataURL('image/png').split(',')[1]
  }
  try {
    frame('final')
    const {calls,triangles}=renderer.info.render
    scene.traverseVisible(o=>{
      if(o.isLight) lights.push(o.type)
      const materials=[o.material].flat()
      if(o.isMesh && materials.every(m=>m && !m.transparent && !m.alphaTest))
        changes.push([o,o.material])
      else if(o.material) hidden.push(o)
    })
    if(!changes.length)throw Error('No opaque geometry')
    scene.background=new T.Color(0x192336)
    scene.fog=null
    for(const obj of hidden)obj.visible=false
    for(const [obj] of changes)obj.material=clay
    frame('clay')
    for(const [obj] of changes)obj.material=wire
    frame('wire')
    return {images,metadata:{calls,triangles,lights,meshes:changes.length,omitted:hidden.length,
      width:dom.width,height:dom.height,eye:camera.position.toArray(),fov:camera.fov}}
  } finally {
    for(const [obj,m] of changes)obj.material=m
    for(const obj of hidden)obj.visible=true
    scene.background=oldBackground
    scene.fog=oldFog
    clay.dispose()
    wire.dispose()
    renderer.render(scene,camera)
  }
}
