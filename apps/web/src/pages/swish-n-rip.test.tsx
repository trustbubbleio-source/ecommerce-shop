import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@akknerds/api-client';
import { makeProduct, renderApp } from '../test/utils';

beforeEach(() => vi.restoreAllMocks());

describe('SwishNRipPage', () => {
  it('shows the event board, Swish QR hint, and coded packs without product links', async () => {
    const pack = makeProduct({
      id: 'bp-1',
      slug: 'destined-rivals-pack',
      name: 'Destined Rivals Booster Pack',
      category: 'booster-pack',
      set: 'Destined Rivals',
      price: 13_900,
    });
    vi.spyOn(api, 'listProducts').mockResolvedValue({
      products: [pack],
      total: 1,
      hasMore: false,
      limit: 48,
      offset: 0,
    });

    renderApp('/swish-n-rip');

    expect(await screen.findByRole('heading', { name: 'Swish n Rip' })).toBeInTheDocument();
    expect(screen.getByText(/Live Rip & Ship/i)).toBeInTheDocument();
    expect(screen.getAllByText(/pick up in store/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/shipping fee/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/073/)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Write the product code in the Swish message/i),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: pack.name })).toBeInTheDocument();
    expect(screen.getByText('Swish product number')).toBeInTheDocument();
    expect(screen.getByText('BP-DR1')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: new RegExp(pack.name, 'i') })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open instagram/i })).toHaveAttribute(
      'href',
      expect.stringContaining('instagram'),
    );
  });
});
