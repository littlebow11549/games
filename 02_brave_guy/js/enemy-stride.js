// The rendered root is still at the post-knockback origin until separation is resolved.
export function moveEnemyStride(e,direction,distance) {
  e.strideMode = distance < 0 && e.visual.actions?.backstep ? 'backstep' : 'run';
  e.pos.x += direction.x * distance;
  e.pos.z += direction.z * distance;
}

export function finishEnemyStride(e,dt) {
  const origin = e.visual.root.position;
  const dx = e.floorAnchor.x - origin.x, dz = e.floorAnchor.z - origin.z;
  const travel = Math.hypot(dx,dz);
  // Crowd separation can cancel a step or push the actor sideways. Only count
  // actual progress along the walkable part of the requested step.
  const progress = travel ? Math.min(travel,((e.pos.x-origin.x)*dx+(e.pos.z-origin.z)*dz)/travel) : 0;
  if (progress <= e.strideSpeed*dt*.08) {
    e.visual.root.rotation.y = e.previousFacing;
    e.visual.play('idle');
    return;
  }
  const target = Math.atan2(dx,dz) + (e.strideMode === 'backstep' ? Math.PI : 0);
  const difference = target-e.previousFacing;
  const turn = Math.atan2(Math.sin(difference),Math.cos(difference));
  e.visual.root.rotation.y = e.previousFacing + Math.max(-12*dt,Math.min(12*dt,turn));
  e.visual.playStride(e.strideMode,progress/(dt*e.strideSpeed));
}
