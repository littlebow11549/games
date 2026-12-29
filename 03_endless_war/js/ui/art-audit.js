// AR-117: same lookup for preloading and playback. Do not substitute unrelated shots.
const corrected = new Set([
  'cg13_call', 'cg13_rubble', 'cg13_apprentice', 'cg14_brief', 'cg14_bashe',
  'cg16_ring', 'cg16_wall', 'cg18_sorry', 'mirror_anchor', 'mirror_tether',
  'mirror_unity', 'ed4'
]);
export function auditArt(id, search = globalThis.location?.search) {
  if (!corrected.has(id) || new URLSearchParams(search).get('auditArt') !== '1') return null;
  return 'review/ew-audit/art/' + id + '.webp?v=' + (globalThis.EW?.VERSION ?? '0');
}
