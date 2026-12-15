import { describe, expect, it } from 'vitest';
import { jsonRequest, makeApp } from '../test/helpers.js';

describe('GET /api/products', () => {
  it('lists all products', async () => {
    const { app } = makeApp();
    const { res, data } = await jsonRequest(app, 'GET', '/api/products');
    expect(res.status).toBe(200);
    expect(data.products.length).toBeGreaterThan(0);
    expect(data.total).toBe(data.products.length);
    expect(data.hasMore).toBe(false);
  });

  it('pages with limit and offset and reports hasMore', async () => {
    const { app } = makeApp();
    const { data: first } = await jsonRequest(app, 'GET', '/api/products?limit=2&offset=0');
    expect(first.products).toHaveLength(2);
    expect(first.total).toBeGreaterThan(2);
    expect(first.hasMore).toBe(true);
    expect(first.offset).toBe(0);
    expect(first.limit).toBe(2);

    const { data: second } = await jsonRequest(app, 'GET', '/api/products?limit=2&offset=2');
    expect(second.products).toHaveLength(2);
    expect(second.products[0].id).not.toBe(first.products[0].id);
    expect(second.offset).toBe(2);
  });

  it('filters by category', async () => {
    const { app } = makeApp();
    const { data } = await jsonRequest(app, 'GET', '/api/products?category=booster-box');
    expect(data.products.every((p: { category: string }) => p.category === 'booster-box')).toBe(
      true,
    );
  });

  it('filters featured products and respects limit', async () => {
    const { app } = makeApp();
    const { data } = await jsonRequest(app, 'GET', '/api/products?featured=true&limit=2');
    expect(data.products.length).toBeLessThanOrEqual(2);
    expect(data.products.every((p: { featured: boolean }) => p.featured)).toBe(true);
  });

  it('sorts by price ascending', async () => {
    const { app } = makeApp();
    const { data } = await jsonRequest(app, 'GET', '/api/products?sort=price-asc');
    const prices = data.products.map((p: { price: number }) => p.price);
    expect([...prices]).toEqual([...prices].sort((a, b) => a - b));
  });

  it('searches by keyword', async () => {
    const { app } = makeApp();
    const { data } = await jsonRequest(app, 'GET', '/api/products?search=charizard');
    expect(data.products.length).toBeGreaterThan(0);
  });

  it('filters by language and condition', async () => {
    const { app } = makeApp();
    const { data: singles } = await jsonRequest(app, 'GET', '/api/products?category=single-card');
    const sample = singles.products.find(
      (p: { language?: string; condition?: string }) => p.language && p.condition,
    );
    if (!sample) return;
    const { data } = await jsonRequest(
      app,
      'GET',
      `/api/products?language=${sample.language}&condition=${sample.condition}`,
    );
    expect(data.products.length).toBeGreaterThan(0);
    expect(
      data.products.every(
        (p: { language?: string; condition?: string }) =>
          p.language === sample.language && p.condition === sample.condition,
      ),
    ).toBe(true);
  });

  it('filters by artist', async () => {
    const { app, deps } = makeApp();
    await deps.products.create({
      name: 'Artist Filter Single',
      description: 'Has illustrator set.',
      category: 'single-card',
      set: '151',
      series: 'Scarlet & Violet',
      price: 1999,
      stock: 3,
      accent: '#a855f7',
      images: ['products/test.png'],
      language: 'english',
      rarity: 'rare',
      condition: 'near-mint',
      artist: 'Filter Test Artist',
      releaseDate: '2026-01-01',
    });

    const { data } = await jsonRequest(
      app,
      'GET',
      '/api/products?category=single-card&artist=Filter%20Test%20Artist',
    );
    expect(data.products.length).toBeGreaterThan(0);
    expect(
      data.products.every((p: { artist?: string }) => p.artist === 'Filter Test Artist'),
    ).toBe(true);

    const { data: meta } = await jsonRequest(app, 'GET', '/api/products/meta');
    expect(meta.artists).toContain('Filter Test Artist');
  });

  it('rejects an invalid sort value', async () => {
    const { app } = makeApp();
    const { res } = await jsonRequest(app, 'GET', '/api/products?sort=bogus');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/products/meta', () => {
  it('returns categories, series, artists and a price range', async () => {
    const { app } = makeApp();
    const { res, data } = await jsonRequest(app, 'GET', '/api/products/meta');
    expect(res.status).toBe(200);
    expect(data.categories.length).toBeGreaterThan(0);
    expect(data.series.length).toBeGreaterThan(0);
    expect(Array.isArray(data.artists)).toBe(true);
    expect(data.priceRange.max).toBeGreaterThanOrEqual(data.priceRange.min);
  });
});

describe('GET /api/products/:idOrSlug', () => {
  it('finds a product by id', async () => {
    const { app } = makeApp();
    const { res, data } = await jsonRequest(app, 'GET', '/api/products/bb-151');
    expect(res.status).toBe(200);
    expect(data.product.id).toBe('bb-151');
  });

  it('finds a product by slug', async () => {
    const { app } = makeApp();
    const { data: list } = await jsonRequest(app, 'GET', '/api/products');
    const slug = list.products[0].slug;
    const { res, data } = await jsonRequest(app, 'GET', `/api/products/${slug}`);
    expect(res.status).toBe(200);
    expect(data.product.slug).toBe(slug);
  });

  it('returns 404 for an unknown product', async () => {
    const { app } = makeApp();
    const { res } = await jsonRequest(app, 'GET', '/api/products/nope');
    expect(res.status).toBe(404);
  });

  it('hides store-only products from the catalogue but allows detail via QR/direct URL', async () => {
    const { app, deps } = makeApp();
    const created = await deps.products.create({
      name: 'Store Only Sleeves',
      description: 'In-store QR product only.',
      category: 'accessory',
      set: 'Accessories',
      series: 'Protection',
      price: 999,
      stock: 5,
      accent: '#a855f7',
      images: ['products/test.png'],
      storeOnly: true,
      language: 'english',
      rarity: 'common',
      condition: 'near-mint',
      releaseDate: '2026-01-01',
    });

    const { data: list } = await jsonRequest(app, 'GET', '/api/products?category=accessory');
    expect(list.products.every((p: { id: string }) => p.id !== created.id)).toBe(true);

    const { data: kioskList } = await jsonRequest(
      app,
      'GET',
      '/api/products?category=accessory&includeStoreOnly=true',
    );
    expect(kioskList.products.some((p: { id: string }) => p.id === created.id)).toBe(true);

    const { res, data } = await jsonRequest(app, 'GET', `/api/products/${created.slug}`);
    expect(res.status).toBe(200);
    expect(data.product.id).toBe(created.id);
    expect(data.product.storeOnly).toBe(true);
  });

  it('returns 404 for inactive products on the public detail page', async () => {
    const { app, deps } = makeApp();
    const created = await deps.products.create({
      name: 'Retired Pack',
      description: 'Fully offline.',
      category: 'booster-pack',
      set: 'Mixed',
      series: 'Scarlet & Violet',
      price: 499,
      stock: 1,
      accent: '#a855f7',
      images: ['products/test.png'],
      inactive: true,
      language: 'english',
      rarity: 'common',
      condition: 'near-mint',
      releaseDate: '2026-01-01',
    });

    const { res } = await jsonRequest(app, 'GET', `/api/products/${created.slug}`);
    expect(res.status).toBe(404);
  });
});
