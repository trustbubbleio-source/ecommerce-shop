import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SHOP_PAGE_SIZE, api } from '@akknerds/api-client';
import { makeProduct, renderApp } from '../../test/utils';

beforeEach(() => vi.restoreAllMocks());

function mockHomeRows() {
  return vi.spyOn(api, 'listProducts').mockImplementation(async (query) => {
    if (query?.isNew) {
      return {
        products: [makeProduct({ id: 'new-1', name: 'New Drop Box', isNew: true })],
        total: 1,
        hasMore: false,
        limit: 24,
        offset: 0,
      };
    }
    if (query?.featured) {
      return {
        products: [makeProduct({ id: 'feat-1', name: 'Exclusive Bundle', featured: true })],
        total: 1,
        hasMore: false,
        limit: 24,
        offset: 0,
      };
    }
    if (query?.category === 'single-card') {
      return {
        products: [
          makeProduct({
            id: 'single-1',
            name: 'Charizard Single',
            category: 'single-card',
            slug: 'charizard-single',
          }),
        ],
        total: 1,
        hasMore: false,
        limit: query.limit ?? 24,
        offset: 0,
      };
    }
    return {
      products: [makeProduct()],
      total: 1,
      hasMore: false,
      limit: SHOP_PAGE_SIZE,
      offset: 0,
    };
  });
}

describe('Kiosk browse', () => {
  it('shows home carousels for New, Exclusive, and Singles', async () => {
    const spy = mockHomeRows();
    renderApp('/kiosk');

    expect(await screen.findByRole('heading', { name: 'ONE MORE RIP' })).toBeInTheDocument();
    expect(await screen.findByTestId('kiosk-home-rows')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'New Product' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Singles' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Exclusive' })).toBeInTheDocument();
    const home = screen.getByTestId('kiosk-home-rows');
    const headings = [...home.querySelectorAll('[aria-roledescription="carousel"] > h2')].map(
      (el) => el.textContent,
    );
    expect(headings).toEqual(['New Product', 'Singles', 'Exclusive']);
    expect(screen.getAllByRole('link', { name: /New Drop Box/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Exclusive Bundle/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Charizard Single/i }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();

    await waitFor(() => {
      expect(spy.mock.calls.some(([q]) => q?.isNew === true && q.includeStoreOnly === true)).toBe(
        true,
      );
      expect(spy.mock.calls.some(([q]) => q?.featured === true && q.includeStoreOnly === true)).toBe(
        true,
      );
      expect(
        spy.mock.calls.some(([q]) => q?.category === 'single-card' && q.includeStoreOnly === true),
      ).toBe(true);
    });
  });

  it('opens the on-screen keyboard and searches', async () => {
    const spy = mockHomeRows();
    renderApp('/kiosk');
    await screen.findByRole('heading', { name: 'ONE MORE RIP' });

    await userEvent.click(screen.getByLabelText('Search products'));
    expect(screen.getByRole('group', { name: /on-screen keyboard/i })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'C' }));
    await userEvent.click(screen.getByRole('button', { name: 'H' }));
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'R' }));

    await waitFor(
      () => expect(spy.mock.calls.some(([q]) => q?.search === 'char' && q.limit === 12)).toBe(true),
      { timeout: 2_000 },
    );

    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('group', { name: /on-screen keyboard/i })).not.toBeInTheDocument();
  });

  it('keeps the keyboard open when backspacing the last character', async () => {
    mockHomeRows();
    renderApp('/kiosk');
    await screen.findByRole('heading', { name: 'ONE MORE RIP' });

    await userEvent.click(screen.getByLabelText('Search products'));
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(screen.getByRole('group', { name: /on-screen keyboard/i })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /backspace|delete/i }));
    await userEvent.click(screen.getByRole('button', { name: /backspace|delete/i }));
    await userEvent.click(screen.getByRole('button', { name: /backspace|delete/i }));

    await waitFor(() => expect(screen.getByLabelText('Search products')).toHaveValue(''));
    expect(screen.getByRole('group', { name: /on-screen keyboard/i })).toBeInTheDocument();
  });

  it('switches to the product grid when a category tab is selected', async () => {
    const spy = mockHomeRows();
    renderApp('/kiosk');
    await screen.findByTestId('kiosk-home-rows');

    await userEvent.click(screen.getByRole('tab', { name: 'Single Cards' }));

    await waitFor(() =>
      expect(
        spy.mock.calls.some(
          ([q]) => q?.category === 'single-card' && q.limit === 12 && q.includeStoreOnly === true,
        ),
      ).toBe(true),
    );
    await waitFor(() => expect(screen.queryByTestId('kiosk-home-rows')).not.toBeInTheDocument());
    expect(await screen.findByRole('link', { name: /Charizard Single/i })).toBeInTheDocument();
  });

  it('returns to the filtered catalogue from product detail', async () => {
    mockHomeRows();
    const product = makeProduct({
      id: 'single-1',
      name: 'Charizard Single',
      slug: 'charizard-single',
      category: 'single-card',
    });
    vi.spyOn(api, 'getProduct').mockResolvedValue({ product });

    renderApp('/kiosk?category=single-card');
    await userEvent.click(await screen.findByRole('link', { name: /Charizard Single/i }));

    expect(await screen.findByRole('link', { name: /back/i })).toHaveAttribute(
      'href',
      '/kiosk?category=single-card',
    );
    expect(screen.getByRole('heading', { level: 1, name: product.name })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add to cart/i })).not.toBeInTheDocument();
  });
});
