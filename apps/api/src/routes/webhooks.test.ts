import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadEnv } from '../env.js';
import { PaymentService } from '../lib/payments.js';

describe('PayPal capture webhook', () => {
  it('settles a pending order after mock capture', async () => {
    const env = loadEnv({ PAYPAL_API_KEY: '', PAYPAL_SECRET_KEY: '' });
    const { app, deps } = createApp({ env, payments: new PaymentService(env) });

    const order = await deps.orders.create({
      email: 'buyer@example.com',
      lines: [{ productId: 'p1', name: 'Card', unitPrice: 1000, quantity: 1 }],
      subtotal: 1000,
      shipping: 0,
      total: 1000,
      currency: 'sek',
    });
    await deps.orders.attachSession(order.id, `PAYPAL_MOCK_${order.id}`);

    const res = await app.request('/api/webhooks/paypal/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ orderId: order.id, paypalOrderId: `PAYPAL_MOCK_${order.id}` }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.status).toBe('paid');

    const settled = await deps.orders.get(order.id);
    expect(settled?.status).toBe('paid');
  });

  it('ignores unsigned webhook events', async () => {
    const env = loadEnv({
      PAYPAL_API_KEY: 'test_paypal_client',
      PAYPAL_SECRET_KEY: 'test_secret',
      PAYPAL_WEBHOOK_ID: 'wh_test',
    });
    const { app, deps } = createApp({ env, payments: new PaymentService(env) });
    const order = await deps.orders.create({
      email: 'buyer@example.com',
      lines: [{ productId: 'p1', name: 'Card', unitPrice: 1000, quantity: 1 }],
      subtotal: 1000,
      shipping: 0,
      total: 1000,
      currency: 'sek',
    });
    await deps.orders.attachSession(order.id, `PAYPAL_TEST_${order.id}`);

    const res = await app.request('/api/webhooks/paypal', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'paypal-transmission-id': 'forged',
      },
      body: JSON.stringify({
        event_type: 'PAYMENT.CAPTURE.COMPLETED',
        resource: {
          custom_id: order.id,
          supplementary_data: { related_ids: { order_id: `PAYPAL_TEST_${order.id}` } },
        },
      }),
    });
    expect(res.status).toBe(200);
    expect((await deps.orders.get(order.id))?.status).toBe('pending');
  });

  it('settles once for a valid signed capture webhook', async () => {
    const env = loadEnv({
      PAYPAL_API_KEY: 'test_paypal_client',
      PAYPAL_SECRET_KEY: 'test_secret',
      PAYPAL_WEBHOOK_ID: 'wh_test',
    });
    const { app, deps } = createApp({ env, payments: new PaymentService(env) });
    const order = await deps.orders.create({
      email: 'buyer@example.com',
      lines: [{ productId: 'p1', name: 'Card', unitPrice: 1000, quantity: 1 }],
      subtotal: 1000,
      shipping: 0,
      total: 1000,
      currency: 'sek',
    });
    await deps.orders.attachSession(order.id, `PAYPAL_TEST_${order.id}`);

    const payload = JSON.stringify({
      event_type: 'PAYMENT.CAPTURE.COMPLETED',
      resource: {
        custom_id: order.id,
        supplementary_data: { related_ids: { order_id: `PAYPAL_TEST_${order.id}` } },
      },
    });

    const headers = {
      'content-type': 'application/json',
      'paypal-transmission-id': 'valid',
    };

    const first = await app.request('/api/webhooks/paypal', {
      method: 'POST',
      headers,
      body: payload,
    });
    expect(first.status).toBe(200);
    expect((await deps.orders.get(order.id))?.status).toBe('paid');

    const second = await app.request('/api/webhooks/paypal', {
      method: 'POST',
      headers,
      body: payload,
    });
    expect(second.status).toBe(200);
    expect((await deps.orders.get(order.id))?.status).toBe('paid');
  });

  it('returns 410 for legacy Stripe webhook path', async () => {
    const { app } = createApp();
    const res = await app.request('/api/webhooks/stripe', { method: 'POST' });
    expect(res.status).toBe(410);
  });

  it('applies absolute stock from Zettle InventoryBalanceChanged', async () => {
    const { app, deps } = createApp();
    const product = (await deps.products.list())[0]!;
    await deps.products.setStock(product.id, 9);
    // Link variant uuid in-memory
    const linked = await deps.products.update(product.id, {
      name: product.name,
      description: product.description,
      category: product.category,
      set: product.set,
      series: product.series,
      price: product.price,
      stock: 9,
      accent: product.accent,
      images: product.images.length ? product.images : ['products/x.jpg'],
      rarity: product.rarity ?? 'rare',
      condition: product.condition ?? 'near-mint',
      language: product.language,
      releaseDate: product.releaseDate,
      zettleProductUuid: '11111111-1111-1111-1111-111111111111',
      zettleVariantUuid: '22222222-2222-2222-2222-222222222222',
    });
    expect(linked?.zettleVariantUuid).toBe('22222222-2222-2222-2222-222222222222');

    const res = await app.request('/api/webhooks/zettle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        eventName: 'InventoryBalanceChanged',
        payload: {
          balanceAfter: [
            {
              variantUuid: '22222222-2222-2222-2222-222222222222',
              balance: '4',
            },
          ],
        },
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.updated).toBe(1);
    expect((await deps.products.getByIdOrSlug(product.id))?.stock).toBe(4);
  });

  it('applies SEK price from Zettle ProductUpdated', async () => {
    const { app, deps } = createApp();
    const product = (await deps.products.list())[0]!;
    await deps.products.update(product.id, {
      name: product.name,
      description: product.description,
      category: product.category,
      set: product.set,
      series: product.series,
      price: product.price,
      stock: product.stock,
      accent: product.accent,
      images: product.images.length ? product.images : ['products/x.jpg'],
      rarity: product.rarity ?? 'rare',
      condition: product.condition ?? 'near-mint',
      language: product.language,
      releaseDate: product.releaseDate,
      zettleProductUuid: '11111111-1111-1111-1111-111111111111',
      zettleVariantUuid: '33333333-3333-3333-3333-333333333333',
    });

    const res = await app.request('/api/webhooks/zettle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        eventName: 'ProductUpdated',
        payload: JSON.stringify({
          newEntity: {
            uuid: '11111111-1111-1111-1111-111111111111',
            variants: [
              {
                uuid: '33333333-3333-3333-3333-333333333333',
                price: { amount: 45_500, currencyId: 'SEK' },
              },
            ],
          },
        }),
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.updated).toBe(1);
    expect((await deps.products.getByIdOrSlug(product.id))?.price).toBe(45_500);
  });

  it('ignores non-SEK ProductUpdated prices', async () => {
    const { app, deps } = createApp();
    const product = (await deps.products.list())[0]!;
    const originalPrice = product.price;
    await deps.products.update(product.id, {
      name: product.name,
      description: product.description,
      category: product.category,
      set: product.set,
      series: product.series,
      price: originalPrice,
      stock: product.stock,
      accent: product.accent,
      images: product.images.length ? product.images : ['products/x.jpg'],
      rarity: product.rarity ?? 'rare',
      condition: product.condition ?? 'near-mint',
      language: product.language,
      releaseDate: product.releaseDate,
      zettleProductUuid: '11111111-1111-1111-1111-111111111111',
      zettleVariantUuid: '44444444-4444-4444-4444-444444444444',
    });

    const res = await app.request('/api/webhooks/zettle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        eventName: 'ProductUpdated',
        payload: {
          newEntity: {
            variants: [
              {
                uuid: '44444444-4444-4444-4444-444444444444',
                price: { amount: 99_00, currencyId: 'EUR' },
              },
            ],
          },
        },
      }),
    });
    expect(res.status).toBe(200);
    expect((await res.json()).updated).toBe(0);
    expect((await deps.products.getByIdOrSlug(product.id))?.price).toBe(originalPrice);
  });
});
