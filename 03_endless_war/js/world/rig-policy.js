// The game uses the corrected skin by default. Keep the original r31 path
// available for regression captures. Review tools can switch between takes
// with history.replaceState before constructing a fresh mesh.
export function useFittedRig(search = globalThis.location?.search) {
  if (search === undefined) return false; // headless simulation
  const params = new URLSearchParams(search);
  return params.get('rig4') !== '0' && params.get('auditMotion') !== '0';
}

// Read once per actor, including the reviewer's in-place URL switches.
export function useBattleFoe(search = globalThis.location?.search) {
  if (!search) return false;
  const params = new URLSearchParams(search);
  return params.get('look') === 'film' && params.get('battle') === '1';
}
