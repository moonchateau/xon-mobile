/**
 * Rules that deliberately differ from the mockup. Everything else in the
 * reducer and selectors is a 1:1 port, and `npm run parity` switches these off
 * to prove it; nothing else should ever set them.
 */
export const CHANGES = {
  /**
   * When work fails for good (cancelled, or a dispute lost) on a quest that has
   * already closed, its reward goes back to the brand. The mockup leaves it in
   * escrow forever. Likewise, closing a quest also refunds slots lost that way.
   */
  refundFailedWork: true,
  /**
   * A quest can't be taken after its last day. Its label then has to be right:
   * the mockup's is a day late ("Besok" on the last day, "Hari ini" the day after).
   */
  enforceEndDate: true,
  /** A quest can only be taken by players matching the brand's city / rating filter, unless invited. */
  enforcePlayerFilter: true,
};
