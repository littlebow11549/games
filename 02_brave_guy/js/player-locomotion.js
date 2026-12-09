// Integrate the short weight shift into and out of a stride. Travel is measured
// after collision so a planted foot does not keep cycling against a wall.
export function advancePlayerStride(velocity, position, moveBy, input, speed, dt) {
  if (dt <= 0) return 0;
  const targetX = input.x * speed, targetZ = input.y * speed;
  const dx = targetX - velocity.x, dz = targetZ - velocity.z;
  const change = Math.hypot(dx, dz);
  const acceleration = speed / (input.len ? .095 : .065);
  const rampTime = Math.min(dt, change / acceleration);
  const ramp = change ? Math.min(1, acceleration * dt / change) : 0;
  const vx = velocity.x + dx * ramp, vz = velocity.z + dz * ramp;
  const stepX = vx * dt + (velocity.x - vx) * rampTime * .5;
  const stepZ = vz * dt + (velocity.z - vz) * rampTime * .5;
  const startX = position.x, startZ = position.z;
  if (stepX || stepZ) moveBy(stepX, stepZ);
  const actualX = position.x - startX, actualZ = position.z - startZ;
  // Discard the velocity lost to a wall, while retaining the tangent component.
  velocity.x = Math.abs(actualX - stepX) > 1e-5 ? actualX / dt : vx;
  velocity.z = Math.abs(actualZ - stepZ) > 1e-5 ? actualZ / dt : vz;
  return Math.hypot(actualX, actualZ) / dt;
}

export function turnPlayer(yaw, x, z, dt) {
  const difference = Math.atan2(x, z) - yaw;
  const shortest = Math.atan2(Math.sin(difference), Math.cos(difference));
  const maxTurn = 16 * dt;
  return yaw + Math.max(-maxTurn, Math.min(maxTurn, shortest));
}

// Follow accepted travel, not the previous frame's velocity. Reversing the
// stick must not move or face backwards; releasing it must not coast.
export function followPlayerInput(position, moveBy, input, speed, dt) {
  if (!input.len || dt <= 0) return { speed: 0, yaw: null };
  const { x, z } = position;
  moveBy(input.x * speed * dt, input.y * speed * dt);
  const dx = position.x - x, dz = position.z - z;
  const distance = Math.hypot(dx, dz);
  if (distance < 1e-5) return { speed: 0, yaw: null };
  return { speed: distance / dt, yaw: Math.atan2(dx, dz) };
}
