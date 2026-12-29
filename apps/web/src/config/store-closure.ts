/**
 * Temporary physical-store closure after the Båstad break-in.
 * Flip `active` to false when the shop reopens, then restore holiday / weekly hours.
 */
export const STORE_CLOSURE = {
  active: true,
  startedOn: '2026-12-29',
  /** First Monday after New Year — aiming to reopen, not a confirmed date. */
  targetReopenOn: '2027-01-04',
  targetReopenLabel: 'Monday 4 January 2027',
  eyebrow: 'Store update',
  title: 'We had a break-in at our Båstad store',
  summary:
    'We are very sad. Someone broke into our Pokémon store, and we are limited right now. The shop is closed until further notice.',
  reopenAim:
    'We do not yet know the exact reopening day. We are aiming for Monday 4 January 2027, and we will update this page when we know more.',
  onlineNote: 'The online shop remains open, and we will keep you posted here and on social media.',
  hoursSummary:
    'The Båstad store is closed until further notice after a break-in. We are aiming to reopen Monday 4 January 2027. Online orders continue.',
} as const;

export function isStoreClosedUntilFurtherNotice(): boolean {
  return STORE_CLOSURE.active;
}
