import { describe, expect, it } from 'vitest';
import { extractZettleVariantPrices, isShopCurrency } from './zettle-webhooks.js';

describe('extractZettleVariantPrices', () => {
  it('reads prices from ProductUpdated newEntity variants', () => {
    const prices = extractZettleVariantPrices({
      newEntity: {
        uuid: '11111111-1111-1111-1111-111111111111',
        variants: [
          {
            uuid: '22222222-2222-2222-2222-222222222222',
            price: { amount: 39_900, currencyId: 'SEK' },
          },
        ],
      },
    });
    expect(prices).toEqual([
      {
        variantUuid: '22222222-2222-2222-2222-222222222222',
        priceOre: 39_900,
        currencyId: 'SEK',
      },
    ]);
  });

  it('skips non-positive and incomplete variant rows', () => {
    const prices = extractZettleVariantPrices({
      newEntity: {
        variants: [
          { uuid: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', price: { amount: 0, currencyId: 'SEK' } },
          { uuid: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', price: { amount: -100, currencyId: 'SEK' } },
          { price: { amount: 1000, currencyId: 'SEK' } },
          { uuid: 'cccccccc-cccc-cccc-cccc-cccccccccccc' },
        ],
      },
    });
    expect(prices).toEqual([]);
  });

  it('defaults missing currency to SEK', () => {
    const prices = extractZettleVariantPrices({
      variants: [
        {
          uuid: '22222222-2222-2222-2222-222222222222',
          price: { amount: '12500' },
        },
      ],
    });
    expect(prices).toEqual([
      {
        variantUuid: '22222222-2222-2222-2222-222222222222',
        priceOre: 12_500,
        currencyId: 'SEK',
      },
    ]);
  });
});

describe('isShopCurrency', () => {
  it('accepts SEK only', () => {
    expect(isShopCurrency('SEK')).toBe(true);
    expect(isShopCurrency('sek')).toBe(true);
    expect(isShopCurrency('EUR')).toBe(false);
  });
});
