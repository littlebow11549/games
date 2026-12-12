// Resolve all victims of one sweep on the same simulation step, before rendering.
// A critical contact outranks a finisher, then a normal hit. No delayed audio queue.
export class Contact {
  constructor() { this.reset(); }
  reset() { this.pending = null; this.last = -Infinity; }
  add(target, hero, options, crit, amount) {
    if (!(amount > 0) || options.quiet) return;
    const rank = crit ? 2 : options.heavy ? 1 : 0;
    if (this.pending && this.pending.rank >= rank) return;
    this.pending = { target, hero, options, rank };
  }
  flush(g) {
    const event = this.pending;
    this.pending = null;
    if (!event || g.pres.clock - this.last < .10) return false;
    this.last = g.pres.clock;
    const { target, hero, options, rank } = event;
    const priority = ['normal','heavy','crit'][rank];
    g.audio?.play(rank ? 'sfx_brave_heavy' : 'sfx_brave_hit');
    if (rank) {
      const crit = g.data.presentation.systemic.crit;
      const frame = rank === 2 ? crit.impactFrame : options.impactFrame;
      // Keep the existing impact panel, without a second audio transient on top of the sample.
      g.pres.impact({ intensity:.58, ...frame, hitstop:Math.max(frame?.hitstop ?? 0, rank === 2 ? .112 : .096), silent:true, local:true });
      const ono = rank === 2 ? crit.onomatopoeia : options.onomatopoeia;
      if (ono) g.ono(ono, target, priority, hero);
    } else {
      g.addHitstop(Math.max(options.stop ?? 0, options.skill ? .032 : .048));
    }
    g.spark(target, priority, hero);
    if (!g.reduceMotion) g.shake([.19,.37,.43][rank]);
    return true;
  }
}
