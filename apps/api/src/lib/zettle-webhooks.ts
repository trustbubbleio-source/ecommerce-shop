/**
 * Parsers for PayPal Zettle Pusher payloads (Inventory + Product Library).
 * Amounts from the Product Library API are minor units (öre for SEK).
 */

export type ZettleVariantPrice = {
  variantUuid: string;
  /** SEK öre (or other currency minor units from Zettle). */
  priceOre: number;
  currencyId: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseAmount(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  if (typeof raw === 'string' && raw.trim()) {
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

/**
 * Extract variant prices from a ProductUpdated (or ProductCreated) payload.
 * Accepts either the parsed library entity or `{ newEntity: … }`.
 */
export function extractZettleVariantPrices(payload: Record<string, unknown>): ZettleVariantPrice[] {
  const entity = asRecord(payload.newEntity) ?? payload;
  const variants = Array.isArray(entity.variants) ? entity.variants : [];
  const out: ZettleVariantPrice[] = [];

  for (const row of variants) {
    const variant = asRecord(row);
    if (!variant) continue;
    const variantUuid = typeof variant.uuid === 'string' ? variant.uuid.trim() : '';
    const priceObj = asRecord(variant.price);
    if (!variantUuid || !priceObj) continue;

    const priceOre = parseAmount(priceObj.amount);
    if (!Number.isFinite(priceOre) || priceOre <= 0) continue;

    const currencyId =
      typeof priceObj.currencyId === 'string' && priceObj.currencyId.trim()
        ? priceObj.currencyId.trim().toUpperCase()
        : 'SEK';

    out.push({ variantUuid, priceOre, currencyId });
  }

  return out;
}

/** Shop catalogue is SEK-only — ignore other Zettle currencies. */
export function isShopCurrency(currencyId: string): boolean {
  return currencyId.toUpperCase() === 'SEK';
}
