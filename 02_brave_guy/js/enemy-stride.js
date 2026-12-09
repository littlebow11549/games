// The rendered root is still at the post-knockback origin until separation is resolved.
export function moveEnemyStride(e,direction,distance) {
  e.strideMode = distance < 0 && e.visual.actions?.backstep ? 'backstep' : 'run';
  e.pos.x += direction.x * distance;
  e.pos.z += direction.z * distance;
}

export function turnEnemyFacing(e,target,maxTurn) {
  const rotation=e.visual.root.rotation;
  const difference=target-rotation.y;
  const turn=Math.atan2(Math.sin(difference),Math.cos(difference));
  rotation.y+=Math.max(-maxTurn,Math.min(maxTurn,turn));
}

export function finishEnemyStride(e,dt) {
  if(e.strideMode==='idle') {
    turnEnemyFacing(e,e.yaw,12*dt);
    return 0;
  }
  const origin = e.visual.root.position;
  const dx = e.floorAnchor.x - origin.x, dz = e.floorAnchor.z - origin.z;
  const travel = Math.hypot(dx,dz);
  // Crowd separation can cancel a step or push the actor sideways. Only count
  // actual progress along the walkable part of the requested step.
  const progress = travel ? Math.min(travel,((e.pos.x-origin.x)*dx+(e.pos.z-origin.z)*dz)/travel) : 0;
  if (progress <= .06*dt) {
    e.strideMode = 'idle';
    return 0;
  }
  const target = Math.atan2(dx,dz) + (e.strideMode === 'backstep' ? Math.PI : 0);
  turnEnemyFacing(e,target,12*dt);
  return progress/dt;
}
