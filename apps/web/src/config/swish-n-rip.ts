import type { Product, ProductCategory } from '@akknerds/shared';

/** Tonight's live Rip & Ship board — display catalogue + Swish pay. */
export const SWISH_N_RIP = {
  title: 'Swish n Rip',
  path: '/swish-n-rip',
  /** Digits only national number (kept for ops; not shown on the board). */
  phoneNational: '0736886330',
  /** International form for Swish app links (46 + number without leading 0). */
  phoneInternational: '46736886330',
  /**
   * Prefill Swish message left empty so buyers type the product code
   * (e.g. BP-DR1). `edit=msg` keeps the field editable.
   */
  message: '',
  headline: 'Live Rip & Ship tonight on Instagram',
  blurb:
    'We rip packs live, you claim what lands. Scan the Swish QR, pay the pack price, and put the product code in the message. Then either pick up in store or request shipping for a shipping fee.',
  howItWorks: [
    'Pick a booster pack from the board and note its code',
    'Scan the Swish QR, pay that pack’s price, and write the code in the message',
    'Jump into the Instagram live and we rip it for you',
    'Pick up in store, or ask us to ship it for a shipping fee',
  ] as const,
  qrHint: 'Write the product code in the Swish message (for example BP-DR1)',
} as const;

const CATEGORY_PREFIX: Partial<Record<ProductCategory, string>> = {
  'booster-pack': 'BP',
  'booster-box': 'BB',
  'elite-trainer-box': 'ETB',
  'single-card': 'SC',
  'graded-slab': 'GS',
  bundle: 'BN',
  accessory: 'AC',
};

/** Set → short letters/digits for the code (Destined Rivals → DR, 151 → 151). */
export function swishNRipSetCode(set: string): string {
  const cleaned = set.trim().replace(/[^a-zA-Z0-9\s]/g, ' ');
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'XX';
  if (parts.length === 1 && /^\d+$/.test(parts[0]!)) return parts[0]!;
  return parts.map((part) => part[0]!.toUpperCase()).join('');
}

/**
 * Stable board code for Swish messages, e.g. Destined Rivals pack → BP-DR1.
 * Numeric sets stay compact: 151 pack → BP-151.
 */
export function swishNRipProductCode(
  product: Pick<Product, 'category' | 'set'>,
): string {
  const prefix = CATEGORY_PREFIX[product.category] ?? 'PR';
  const setCode = swishNRipSetCode(product.set);
  if (/^\d+$/.test(setCode)) return `${prefix}-${setCode}`;
  return `${prefix}-${setCode}1`;
}

/** Official Swish payment URL encoded into the QR (no locked amount). */
export function swishNRipQrValue(
  config: Pick<typeof SWISH_N_RIP, 'phoneInternational' | 'message'> = SWISH_N_RIP,
): string {
  const params = new URLSearchParams({
    sw: config.phoneInternational,
    edit: 'msg',
  });
  if (config.message) {
    params.set('msg', config.message);
  }
  return `https://app.swish.nu/1/p/sw/?${params.toString()}`;
}
