import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HOLIDAY_HOURS } from '../config/christmas-hours';
import { renderApp } from '../test/utils';

describe('Christmas / Holiday Hours page', () => {
  it('renders the holiday schedule and nav-facing title', async () => {
    renderApp('/christmas');

    expect(
      await screen.findByRole('heading', { level: 1, name: HOLIDAY_HOURS.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(HOLIDAY_HOURS.periodLabel)).toBeInTheDocument();
    expect(screen.queryByText('Christmas Eve')).not.toBeInTheDocument();
    expect(screen.queryByText('15 Dec')).not.toBeInTheDocument();
    expect(screen.getByText("New Year's Day")).toBeInTheDocument();
    expect(screen.getByText(/We had a break-in at our Båstad store/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Friday night, 25 December/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Aiming to reopen')).toBeInTheDocument();
    expect(screen.queryByText('Break-in')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/onemorerip.cards',
    );
    expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
      'href',
      'https://www.facebook.com/onemorerip.cards',
    );
    expect(screen.getByRole('link', { name: /contact the store/i })).toHaveAttribute(
      'href',
      '/contact',
    );
  });
});
