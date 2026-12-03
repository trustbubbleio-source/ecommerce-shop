import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@akknerds/api-client';
import { makeProduct, renderApp } from '../test/utils';

beforeEach(() => vi.restoreAllMocks());

describe('SwishNRipPage', () => {
  it('shows packs and ripable boxes, and hides Black Bolt JP', async () => {
    const pack = makeProduct({
      id: 'bp-1',
      slug: 'destined-rivals-pack',
      name: 'Destined Rivals Booster Pack',
      category: 'booster-pack',
      set: 'Destined Rivals',
      price: 13_900,
    });
    const hiddenPack = makeProduct({
      id: 'prod_HeWHLHLu5Z',
      slug: 'black-bolt-jp',
      name: 'Black Bolt Booster Pack',
      category: 'booster-pack',
      set: 'Black Bolt',
      language: 'japanese',
      price: 10_900,
    });
    const ripableBox = makeProduct({
      id: 'bb-1',
      slug: 'shiny-treasure-box',
      name: 'Shiny Treasure Booster Box',
      category: 'booster-box',
      set: 'Paldean Fates',
      language: 'japanese',
      price: 189_900,
    });
    const sealedCollectible = makeProduct({
      id: 'bb-2',
      slug: 'prism-upc',
      name: 'Prismatic Evolutions UPC',
      category: 'booster-box',
      set: 'Prismatic Evolutions',
      price: 369_900,
    });
    const celebration = makeProduct({
      id: 'prod_RF7ENuOigv',
      slug: 'celebration-collection-box',
      name: 'Celebration Collection Box',
      category: 'booster-box',
      set: '30th Celebration (English)',
      price: 74_900,
    });
    const miniTin = makeProduct({
      id: 'prod_g4PsWamvfW',
      slug: '151-mini-tin',
      name: '151 Mini Tin',
      category: 'bundle',
      set: 'Scarlet & Violet - 151',
      price: 72_900,
    });

    vi.spyOn(api, 'listProducts').mockImplementation(async (query) => {
      const products =
        query?.category === 'booster-box'
          ? [ripableBox, sealedCollectible, celebration]
          : query?.category === 'bundle'
            ? [miniTin]
            : [pack, hiddenPack];
      return {
        products,
        total: products.length,
        hasMore: false,
        limit: 48,
        offset: 0,
      };
    });

    renderApp('/swish-n-rip');

    expect(await screen.findByRole('heading', { name: 'Swish n Rip' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: pack.name })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: ripableBox.name })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: celebration.name })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: miniTin.name })).toBeInTheDocument();
    expect(screen.queryByText(hiddenPack.name)).not.toBeInTheDocument();
    expect(screen.queryByText(sealedCollectible.name)).not.toBeInTheDocument();
    expect(screen.getAllByText('Swish product number').length).toBeGreaterThan(0);
    expect(screen.getByText('BP-DR1')).toBeInTheDocument();
    expect(screen.getByText('BB-PF1')).toBeInTheDocument();
    expect(screen.getByText('Important')).toBeInTheDocument();
    expect(
      screen.getByText(/In the Swish message, write the Swish product number/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Example: BP-DR1')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: new RegExp(pack.name, 'i') })).not.toBeInTheDocument();
  });
});
