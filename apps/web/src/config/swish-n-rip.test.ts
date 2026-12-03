import { describe, expect, it } from 'vitest';
import {
  SWISH_N_RIP,
  SWISH_N_RIP_MANUAL_PRODUCTS,
  type SwishNRipBoardProduct,
  isSwishNRipFeaturedExtra,
  isSwishNRipHidden,
  isSwishNRipRipableBox,
  selectSwishNRipBoardProducts,
  swishNRipDisplayPriceOre,
  swishNRipProductCode,
  swishNRipQrValue,
  swishNRipSetCode,
  withSwishNRipBoardPrice,
} from './swish-n-rip';

describe('swishNRipQrValue', () => {
  it('builds the official Swish app payment URL without a locked message', () => {
    const url = new URL(swishNRipQrValue());
    expect(url.origin + url.pathname).toBe('https://app.swish.nu/1/p/sw/');
    expect(url.searchParams.get('sw')).toBe(SWISH_N_RIP.phoneInternational);
    expect(url.searchParams.get('msg')).toBeNull();
    expect(url.searchParams.get('edit')).toBe('msg');
    expect(url.searchParams.get('amt')).toBeNull();
  });

  it('includes a message when one is provided', () => {
    const url = new URL(
      swishNRipQrValue({
        phoneInternational: SWISH_N_RIP.phoneInternational,
        message: 'BP-DR1',
      }),
    );
    expect(url.searchParams.get('msg')).toBe('BP-DR1');
  });
});

describe('swishNRipProductCode', () => {
  it('builds BP-DR1 style codes from set initials', () => {
    expect(swishNRipSetCode('Destined Rivals')).toBe('DR');
    expect(
      swishNRipProductCode({
        id: 'bp-1',
        category: 'booster-pack',
        set: 'Destined Rivals',
      }),
    ).toBe('BP-DR1');
  });

  it('keeps numeric sets compact', () => {
    expect(
      swishNRipProductCode({ id: 'bp-151', category: 'booster-pack', set: '151' }),
    ).toBe('BP-151');
  });

  it('uses manual code overrides for board-only products', () => {
    expect(
      swishNRipProductCode({
        id: 'swish-manual-cbb4c-vol7-box',
        category: 'booster-box',
        set: 'Mega Evolution Black Star Promos',
      }),
    ).toBe('BB-GP71');
    expect(
      swishNRipProductCode({
        id: 'swish-manual-feraligatr-collection',
        category: 'booster-box',
        set: 'Ascended Heroes',
      }),
    ).toBe('BB-MF1');
  });
});

describe('swish n rip board prices', () => {
  it('applies tonight-only overrides in öre without changing other products', () => {
    expect(
      swishNRipDisplayPriceOre({
        id: 'prod_E0ubZSjUD8',
        name: 'Shiny Treasure Booster Box',
      }),
    ).toBe(169_900);
    expect(
      withSwishNRipBoardPrice({
        id: 'prod_g4PsWamvfW',
        name: '151 Mini Tin',
        price: 72_900,
        compareAtPrice: 80_000,
      }),
    ).toEqual({
      id: 'prod_g4PsWamvfW',
      name: '151 Mini Tin',
      price: 69_900,
      compareAtPrice: undefined,
    });
    expect(
      withSwishNRipBoardPrice({
        id: 'other',
        name: 'Destined Rivals Booster Pack',
        price: 13_900,
        compareAtPrice: 15_000,
      }).price,
    ).toBe(13_900);
  });
});

describe('swish n rip board selection', () => {
  it('hides the Black Bolt JP pack', () => {
    expect(
      isSwishNRipHidden({
        id: 'prod_HeWHLHLu5Z',
        name: 'Black Bolt Booster Pack',
        set: 'Black Bolt',
        category: 'booster-pack',
        language: 'japanese',
      }),
    ).toBe(true);
  });

  it('keeps only ripable booster boxes', () => {
    expect(
      isSwishNRipRipableBox({
        category: 'booster-box',
        name: 'Shiny Treasure Booster Box',
      }),
    ).toBe(true);
    expect(
      isSwishNRipRipableBox({
        category: 'booster-box',
        name: 'Prismatic Evolutions UPC',
      }),
    ).toBe(false);
  });

  it('keeps featured extras like Celebration Collection and 151 Mini Tin', () => {
    expect(
      isSwishNRipFeaturedExtra({
        id: 'prod_RF7ENuOigv',
        name: 'Celebration Collection Box',
      }),
    ).toBe(true);
    expect(
      isSwishNRipFeaturedExtra({
        id: 'prod_g4PsWamvfW',
        name: '151 Mini Tin',
      }),
    ).toBe(true);
    expect(
      isSwishNRipFeaturedExtra({
        id: 'x',
        name: 'Ascended Heroes Mega Feraligatr ex Collection Box',
      }),
    ).toBe(true);
    expect(
      isSwishNRipFeaturedExtra({
        id: 'y',
        name: 'CBB4C: Gem Pack Vol. 7 Box',
      }),
    ).toBe(true);
  });

  it('merges packs, boxes, extras and drops hidden products', () => {
    const packs: SwishNRipBoardProduct[] = [
      {
        id: 'bp-1',
        name: 'Destined Rivals Booster Pack',
        set: 'Destined Rivals',
        category: 'booster-pack',
        language: 'english',
      },
      {
        id: 'prod_HeWHLHLu5Z',
        name: 'Black Bolt Booster Pack',
        set: 'Black Bolt',
        category: 'booster-pack',
        language: 'japanese',
      },
    ];
    const boxes: SwishNRipBoardProduct[] = [
      {
        id: 'bb-1',
        name: 'Shiny Treasure Booster Box',
        set: 'Paldean Fates',
        category: 'booster-box',
        language: 'japanese',
      },
      {
        id: 'bb-2',
        name: 'Holiday Calendar 2023',
        set: 'Holiday Calendar 2023',
        category: 'booster-box',
        language: 'english',
      },
      {
        id: 'prod_RF7ENuOigv',
        name: 'Celebration Collection Box',
        set: '30th Celebration (English)',
        category: 'booster-box',
        language: 'english',
      },
    ];
    const extras: SwishNRipBoardProduct[] = [
      {
        id: 'prod_g4PsWamvfW',
        name: '151 Mini Tin',
        set: 'Scarlet & Violet - 151',
        category: 'bundle',
        language: 'english',
      },
    ];
    const board = selectSwishNRipBoardProducts(packs, boxes, extras, []);

    expect(board.map((product) => product.id)).toEqual([
      'prod_g4PsWamvfW',
      'bb-1',
      'prod_RF7ENuOigv',
      'bp-1',
    ]);
  });

  it('puts manual board products first when the catalogue is missing them', () => {
    const board = selectSwishNRipBoardProducts([], [], [], SWISH_N_RIP_MANUAL_PRODUCTS);
    expect(board.map((product) => product.name)).toEqual([
      'CBB4C: Gem Pack Vol. 7 Box',
      'Ascended Heroes Mega Feraligatr ex Collection Box',
    ]);
  });
});
