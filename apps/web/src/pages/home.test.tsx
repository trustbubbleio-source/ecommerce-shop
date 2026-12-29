import { api } from '@akknerds/api-client';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeProduct, renderApp } from '../test/utils';

beforeEach(() => vi.restoreAllMocks());

describe('HomePage', () => {
  it('renders the hero and featured products', async () => {
    vi.spyOn(api, 'listProducts').mockResolvedValue({ products: [makeProduct()], total: 1 });
    renderApp('/');

    expect(screen.getByRole('heading', { name: /Just one more/i })).toBeInTheDocument();
    expect(
      screen.getByText(/We had a break-in at our Båstad store/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Friday night, 25 December/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/onemorerip.cards',
    );
    expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
      'href',
      'https://www.facebook.com/onemorerip.cards',
    );
    expect(screen.getByRole('heading', { name: /Closed until further notice/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Delta Reign, in store only/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Pickup paused')).toBeInTheDocument();
    expect(screen.getByText(/Pickup is paused while the shop is closed/i)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Delta Reign ETB/i })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Delta Reign Blister Pack/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get directions/i })).toHaveAttribute(
      'href',
      expect.stringContaining('maps'),
    );
    expect(screen.getByRole('link', { name: /See holiday opening hours/i })).toHaveAttribute(
      'href',
      '/christmas',
    );
    expect(screen.getByRole('link', { name: /See updated holiday hours/i })).toHaveAttribute(
      'href',
      '/christmas',
    );
    expect(
      screen.getByRole('img', { name: /One More Rip storefront in Båstad/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Buy by category')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Never miss a drop/i, level: 2 })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByRole('link', { name: /151 Booster Box/i }).length).toBeGreaterThan(0),
    );
  });

  it('links to the shop', () => {
    vi.spyOn(api, 'listProducts').mockResolvedValue({ products: [], total: 0 });
    renderApp('/');
    expect(screen.getAllByRole('link', { name: /All products/i }).length).toBeGreaterThan(0);
  });

  it('shows currency-aware free shipping copy on the trust strip', () => {
    vi.spyOn(api, 'listProducts').mockResolvedValue({ products: [], total: 0 });
    renderApp('/');
    expect(screen.getByText(/Free over .+ Ships in 24h/i)).toBeInTheDocument();
    expect(screen.queryByText(/Free over €75/)).not.toBeInTheDocument();
  });

  it('shows a retry CTA when featured products fail to load', async () => {
    vi.spyOn(api, 'listProducts').mockRejectedValue(new Error('network down'));
    renderApp('/');

    expect(await screen.findAllByText("Couldn't load products")).not.toHaveLength(0);
    expect(screen.getAllByRole('button', { name: /try again/i }).length).toBeGreaterThan(0);
  });

  // Series showcase lives on the previous <Hero />; re-enable when that header is restored.
  it.skip('links series logos to a prefilled shop filter', () => {
    vi.spyOn(api, 'listProducts').mockResolvedValue({ products: [], total: 0 });
    renderApp('/');

    expect(screen.getByRole('link', { name: 'Shop Scarlet & Violet' })).toHaveAttribute(
      'href',
      '/shop?series=Scarlet%20%26%20Violet',
    );
    expect(screen.getByRole('link', { name: 'Shop Mega Evolution' })).toHaveAttribute(
      'href',
      '/shop?series=Mega%20Evolution',
    );
    expect(screen.getByRole('link', { name: 'Shop EX Ruby & Sapphire' })).toHaveAttribute(
      'href',
      '/shop?series=EX%20Ruby%20%26%20Sapphire',
    );
  });
});
