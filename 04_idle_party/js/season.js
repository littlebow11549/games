export const ACCOUNT_SEASON = 'r6';
export const PIONEER_REWARD = 5_000_000;
export const PIONEER_REFILL = 500_000;
const PIONEER_SLOTS = 10;

export function validOpeningReward(reward) {
  if (!reward) return false;
  if (reward.rank === null) return reward.stones === 0;
  return Number.isInteger(reward.rank) && reward.rank >= 1 && reward.rank <= PIONEER_SLOTS && reward.stones === PIONEER_REWARD;
}

// Each confirmed memory archive starts a new storage slot. Older game builds
// know only their original key, so even a suspended old tab cannot restore it.
export function seasonKeys({dev = false, preview = false, accountUid} = {}, generation) {
  const mode = dev ? 'dev' : preview ? 'preview' : 'normal';
  const suffix = mode === 'normal' ? '' : '.' + mode;
  const cloudAccount=mode==='normal' && /^SJ-[0-9A-F]{16}$/.test(accountUid || '');
  const root = cloudAccount ? 'idle_party.save.season-'+ACCOUNT_SEASON+'.v1.'+accountUid : 'idle_party.save'+suffix+'.season-r3.v1';
  const pointer = root + '.generation';
  if (generation === undefined) {
    try { generation = localStorage.getItem(pointer) || ''; } catch { generation = ''; }
  }
  const tail = generation ? '.memory.' + generation : '';
  const save = root + tail;
  return {
    mode, root, pointer, generation, save, pending:save + '.archive-pending',
    ...(cloudAccount ? {guide:root+'.guide',hint:root+'.hint',roster:root+'.roster',target:root+'.target',legacy:[]} : {
    guide:'idle_party.guide' + suffix + '.season-r3.v1' + tail,
    hint:'idle_party.hint' + suffix + '.season-r3.v1' + tail,
    roster:'idle_party.ui.showUnowned.' + mode + tail,
    target:'idle_party.ui.featuredTarget.' + mode + tail,
    legacy:['save','clock','guide','hint'].map(name => 'idle_party.' + name + suffix + '.v1')})
  };
}

export function removeRetiredMemories(options, current) {
  if (!current.generation) return;
  const original = seasonKeys(options,'');
  const roots = [original.save, original.guide, original.hint, original.roster, original.target];
  const keep = new Set([current.save,current.pending,current.guide,current.hint,current.roster,current.target]);
  for (let i=localStorage.length-1; i>=0; i--) {
    const key = localStorage.key(i);
    if (key && !keep.has(key) && (key===original.pending || roots.some(root=>key===root || key.startsWith(root+'.memory.'))))
      localStorage.removeItem(key);
  }
  for (const key of original.legacy) localStorage.removeItem(key);
}
