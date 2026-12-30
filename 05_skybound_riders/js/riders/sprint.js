// A held boost is a stance, separate from the short acceleration impulse.
// The same continuous pressure reaches props, IK and the eye-camera arms.
// This also works with a turbo pickup or the pilot's sustained overdrive.
export function sprintAmount(pressure=0) {
  const u=Math.min(1,Math.max(0,(pressure-.018)/.942));
  return u*u*(3-2*u);
}

// Blend the authored anatomical channels, keeping their rotation order.
// The raised leading arm has to go out around the chest on its way up.
export function blendRotation(bone,k,x,y,z) {
  const r=bone.rotation;
  r.set(r.x+k*(x-r.x),r.y+k*(y-r.y),r.z+k*(z-r.z),r.order);
}
