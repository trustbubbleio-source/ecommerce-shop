import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/utils';

beforeEach(() => vi.restoreAllMocks());

describe('SwishNRipPage', () => {
  it('redirects home while the event board is disabled', async () => {
    renderApp('/swish-n-rip');

    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });
    expect(screen.queryByRole('heading', { name: 'Swish n Rip' })).not.toBeInTheDocument();
  });
});
