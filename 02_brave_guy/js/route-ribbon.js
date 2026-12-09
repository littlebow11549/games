// Paint a short runway of arrows inside the same swept circle the player uses.
// A local segment may bend around a garden; never draw the straight line to the far goal.
export function routeRibbonPoints(origin, direction, lineClear, radius=.5) {
  const steps=[];
  for (const distance of [1.35,2.65,3.95]) {
    const point={x:origin.x+direction.x*distance,z:origin.z+direction.z*distance};
    const tip={x:point.x+direction.x*.55,z:point.z+direction.z*.55};
    if(!lineClear(origin,tip,radius+.12))break;
    steps.push(point);
  }
  return steps;
}

export function makeRouteRibbon(T,scene) {
  const group = new T.Group();
  group.name='Guide | floor chevrons';
  group.visible=false;
  scene.add(group);
  function mesh(size, tone, alpha, y, order) {
    const shape=new T.Shape();
    shape.moveTo(-.58,-.42); shape.lineTo(-.58,-.04);
    shape.lineTo(0,.5); shape.lineTo(.58,-.04);
    shape.lineTo(.58,-.42); shape.lineTo(0,.10); shape.closePath();
    const geom=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).scale(size,1,size);
    const material=new T.MeshBasicMaterial({color:tone,opacity:alpha,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false});
    const m=new T.Mesh(geom,material);m.position.y=y;m.renderOrder=order;
    return m;
  }
  const border=mesh(1.09,0x33210e,.76,.025,4), paint=mesh(1,0xffdb55,1,.032,5);
  const marks=Array.from({length:3},(_,i)=>{
    const item=new T.Group(),edge=i===0?border:border.clone(),face=i===0?paint:paint.clone();
    if(i>0){edge.material=border.material.clone();face.material=paint.material.clone();}
    item.add(edge,face);group.add(item);
    return {item,edge,face};
  });
  return {
    update(guide,time,reduce) {
      const n=guide?.points?.length||0;
      group.visible=n>0;
      if(!n)return;
      group.rotation.y=0;
      const yaw=Math.atan2(-guide.direction.x,-guide.direction.z);
      for(let i=0;i<marks.length;i++){
        const {item,edge,face}=marks[i], at=guide.points[i];
        item.visible=!!at;
        if(!at)continue;
        item.position.set(at.x,0,at.z);
        item.rotation.y=yaw;
        // Low-contrast sequential swell; no flashes or rapidly moving particles.
        const sweep=reduce?.82:.80+.18*Math.cos(time*4.2-i*1.15);
        face.material.opacity=sweep;
        edge.material.opacity=.63+.14*sweep;
      }
    }
  };
}
