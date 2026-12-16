import { describe, expect, it } from 'vitest';
import { hashPassword } from '../lib/password.js';
import { StorageService } from '../lib/storage.js';
import { jsonRequest, makeApp } from '../test/helpers.js';

const adminCreds = { name: 'Admin', email: 'admin@test.local', password: 'adminpass123' };

async function seedAdmin(deps: Awaited<ReturnType<typeof makeApp>>['deps']) {
  const passwordHash = await hashPassword(adminCreds.password);
  return deps.users.create({
    ...adminCreds,
    passwordHash,
    role: 'admin',
    emailVerifiedAt: new Date().toISOString(),
  });
}

describe('GET /api/admin/products', () => {
  it('rejects unauthenticated requests', async () => {
    const { app } = makeApp();
    const { res } = await jsonRequest(app, 'GET', '/api/admin/products');
    expect(res.status).toBe(401);
  });

  it('rejects non-admin users', async () => {
    const { app, deps } = makeApp();
    const passwordHash = await hashPassword('pikachu123');
    await deps.users.create({
      name: 'Ash',
      email: 'ash@pallet.town',
      passwordHash,
      emailVerifiedAt: new Date().toISOString(),
    });
    const { data } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: 'ash@pallet.town',
      password: 'pikachu123',
    });
    const { res } = await jsonRequest(app, 'GET', '/api/admin/products', undefined, {
      authorization: `Bearer ${data.token}`,
    });
    expect(res.status).toBe(403);
  });

  it('returns products for an admin', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    expect(login.user.role).toBe('admin');

    const { res, data } = await jsonRequest(app, 'GET', '/api/admin/products', undefined, {
      authorization: `Bearer ${login.token}`,
    });
    expect(res.status).toBe(200);
    expect(data.products.length).toBeGreaterThan(0);
    expect(data.products.length).toBeLessThanOrEqual(10);
    expect(data.limit).toBe(10);
    expect(data.offset).toBe(0);
    expect(data.total).toBeGreaterThanOrEqual(data.products.length);
    expect(data.stats).toMatchObject({
      listings: data.total,
      unitsInStock: expect.any(Number),
      inventoryValueCents: expect.any(Number),
    });
    expect(data.hasMore).toBe(data.total > data.products.length);
  });

  it('pages and searches the catalog', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });

    const { data: first } = await jsonRequest(
      app,
      'GET',
      '/api/admin/products?limit=2&offset=0',
      undefined,
      { authorization: `Bearer ${login.token}` },
    );
    expect(first.products).toHaveLength(2);
    expect(first.limit).toBe(2);
    expect(first.hasMore).toBe(true);

    const { data: second } = await jsonRequest(
      app,
      'GET',
      '/api/admin/products?limit=2&offset=2',
      undefined,
      { authorization: `Bearer ${login.token}` },
    );
    expect(second.products).toHaveLength(2);
    expect(second.products[0].id).not.toBe(first.products[0].id);

    const { data: search } = await jsonRequest(
      app,
      'GET',
      '/api/admin/products?search=charizard',
      undefined,
      { authorization: `Bearer ${login.token}` },
    );
    expect(search.total).toBeGreaterThan(0);
    expect(search.products.length).toBeGreaterThan(0);

    const { data: boxes } = await jsonRequest(
      app,
      'GET',
      '/api/admin/products?category=booster-box',
      undefined,
      { authorization: `Bearer ${login.token}` },
    );
    expect(boxes.products.length).toBeGreaterThan(0);
    expect(boxes.products.every((product: { category: string }) => product.category === 'booster-box')).toBe(
      true,
    );
  });
});

describe('POST /api/auth/register', () => {
  it('always creates a customer account', async () => {
    const { app, deps } = makeApp();
    await jsonRequest(app, 'POST', '/api/auth/register', {
      email: 'misty@cerulean.city',
    });
    const user = await deps.users.findByEmail('misty@cerulean.city');
    expect(user?.role).toBe('customer');
  });
});

describe('POST /api/admin/card-image', () => {
  it('rejects unauthenticated requests', async () => {
    const { app } = makeApp();
    const { res } = await jsonRequest(app, 'POST', '/api/admin/card-image', {
      category: 'single-card',
      series: 'Mega Evolution',
      set: 'Ascended Heroes',
      cardNumber: '286',
      language: 'english',
    });
    expect(res.status).toBe(401);
  });

  it('returns 503 when storage is disabled', async () => {
    const { app, deps } = makeApp({
      storage: new StorageService({
        enabled: false,
        accessKeyId: '',
        secretAccessKey: '',
        region: '',
        bucket: '',
        cloudfrontUrl: '',
      }),
    });
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });

    const { res } = await jsonRequest(
      app,
      'POST',
      '/api/admin/card-image',
      {
        category: 'single-card',
        series: 'Mega Evolution',
        set: 'Ascended Heroes',
        cardNumber: '286',
        language: 'english',
      },
      { authorization: `Bearer ${login.token}` },
    );
    expect(res.status).toBe(503);
  });
});

describe('POST /api/admin/products', () => {
  it('creates a product for an admin', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });

    const { res, data } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Test Booster Pack',
        description: 'A sealed test booster pack for admin CRUD.',
        category: 'booster-pack',
        set: 'Temporal Forces',
        series: 'Scarlet & Violet',
        price: 599,
        stock: 12,
        accent: '#a855f7',
        images: ['products/test-pack.jpg'],
        releaseDate: '2024-01-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    expect(res.status).toBe(201);
    expect(data.product.name).toBe('Test Booster Pack');
    expect(data.product.images).toEqual(['products/test-pack.jpg']);
  });
});

describe('GET /api/admin/products/:id', () => {
  it('returns a product for an admin', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    const { data: created } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Edit Me Pack',
        description: 'Pack to edit later.',
        category: 'booster-pack',
        set: 'Temporal Forces',
        series: 'Scarlet & Violet',
        price: 499,
        stock: 5,
        accent: '#a855f7',
        images: ['products/edit-me.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    const { res, data } = await jsonRequest(
      app,
      'GET',
      `/api/admin/products/${created.product.id}`,
      undefined,
      { authorization: `Bearer ${login.token}` },
    );
    expect(res.status).toBe(200);
    expect(data.product.id).toBe(created.product.id);
  });
});

describe('POST /api/admin/products/:id/sell-in-store', () => {
  it('decrements stock by one for an admin till sale', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    const { data: created } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Till Sale Single',
        description: 'In-store sale test card.',
        category: 'single-card',
        set: '151',
        series: 'Scarlet & Violet',
        price: 2500,
        stock: 3,
        accent: '#a855f7',
        images: ['products/till-sale.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    const { res, data } = await jsonRequest(
      app,
      'POST',
      `/api/admin/products/${created.product.id}/sell-in-store`,
      { quantity: 1 },
      { authorization: `Bearer ${login.token}` },
    );

    expect(res.status).toBe(200);
    expect(data.product.stock).toBe(2);
    expect(data.order.status).toBe('fulfilled');
    expect(data.order.channel).toBe('in_store');
    expect(data.order.fulfillmentStep).toBe('delivered');
    expect(data.order.total).toBe(2500);
    expect(data.order.currency).toBe('sek');
    expect(data.order.lines).toHaveLength(1);
    expect(data.checkoutUrl).toBeUndefined();
  });

  it('rejects legacy Swish till payments (use Zettle POS instead)', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    const { data: created } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Swish Till Single',
        description: 'Legacy Swish path removed.',
        category: 'single-card',
        set: '151',
        series: 'Scarlet & Violet',
        price: 2500,
        stock: 2,
        accent: '#a855f7',
        images: ['products/swish-till.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    const { res } = await jsonRequest(
      app,
      'POST',
      `/api/admin/products/${created.product.id}/sell-in-store`,
      { quantity: 1, paymentMethod: 'swish' },
      { authorization: `Bearer ${login.token}` },
    );

    expect(res.status).toBe(400);
  });

  it('rejects when stock is empty', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    const { data: created } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Sold Out Single',
        description: 'No stock left.',
        category: 'single-card',
        set: '151',
        series: 'Scarlet & Violet',
        price: 2500,
        stock: 1,
        accent: '#a855f7',
        images: ['products/sold-out.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    await jsonRequest(
      app,
      'POST',
      `/api/admin/products/${created.product.id}/sell-in-store`,
      { quantity: 1 },
      { authorization: `Bearer ${login.token}` },
    );

    const { res, data } = await jsonRequest(
      app,
      'POST',
      `/api/admin/products/${created.product.id}/sell-in-store`,
      { quantity: 1 },
      { authorization: `Bearer ${login.token}` },
    );

    expect(res.status).toBe(409);
    expect(data.error).toMatch(/stock/i);
  });
});

describe('DELETE /api/admin/products/:id', () => {
  it('deletes a product for an admin', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    const { data: created } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Temp Pack',
        description: 'Will be deleted.',
        category: 'booster-pack',
        set: 'Temporal Forces',
        series: 'Scarlet & Violet',
        price: 499,
        stock: 3,
        accent: '#a855f7',
        images: ['products/temp.jpg'],
        releaseDate: '2024-01-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    const { res } = await jsonRequest(
      app,
      'DELETE',
      `/api/admin/products/${created.product.id}`,
      undefined,
      { authorization: `Bearer ${login.token}` },
    );
    expect(res.status).toBe(200);
    expect(await deps.products.getByIdOrSlug(created.product.id)).toBeUndefined();
  });
});

describe('PATCH /api/admin/products/:id', () => {
  it('updates a product for an admin', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    const { data: created } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Price Change Pack',
        description: 'Original description.',
        category: 'booster-pack',
        set: 'Temporal Forces',
        series: 'Scarlet & Violet',
        price: 499,
        stock: 5,
        accent: '#a855f7',
        images: ['products/price-change.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    const { res, data } = await jsonRequest(
      app,
      'PATCH',
      `/api/admin/products/${created.product.id}`,
      {
        name: 'Price Change Pack',
        description: 'Updated description.',
        category: 'booster-pack',
        set: 'Temporal Forces',
        series: 'Scarlet & Violet',
        price: 799,
        stock: 2,
        accent: '#a855f7',
        images: ['products/price-change.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
      },
      { authorization: `Bearer ${login.token}` },
    );

    expect(res.status).toBe(200);
    expect(data.product.price).toBe(799);
    expect(data.product.stock).toBe(2);
    expect(data.product.description).toBe('Updated description.');
  });

  it('keeps price when the product is linked to Zettle', async () => {
    const { app, deps } = makeApp();
    await seedAdmin(deps);
    const { data: login } = await jsonRequest(app, 'POST', '/api/auth/login', {
      email: adminCreds.email,
      password: adminCreds.password,
    });
    const { data: created } = await jsonRequest(
      app,
      'POST',
      '/api/admin/products',
      {
        name: 'Zettle Linked Pack',
        description: 'POS priced.',
        category: 'booster-pack',
        set: 'Temporal Forces',
        series: 'Scarlet & Violet',
        price: 12_500,
        stock: 5,
        accent: '#a855f7',
        images: ['products/zettle-linked.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
        sku: 'BP-ZTL-1',
        zettleProductUuid: '11111111-1111-1111-1111-111111111111',
        zettleVariantUuid: '22222222-2222-2222-2222-222222222222',
      },
      { authorization: `Bearer ${login.token}` },
    );

    const { res, data } = await jsonRequest(
      app,
      'PATCH',
      `/api/admin/products/${created.product.id}`,
      {
        name: 'Zettle Linked Pack',
        description: 'POS priced.',
        category: 'booster-pack',
        set: 'Temporal Forces',
        series: 'Scarlet & Violet',
        price: 99_999,
        stock: 3,
        accent: '#a855f7',
        images: ['products/zettle-linked.jpg'],
        releaseDate: '2024-06-01',
        language: 'english',
        rarity: 'rare',
        condition: 'near-mint',
        sku: 'BP-ZTL-1',
        zettleProductUuid: '11111111-1111-1111-1111-111111111111',
        zettleVariantUuid: '22222222-2222-2222-2222-222222222222',
      },
      { authorization: `Bearer ${login.token}` },
    );

    expect(res.status).toBe(200);
    expect(data.product.price).toBe(12_500);
    expect(data.product.stock).toBe(3);
  });
});
