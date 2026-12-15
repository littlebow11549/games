// Scope every progression key to this game, save mode and season.
export function seasonKeys({dev = false, preview = false} = {}) {
  const mode = dev ? 'dev' : preview ? 'preview' : 'normal';
  const suffix = mode === 'normal' ? '' : '.' + mode;
  return {
    mode,
    save:'idle_party.save' + suffix + '.season-r3.v1',
    guide:'idle_party.guide' + suffix + '.season-r3.v1',
    hint:'idle_party.hint' + suffix + '.season-r3.v1',
    legacy:['save','clock','guide','hint'].map(name => 'idle_party.' + name + suffix + '.v1')
  };
}
