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
    'Pick a product from the board',
    'Scan the Swish QR and pay',
    'Jump into the Instagram LIVE',
    'We will rip the product for you',
  ] as const,
  qrTitle: 'Important',
  qrHint: 'In the Swish message, write the Swish product number from the card you buy.',
  qrExample: 'Example: BP-DR1',
} as const;

/** Explicit board exclusions (ids from production catalogue). */
export const SWISH_N_RIP_HIDDEN_IDS = new Set<string>([
  'prod_HeWHLHLu5Z', // Black Bolt Booster Pack (JP)
]);

/**
 * Tonight-only display prices on the Swish n Rip board (SEK öre).
 * Does not change catalogue / checkout prices anywhere else.
 */
export const SWISH_N_RIP_PRICE_OVERRIDES_ORE: Record<string, number> = {
  prod_E0ubZSjUD8: 169_900, // Shiny Treasure Booster Box → 1 699 kr
  prod_g4PsWamvfW: 69_900, // 151 Mini Tin → 699 kr
  prod_RF7ENuOigv: 73_900, // Celebration Collection Box → 739 kr
  prod_9j6W7XEldr: 129_900, // Collect 151 Surprise Slim Booster Box → 1 299 kr
  prod_X3iiaU_Ngb: 149_900, // Mega Dream Ex Booster Box → 1 499 kr
};

const SWISH_N_RIP_PRICE_OVERRIDE_NAMES: { match: RegExp; ore: number }[] = [
  { match: /^shiny\s+treasure\s+booster\s+box$/i, ore: 169_900 },
  { match: /^151\s+mini\s+tin$/i, ore: 69_900 },
  { match: /^celebration\s+collection\s+box$/i, ore: 73_900 },
  { match: /^collect\s+151\s+surprise\s+slim\s+booster\s+box$/i, ore: 129_900 },
  { match: /^mega\s+dream\s+ex\s+booster\s+box$/i, ore: 149_900 },
];

/** Board-only price for display; catalogue price unchanged. */
export function swishNRipDisplayPriceOre(
  product: Pick<Product, 'id' | 'name'>,
): number | undefined {
  const byId = SWISH_N_RIP_PRICE_OVERRIDES_ORE[product.id];
  if (typeof byId === 'number') return byId;
  return SWISH_N_RIP_PRICE_OVERRIDE_NAMES.find((entry) => entry.match.test(product.name))?.ore;
}

/** Clone product fields with tonight's board price (no compare-at badge). */
export function withSwishNRipBoardPrice<T extends Pick<Product, 'id' | 'name' | 'price' | 'compareAtPrice'>>(
  product: T,
): T {
  const override = swishNRipDisplayPriceOre(product);
  if (override == null) return product;
  return {
    ...product,
    price: override,
    compareAtPrice: undefined,
  };
}

/**
 * Extra sealed products for tonight's board (not plain ripable booster boxes).
 * Ids from production; name patterns also match if the catalogue title differs slightly.
 */
export const SWISH_N_RIP_EXTRA_IDS = new Set<string>([
  'prod_RF7ENuOigv', // Celebration Collection Box
  'prod_g4PsWamvfW', // 151 Mini Tin
]);

const SWISH_N_RIP_EXTRA_NAME_PATTERNS: RegExp[] = [
  /celebration\s+collection\s+box/i,
  /feraligatr/i,
  /^151\s+mini\s+tin$/i,
  /gem\s+pack\s+vol\.?\s*7\s+box/i,
  /cbb4c:?\s*.*gem\s+pack.*vol\.?\s*7\s+box/i,
  /cbb7c:?\s*.*gem\s+pack.*vol\.?\s*7\s+box/i,
];

export type SwishNRipBoardProduct = Pick<
  Product,
  'id' | 'name' | 'set' | 'category' | 'language'
>;

/** Hide products that should not appear on tonight's board. */
export function isSwishNRipHidden(product: SwishNRipBoardProduct): boolean {
  if (SWISH_N_RIP_HIDDEN_IDS.has(product.id)) return true;
  const haystack = `${product.name} ${product.set}`;
  return (
    product.category === 'booster-pack' &&
    product.language === 'japanese' &&
    /black\s*bolt/i.test(haystack)
  );
}

/**
 * Booster boxes we can open and rip live (not UPCs, calendars, poster sets, etc.).
 */
export function isSwishNRipRipableBox(product: Pick<Product, 'category' | 'name'>): boolean {
  return product.category === 'booster-box' && /booster\s*box/i.test(product.name);
}

/** Hand-picked extras for tonight (collection boxes, mini tins, gem boxes, …). */
export function isSwishNRipFeaturedExtra(product: Pick<Product, 'id' | 'name'>): boolean {
  if (SWISH_N_RIP_EXTRA_IDS.has(product.id)) return true;
  // Feraligatr extras should be collection boxes, not random singles.
  if (/feraligatr/i.test(product.name)) {
    return /collection\s+box|ex\s+collection/i.test(product.name);
  }
  return SWISH_N_RIP_EXTRA_NAME_PATTERNS.some((pattern) => pattern.test(product.name));
}

function dedupeById<T extends { id: string }>(products: readonly T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const product of products) {
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    out.push(product);
  }
  return out;
}

/** Packs + ripable boxes + featured extras, with hidden products removed. Packs first. */
export function selectSwishNRipBoardProducts<T extends SwishNRipBoardProduct>(
  packs: readonly T[],
  boxes: readonly T[],
  extras: readonly T[] = [],
): T[] {
  const visiblePacks = packs.filter((product) => !isSwishNRipHidden(product));
  const visibleBoxes = boxes.filter(
    (product) =>
      !isSwishNRipHidden(product) &&
      (isSwishNRipRipableBox(product) || isSwishNRipFeaturedExtra(product)),
  );
  const visibleExtras = extras.filter(
    (product) => !isSwishNRipHidden(product) && isSwishNRipFeaturedExtra(product),
  );
  return dedupeById([...visiblePacks, ...visibleBoxes, ...visibleExtras]);
}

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
  config: { phoneInternational: string; message?: string } = SWISH_N_RIP,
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
